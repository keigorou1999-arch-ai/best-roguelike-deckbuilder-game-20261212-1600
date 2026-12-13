// The map screen: the Archive's floor plan from the bottom shelf to the Candle, the aisles between
// rooms drawn in ink, the route walked filled in, and the rooms you can enter next ringed in red.
// Click a ringed room, or press 1-4 for the choices listed on the right.

import { CARDS } from '../data/cards.js';
import { KEEPSAKES } from '../data/keepsakes.js';
import { BOSS_ROW, COLUMNS, ROOM_NAMES } from '../rules/map.js';
import { nextRooms } from '../rules/run.js';
import { iconSvg } from './art.js';
import { el } from './dom.js';
import { hudElement } from './hud.js';
import { showPile } from './deckOverlay.js';

const PLAN_W = 820;
const PLAN_H = 716;
const ROOM_HINTS = {
  fight: 'A fight with pests. Card reward and gold.',
  elite: 'A hard fight. A keepsake, rarer cards, more gold.',
  rest: 'Heal 30% of max HP, or trim a card from your deck.',
  shop: 'Buy cards and keepsakes, or pay to remove a card.',
  event: 'Something happened here. A choice with a price.',
  treasure: 'A keepsake, free.',
  boss: "The Archivist's Candle. Put it out to win the run.",
};

function position(room) {
  const x = 96 + ((room.col + room.jitter) / (COLUMNS - 1)) * (PLAN_W - 166);
  const y = PLAN_H - 44 - (room.row / BOSS_ROW) * (PLAN_H - 100);
  return { x, y };
}

/**
 * The floor plan as an SVG string: every aisle (the route walked solid red, the ways on from where
 * the crane stands solid ink, the rest dotted), every room with its mark, and the floor numbers. The
 * map screen draws it full size; the end screen draws it small, as the record of the run.
 */
export function mapPlanSvg(run, open = [], focusId = null, width = PLAN_W, height = PLAN_H) {
  const nodes = Object.values(run.map.nodes);
  const walked = new Set(run.path);
  let paths = '';
  for (const node of nodes) {
    for (const nextId of node.next) {
      const a = position(node);
      const b = position(run.map.nodes[nextId]);
      const taken = walked.has(node.id) && walked.has(nextId) && run.path.indexOf(nextId) === run.path.indexOf(node.id) + 1;
      const live = node.id === run.position && open.includes(nextId);
      const stroke = taken ? '#b4412a' : live ? '#2a2520' : '#8d8270';
      paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${stroke}" stroke-width="${taken ? 5 : live ? 2.5 : 1.6}" stroke-dasharray="${taken ? '' : '6 6'}"/>`;
    }
  }
  if (!run.position) {
    for (const id of open) {
      const p = position(run.map.nodes[id]);
      paths += `<line x1="${p.x}" y1="${PLAN_H - 6}" x2="${p.x}" y2="${p.y + 16}" stroke="#2a2520" stroke-width="2.5" stroke-dasharray="6 6"/>`;
    }
  }
  let rooms = '';
  for (const node of nodes) {
    const p = position(node);
    const r = node.type === 'boss' ? 30 : 17;
    const state = node.id === run.position ? 'here' : walked.has(node.id) ? 'done' : open.includes(node.id) ? 'open' : node.row < run.floor ? 'locked' : '';
    const focus = focusId === node.id ? ' focus' : '';
    const size = node.type === 'boss' ? 36 : 22;
    rooms += `<g class="room ${state}${focus}" data-room="${node.id}">
      ${state === 'open' ? `<circle class="pulse" cx="${p.x}" cy="${p.y}" r="${r}"/>` : ''}
      <circle class="ring" cx="${p.x}" cy="${p.y}" r="${r}"/>
      <g class="glyph" transform="translate(${p.x - size / 2} ${p.y - size / 2})" color="${node.type === 'elite' || node.type === 'boss' ? '#b4412a' : '#2a2520'}">${iconSvg(node.type).replace('<svg ', `<svg width="${size}" height="${size}" `)}</g>
    </g>`;
  }
  let floors = '';
  for (let row = 0; row <= BOSS_ROW; row += 1) {
    const y = PLAN_H - 44 - (row / BOSS_ROW) * (PLAN_H - 100);
    floors += `<text x="14" y="${y + 4}" font-family="Avenir Next, Helvetica, sans-serif" font-size="11" font-weight="700" fill="${row + 1 === run.floor ? '#b4412a' : '#8d8270'}">${row + 1}</text>`;
  }
  const creases = [PLAN_W / 3, (2 * PLAN_W) / 3].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="${PLAN_H}" stroke="#2a2520" stroke-opacity="0.08" stroke-width="3"/>`).join('')
    + `<line x1="0" y1="${PLAN_H / 2}" x2="${PLAN_W}" y2="${PLAN_H / 2}" stroke="#2a2520" stroke-opacity="0.08" stroke-width="3"/>`;
  return `<svg class="plan-svg" viewBox="0 0 ${PLAN_W} ${PLAN_H}" width="${width}" height="${height}">${creases}${floors}${paths}${rooms}
    <text x="${PLAN_W - 16}" y="${PLAN_H - 12}" text-anchor="end" font-family="Iowan Old Style, Palatino, Georgia, serif" font-size="15" font-style="italic" fill="#5b5248">Ground floor: the reading room</text>
    <text x="${PLAN_W - 16}" y="26" text-anchor="end" font-family="Iowan Old Style, Palatino, Georgia, serif" font-size="15" font-style="italic" fill="#5b5248">Top of the stacks</text></svg>`;
}

export class MapScreen {
  constructor(app, run) {
    this.app = app;
    this.run = run;
    this.root = el('section.screen.map-screen');
    this.focus = 0;
    this.onKey = (event) => this.key(event);
  }

  mount(stage) {
    this.stage = stage;
    stage.replaceChildren(this.root);
    window.addEventListener('keydown', this.onKey);
    this.render();
  }

  unmount() {
    window.removeEventListener('keydown', this.onKey);
  }

  render() {
    const run = this.run;
    const open = run.outcome ? [] : nextRooms(run);
    this.open = open;
    const deck = () => showPile(this.stage, 'Your deck', run.deck.map((card) => ({ id: card.id, folded: false })));
    this.root.replaceChildren(hudElement(run, { onDeck: deck }), this.plan(open), this.side(open));
  }

  plan(open) {
    const plan = el('div.plan', { html: mapPlanSvg(this.run, open, open[this.focus]) });
    plan.addEventListener('click', (event) => {
      const g = event.target.closest('[data-room]');
      if (g && open.includes(g.dataset.room)) this.app.enterRoom(g.dataset.room);
    });
    return plan;
  }

  side(open) {
    const run = this.run;
    const list = el('div.choices-list');
    open.forEach((id, i) => {
      const room = run.map.nodes[id];
      const row = el(`div.choice-row${i === this.focus ? '.focus' : ''}`, { onclick: () => this.app.enterRoom(id), html: `${iconSvg(room.type)}<div>${ROOM_NAMES[room.type]}<small>${ROOM_HINTS[room.type]}</small></div><span class="key">${i + 1}</span>` });
      list.append(row);
    });
    const legend = el('div.legend', { html: ['fight', 'elite', 'event', 'rest', 'shop', 'treasure', 'boss'].map((type) => `<div>${iconSvg(type)}${ROOM_NAMES[type]}</div>`).join('') });
    const floorText = run.floor === 0 ? 'You stand in the reading room. Choose the first aisle.' : `You are on floor ${run.floor} of ${BOSS_ROW + 1}. The Candle waits on floor ${BOSS_ROW + 1}.`;
    return el('aside.map-side', {}, [
      el('div.panel', {}, [el('h2', {}, 'The Archive'), el('p', {}, floorText)]),
      el('div.panel', {}, [el('h3', {}, 'Where next'), list]),
      el('div.panel', {}, [el('h3', {}, 'Key'), legend]),
      this.satchel(),
    ]);
  }

  /** What the crane carries: the deck by card type and each keepsake with its rule. */
  satchel() {
    const count = (type) => this.run.deck.filter((card) => CARDS[card.id].type === type).length;
    const kinds = [['attack', 'attack'], ['skill', 'skill'], ['power', 'power'], ['status', 'Crumple']].filter(([type]) => count(type) > 0)
      .map(([type, word]) => [type, count(type) === 1 ? word : `${word}s`]);
    const keepsakes = this.run.keepsakes.map((id) => `<div class="satchel-row">${iconSvg(KEEPSAKES[id].glyph)}<span><b>${KEEPSAKES[id].name}</b> ${KEEPSAKES[id].text}</span></div>`).join('');
    return el('div.panel', {}, [
      el('h3', {}, `Deck: ${this.run.deck.length} cards`),
      el('p', {}, kinds.map(([type, word]) => `${count(type)} ${word}`).join(' · ')),
      el('div.satchel', { html: keepsakes }),
    ]);
  }

  key(event) {
    if (this.stage.querySelector('.overlay')) return;
    const k = event.key;
    if (/^[1-4]$/.test(k) && this.open[Number(k) - 1]) { this.app.enterRoom(this.open[Number(k) - 1]); return; }
    if (k === 'ArrowLeft' || k === 'ArrowUp') { this.focus = (this.focus + this.open.length - 1) % this.open.length; this.render(); }
    if (k === 'ArrowRight' || k === 'ArrowDown') { this.focus = (this.focus + 1) % this.open.length; this.render(); }
    if (k === 'Enter' && this.open[this.focus]) this.app.enterRoom(this.open[this.focus]);
    if (k === 'd' || k === 'D') showPile(this.stage, 'Your deck', this.run.deck.map((card) => ({ id: card.id, folded: false })));
  }
}

