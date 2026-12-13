// The map of the Archive: eleven floors of shelves with branching aisles between them and the
// Archivist's Candle at the top. A run climbs one room per floor, always to a room the last one
// connects to, and ends when the Candle goes out or the crane does.

export const FLOORS = 11;
export const COLUMNS = 6;
export const BOSS_ROW = FLOORS;

export const ROOM_FIGHT = 'fight';
export const ROOM_ELITE = 'elite';
export const ROOM_REST = 'rest';
export const ROOM_SHOP = 'shop';
export const ROOM_EVENT = 'event';
export const ROOM_TREASURE = 'treasure';
export const ROOM_BOSS = 'boss';

export const ROOM_NAMES = {
  fight: 'Pests',
  elite: 'Elite',
  rest: 'Reading Nook',
  shop: 'Bindery',
  event: 'Unknown',
  treasure: 'Treasure Shelf',
  boss: 'The Candle',
};

const TREASURE_ROW = 6;
const PATHS = 4;

/** The kind of room for one map position, by floor. */
function roomFor(row, rng) {
  if (row <= 1) return ROOM_FIGHT;
  if (row === TREASURE_ROW) return ROOM_TREASURE;
  if (row === FLOORS - 1) return ROOM_REST;
  return rng.weighted({
    fight: 46,
    event: 20,
    elite: row >= 4 ? 13 : 0,
    rest: row >= 4 && row !== FLOORS - 2 ? 10 : 0,
    shop: row >= 3 ? 11 : 0,
  });
}

/**
 * Builds the map: PATHS walks from the bottom floor upward, each stepping at most one column left
 * or right, merged where they meet; every room on the top floor leads to the boss.
 */
export function generateMap(rng) {
  const nodes = {};
  const key = (row, col) => `r${row}c${col}`;
  const ensure = (row, col) => {
    const id = key(row, col);
    if (!nodes[id]) nodes[id] = { id, row, col, type: null, next: [], jitter: rng.next() * 0.5 - 0.25 };
    return nodes[id];
  };
  const starts = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, PATHS).sort((a, b) => a - b);
  for (const start of starts) {
    let col = start;
    let node = ensure(0, col);
    for (let row = 1; row < FLOORS; row += 1) {
      const options = [col - 1, col, col + 1].filter((c) => c >= 0 && c < COLUMNS);
      col = rng.pick(options);
      const nextNode = ensure(row, col);
      if (!node.next.includes(nextNode.id)) node.next.push(nextNode.id);
      node = nextNode;
    }
  }
  const boss = { id: 'boss', row: BOSS_ROW, col: (COLUMNS - 1) / 2, type: ROOM_BOSS, next: [], jitter: 0 };
  nodes.boss = boss;
  for (const node of Object.values(nodes)) {
    if (node.row === FLOORS - 1) node.next.push('boss');
  }
  for (const node of Object.values(nodes)) {
    if (!node.type) node.type = roomFor(node.row, rng);
  }
  return { nodes, starts: starts.map((col) => key(0, col)) };
}

/** The rooms the crane can walk into next. */
export function reachableRooms(map, position) {
  if (!position) return map.starts.slice();
  return map.nodes[position].next.slice();
}

export function roomsOnRow(map, row) {
  return Object.values(map.nodes).filter((node) => node.row === row).sort((a, b) => a.col - b.col);
}
