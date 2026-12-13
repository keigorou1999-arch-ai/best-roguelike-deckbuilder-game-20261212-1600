// A sheet listing a pile of cards (the deck, the draw pile or the discard pile), and the same sheet
// used to choose one card from the deck (the Bindery's removal, the Reading Nook's trim).

import { cardElement } from './cardView.js';
import { el } from './dom.js';

export function showPile(stage, title, cards, { choose = null, sub = null } = {}) {
  const close = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKey);
  };
  const onKey = (event) => {
    if (event.key === 'Escape' || event.key === 'd' || event.key === 'D') { event.stopPropagation(); close(); }
  };
  const grid = el(`div.deck-grid${choose ? '.choosing' : ''}`);
  cards.forEach((card, index) => {
    const node = cardElement(card);
    if (choose) node.addEventListener('click', () => { close(); choose(index); });
    grid.append(node);
  });
  if (!cards.length) grid.append(el('p.sub', {}, 'Empty.'));
  const sheet = el('div.sheet', {}, [
    el('h2', {}, title),
    el('div.sub', {}, sub || `${cards.length} card${cards.length === 1 ? '' : 's'} · Esc to close`),
    grid,
    el('div', { style: 'text-align:center;margin-top:16px' }, el('button.btn', { onclick: close }, choose ? 'Cancel' : 'Close')),
  ]);
  const overlay = el('div.overlay', { onclick: (event) => { if (event.target === overlay) close(); } }, sheet);
  stage.append(overlay);
  setTimeout(() => window.addEventListener('keydown', onKey), 0);
  return close;
}
