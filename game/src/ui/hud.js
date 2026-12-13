// The top bar of a run: HP, gold, keepsakes, the route so far with the rooms ahead, and the deck.

import { KEEPSAKES } from '../data/keepsakes.js';
import { BOSS_ROW, ROOM_NAMES } from '../rules/map.js';
import { nextRooms } from '../rules/run.js';
import { iconSvg } from './art.js';
import { el } from './dom.js';
import { showTooltip, hideTooltip } from './tooltip.js';

/** The route strip: the last rooms walked, the one you stand in, and the rooms you can reach next. */
export function routeStrip(run, { ahead = true } = {}) {
  const strip = el('div.route');
  const walked = run.path.slice(-7);
  walked.forEach((id, i) => {
    const room = run.map.nodes[id];
    const here = i === walked.length - 1;
    if (i > 0) strip.append(el('div.link'));
    strip.append(el(`div.step.${here ? 'here' : 'done'}`, { title: ROOM_NAMES[room.type], html: iconSvg(room.type) }));
  });
  if (ahead) {
    const next = run.outcome ? [] : nextRooms(run);
    next.slice(0, 3).forEach((id, i) => {
      strip.append(el(`div.link.ahead${i > 0 ? '.gap' : ''}`));
      strip.append(el('div.step.ahead', { title: ROOM_NAMES[run.map.nodes[id].type], html: iconSvg(run.map.nodes[id].type) }));
    });
  }
  const floorsLeft = BOSS_ROW + 1 - run.floor;
  strip.append(el('div.label', {}, run.outcome ? `Floor ${run.floor} of ${BOSS_ROW + 1}` : floorsLeft > 0 ? `Floor ${run.floor} of ${BOSS_ROW + 1} · boss in ${floorsLeft}` : `Floor ${BOSS_ROW + 1}: the boss`));
  return strip;
}

export function hudElement(run, { onDeck, hp, block } = {}) {
  const shownHp = hp ?? run.hp;
  const keepsakes = el('div.keepsakes');
  for (const id of run.keepsakes) {
    const node = el('div.keepsake', { html: iconSvg(KEEPSAKES[id].glyph) });
    node.addEventListener('pointerenter', () => showTooltip(node, `<b>${KEEPSAKES[id].name}</b><br>${KEEPSAKES[id].text}`));
    node.addEventListener('pointerleave', hideTooltip);
    keepsakes.append(node);
  }
  return el('header.hud', {}, [
    el('div.stat', { html: `${iconSvg('hp')}<span>${shownHp}<small> / ${run.maxHp} HP</small></span>` }),
    el('div.stat', { html: `${iconSvg('gold')}<span>${run.gold}<small> gold</small></span>` }),
    keepsakes,
    el('div.spacer'),
    routeStrip(run),
    el('div.spacer'),
    el('button.btn.deck-btn', { onclick: onDeck, html: `Deck ${run.deck.length}<span class="key">D</span>` }),
    el('div.seed', {}, `seed ${run.seed}`),
  ].filter(Boolean));
}
