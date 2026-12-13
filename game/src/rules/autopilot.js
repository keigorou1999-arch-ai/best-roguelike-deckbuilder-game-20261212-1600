// A plain greedy player, used to set up the screenshot scenes from a real run and to play whole runs
// in tests. Each step it scores every playable card against the enemies' shown intents (Block is
// worth what it saves from the incoming hits, damage more when it finishes an enemy) and plays the
// best one, until nothing is worth its energy.

import { CARDS, faceOf } from '../data/cards.js';
import { costOf, incomingDamage, needsTarget, playCard, whyUnplayable } from './combat.js';
import { attackDamage, livingEnemies } from './effects.js';

function damageOf(combat, fx, target) {
  let total = 0;
  for (const effect of fx) {
    const targets = effect.all ? livingEnemies(combat) : target ? [target] : [];
    for (const one of targets) {
      let base = 0;
      if (effect.t === 'hit') base = effect.n + (effect.bonusTorn && one.statuses.torn > 0 ? effect.bonusTorn : 0);
      if (effect.t === 'hitBlock') base = combat.player.block - combat.player.str;
      if (effect.t === 'hitPerFolded') base = effect.n * combat.hand.filter((card) => card.folded).length;
      if (!base) continue;
      const dealt = attackDamage(base, combat.player, one) * (effect.times || 1);
      total += Math.min(one.hp + one.block, dealt) + (dealt >= one.hp + one.block ? 8 : 0);
    }
  }
  return total;
}

function scoreCard(combat, card, target) {
  const face = faceOf(card);
  if (face.power) return 14 - combat.turn;
  const threat = Math.max(0, incomingDamage(combat) - combat.player.block);
  let score = damageOf(combat, face.fx, target);
  for (const effect of face.fx) {
    if (effect.t === 'block') score += Math.min(effect.n, threat) * 1.1 + 0.3;
    if (effect.t === 'doubleBlock') score += Math.min(combat.player.block, threat) * 1.1;
    if (effect.t === 'draw') score += effect.n * 2.5;
    if (effect.t === 'energy') score += effect.n * 3;
    if (effect.t === 'str') score += 5;
    if (effect.t === 'status') score += effect.n * (effect.all ? livingEnemies(combat).length : 1) * 1.6;
    if (effect.t === 'flipHand') score += 1;
  }
  const cost = costOf(combat, card);
  return score - cost * 0.8;
}

function pickTarget(combat, card) {
  const enemies = livingEnemies(combat);
  if (!needsTarget(card)) return enemies[0] || null;
  return enemies.reduce((best, enemy) => (enemy.hp + enemy.block < best.hp + best.block ? enemy : best), enemies[0]);
}

/** Plays the single best card; false when no card is worth playing. */
export function autoplayStep(combat) {
  let best = null;
  for (const card of combat.hand) {
    if (whyUnplayable(combat, card)) continue;
    const target = pickTarget(combat, card);
    const score = scoreCard(combat, card, target);
    if (score > 0.2 && (!best || score > best.score)) best = { card, target, score };
  }
  if (!best) return false;
  return playCard(combat, best.card.uid, best.target?.uid);
}

/** Plays out the crane's whole turn. */
export function autoplayTurn(combat, limit = 12) {
  let steps = 0;
  while (combat.phase === 'player' && steps < limit && autoplayStep(combat)) steps += 1;
  return steps;
}

/** Picks a reward card: the one with the best rarity, skipping when the deck is already large. */
export function autopickCard(run, choices) {
  const order = { rare: 3, uncommon: 2, common: 1 };
  if (run.deck.length > 22) return null;
  return choices.slice().sort((a, b) => order[CARDS[b].rarity] - order[CARDS[a].rarity])[0];
}

/** Prefers rest when hurt, fights and events otherwise, elites only when healthy. */
export function autopickRoom(run, roomIds) {
  const weight = (room) => {
    const hurt = run.hp / run.maxHp;
    switch (room.type) {
      case 'rest': return hurt < 0.6 ? 5 : 1;
      case 'elite': return hurt > 0.75 ? 4 : 0;
      case 'shop': return run.gold >= 90 ? 3 : 1;
      case 'treasure': return 6;
      case 'event': return 2;
      default: return 3;
    }
  };
  return roomIds.map((id) => run.map.nodes[id]).sort((a, b) => weight(b) - weight(a) || a.col - b.col)[0].id;
}
