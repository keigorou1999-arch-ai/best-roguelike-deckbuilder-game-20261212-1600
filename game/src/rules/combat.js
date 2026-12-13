// One combat, as pure rules with no page: the draw pile, the hand, the discard pile, energy, the
// crane's turn and the enemies' turn. The fold rule lives here: a played card resolves the face it
// shows, then flips to its other face on its way to the discard pile.

import { CARDS, TYPE_POWER, canFlip, faceOf } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { applyStatus, attackDamage, dealDamage, gainBlock, gainStrength, livingEnemies, resolveCardEffects, resolveEnemyMove } from './effects.js';

export const HAND_SIZE = 5;
export const HAND_MAX = 10;
export const MAX_ENERGY = 3;

let nextUid = 1;
const uid = (prefix) => `${prefix}${nextUid++}`;

/**
 * A new combat against `enemyIds`, the run's deck shuffled into the draw pile, every card flat.
 * `depth` (the floor's row) toughens ordinary pests: +4% HP a floor and +1 Strength from floor 5 up.
 */
export function startCombat(run, enemyIds, rng, depth = 0) {
  const combat = {
    rng,
    turn: 0,
    phase: 'player',
    energy: 0,
    maxEnergy: MAX_ENERGY,
    player: { uid: 'player', hp: run.hp, maxHp: run.maxHp, block: 0, str: 0, statuses: {}, powers: {} },
    enemies: enemyIds.map((id) => {
      const def = ENEMIES[id];
      const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : 1 + depth * 0.04));
      const str = def.boss ? 0 : depth >= 4 ? 1 : 0;
      return { uid: uid('e'), id, name: def.name, hp, maxHp: hp, block: 0, str, statuses: {}, history: [], intent: null, alive: true };
    }),
    draw: rng.shuffle(run.deck.map((card) => ({ uid: card.uid, id: card.id, folded: false }))),
    hand: [],
    discard: [],
    torn: [],
    keepsakes: run.keepsakes,
    firstCardPlayed: false,
    flutterUsed: false,
    events: [],
    stats: { cardsPlayed: 0, foldedPlayed: 0, damageTo: { player: 0, enemies: 0 } },
  };
  if (has(combat, 'washi')) gainBlock(combat, combat.player, 7);
  if (has(combat, 'thimble')) gainStrength(combat, combat.player, 1);
  if (has(combat, 'lens')) for (const enemy of combat.enemies) applyStatus(combat, enemy, 'torn', 1);
  beginPlayerTurn(combat);
  return combat;
}

const has = (combat, keepsake) => combat.keepsakes.includes(keepsake);

/** Draws `n` cards, shuffling the discard pile into the draw pile when it runs out. */
export function drawCards(combat, n) {
  const drawn = [];
  for (let i = 0; i < n && combat.hand.length < HAND_MAX; i += 1) {
    if (combat.draw.length === 0) {
      if (combat.discard.length === 0) break;
      combat.draw = combat.rng.shuffle(combat.discard);
      combat.discard = [];
      combat.events.push({ k: 'shuffle', n: combat.draw.length });
      if (has(combat, 'pin')) gainBlock(combat, combat.player, 5);
    }
    const card = combat.draw.pop();
    combat.hand.push(card);
    drawn.push(card.uid);
  }
  if (drawn.length) combat.events.push({ k: 'draw', uids: drawn });
}

/** Turns a card over to its other face; Crease Guard pays out when it lands folded. */
export function flipCard(combat, card) {
  if (!canFlip(card)) return;
  card.folded = !card.folded;
  combat.events.push({ k: 'flip', uid: card.uid, folded: card.folded });
  if (card.folded && combat.player.powers.creaseGuard) gainBlock(combat, combat.player, combat.player.powers.creaseGuard);
}

function hooks(combat) {
  return {
    draw: (n) => drawCards(combat, n),
    flip: (card) => flipCard(combat, card),
    addToDiscard: (id) => {
      const card = { uid: uid('c'), id, folded: false };
      combat.discard.push(card);
      combat.events.push({ k: 'addCard', id, to: 'discard' });
    },
  };
}

/** What a card in hand costs right now (the Bone Folder makes the first card of a combat free). */
export function costOf(combat, card) {
  const face = faceOf(card);
  if (face.cost == null) return null;
  if (!combat.firstCardPlayed && has(combat, 'bonefolder')) return 0;
  return face.cost;
}

export function needsTarget(card) {
  return Boolean(CARDS[card.id].target) && faceOf(card).fx?.some((effect) => !effect.all && ['hit', 'hitBlock', 'hitPerFolded', 'status'].includes(effect.t));
}

/** Why a card cannot be played now, or null when it can. */
export function whyUnplayable(combat, card) {
  if (combat.phase !== 'player') return 'Not your turn';
  const face = faceOf(card);
  if (face.unplayable) return 'Unplayable';
  if (costOf(combat, card) > combat.energy) return 'Not enough energy';
  return null;
}

/** Plays the card `cardUid` from hand at `targetUid` (any enemy when the card needs none). */
export function playCard(combat, cardUid, targetUid) {
  const index = combat.hand.findIndex((card) => card.uid === cardUid);
  if (index < 0) return false;
  const card = combat.hand[index];
  if (whyUnplayable(combat, card)) return false;
  const def = CARDS[card.id];
  const face = faceOf(card);
  let target = combat.enemies.find((enemy) => enemy.uid === targetUid && enemy.alive) || null;
  if (needsTarget(card) && !target) target = livingEnemies(combat)[0] || null;
  if (needsTarget(card) && !target) return false;

  combat.energy -= costOf(combat, card);
  combat.firstCardPlayed = true;
  combat.hand.splice(index, 1);
  const playedFolded = card.folded;
  combat.events.push({ k: 'play', uid: card.uid, id: card.id, folded: playedFolded, target: target?.uid || null });
  combat.stats.cardsPlayed += 1;
  if (playedFolded) combat.stats.foldedPlayed += 1;

  if (def.type === TYPE_POWER) {
    combat.player.powers[face.power.id] = (combat.player.powers[face.power.id] || 0) + face.power.n;
    combat.events.push({ k: 'power', id: face.power.id });
  } else {
    resolveCardEffects(combat, face.fx, target, hooks(combat));
    if (face.tear) {
      combat.torn.push(card);
    } else {
      flipCard(combat, card);
      combat.discard.push(card);
    }
  }
  if (playedFolded && combat.player.powers.flutter && !combat.flutterUsed) {
    combat.flutterUsed = true;
    combat.energy += combat.player.powers.flutter;
    combat.events.push({ k: 'energy', n: combat.player.powers.flutter });
  }
  checkOutcome(combat);
  return true;
}

function checkOutcome(combat) {
  if (combat.player.hp <= 0) combat.phase = 'lost';
  else if (livingEnemies(combat).length === 0) combat.phase = 'won';
}

/** Each enemy chooses the move it will make, shown as its intent before the crane acts. */
function chooseIntents(combat) {
  for (const enemy of livingEnemies(combat)) enemy.intent = ENEMIES[enemy.id].next(enemy, combat.rng);
}

export function beginPlayerTurn(combat) {
  combat.turn += 1;
  combat.phase = 'player';
  combat.player.block = 0;
  combat.energy = combat.maxEnergy;
  combat.flutterUsed = false;
  chooseIntents(combat);
  if (combat.player.powers.cranes) {
    for (const enemy of livingEnemies(combat)) dealDamage(combat, enemy, combat.player.powers.cranes);
    checkOutcome(combat);
    if (combat.phase !== 'player') return;
  }
  drawCards(combat, HAND_SIZE + (combat.turn === 1 && has(combat, 'clip') ? 2 : 0));
}

function tickDown(who, names) {
  for (const name of names) if (who.statuses[name] > 0) who.statuses[name] -= 1;
}

/**
 * Ends the crane's turn: the hand goes to the discard pile as it lies (folded cards stay folded),
 * Burn is paid, and the enemies' turn begins. The combat screen then calls enemyAct for each enemy
 * in turn and finishEnemyTurn after the last, so it can show each move as it lands.
 */
export function endPlayerTurn(combat) {
  if (combat.phase !== 'player') return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  const burn = combat.player.statuses.burn || 0;
  if (burn > 0) {
    const lost = Math.min(burn, combat.player.hp);
    combat.player.hp -= lost;
    combat.events.push({ k: 'damage', who: 'player', amount: lost, blocked: 0, burn: true });
    combat.player.statuses.burn -= 1;
  }
  tickDown(combat.player, ['damp', 'torn']);
  combat.phase = 'enemy';
  for (const enemy of livingEnemies(combat)) enemy.block = 0;
  checkOutcome(combat);
}

/** The enemy at `index` makes the move its intent showed. */
export function enemyAct(combat, index) {
  const enemy = combat.enemies[index];
  if (!enemy || !enemy.alive || combat.phase !== 'enemy') return;
  const move = ENEMIES[enemy.id].moves[enemy.intent];
  combat.events.push({ k: 'enemyMove', who: enemy.uid, label: move.label });
  resolveEnemyMove(combat, enemy, move, hooks(combat));
  enemy.history.push(enemy.intent);
  checkOutcome(combat);
}

export function finishEnemyTurn(combat) {
  if (combat.phase !== 'enemy') return;
  for (const enemy of livingEnemies(combat)) tickDown(enemy, ['torn', 'damp']);
  beginPlayerTurn(combat);
}

/** Runs the whole enemy turn at once (tests, the autopilot and screenshot scenes). */
export function runEnemyTurn(combat) {
  endPlayerTurn(combat);
  for (let i = 0; i < combat.enemies.length; i += 1) enemyAct(combat, i);
  finishEnemyTurn(combat);
}

/** What an enemy's intent will do, worked out against the crane as things stand. */
export function intentPreview(combat, enemy) {
  const move = ENEMIES[enemy.id].moves[enemy.intent];
  const hit = move.fx.find((effect) => effect.t === 'hit');
  const preview = { kind: move.intent, label: move.label, damage: null, times: 1, notes: [] };
  if (hit) {
    preview.damage = attackDamage(hit.n, enemy, combat.player);
    preview.times = hit.times || 1;
  }
  for (const effect of move.fx) {
    if (effect.t === 'block') preview.notes.push(`Block ${effect.n}`);
    if (effect.t === 'str') preview.notes.push(`+${effect.n} Strength`);
    if (effect.t === 'status') preview.notes.push(`${effect.s[0].toUpperCase()}${effect.s.slice(1)} ${effect.n}`);
    if (effect.t === 'addCard') preview.notes.push(`+${effect.n} Crumple`);
  }
  if (move.intent === 'charge') preview.notes.push('Big attack next');
  return preview;
}

/** The total damage every enemy means to deal this turn, before the crane's Block. */
export function incomingDamage(combat) {
  return livingEnemies(combat).reduce((sum, enemy) => {
    const preview = intentPreview(combat, enemy);
    return sum + (preview.damage || 0) * preview.times;
  }, 0);
}
