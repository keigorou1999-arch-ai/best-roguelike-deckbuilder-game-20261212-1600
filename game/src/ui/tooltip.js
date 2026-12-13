// One shared tooltip, placed beside whatever the pointer rests on (keepsakes, statuses, intents, piles).

import { centreIn, el } from './dom.js';

let tip = null;

export function showTooltip(anchor, html) {
  const stage = document.getElementById('stage');
  hideTooltip();
  tip = el('div.tooltip', { html });
  stage.append(tip);
  const at = centreIn(stage, anchor);
  const width = tip.offsetWidth;
  const height = tip.offsetHeight;
  const x = Math.min(1280 - width - 8, Math.max(8, at.x - width / 2));
  const below = at.top + at.h + 8;
  const y = below + height > 792 ? at.top - height - 8 : below;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

export function hideTooltip() {
  if (tip) tip.remove();
  tip = null;
}

/** Attaches the tooltip to `node` on hover. */
export function withTooltip(node, html) {
  node.addEventListener('pointerenter', () => showTooltip(node, html));
  node.addEventListener('pointerleave', hideTooltip);
  return node;
}
