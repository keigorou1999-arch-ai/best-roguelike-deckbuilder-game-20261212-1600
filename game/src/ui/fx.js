// Combat feedback: numbers that pop and float off a target, shakes and lunges, turn banners, and the
// card that flies from the hand to its target and turns over on its way to the discard pile.

import { el } from './dom.js';

/** A number (or short word) popping at (x, y) on the stage. `hold` keeps it still (screenshot scenes). */
export function floatNumber(stage, x, y, text, kind = '', hold = false) {
  const node = el(`div.float-num${kind ? `.${kind}` : ''}${hold ? '.hold' : ''}`, { style: `left:${x}px;top:${y}px` }, text);
  stage.append(node);
  if (!hold) setTimeout(() => node.remove(), 1000);
  return node;
}

export function replayClass(node, cls) {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), 600);
}

export function banner(stage, text, kind = '', hold = false) {
  const node = el(`div.banner${kind ? `.${kind}` : ''}${hold ? '.hold' : ''}`, {}, el('span', {}, text));
  stage.append(node);
  if (!hold) setTimeout(() => node.remove(), 1150);
  return node;
}

/**
 * Flies a copy of a played card from `from` to `to` (stage boxes), turns it over to `backFace` midway,
 * and lets it drop into the discard pile at `pile`. Resolves when it has landed.
 */
export function flyPlayedCard(stage, frontFace, backFace, from, to, pile) {
  const ghost = el('div.ghost', { style: `left:${from.left}px;top:${from.top}px;width:${from.w}px;height:${from.h}px` }, frontFace);
  stage.append(ghost);
  const dx = to.x - (from.left + from.w / 2);
  const dy = to.y - (from.top + from.h / 2);
  const px = pile.x - (from.left + from.w / 2);
  const py = pile.y - (from.top + from.h / 2);
  const animation = ghost.animate([
    { transform: 'translate(0, 0) scale(1) rotateY(0deg)' },
    { transform: `translate(${dx}px, ${dy}px) scale(0.85) rotateY(0deg)`, offset: 0.35 },
    { transform: `translate(${dx}px, ${dy - 10}px) scale(0.85) rotateY(90deg)`, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy - 10}px) scale(0.85) rotateY(0deg)`, offset: 0.72 },
    { transform: `translate(${px}px, ${py}px) scale(0.3) rotateY(0deg)`, opacity: 0.2 },
  ], { duration: 760, easing: 'ease-in-out' });
  setTimeout(() => {
    if (backFace) {
      ghost.replaceChildren(backFace);
    }
  }, 760 * 0.55);
  return animation.finished.then(() => ghost.remove());
}
