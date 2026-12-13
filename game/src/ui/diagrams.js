// The folding diagram in each card's picture box, in the usual origami notation: on the left the square
// sheet with its creases (valley folds dashed, mountain folds dash-dot), an arrow, and on the right the
// shape it folds into. Each card names its diagram; coordinates here are in a unit square.

const V = 'v';
const M = 'm';

const DIAGRAMS = {
  beak: { lines: [[0, 0, 1, 1, V], [0.5, 0, 1, 0.5, V]], result: [[0.1, 0.9], [0.95, 0.5], [0.1, 0.3]] },
  tuck: { lines: [[0, 0.5, 1, 0.5, V], [0.5, 0.5, 0.5, 1, M]], result: [[0.1, 0.3], [0.9, 0.3], [0.9, 0.8], [0.1, 0.8]] },
  valley: { lines: [[0, 0.5, 1, 0.5, V]], result: [[0.05, 0.35], [0.95, 0.35], [0.95, 0.75], [0.05, 0.75]] },
  mountain: { lines: [[0.5, 0, 0.5, 1, M]], result: [[0.3, 0.05], [0.7, 0.05], [0.7, 0.95], [0.3, 0.95]] },
  crane: { lines: [[0, 0, 1, 1, V], [1, 0, 0, 1, V], [0.5, 0, 0.5, 1, M], [0, 0.5, 1, 0.5, M]], result: [[0.05, 0.25], [0.35, 0.6], [0.5, 0.05], [0.62, 0.6], [0.95, 0.2], [0.7, 0.75], [0.3, 0.75]] },
  edge: { lines: [[0, 0.2, 1, 0.2, V], [0, 0.8, 1, 0.8, V]], result: [[0.05, 0.45], [0.95, 0.45], [0.95, 0.55], [0.05, 0.55]] },
  swan: { lines: [[0, 0, 1, 1, M], [0, 0, 0.75, 0.45, V], [0, 0, 0.45, 0.75, V]], result: [[0.1, 0.85], [0.8, 0.85], [0.55, 0.4], [0.7, 0.1], [0.62, 0.05], [0.42, 0.45]] },
  waterbomb: { lines: [[0, 0, 1, 1, V], [1, 0, 0, 1, V], [0, 0.5, 1, 0.5, M]], result: [[0.05, 0.85], [0.5, 0.15], [0.95, 0.85]] },
  fortune: { lines: [[0, 0.5, 0.5, 0, V], [0.5, 0, 1, 0.5, V], [1, 0.5, 0.5, 1, V], [0.5, 1, 0, 0.5, V]], result: [[0.5, 0.05], [0.95, 0.5], [0.5, 0.95], [0.05, 0.5]] },
  petal: { lines: [[0.5, 0, 0.5, 1, V], [0.2, 0.3, 0.5, 0, M], [0.8, 0.3, 0.5, 0, M]], result: [[0.5, 0.05], [0.8, 0.5], [0.5, 0.95], [0.2, 0.5]] },
  blot: { lines: [[0.2, 0.2, 0.8, 0.8, V]], result: [[0.3, 0.3], [0.7, 0.2], [0.85, 0.6], [0.5, 0.85], [0.2, 0.65]] },
  squash: { lines: [[0, 0.5, 1, 0.5, V], [0.5, 0, 0.5, 0.5, M], [0.25, 0.5, 0.5, 0, V], [0.75, 0.5, 0.5, 0, V]], result: [[0.5, 0.1], [0.9, 0.5], [0.5, 0.9], [0.1, 0.5]] },
  pleat: { lines: [[0.2, 0, 0.2, 1, V], [0.4, 0, 0.4, 1, M], [0.6, 0, 0.6, 1, V], [0.8, 0, 0.8, 1, M]], result: [[0.35, 0.05], [0.65, 0.05], [0.65, 0.95], [0.35, 0.95]] },
  reverse: { lines: [[0, 1, 1, 0, M], [0.5, 0.5, 1, 1, V]], result: [[0.1, 0.9], [0.5, 0.1], [0.9, 0.9], [0.5, 0.6]] },
  sink: { lines: [[0, 0, 1, 1, V], [1, 0, 0, 1, V], [0.25, 0.25, 0.75, 0.25, M], [0.25, 0.25, 0.25, 0.75, M]], result: [[0.5, 0.05], [0.95, 0.95], [0.5, 0.7], [0.05, 0.95]] },
  blintz: { lines: [[0.5, 0, 1, 0.5, V], [1, 0.5, 0.5, 1, V], [0.5, 1, 0, 0.5, V], [0, 0.5, 0.5, 0, V]], result: [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]] },
  kite: { lines: [[0, 0, 1, 1, M], [0, 0, 0.6, 1, V], [0, 0, 1, 0.6, V]], result: [[0.1, 0.1], [0.85, 0.45], [0.9, 0.9], [0.45, 0.85]] },
  grid: { lines: [[0.33, 0, 0.33, 1, V], [0.66, 0, 0.66, 1, V], [0, 0.33, 1, 0.33, M], [0, 0.66, 1, 0.66, M]], result: [[0.1, 0.5], [0.3, 0.15], [0.7, 0.15], [0.9, 0.5], [0.7, 0.85], [0.3, 0.85]] },
  wing: { lines: [[0, 1, 1, 0, V], [0.5, 1, 1, 0.5, M]], result: [[0.05, 0.75], [0.6, 0.15], [0.95, 0.3], [0.5, 0.85]] },
  collapse: { lines: [[0, 0, 1, 1, V], [1, 0, 0, 1, V], [0.5, 0, 0.5, 1, V], [0, 0.5, 1, 0.5, V]], result: [[0.4, 0.4], [0.6, 0.4], [0.6, 0.6], [0.4, 0.6]] },
  sheet: { lines: [], result: [[0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]] },
  crumple: { lines: [[0.1, 0.3, 0.6, 0.1, M], [0.3, 0.9, 0.8, 0.4, V], [0.2, 0.6, 0.9, 0.7, M]], result: [[0.3, 0.2], [0.6, 0.15], [0.85, 0.45], [0.7, 0.8], [0.35, 0.85], [0.15, 0.5]] },
};

const dash = { v: 'stroke-dasharray="5 3"', m: 'stroke-dasharray="7 2 1.5 2 1.5 2"' };

/** The diagram for `key`, as an SVG string sized to the card's picture box. `folded` shades the result side. */
export function diagramSvg(key, folded = false) {
  const d = DIAGRAMS[key] || DIAGRAMS.sheet;
  const sheet = { x: 12, y: 8, s: 48 };
  const out = { x: 86, y: 8, s: 48 };
  const lines = d.lines.map(([x1, y1, x2, y2, kind]) => {
    const colour = kind === V ? '#2f4d74' : '#b4412a';
    return `<line x1="${sheet.x + x1 * sheet.s}" y1="${sheet.y + y1 * sheet.s}" x2="${sheet.x + x2 * sheet.s}" y2="${sheet.y + y2 * sheet.s}" stroke="${colour}" stroke-width="1.6" ${dash[kind]}/>`;
  }).join('');
  const points = d.result.map(([x, y]) => `${out.x + x * out.s},${out.y + y * out.s}`).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 146 64" preserveAspectRatio="xMidYMid meet">
    <rect x="${sheet.x}" y="${sheet.y}" width="${sheet.s}" height="${sheet.s}" fill="${folded ? '#efe2c2' : '#ffffff'}" stroke="#2a2520" stroke-width="1.5"/>
    ${lines}
    <path d="M66 32 C72 22 78 22 82 30" fill="none" stroke="#2a2520" stroke-width="1.5"/>
    <path d="M78 28 L82 31 L84 26" fill="none" stroke="#2a2520" stroke-width="1.5"/>
    <polygon points="${points}" fill="${folded ? '#c9ae7c' : '#f2e9d4'}" stroke="#2a2520" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;
}
