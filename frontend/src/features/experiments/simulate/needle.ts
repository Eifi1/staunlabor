/**
 * Buffon's needle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/needle.py` — the seeded generator
 * (Mulberry32), the needles' centres and directions, their crossings, the
 * estimate of π, the chance of a crossing and the estimate's spread — held to
 * it by `simulate.test.ts`.
 *
 * Why here: a drop of a thousand needles, or the needle's length on its
 * slider, must answer at once, for up to a hundred thousand needles. The
 * generator works on 32-bit integers (`Math.imul`, `>>>`), and the direction
 * from a point kept inside the unit circle takes only products, a sum and a
 * square root, which IEEE rounds alike everywhere: a seed lays the same needles
 * here as in the engine, bit for bit. There is no route; a change is made in
 * Python first.
 */

/** The shortest and longest needle the page offers, in line spacings. */
export const SHORTEST = 0.2;
export const LONGEST = 3.0;
/** The most needles on the floor at once. */
export const MOST_NEEDLES = 100_000;
/** The floor the centres fall on, in line spacings. */
export const FLOOR_WIDTH = 9;
export const FLOOR_STRIPS = 6;

/** The engine's `Needle`: its centre and the unit vector it points along. */
export interface Needle {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** The engine's `Drop`. */
export interface NeedleDrop {
  needles: Needle[];
  crossings: number[];
  hits: number;
  total: number;
}

/** The engine's `Figures`. */
export interface NeedleFigures {
  share: number;
  mean: number;
  variance: number;
  spread_one: number;
}

/** Mulberry32 from `seed`: the next draw in [0, 1) at each call. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The first `count` draws from `seed`. */
export function uniforms(seed: number, count: number): number[] {
  const next = draws(seed);
  return Array.from({ length: count }, () => next());
}

/** `count` needles from `seed`: a centre, then a point drawn in the square
 *  until it lies inside the unit circle, which gives the direction. */
export function needles(count: number, seed: number): Needle[] {
  const next = draws(seed);
  const out: Needle[] = [];
  for (let i = 0; i < count; i++) {
    const x = next() * FLOOR_WIDTH;
    const y = next() * FLOOR_STRIPS;
    let a: number;
    let b: number;
    let s: number;
    do {
      a = 2 * next() - 1;
      b = 2 * next() - 1;
      s = a * a + b * b;
    } while (!(0 < s && s < 1));
    const r = Math.sqrt(s);
    out.push({ x, y, dx: a / r, dy: b / r });
  }
  return out;
}

/** The lines a needle `ratio` spacings long crosses. */
export function crossings(needle: Needle, ratio: number): number {
  const half = 0.5 * ratio * Math.abs(needle.dy);
  return Math.floor(needle.y + half) - Math.ceil(needle.y - half) + 1;
}

/** `count` needles `ratio` spacings long from `seed`. */
export function drop(ratio: number, count: number, seed: number): NeedleDrop {
  const laid = needles(count, seed);
  const counts = laid.map((n) => crossings(n, ratio));
  let hits = 0;
  let total = 0;
  for (const c of counts) {
    if (c > 0) hits += 1;
    total += c;
  }
  return { needles: laid, crossings: counts, hits, total };
}

/** π as the needles say it: `2λN/C`. */
export function estimate(ratio: number, count: number, crossed: number): number {
  return (2 * ratio * count) / crossed;
}

/** The chance a needle crosses at least one line (Buffon's, short and long). */
export function share(ratio: number): number {
  if (ratio <= 1) return (2 * ratio) / Math.PI;
  return (2 * ratio) / Math.PI - (2 / Math.PI) * (Math.sqrt(ratio * ratio - 1) + Math.asin(1 / ratio)) + 1;
}

/** A needle's crossings on average, `2λ/π`. */
export function mean(ratio: number): number {
  return (2 * ratio) / Math.PI;
}

/** The variance of one needle's crossings, band by band over the angle. */
export function variance(ratio: number): number {
  const bands = Math.floor(ratio);
  const edges = Array.from({ length: bands + 2 }, (_, k) => Math.asin(Math.min(1.0, k / ratio)));
  let square = 0.0;
  for (let m = 0; m <= bands; m++) {
    const lo = edges[m];
    const hi = edges[m + 1];
    square += (2 * m + 1) * ratio * (Math.cos(lo) - Math.cos(hi)) - m * (m + 1) * (hi - lo);
  }
  square *= 2 / Math.PI;
  return square - mean(ratio) ** 2;
}

export function figures(ratio: number): NeedleFigures {
  const m = mean(ratio);
  const v = variance(ratio);
  return { share: share(ratio), mean: m, variance: v, spread_one: (Math.PI * Math.sqrt(v)) / m };
}

/** How far `count` needles' estimate lies from π, one standard deviation. */
export function spread(ratio: number, count: number): number {
  return figures(ratio).spread_one / Math.sqrt(count);
}
