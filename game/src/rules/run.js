// A whole run: the crane's HP, gold, deck and keepsakes, the map and where it stands on it, and what
// each kind of room gives. Pure rules; the screens in ui/ call these and draw the result.

import { CARDS, STARTING_DECK, rewardPool } from '../data/cards.js';
import { ENCOUNTERS } from '../data/enemies.js';
import { KEEPSAKES, STARTING_KEEPSAKE, keepsakePool } from '../data/keepsakes.js';
import { BOSS_ROW, ROOM_BOSS, ROOM_ELITE, ROOM_FIGHT, generateMap, reachableRooms } from './map.js';
import { Rng } from './rng.js';

export const START_HP = 62;
export const START_GOLD = 90;
export const REST_HEAL_SHARE = 0.3;
export const REMOVE_PRICE = 60;
const PRICES = { common: 45, uncommon: 72, rare: 120 };
const KEEPSAKE_PRICE = 140;

let cardSerial = 1;

export function newRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed,
    rng,
    hp: START_HP,
    maxHp: START_HP,
    gold: START_GOLD,
    deck: [],
    keepsakes: [STARTING_KEEPSAKE],
    map: generateMap(rng),
    position: null,
    path: [],
    floor: 0,
    outcome: null,
    stats: { cardsPlayed: 0, foldedPlayed: 0, damageDealt: 0, damageTaken: 0, fights: 0, goldEarned: 0 },
  };
  for (const id of STARTING_DECK) addCardToDeck(run, id);
  return run;
}

export function addCardToDeck(run, id) {
  run.deck.push({ uid: `d${cardSerial++}`, id });
}

export function removeCardFromDeck(run, index) {
  run.deck.splice(index, 1);
}

export function nextRooms(run) {
  return reachableRooms(run.map, run.position);
}

/** Walks into a room; returns it so the caller can open its screen. */
export function enterRoom(run, roomId) {
  if (!nextRooms(run).includes(roomId)) throw new Error(`room ${roomId} is not reachable`);
  run.position = roomId;
  run.path.push(roomId);
  const room = run.map.nodes[roomId];
  run.floor = room.row + 1;
  return room;
}

/** The enemies a fighting room holds, picked by its kind and floor. */
export function encounterFor(run, room) {
  if (room.type === ROOM_BOSS) return ENCOUNTERS.boss[0];
  if (room.type === ROOM_ELITE) return run.rng.pick(ENCOUNTERS.elite);
  return run.rng.pick(room.row < 2 ? ENCOUNTERS.easy : ENCOUNTERS.normal);
}

/** Three different cards to choose from, rarer the higher the room. */
export function cardChoices(run, room, count = 3) {
  const picks = [];
  const rareChance = room.type === ROOM_ELITE ? 0.25 : 0.06 + room.row * 0.01;
  const uncommonChance = room.type === ROOM_ELITE ? 0.5 : 0.3;
  let guard = 0;
  while (picks.length < count && guard < 50) {
    guard += 1;
    const roll = run.rng.next();
    const rarity = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
    const id = run.rng.pick(rewardPool(rarity));
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

/** Ends a won combat: carries HP back to the run and returns the spoils for the reward screen. */
export function winCombat(run, combat, room) {
  run.hp = combat.player.hp;
  run.stats.fights += 1;
  recordCombatStats(run, combat);
  if (run.keepsakes.includes('seal')) run.hp = Math.min(run.maxHp, run.hp + 5);
  if (room.type === ROOM_BOSS) {
    run.outcome = 'won';
    return null;
  }
  const gold = room.type === ROOM_ELITE ? run.rng.int(30, 40) : run.rng.int(12, 19);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const spoils = { gold, cards: cardChoices(run, room), keepsake: null };
  if (room.type === ROOM_ELITE) spoils.keepsake = grantRandomKeepsake(run);
  return spoils;
}

export function loseCombat(run, combat) {
  run.hp = 0;
  recordCombatStats(run, combat);
  run.outcome = 'lost';
}

function recordCombatStats(run, combat) {
  run.stats.cardsPlayed += combat.stats.cardsPlayed;
  run.stats.foldedPlayed += combat.stats.foldedPlayed;
  run.stats.damageDealt += combat.stats.damageTo.enemies;
  run.stats.damageTaken += combat.stats.damageTo.player;
}

export function grantRandomKeepsake(run) {
  const pool = keepsakePool(run.keepsakes);
  if (pool.length === 0) return null;
  const id = run.rng.pick(pool);
  run.keepsakes.push(id);
  return id;
}

/** Reading Nook: heal 30% of max HP. */
export function restHeal(run) {
  const amount = Math.min(run.maxHp - run.hp, Math.round(run.maxHp * REST_HEAL_SHARE));
  run.hp += amount;
  return amount;
}

/** The Bindery's stock for one visit: five cards and a keepsake, each with its price. */
export function shopStock(run) {
  const cards = [];
  for (const rarity of ['common', 'common', 'uncommon', 'uncommon', 'rare']) {
    const pool = rewardPool(rarity).filter((id) => !cards.some((item) => item.id === id));
    const id = run.rng.pick(pool);
    cards.push({ id, price: PRICES[rarity] + run.rng.int(-4, 6), sold: false });
  }
  const pool = keepsakePool(run.keepsakes);
  const keepsake = pool.length ? { id: run.rng.pick(pool), price: KEEPSAKE_PRICE, sold: false } : null;
  return { cards, keepsake, removeUsed: false };
}

export function buyCard(run, stock, index) {
  const item = stock.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  addCardToDeck(run, item.id);
  return true;
}

export function buyKeepsake(run, stock) {
  const item = stock.keepsake;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.keepsakes.push(item.id);
  return true;
}

export function buyRemoval(run, stock, deckIndex) {
  if (stock.removeUsed || run.gold < REMOVE_PRICE || !run.deck[deckIndex]) return false;
  run.gold -= REMOVE_PRICE;
  stock.removeUsed = true;
  removeCardFromDeck(run, deckIndex);
  return true;
}

export function isFightRoom(room) {
  return room.type === ROOM_FIGHT || room.type === ROOM_ELITE || room.type === ROOM_BOSS;
}

export function isBossFloor(run) {
  return run.floor === BOSS_ROW + 1;
}

export function deckSummary(run) {
  const counts = {};
  for (const card of run.deck) counts[card.id] = (counts[card.id] || 0) + 1;
  return Object.entries(counts).map(([id, n]) => ({ id, n, name: CARDS[id].name }));
}

export function keepsakeName(id) {
  return KEEPSAKES[id].name;
}
