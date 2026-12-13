// Every picture in FOLDWORK, drawn as inline SVG from flat paper shapes and ink lines: the crane, the
// pests, the intent and status icons, the room marks on the map, the keepsakes and the shelves behind
// a fight. No image files: each function returns an SVG string.

const INK = '#2a2520';
const PAPER = '#f7f1e3';
const KRAFT = '#d8c197';
const VERMILION = '#b4412a';
const INDIGO = '#2f4d74';
const MOSS = '#5f7536';
const OCHRE = '#b5852a';

const svg = (w, h, inner, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra}>${inner}</svg>`;
const ink = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;

// ---- the crane ----
export function craneArt(scale = 1) {
  const w = 250 * scale;
  const h = 200 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 200" width="${w}" height="${h}">
    <ellipse cx="128" cy="184" rx="78" ry="9" fill="${INK}" opacity="0.18"/>
    <polygon points="98,112 138,18 156,108" fill="#e4d9bf" ${ink}/>
    <polygon points="138,18 128,104 156,108" fill="#cbbb96" ${ink}/>
    <polygon points="62,126 26,64 92,128" fill="#e9dfc7" ${ink}/>
    <polygon points="72,128 122,98 178,126 124,150" fill="${PAPER}" ${ink}/>
    <polygon points="122,98 124,150 72,128" fill="#e6dbc1" ${ink}/>
    <polygon points="170,124 214,52 180,118" fill="${PAPER}" ${ink}/>
    <polygon points="214,52 234,60 211,63" fill="${VERMILION}" ${ink}/>
    <polygon points="104,120 62,40 146,116" fill="${PAPER}" ${ink}/>
    <polygon points="62,40 112,110 146,116" fill="#ece3cd" ${ink}/>
    <line x1="124" y1="150" x2="122" y2="176" ${ink}/>
    <line x1="134" y1="146" x2="140" y2="176" ${ink}/>
  </svg>`;
}

// ---- the pests ----
const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAPER}" ${ink}/><circle cx="${x + 1}" cy="${y}" r="${r * 0.45}" fill="${INK}"/>`;

const ENEMY_ART = {
  silverfish() {
    let segments = '';
    for (let i = 0; i < 8; i += 1) {
      const x = 46 + i * 15;
      const ry = 9 + i * 2.6;
      segments += `<ellipse cx="${x}" cy="96" rx="11" ry="${ry}" fill="${i % 2 ? '#a9b2b6' : '#bcc4c7'}" ${ink}/>`;
    }
    let legs = '';
    for (let i = 0; i < 6; i += 1) legs += `<path d="M${80 + i * 13} 112 l-8 18" ${ink} fill="none"/>`;
    return svg(200, 150, `
      <ellipse cx="104" cy="138" rx="80" ry="7" fill="${INK}" opacity="0.16"/>
      ${legs}
      <path d="M40 94 C14 84 8 70 2 60 M40 98 C14 100 6 104 0 112 M42 96 C20 96 10 92 4 88" ${ink} fill="none"/>
      ${segments}
      <ellipse cx="164" cy="94" rx="18" ry="22" fill="#c9d0d2" ${ink}/>
      <path d="M176 78 C188 52 196 44 200 30 M178 84 C194 74 198 70 200 62" ${ink} fill="none"/>
      ${eye(168, 88, 5)}`);
  },
  bookworm() {
    return svg(200, 160, `
      <ellipse cx="100" cy="150" rx="82" ry="7" fill="${INK}" opacity="0.16"/>
      <rect x="22" y="96" width="156" height="48" fill="#8c3b2a" ${ink}/>
      <rect x="28" y="92" width="144" height="10" fill="${PAPER}" ${ink}/>
      <path d="M34 120 h132 M34 128 h132" stroke="#c9a35a" stroke-width="2"/>
      <ellipse cx="96" cy="96" rx="20" ry="6" fill="${INK}"/>
      <circle cx="94" cy="88" r="15" fill="#eadcae" ${ink}/>
      <circle cx="102" cy="68" r="15" fill="#efe2b8" ${ink}/>
      <circle cx="116" cy="50" r="14" fill="#eadcae" ${ink}/>
      <circle cx="134" cy="40" r="15" fill="#f1e5bd" ${ink}/>
      <path d="M146 46 l10 6 M146 36 l10 -4" ${ink}/>
      ${eye(131, 34, 4)}${eye(141, 38, 3.4)}`);
  },
  mildew() {
    const blobs = [[70, 92, 30], [104, 80, 34], [138, 96, 28], [96, 112, 30], [126, 116, 24], [62, 118, 20]];
    return svg(200, 160, `
      <ellipse cx="100" cy="148" rx="74" ry="7" fill="${INK}" opacity="0.16"/>
      ${blobs.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#8f9a5c' : '#a4ad70'}" ${ink}/>`).join('')}
      ${[[60, 84], [118, 70], [146, 104], [84, 124], [112, 98], [134, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#5d6a33"/>`).join('')}
      <path d="M86 92 q8 -6 16 0 M112 92 q8 -6 16 0" ${ink} fill="none" stroke-width="3"/>
      <path d="M96 110 q12 7 24 0" ${ink} fill="none"/>`);
  },
  draught() {
    return svg(200, 160, `
      <path d="M30 70 C60 30 150 30 160 70 C168 104 120 116 98 98 C82 84 96 62 116 70" fill="none" stroke="#5c7690" stroke-width="7" stroke-linecap="round"/>
      <path d="M20 112 C70 132 140 128 182 100" fill="none" stroke="#7d93a8" stroke-width="5" stroke-linecap="round"/>
      <path d="M50 136 C90 148 130 146 160 132" fill="none" stroke="#9fb1c1" stroke-width="4" stroke-linecap="round"/>
      <rect x="150" y="24" width="20" height="14" fill="${PAPER}" ${ink} transform="rotate(24 160 31)"/>
      <rect x="20" y="40" width="16" height="12" fill="${KRAFT}" ${ink} transform="rotate(-30 28 46)"/>
      <rect x="170" y="120" width="14" height="10" fill="${PAPER}" ${ink} transform="rotate(50 177 125)"/>
      ${eye(110, 80, 5)}${eye(128, 82, 4)}`);
  },
  wasp() {
    return svg(200, 160, `
      <ellipse cx="100" cy="150" rx="70" ry="6" fill="${INK}" opacity="0.16"/>
      <ellipse cx="86" cy="50" rx="34" ry="18" fill="${PAPER}" opacity="0.85" ${ink} transform="rotate(-24 86 50)"/>
      <ellipse cx="118" cy="46" rx="30" ry="15" fill="${PAPER}" opacity="0.85" ${ink} transform="rotate(18 118 46)"/>
      <path d="M78 104 l-14 30 M98 108 l-4 32 M116 104 l12 30" ${ink} fill="none"/>
      <ellipse cx="62" cy="96" rx="36" ry="24" fill="${OCHRE}" ${ink}/>
      <path d="M44 76 q-6 20 0 40 M62 72 q-6 24 0 48 M80 76 q-5 20 0 40" stroke="${INK}" stroke-width="7" fill="none"/>
      <polygon points="26,96 8,100 26,104" fill="${INK}"/>
      <ellipse cx="110" cy="90" rx="20" ry="17" fill="#c99a3c" ${ink}/>
      <circle cx="142" cy="84" r="16" fill="${OCHRE}" ${ink}/>
      <path d="M150 70 q8 -18 20 -22 M140 68 q2 -18 10 -26" ${ink} fill="none"/>
      ${eye(148, 82, 5)}`);
  },
  needle() {
    return svg(220, 180, `
      <ellipse cx="110" cy="170" rx="84" ry="7" fill="${INK}" opacity="0.16"/>
      <path d="M36 150 C10 120 40 70 70 96 C100 122 60 160 110 150 C160 140 150 90 186 70" fill="none" stroke="${VERMILION}" stroke-width="5" stroke-linecap="round"/>
      <polygon points="40,160 186,24 198,36 54,170" fill="#aab3b8" ${ink}/>
      <polygon points="186,24 206,6 198,36" fill="#c9d0d3" ${ink}/>
      <polygon points="46,158 190,28" stroke="${PAPER}" stroke-width="3" opacity="0.8"/>
      <ellipse cx="176" cy="44" rx="9" ry="4" fill="${PAPER}" ${ink} transform="rotate(-43 176 44)"/>
      ${eye(120, 98, 6)}${eye(136, 84, 6)}
      <path d="M114 118 l26 -22" ${ink}/>`);
  },
  inkwell() {
    return svg(220, 190, `
      <ellipse cx="110" cy="180" rx="90" ry="8" fill="${INK}" opacity="0.18"/>
      <path d="M40 176 C30 120 50 92 80 84 L80 58 L140 58 L140 84 C170 92 190 120 180 176 Z" fill="${INDIGO}" ${ink}/>
      <path d="M52 168 C46 128 60 104 84 96" fill="none" stroke="${PAPER}" stroke-width="4" opacity="0.5"/>
      <rect x="74" y="38" width="72" height="22" fill="#8a5a33" ${ink}/>
      <path d="M150 60 C164 70 170 90 166 112 M168 112 a5 7 0 1 0 0.1 0" fill="none" stroke="#1f3350" stroke-width="5"/>
      <path d="M62 176 v8 M156 176 v10" stroke="#1f3350" stroke-width="5" stroke-linecap="round"/>
      ${eye(92, 122, 9)}${eye(128, 122, 9)}
      <path d="M90 150 q20 -12 40 0" ${ink} stroke="${PAPER}" fill="none" stroke-width="3"/>`);
  },
  candle() {
    return svg(240, 280, `
      <circle cx="120" cy="62" r="54" fill="${OCHRE}" opacity="0.18"/>
      <ellipse cx="120" cy="266" rx="96" ry="10" fill="${INK}" opacity="0.18"/>
      <ellipse cx="120" cy="250" rx="86" ry="16" fill="#a8792a" ${ink}/>
      <path d="M60 246 L64 108 C90 98 150 98 176 108 L180 246 Z" fill="#f1e4c2" ${ink}/>
      <path d="M64 110 C70 130 76 140 74 162 C72 176 84 176 84 160 C84 140 92 128 100 118 C104 140 112 150 112 136 C112 124 124 116 138 116 C140 132 148 144 152 128 C156 114 166 110 176 110" fill="#fbf2d8" ${ink}/>
      <path d="M120 100 L120 84" ${ink} stroke-width="3"/>
      <path d="M120 86 C96 66 104 36 120 8 C136 36 144 66 120 86 Z" fill="${VERMILION}" ${ink}/>
      <path d="M120 80 C110 68 112 50 120 34 C128 50 130 68 120 80 Z" fill="#e6b347"/>
      <path d="M90 176 l22 8 M150 176 l-22 8" ${ink} stroke-width="4"/>
      ${eye(102, 192, 7)}${eye(138, 192, 7)}
      <path d="M100 222 q20 -14 40 0" ${ink} fill="none" stroke-width="3"/>`);
  },
};

export function enemyArt(id) {
  return (ENEMY_ART[id] || ENEMY_ART.silverfish)();
}

// ---- small icons (24 by 24) ----
const icon = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;

const ICONS = {
  attack: '<path d="M4 20 L16 8 M14 4 L20 10 M17 3 L21 7 L18 10 L14 6 Z" /><path d="M7 14 L10 17" />',
  block: '<path d="M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z" fill="currentColor" fill-opacity="0.18"/>',
  buff: '<path d="M5 14 L12 7 L19 14 M5 20 L12 13 L19 20" />',
  debuff: '<path d="M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z" fill="currentColor" fill-opacity="0.18"/>',
  charge: '<path d="M7 3 H17 M7 21 H17 M8 3 C8 9 16 9 16 12 C16 15 8 15 8 21 M16 3 C16 9 8 9 8 12 C8 15 16 15 16 21" />',
  torn: '<path d="M5 3 H13 L11 8 L15 11 L12 15 L14 21 H5 Z" fill="currentColor" fill-opacity="0.2"/><path d="M16 3 H19 V21 H17 L19 15 L16 11 L18 8 Z"/>',
  damp: '<path d="M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z" fill="currentColor" fill-opacity="0.25"/>',
  burn: '<path d="M12 21 C7 21 5 17 6 13 C7 10 10 9 10 5 C14 7 17 11 17 15 C17 19 15 21 12 21 Z" fill="currentColor" fill-opacity="0.25"/>',
  str: '<path d="M6 18 L12 6 L18 18 M9 13 H15" />',
  hp: '<path d="M12 21 L3 11 L7 4 L12 8 L17 4 L21 11 Z" fill="#b4412a" fill-opacity="0.9" stroke="#2a2520"/><path d="M12 8 L12 21" stroke="#2a2520"/>',
  gold: '<circle cx="12" cy="12" r="9" fill="#b5852a" stroke="#2a2520"/><rect x="9.5" y="9.5" width="5" height="5" fill="#f7f1e3" stroke="#2a2520"/>',
  deck: '<rect x="4" y="6" width="12" height="15" fill="#f7f1e3" stroke="#2a2520"/><path d="M8 3 H20 V18" stroke="#2a2520"/>',
  flip: '<path d="M4 12 A8 8 0 0 1 18 7 M18 3 V7 H14 M20 12 A8 8 0 0 1 6 17 M6 21 V17 H10" />',
  // rooms
  fight: '<ellipse cx="11" cy="14" rx="7" ry="4.5" /><path d="M17 12 L21 7 M17 15 L22 14 M4 14 L1 12 M4 15 L1 18 M8 18 L7 21 M12 18 L12 21" />',
  elite: '<path d="M4 20 L19 5 L21 7 L6 22 Z" /><path d="M17 8 C21 2 23 6 20 9 M3 6 C7 2 11 6 8 10 C5 14 2 10 6 8" />',
  rest: '<path d="M2 6 C6 4 10 5 12 7 C14 5 18 4 22 6 V19 C18 17 14 18 12 20 C10 18 6 17 2 19 Z M12 7 V20" />',
  shop: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16 L18 3 M16 16 L6 3" />',
  event: '<path d="M8 8 C8 4 16 4 16 8 C16 11 12 11 12 15" stroke-width="2.4"/><circle cx="12" cy="20" r="1.3" fill="currentColor"/>',
  treasure: '<rect x="3" y="9" width="18" height="11" /><path d="M3 9 L6 4 H18 L21 9 M12 9 V20 M10 13 H14" />',
  boss: '<path d="M12 22 V14 M8 22 H16 M12 14 C7 12 8 6 12 2 C16 6 17 12 12 14 Z" fill="currentColor" fill-opacity="0.25"/>',
  // keepsakes
  bonefolder: '<path d="M5 19 L17 5 C19 3 22 6 20 8 L8 21 Z" fill="#efe6cf"/>',
  washi: '<circle cx="11" cy="11" r="8" fill="#e7b3a0"/><circle cx="11" cy="11" r="3"/><path d="M17 16 L22 21 L18 22 Z" fill="#e7b3a0"/>',
  clip: '<path d="M9 7 V16 A3 3 0 0 0 15 16 V5 A2 2 0 0 0 11 5 V15" />',
  seal: '<circle cx="12" cy="12" r="8" fill="#b4412a" fill-opacity="0.8"/><path d="M9 12 L11 14 L15 10" stroke="#f7f1e3"/>',
  thimble: '<path d="M7 20 V10 A5 5 0 0 1 17 10 V20 Z" fill="#c9d0d3"/><path d="M7 16 H17 M10 10 h.1 M14 10 h.1 M12 13 h.1" />',
  lens: '<circle cx="10" cy="10" r="6" fill="#d6e2ea"/><path d="M14.5 14.5 L21 21" stroke-width="3"/>',
  pin: '<path d="M8 3 H16 L14 9 L17 13 H7 L10 9 Z" fill="#b4412a" fill-opacity="0.8"/><path d="M12 13 V22" />',
};

export function iconSvg(name) {
  return icon(ICONS[name] || ICONS.event);
}

/** The intent icon for an enemy's next move. */
export function intentIcon(kind) {
  if (kind === 'attack-debuff') return iconSvg('attack');
  if (kind === 'block-debuff') return iconSvg('block');
  return iconSvg(kind);
}

/** The Block badge on an HP bar: a folded shield. */
export function shieldBadge() {
  return `<svg viewBox="0 0 28 30" width="28" height="30"><path d="M14 1 L26 5 V14 C26 22 20 27 14 29 C8 27 2 22 2 14 V5 Z" fill="${INDIGO}" stroke="${INK}" stroke-width="2"/></svg>`;
}

/** The shelves behind a fight: three boards of book spines in faded colours, the same for a seed. */
export function shelvesBackdrop(seed, width = 1280, height = 500) {
  let state = seed >>> 0 || 7;
  const rand = () => ((state = (state * 1103515245 + 12345) >>> 0) / 4294967296);
  const colours = ['#8c3b2a', '#2f4d74', '#5f7536', '#b5852a', '#6b4f3a', '#7a6a8c', '#a65e3c', '#3e5c58'];
  let books = '';
  const boards = [150, 300, 450];
  for (const y of boards) {
    let x = 10;
    while (x < width - 10) {
      const w = 14 + Math.floor(rand() * 18);
      const h = 70 + Math.floor(rand() * 50);
      if (rand() < 0.08) { x += 30; continue; }
      const lean = rand() < 0.06 ? -8 : 0;
      books += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${colours[Math.floor(rand() * colours.length)]}" transform="rotate(${lean} ${x} ${y})"/>`;
      if (rand() < 0.5) books += `<rect x="${x + 3}" y="${y - h + 12}" width="${w - 6}" height="4" fill="#efe2c4" opacity="0.6"/>`;
      x += w + 1;
    }
    books += `<rect x="0" y="${y}" width="${width}" height="12" fill="#6b4f3a"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="none">
    <rect width="${width}" height="${height}" fill="#e3d7bb"/>
    <g opacity="0.24">${books}</g>
  </svg>`;
}
