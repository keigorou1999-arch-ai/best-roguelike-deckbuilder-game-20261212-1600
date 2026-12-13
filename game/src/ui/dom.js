// Small helpers for building the page: an element maker, a positioned floating layer, and waiting.

/** Creates an element: el('div.card.big', {onclick}, children or html string). */
export function el(spec, attrs = {}, children = []) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'style') node.style.cssText = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child == null || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The centre of `node` in stage coordinates (the stage is scaled to the window). */
export function centreIn(stage, node) {
  const s = stage.getBoundingClientRect();
  const r = node.getBoundingClientRect();
  const k = s.width / 1280;
  return { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k, w: r.width / k, h: r.height / k, left: (r.left - s.left) / k, top: (r.top - s.top) / k };
}

/** A pointer event's position in stage coordinates. */
export function pointerIn(stage, event) {
  const s = stage.getBoundingClientRect();
  const k = s.width / 1280;
  return { x: (event.clientX - s.left) / k, y: (event.clientY - s.top) / k };
}

export function announce(text) {
  const status = document.getElementById('status');
  if (status) status.textContent = text;
}
