// The words on a card, written from its effects so the text can never disagree with the rules. In a
// combat, damage numbers already count Strength and Damp (green when higher, red when lower).

import { CARDS } from '../data/cards.js';
import { attackDamage } from '../rules/effects.js';

const POWER_TEXT = {
  creaseGuard: (n) => `Whenever a card flips to its <span class="kw">folded</span> side, gain <b>${n}</b> Block.`,
  flutter: (n) => `The first time you play a <span class="kw">folded</span> card each turn, gain <b>${n}</b> energy.`,
  cranes: (n) => `At the start of your turn, deal <b>${n}</b> damage to ALL enemies.`,
};

export const POWER_NAMES = { creaseGuard: 'Crease Guard', flutter: 'Flutter', cranes: 'Thousand Cranes' };

export function powerText(id, n) {
  return POWER_TEXT[id](n).replace(/<[^>]+>/g, '');
}

function number(base, player) {
  if (!player) return `<b>${base}</b>`;
  const value = attackDamage(base, player, null);
  const cls = value > base ? 'up' : value < base ? 'down' : '';
  return `<b class="${cls}">${value}</b>`;
}

const STATUS_WORD = { torn: 'Torn', damp: 'Damp', burn: 'Burn' };

/** One face's rules text as HTML. `player` (in a combat) adjusts damage for Strength and Damp. */
export function faceText(face, player = null) {
  if (face.unplayable) return 'Unplayable. A crumpled scrap that clogs your hand. Gone after this combat.';
  if (face.power) return POWER_TEXT[face.power.id](face.power.n);
  const parts = face.fx.map((effect) => {
    const all = effect.all ? ' to ALL enemies' : '';
    switch (effect.t) {
      case 'hit': {
        const times = effect.times ? ` ${effect.times} times` : '';
        const bonus = effect.bonusTorn ? `, ${effect.bonusTorn} more if it is <span class="kw">Torn</span>` : '';
        return `Deal ${number(effect.n, player)} damage${all}${times}${bonus}.`;
      }
      case 'hitBlock': return 'Deal damage equal to your <b>Block</b>.';
      case 'hitPerFolded': return `Deal ${number(effect.n, null)} for each <span class="kw">folded</span> card in your hand.`;
      case 'block': return `Gain <b>${effect.n}</b> Block.`;
      case 'doubleBlock': return 'Double your Block.';
      case 'draw': return `Draw <b>${effect.n}</b> card${effect.n > 1 ? 's' : ''}.`;
      case 'energy': return `Gain <b>${effect.n}</b> energy.`;
      case 'str': return `Gain <b>${effect.n}</b> Strength.`;
      case 'heal': return `Heal <b>${effect.n}</b> HP.`;
      case 'status': return `Apply <b>${effect.n}</b> <span class="kw">${STATUS_WORD[effect.s]}</span>${all}.`;
      case 'flipHand': return '<span class="kw">Flip</span> every other card in your hand.';
      default: return '';
    }
  });
  if (face.tear) parts.push('<b>Tear</b>: gone for this combat.');
  return parts.join(' ');
}

/** The short plain line at a card's foot saying what its other side does. */
export function otherSideLine(id, folded) {
  const def = CARDS[id];
  if (!def.folded) return null;
  const other = folded ? def.flat : def.folded;
  return { cost: other.cost, text: faceText(other).replace(/<[^>]+>/g, '') };
}

export const KEYWORDS = {
  Torn: 'Torn: takes 50% more damage from attacks. Goes down by 1 each turn.',
  Damp: 'Damp: deals 25% less attack damage. Goes down by 1 each turn.',
  Burn: 'Burn: lose that much HP at the end of your turn, then it goes down by 1.',
  Block: 'Block: stops damage until your next turn.',
  Strength: 'Strength: adds to every hit.',
  Flip: 'Flip: turn a card over to its other side. Every card flips when you play it.',
};
