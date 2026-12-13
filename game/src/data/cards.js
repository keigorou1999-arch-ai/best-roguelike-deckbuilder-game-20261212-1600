// Every card in FOLDWORK. A card has two faces: `flat` (how it is drawn first each combat) and
// `folded` (what it becomes once played). Playing a card resolves the face it shows, then flips it
// to the other face on its way to the discard pile, so the next time you draw it, it is a
// different card. A power is played once and stays on the table, so it has one face.
//
// Effects (`fx`) are small records the effect interpreter in rules/effects.js resolves in order:
//   hit n [times] [all] [bonusTorn]  damage to the target (or every enemy)
//   hitBlock                         damage equal to your Block
//   hitPerFolded n                   n damage for each folded card left in your hand
//   block n | doubleBlock            Block soaks damage until your next turn
//   draw n | energy n | str n | heal n
//   status s n [all]                 torn (takes 50% more) or damp (deals 25% less) on enemies
//   flipHand                         flip every other card in your hand to its other face
// The `diagram` names the folding diagram drawn on the card (ui/diagrams.js).

export const TYPE_ATTACK = 'attack';
export const TYPE_SKILL = 'skill';
export const TYPE_POWER = 'power';
export const TYPE_STATUS = 'status';

export const CARDS = {
  // ---- the starting deck ----
  peck: {
    name: 'Peck', type: TYPE_ATTACK, rarity: 'starter', diagram: 'beak', target: true,
    flat: { cost: 1, fx: [{ t: 'hit', n: 6 }] },
    folded: { cost: 0, fx: [{ t: 'hit', n: 3 }] },
  },
  tuck: {
    name: 'Tuck', type: TYPE_SKILL, rarity: 'starter', diagram: 'tuck',
    flat: { cost: 1, fx: [{ t: 'block', n: 5 }] },
    folded: { cost: 0, fx: [{ t: 'block', n: 3 }] },
  },
  valley: {
    name: 'Valley Fold', type: TYPE_SKILL, rarity: 'starter', diagram: 'valley',
    flat: { cost: 1, fx: [{ t: 'draw', n: 2 }] },
    folded: { cost: 1, fx: [{ t: 'block', n: 3 }, { t: 'flipHand' }] },
  },
  mountain: {
    name: 'Mountain Fold', type: TYPE_ATTACK, rarity: 'starter', diagram: 'mountain', target: true,
    flat: { cost: 2, fx: [{ t: 'hit', n: 9 }, { t: 'status', s: 'torn', n: 2 }] },
    folded: { cost: 1, fx: [{ t: 'hit', n: 4 }, { t: 'status', s: 'torn', n: 1 }] },
  },

  // ---- common ----
  dive: {
    name: 'Crane Dive', type: TYPE_ATTACK, rarity: 'common', diagram: 'crane', target: true,
    flat: { cost: 2, fx: [{ t: 'hit', n: 13 }] },
    folded: { cost: 1, fx: [{ t: 'hit', n: 6 }, { t: 'block', n: 3 }] },
  },
  papercut: {
    name: 'Paper Cut', type: TYPE_ATTACK, rarity: 'common', diagram: 'edge', target: true,
    flat: { cost: 0, fx: [{ t: 'hit', n: 4 }] },
    folded: { cost: 0, fx: [{ t: 'hit', n: 2 }, { t: 'draw', n: 1 }] },
  },
  swan: {
    name: 'Swan Neck', type: TYPE_ATTACK, rarity: 'common', diagram: 'swan', target: true,
    flat: { cost: 1, fx: [{ t: 'hit', n: 7 }, { t: 'block', n: 3 }] },
    folded: { cost: 1, fx: [{ t: 'hit', n: 10 }] },
  },
  waterbomb: {
    name: 'Waterbomb', type: TYPE_ATTACK, rarity: 'common', diagram: 'waterbomb',
    flat: { cost: 2, fx: [{ t: 'hit', n: 7, all: true }] },
    folded: { cost: 1, fx: [{ t: 'status', s: 'damp', n: 2, all: true }] },
  },
  sharp: {
    name: 'Sharp Crease', type: TYPE_ATTACK, rarity: 'common', diagram: 'edge', target: true,
    flat: { cost: 1, fx: [{ t: 'hit', n: 5, bonusTorn: 5 }] },
    folded: { cost: 1, fx: [{ t: 'status', s: 'torn', n: 2 }, { t: 'draw', n: 1 }] },
  },
  fortune: {
    name: 'Fortune Teller', type: TYPE_SKILL, rarity: 'common', diagram: 'fortune',
    flat: { cost: 1, fx: [{ t: 'draw', n: 3 }] },
    folded: { cost: 0, fx: [{ t: 'draw', n: 1 }] },
  },
  petal: {
    name: 'Petal Fold', type: TYPE_SKILL, rarity: 'common', diagram: 'petal',
    flat: { cost: 1, fx: [{ t: 'block', n: 7 }, { t: 'draw', n: 1 }] },
    folded: { cost: 1, fx: [{ t: 'block', n: 4 }, { t: 'flipHand' }] },
  },
  inkblot: {
    name: 'Ink Blot', type: TYPE_SKILL, rarity: 'common', diagram: 'blot', target: true,
    flat: { cost: 1, fx: [{ t: 'status', s: 'torn', n: 2 }, { t: 'status', s: 'damp', n: 1 }] },
    folded: { cost: 0, fx: [{ t: 'status', s: 'torn', n: 1, all: true }] },
  },

  // ---- uncommon ----
  squash: {
    name: 'Squash Fold', type: TYPE_ATTACK, rarity: 'uncommon', diagram: 'squash', target: true,
    flat: { cost: 1, fx: [{ t: 'hitBlock' }] },
    folded: { cost: 1, fx: [{ t: 'block', n: 9 }] },
  },
  pleat: {
    name: 'Pleat', type: TYPE_ATTACK, rarity: 'uncommon', diagram: 'pleat', target: true,
    flat: { cost: 1, fx: [{ t: 'hitPerFolded', n: 4 }] },
    folded: { cost: 1, fx: [{ t: 'hitPerFolded', n: 3 }, { t: 'block', n: 4 }] },
  },
  reverse: {
    name: 'Reverse Fold', type: TYPE_SKILL, rarity: 'uncommon', diagram: 'reverse',
    flat: { cost: 0, fx: [{ t: 'flipHand' }] },
    folded: { cost: 0, fx: [{ t: 'flipHand' }, { t: 'draw', n: 1 }] },
  },
  sinkfold: {
    name: 'Sink Fold', type: TYPE_ATTACK, rarity: 'uncommon', diagram: 'sink', target: true,
    flat: { cost: 2, fx: [{ t: 'hit', n: 8, times: 2 }] },
    folded: { cost: 1, fx: [{ t: 'hit', n: 4, times: 2 }] },
  },
  blintz: {
    name: 'Blintz Base', type: TYPE_SKILL, rarity: 'uncommon', diagram: 'blintz',
    flat: { cost: 2, fx: [{ t: 'block', n: 13 }] },
    folded: { cost: 1, fx: [{ t: 'block', n: 5 }, { t: 'str', n: 1 }] },
  },
  kite: {
    name: 'Kite Base', type: TYPE_SKILL, rarity: 'uncommon', diagram: 'kite',
    flat: { cost: 1, fx: [{ t: 'str', n: 1 }] },
    folded: { cost: 0, fx: [{ t: 'block', n: 4 }] },
  },
  creaseguard: {
    name: 'Crease Guard', type: TYPE_POWER, rarity: 'uncommon', diagram: 'grid',
    flat: { cost: 1, power: { id: 'creaseGuard', n: 2 } },
  },
  flutter: {
    name: 'Flutter', type: TYPE_POWER, rarity: 'uncommon', diagram: 'wing',
    flat: { cost: 1, power: { id: 'flutter', n: 1 } },
  },

  // ---- rare ----
  collapse: {
    name: 'Collapse', type: TYPE_ATTACK, rarity: 'rare', diagram: 'collapse', target: true,
    flat: { cost: 3, fx: [{ t: 'hit', n: 24 }] },
    folded: { cost: 0, fx: [{ t: 'hit', n: 2 }] },
  },
  tessellate: {
    name: 'Tessellation', type: TYPE_SKILL, rarity: 'rare', diagram: 'grid',
    flat: { cost: 2, fx: [{ t: 'doubleBlock' }] },
    folded: { cost: 1, fx: [{ t: 'block', n: 6 }] },
  },
  thousand: {
    name: 'Thousand Cranes', type: TYPE_POWER, rarity: 'rare', diagram: 'crane',
    flat: { cost: 3, power: { id: 'cranes', n: 3 } },
  },
  ricepaper: {
    name: 'Rice Paper', type: TYPE_SKILL, rarity: 'rare', diagram: 'sheet',
    flat: { cost: 0, fx: [{ t: 'energy', n: 2 }], tear: true },
  },

  // ---- status: put in your deck by enemies, gone after the combat ----
  crumple: {
    name: 'Crumple', type: TYPE_STATUS, rarity: 'status', diagram: 'crumple',
    flat: { cost: null, fx: [], unplayable: true },
  },
};

export const STARTING_DECK = ['peck', 'peck', 'peck', 'peck', 'tuck', 'tuck', 'tuck', 'tuck', 'valley', 'mountain'];

/** The cards a reward or the Bindery can offer, by rarity. */
export function rewardPool(rarity) {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
}

/** The face a card instance shows now. */
export function faceOf(card) {
  const def = CARDS[card.id];
  return card.folded && def.folded ? def.folded : def.flat;
}

/** Whether a card has a second face to flip to. */
export function canFlip(card) {
  return Boolean(CARDS[card.id].folded);
}
