// The screenshot scenes behind ?shot=combat|map|reward|end. Each one plays a real run forward from its
// seed with the autopilot (rules/autopilot.js), then opens the game's own screen at that moment, so
// every screenshot is the game's code drawing a state a player can reach.

import { CARDS } from './data/cards.js';
import { EVENTS } from './data/events.js';
import { autopickCard, autopickRoom, autoplayStep, autoplayTurn } from './rules/autopilot.js';
import { needsTarget, playCard, runEnemyTurn, startCombat, whyUnplayable } from './rules/combat.js';
import { addCardToDeck, encounterFor, enterRoom, grantRandomKeepsake, isFightRoom, loseCombat, nextRooms, newRun, restHeal, winCombat } from './rules/run.js';
import { CombatScreen } from './ui/combatScreen.js';
import { EndScreen } from './ui/endScreen.js';
import { MapScreen } from './ui/mapScreen.js';
import { RewardScreen } from './ui/roomScreens.js';

/** Fights one combat to its end with the autopilot. */
function autoFight(combat) {
  let guard = 0;
  while (combat.phase === 'player' && guard < 60) {
    autoplayTurn(combat);
    if (combat.phase === 'player') runEnemyTurn(combat);
    guard += 1;
  }
}

/** Plays the run with the autopilot until it stands on `floor` (or the run ends). Returns the last spoils. */
function advance(run, floor) {
  let spoils = null;
  while (!run.outcome && run.floor < floor) {
    const room = enterRoom(run, autopickRoom(run, nextRooms(run)));
    if (isFightRoom(room)) {
      const combat = startCombat(run, encounterFor(run, room), run.rng, room.row);
      autoFight(combat);
      if (combat.phase === 'won') {
        spoils = winCombat(run, combat, room);
        const pick = spoils && autopickCard(run, spoils.cards);
        if (pick && run.floor < floor) addCardToDeck(run, pick);
      } else loseCombat(run, combat);
    } else if (room.type === 'rest') restHeal(run);
    else if (room.type === 'treasure') grantRandomKeepsake(run);
    else if (room.type === 'event') run.rng.pick(EVENTS).choices[0].apply(run, run.rng);
  }
  return spoils;
}

/**
 * A mid-run fight at the moment that shows the game best: the hand holds both sides (cards that come
 * back after a shuffle are folded), at least two cards won on the way, and two pests still stand. The
 * crane plays two cards a turn until then, as a cautious player would; seeds after `seed` are tried
 * in order until one reaches such a moment.
 */
function findShowcaseFight(seed) {
  for (let s = seed; s < seed + 200; s += 1) {
    const run = newRun(s);
    advance(run, 5);
    if (run.outcome) continue;
    const fightId = nextRooms(run).find((id) => run.map.nodes[id].type === 'fight');
    if (!fightId) continue;
    const room = enterRoom(run, fightId);
    const combat = startCombat(run, ['wasp', 'bookworm'], run.rng, room.row);
    for (let turn = 0; turn < 8 && combat.phase === 'player'; turn += 1) {
      const folded = combat.hand.filter((card) => card.folded).length;
      const won = combat.hand.filter((card) => CARDS[card.id].rarity !== 'starter').length;
      const standing = combat.enemies.filter((enemy) => enemy.alive).length;
      const healthy = combat.player.hp >= combat.player.maxHp * 0.5;
      if (turn >= 1 && combat.hand.length === 5 && folded >= 1 && folded <= 3 && won >= 2 && standing >= 2 && healthy) return { run, room, combat };
      autoplayTurn(combat, 3);
      if (combat.phase === 'player') runEnemyTurn(combat);
    }
  }
  return null;
}

function combatScene(app, seed) {
  const found = findShowcaseFight(seed);
  if (!found) return;
  const { run, room, combat } = found;
  combat.events = [];
  // The crane has just pecked the first pest: a starter attack, so the cards won stay in hand.
  const opener = combat.hand.find((card) => CARDS[card.id].rarity === 'starter' && CARDS[card.id].type === 'attack' && !whyUnplayable(combat, card));
  if (opener) playCard(combat, opener.uid, combat.enemies.find((enemy) => enemy.alive).uid);
  else autoplayStep(combat);
  const events = combat.events;
  const screen = new CombatScreen(app, run, room, combat);
  app.show(screen);
  const aimed = combat.hand.find((card) => needsTarget(card) && combat.energy >= (card.folded ? 0 : 1));
  const target = combat.enemies.filter((enemy) => enemy.alive).pop();
  screen.pose({ select: aimed?.uid || null, target: target?.uid });
  screen.showEvents(events.filter((event) => event.k === 'damage' || event.k === 'block'), true);
  document.querySelectorAll('.banner').forEach((node) => node.remove());
}

function mapScene(app, seed) {
  const run = newRun(seed);
  advance(run, 6);
  app.run = run;
  app.show(new MapScreen(app, run));
}

function rewardScene(app, seed) {
  const run = newRun(seed);
  advance(run, 3);
  let spoils = null;
  while (!spoils && !run.outcome) {
    const room = enterRoom(run, autopickRoom(run, nextRooms(run)));
    if (!isFightRoom(room)) continue;
    const combat = startCombat(run, encounterFor(run, room), run.rng, room.row);
    autoFight(combat);
    if (combat.phase === 'won') spoils = winCombat(run, combat, room);
  }
  app.run = run;
  app.show(new RewardScreen(app, run, spoils || { gold: 0, cards: ['dive', 'pleat', 'reverse'], keepsake: null }));
}

function endScene(app, seed) {
  for (let s = seed; s < seed + 60; s += 1) {
    const run = newRun(s);
    advance(run, 99);
    if (run.outcome === 'won') {
      app.run = run;
      app.show(new EndScreen(app, run));
      return;
    }
  }
}

const SCENES = { combat: combatScene, map: mapScene, reward: rewardScene, end: endScene };

export function playShot(app, name, seed) {
  (SCENES[name] || combatScene)(app, seed);
  document.body.dataset.shotReady = '1';
}
