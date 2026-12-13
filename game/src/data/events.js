// The "?" rooms: a small scene in the stacks with two or three choices. Each choice names its cost
// and reward in numbers; `apply(run, rng)` changes the run and returns one line saying what happened.

import { addCardToDeck, removeCardFromDeck } from '../rules/run.js';
import { rewardPool } from './cards.js';
import { CARDS } from './cards.js';

export const EVENTS = [
  {
    id: 'bookmark',
    title: 'A Dropped Bookmark',
    text: 'Between two atlases lies a ribbon bookmark, its tassel still bright. Someone left in a hurry.',
    choices: [
      { label: 'Pocket it', detail: 'Gain 30 gold.', apply: (run) => { run.gold += 30; return 'You tuck the ribbon away. +30 gold.'; } },
      { label: 'Rest on it', detail: 'Heal 10 HP.', apply: (run) => { const before = run.hp; run.hp = Math.min(run.maxHp, run.hp + 10); return `You smooth your wings on the silk. +${run.hp - before} HP.`; } },
    ],
  },
  {
    id: 'gutter',
    title: 'The Leaking Gutter',
    text: 'Rain drips through the skylight onto a shelf of pamphlets. Wet paper softens, and soft paper can be reshaped.',
    choices: [
      {
        label: 'Stand in the drip', detail: 'Lose 6 HP. Remove a Peck or Tuck from your deck.',
        apply: (run) => {
          run.hp = Math.max(1, run.hp - 6);
          const index = run.deck.findIndex((card) => card.id === 'tuck' || card.id === 'peck');
          if (index < 0) return 'You get soaked for nothing. -6 HP.';
          const name = CARDS[run.deck[index].id].name;
          removeCardFromDeck(run, index);
          return `The water loosens an old crease. -6 HP, ${name} removed.`;
        },
      },
      { label: 'Walk around it', detail: 'Nothing happens.', apply: () => 'You keep your feathers dry.' },
    ],
  },
  {
    id: 'sketchbook',
    title: 'A Forgotten Sketchbook',
    text: 'Pages of folding diagrams in a careful hand. One page is loose.',
    choices: [
      {
        label: 'Study a diagram', detail: 'Add a random uncommon card to your deck.',
        apply: (run, rng) => { const id = rng.pick(rewardPool('uncommon')); addCardToDeck(run, id); return `You learn ${CARDS[id].name}.`; },
      },
      {
        label: 'Tear out the page', detail: 'Gain 50 gold. Add a Crumple to your deck.',
        apply: (run) => { run.gold += 50; addCardToDeck(run, 'crumple'); return 'The page sells well, but the tear stays with you. +50 gold, +1 Crumple.'; },
      },
    ],
  },
  {
    id: 'gluepot',
    title: 'The Glue Pot',
    text: 'A pot of wheat paste, still warm, sits by the binding press.',
    choices: [
      { label: 'Layer your wings', detail: 'Gain 6 max HP.', apply: (run) => { run.maxHp += 6; run.hp += 6; return 'An extra layer of paper. +6 max HP.'; } },
      { label: 'Eat a little', detail: 'Heal 4 HP and gain 15 gold from the jar beside it.', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 4); run.gold += 15; return 'Sweet and sticky. +4 HP, +15 gold.'; } },
    ],
  },
];
