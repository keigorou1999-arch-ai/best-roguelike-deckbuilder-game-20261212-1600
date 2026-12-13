// The pests of the Archive. Each enemy shows its next move (its intent) above its head before the
// player acts; `next(enemy, rng)` chooses that move at the start of each player turn from what it did
// before. Move effects (to the crane unless noted):
//   hit n [times]   damage          block n   Block for itself     str n   Strength for itself
//   status s n      torn/damp/burn  addCard id n   Crumple cards into the crane's discard pile
// `intent` is the icon shown: attack, block, buff, debuff, attack-block, attack-debuff, charge.

const repeatedTwice = (enemy, key) => enemy.history.length >= 2 && enemy.history.slice(-2).every((k) => k === key);

export const ENEMIES = {
  silverfish: {
    name: 'Silverfish', hp: [11, 14], art: 'silverfish',
    moves: {
      nibble: { label: 'Nibble', intent: 'attack', fx: [{ t: 'hit', n: 5 }] },
      scurry: { label: 'Scurry', intent: 'block', fx: [{ t: 'block', n: 5 }] },
    },
    next(enemy, rng) {
      if (repeatedTwice(enemy, 'nibble')) return 'scurry';
      return rng.next() < 0.7 ? 'nibble' : 'scurry';
    },
  },
  bookworm: {
    name: 'Bookworm', hp: [24, 28], art: 'bookworm',
    moves: {
      burrow: { label: 'Burrow', intent: 'buff', fx: [{ t: 'block', n: 6 }, { t: 'str', n: 2 }] },
      chew: { label: 'Chew', intent: 'attack', fx: [{ t: 'hit', n: 8 }] },
      gnaw: { label: 'Gnaw', intent: 'attack', fx: [{ t: 'hit', n: 4, times: 2 }] },
    },
    next(enemy, rng) {
      if (enemy.history.length === 0) return 'burrow';
      const last = enemy.history[enemy.history.length - 1];
      return last === 'chew' ? 'gnaw' : last === 'gnaw' && rng.next() < 0.4 ? 'burrow' : 'chew';
    },
  },
  mildew: {
    name: 'Mildew Spot', hp: [17, 20], art: 'mildew',
    moves: {
      spores: { label: 'Spores', intent: 'debuff', fx: [{ t: 'status', s: 'damp', n: 2 }] },
      rot: { label: 'Rot', intent: 'attack', fx: [{ t: 'hit', n: 6 }] },
    },
    next(enemy) {
      return enemy.history.length % 3 === 0 ? 'spores' : 'rot';
    },
  },
  draught: {
    name: 'Draught', hp: [15, 18], art: 'draught',
    moves: {
      gust: { label: 'Gust', intent: 'attack-debuff', fx: [{ t: 'hit', n: 4 }, { t: 'addCard', id: 'crumple', n: 1 }] },
      howl: { label: 'Howl', intent: 'attack', fx: [{ t: 'hit', n: 7 }] },
    },
    next(enemy, rng) {
      if (repeatedTwice(enemy, 'howl')) return 'gust';
      return rng.next() < 0.5 ? 'gust' : 'howl';
    },
  },
  wasp: {
    name: 'Paper Wasp', hp: [21, 24], art: 'wasp',
    moves: {
      sting: { label: 'Sting', intent: 'attack', fx: [{ t: 'hit', n: 3, times: 3 }] },
      nest: { label: 'Build Nest', intent: 'buff', fx: [{ t: 'str', n: 2 }, { t: 'block', n: 4 }] },
    },
    next(enemy) {
      return enemy.history.length % 3 === 2 ? 'nest' : 'sting';
    },
  },

  // ---- elites ----
  needle: {
    name: "Binder's Needle", hp: [46, 50], art: 'needle', elite: true,
    moves: {
      stitch: { label: 'Stitch', intent: 'attack', fx: [{ t: 'hit', n: 12 }] },
      bind: { label: 'Bind', intent: 'block-debuff', fx: [{ t: 'block', n: 10 }, { t: 'status', s: 'torn', n: 2 }] },
      pierce: { label: 'Pierce', intent: 'attack', fx: [{ t: 'hit', n: 6, times: 2 }] },
    },
    next(enemy) {
      return ['bind', 'stitch', 'pierce'][enemy.history.length % 3];
    },
  },
  inkwell: {
    name: 'Inkwell Golem', hp: [54, 58], art: 'inkwell', elite: true,
    moves: {
      splash: { label: 'Splash', intent: 'attack-debuff', fx: [{ t: 'hit', n: 7 }, { t: 'status', s: 'damp', n: 1 }] },
      pour: { label: 'Pour', intent: 'block', fx: [{ t: 'block', n: 12 }] },
      fill: { label: 'Fill Up', intent: 'charge', fx: [{ t: 'str', n: 3 }] },
      overflow: { label: 'Overflow', intent: 'attack', fx: [{ t: 'hit', n: 16 }] },
    },
    next(enemy) {
      return ['splash', 'pour', 'fill', 'overflow'][enemy.history.length % 4];
    },
  },

  // ---- the boss at the top of the stacks ----
  candle: {
    name: "The Archivist's Candle", hp: [118, 118], art: 'candle', boss: true,
    moves: {
      flicker: { label: 'Flicker', intent: 'buff', fx: [{ t: 'block', n: 10 }, { t: 'str', n: 2 }] },
      drip: { label: 'Drip Wax', intent: 'attack-debuff', fx: [{ t: 'hit', n: 8 }, { t: 'status', s: 'burn', n: 3 }] },
      flare: { label: 'Flare', intent: 'attack', fx: [{ t: 'hit', n: 5, times: 3 }] },
      kindle: { label: 'Kindle', intent: 'charge', fx: [{ t: 'block', n: 8 }] },
      inferno: { label: 'Inferno', intent: 'attack', fx: [{ t: 'hit', n: 26 }] },
    },
    next(enemy) {
      return ['drip', 'flicker', 'flare', 'kindle', 'inferno'][enemy.history.length % 5];
    },
  },
};

/** The groups of enemies a room can hold, by kind of room and how deep the floor is. */
export const ENCOUNTERS = {
  easy: [['silverfish'], ['mildew'], ['silverfish', 'silverfish']],
  normal: [
    ['bookworm'], ['draught', 'silverfish'], ['wasp'], ['mildew', 'silverfish'],
    ['silverfish', 'silverfish', 'silverfish'], ['bookworm', 'mildew'], ['draught', 'wasp'],
  ],
  elite: [['needle'], ['inkwell']],
  boss: [['candle']],
};
