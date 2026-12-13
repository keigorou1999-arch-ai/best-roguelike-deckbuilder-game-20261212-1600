// The title: what FOLDWORK is in one line, how a turn works in three, and one card shown on both sides.

import { craneArt } from './art.js';
import { cardElement } from './cardView.js';
import { el } from './dom.js';

export class TitleScreen {
  constructor(app) {
    this.app = app;
    this.root = el('section.screen.title-screen');
    this.onKey = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.app.newRun(); } };
  }

  mount(stage) {
    this.stage = stage;
    stage.replaceChildren(this.root);
    window.addEventListener('keydown', this.onKey);
    const arrow = '<svg viewBox="0 0 80 30"><path d="M4 20 C24 4 54 4 72 16" fill="none" stroke="#2a2520" stroke-width="2"/><path d="M64 10 L73 17 L62 21" fill="none" stroke="#2a2520" stroke-width="2"/></svg>';
    this.root.append(
      el('div.crane-hero', { html: craneArt(2.2) }),
      el('div.words', {}, [
        el('span.stamp', {}, 'A paper deckbuilder'),
        el('h1', { style: 'margin-top:18px' }, 'FOLDWORK'),
        el('p.tag', {}, 'You are an origami crane, climbing eleven floors of an old archive to put out the Candle. Every card you play folds into a different card.'),
        el('ol', { html: '<li>Spend <b>3 energy</b> a turn on the cards in your hand.</li><li>Read each pest’s <b>intent</b> over its head: it will do exactly that.</li><li>A played card <b>flips</b>: next time you draw it, it is its other side.</li>' }),
        el('button.btn.primary', { onclick: () => this.app.newRun(), html: 'Begin a run<span class="key">Enter</span>', style: 'font-size:19px;padding:14px 26px' }),
      ]),
      el('div.sample', {}, [
        cardElement({ id: 'mountain', folded: false }),
        el('div.arrow', { html: `${arrow}<br>play it` }),
        cardElement({ id: 'mountain', folded: true }),
      ]),
      el('div.foot', {}, 'Mouse: drag a card onto a pest, or click the card then the pest. Keys: 1–0 pick a card, ←/→ target, Enter play, E end turn, D deck, M sound.'),
    );
  }

  unmount() {
    window.removeEventListener('keydown', this.onKey);
  }
}
