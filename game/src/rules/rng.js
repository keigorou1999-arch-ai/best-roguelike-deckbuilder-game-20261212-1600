// Seeded random numbers (mulberry32), so a run, a screenshot scene and a test replay the same way
// from the same seed. Every random choice in the rules goes through a Rng, never Math.random.

export class Rng {
  constructor(seed) {
    this.state = (seed >>> 0) || 1;
  }

  /** A float in [0, 1). */
  next() {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** An integer in [lo, hi], both ends included. */
  int(lo, hi) {
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  /** Picks a key of `weights` ({key: weight}) in proportion to its weight. */
  weighted(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    let roll = this.next() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [key, w] of entries) {
      roll -= w;
      if (roll < 0) return key;
    }
    return entries[entries.length - 1][0];
  }

  /** Shuffles `list` in place (Fisher-Yates) and returns it. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}

/** A seed from the page's ?seed= or the clock. */
export function seedFromQuery(search) {
  const value = Number(new URLSearchParams(search).get('seed'));
  return Number.isInteger(value) && value > 0 ? value : (Date.now() % 900000) + 100000;
}
