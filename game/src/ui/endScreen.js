// The end of a run, won or lost: how far the crane climbed, the route it took, and the run in numbers.

import { BOSS_ROW } from '../rules/map.js';
import { craneArt, enemyArt } from './art.js';
import { el } from './dom.js';
import { mapPlanSvg } from './mapScreen.js';

export class EndScreen {
  constructor(app, run, killer) {
    this.app = app;
    this.run = run;
    this.killer = killer;
    this.root = el('section.screen.room-screen.end-screen');
    this.onKey = (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.app.newRun(); } };
  }

  mount(stage) {
    this.stage = stage;
    stage.replaceChildren(this.root);
    window.addEventListener('keydown', this.onKey);
    const run = this.run;
    const won = run.outcome === 'won';
    const s = run.stats;
    const rows = [
      ['Floors climbed', `${run.floor} of ${BOSS_ROW + 1}`],
      ['Fights won', String(s.fights)],
      ['Cards played', `${s.cardsPlayed} (${s.foldedPlayed} on their folded side)`],
      ['Damage dealt', String(s.damageDealt)],
      ['Damage taken', String(s.damageTaken)],
      ['Final deck', `${run.deck.length} cards`],
      ['HP left', `${run.hp} / ${run.maxHp}`],
    ];
    const picture = won ? craneArt(1.1) : enemyArt(this.killer || 'silverfish');
    this.root.append(el('div.content', {}, [
      el('span.stamp', {}, won ? 'Run complete' : 'Run over'),
      el('h2.verdict', { style: 'margin-top:12px' }, won ? 'The Candle is out' : 'Torn on the shelves'),
      el('p.lede', {}, won ? 'The archive goes dark and quiet. The pages are safe until the next lamp is lit.' : `The ${this.killerName || 'pests'} won this time. Every run deals a new map and new cards.`),
      el('div.end-body', {}, [
        el('div.end-art', { html: picture }),
        el('div.ledger', {}, rows.map(([k, v]) => el('div.row', {}, [el('span', {}, k), el('span', {}, v)]))),
        el('div.end-map', {}, [el('div.end-map-title', {}, `The route: ${run.path.length} rooms`), el('div', { html: mapPlanSvg(run, [], null, 300, 262) })]),
      ]),
      el('div.actions', {}, el('button.btn.primary', { onclick: () => this.app.newRun(), html: 'Start a new run<span class="key">Enter</span>' })),
    ]));
  }

  unmount() {
    window.removeEventListener('keydown', this.onKey);
  }
}
