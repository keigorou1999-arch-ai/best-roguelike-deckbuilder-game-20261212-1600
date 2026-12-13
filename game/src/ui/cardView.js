// Draws one card face as an element: cost, name, folding diagram, type and side, rules text, and at
// its foot the side it turns into once played.

import { CARDS, faceOf } from '../data/cards.js';
import { diagramSvg } from './diagrams.js';
import { el } from './dom.js';
import { faceText, otherSideLine } from './cardText.js';

const TYPE_WORD = { attack: 'Attack', skill: 'Skill', power: 'Power', status: 'Status' };

/**
 * `card` is {id, folded, uid?}. Options: `player` (damage adjusted for Strength and Damp), `cost`
 * (the cost to show when a keepsake changes it), `hotkey`, `playable`.
 */
export function cardElement(card, options = {}) {
  const def = CARDS[card.id];
  const face = faceOf(card);
  const folded = Boolean(card.folded && def.folded);
  const shownCost = options.cost !== undefined ? options.cost : face.cost;
  const side = def.type === 'power' ? 'Once' : def.type === 'status' ? 'Clutter' : folded ? 'Folded' : 'Flat';
  const other = otherSideLine(card.id, folded);
  const costClass = shownCost == null ? 'card-cost none' : shownCost < face.cost ? 'card-cost cheaper' : 'card-cost';

  const node = el(`div.card.type-${def.type}.face-${folded ? 'folded' : 'flat'}.rarity-${def.rarity}`, { 'data-uid': card.uid || null, 'data-id': card.id });
  node.append(
    el('div.card-head', {}, [
      el(`div.${costClass.split(' ').join('.')}`, {}, shownCost == null ? '—' : String(shownCost)),
      el('div.card-name', {}, def.name),
    ]),
    el('div.card-art', { html: diagramSvg(def.diagram, folded) }),
    el('div.card-type', {}, [`${TYPE_WORD[def.type]} · ${side}`, options.hotkey ? el('span.hotkey', {}, options.hotkey) : null]),
    el('div.card-text', { html: faceText(face, options.player || null) }),
  );
  if (other) {
    node.append(el('div.card-back', { html: `<span class="turn">${folded ? 'Played: unfolds to' : 'Played: folds to'}</span><span class="mini-cost">${other.cost}</span>${other.text}` }));
  } else if (def.type === 'power') {
    node.append(el('div.card-back', { html: '<span class="turn">Played: stays out</span>Lasts the whole combat.' }));
  } else if (face.tear) {
    node.append(el('div.card-back', { html: '<span class="turn">Played: torn up</span>Back in your deck next combat.' }));
  }
  if (options.playable === false) node.classList.add('unplayable');
  return node;
}
