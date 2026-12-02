/**
 * Decay with dice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/decay.py` — the chance and the rate,
 * the mean count and its spread stepped throw by throw, the decay curve, the
 * throws until the box is empty, the seeded generator (Mulberry32) and a run
 * of the box — held to it by `simulate.test.ts`.
 *
 * Why here: the page throws the dice one throw after the other in its frame
 * loop, and a new box, die or seed must give its run at once. The generator
 * works on 32-bit integers (`Math.imul`, `>>>`), so a seed gives the same
 * dice here as in the engine, bit for bit. There is no route; a change is
 * made in Python first.
 */

/** The exhibit's box, and its first run's seed. */
export const EXHIBIT_DICE = 100;
export const EXHIBIT_SIDES = 6;
export const EXHIBIT_MARKED = 1;
export const EXHIBIT_SEED = 1907;
/** The dice the page offers, by their faces. */
export const DICE = [4, 6, 8, 10, 12, 20] as const;
/** The most dice in the box, and the most throws of one run. */
export const MOST_DICE = 1000;
export const MOST_THROWS = 1000;

/** The engine's `Run`. */
export interface Run {
  counts: number[];
  faces: number[][];
  lifetimes: number[];
}

/** The engine's `Curve`. */
export interface Curve {
  mean: number[];
  spread: number[];
}

/** The engine's `Figures`. */
export interface DecayFigures {
  p: number;
  rate: number;
  half_life: number;
  continuous_half_life: number;
  mean_life: number;
  empty_after: number;
}

/** The chance a die of `sides` faces shows one of the `marked` taken out. */
export function chance(sides: number, marked: number): number {
  return marked / sides;
}

/** The decay constant per throw, λ = ln(1/(1 − p)). */
export function rate(p: number): number {
  return -Math.log1p(-p);
}

/** The decay law between the throws: N₀·e^(−λt). */
export function expected(dice: number, p: number, throws: number): number {
  return dice * Math.exp(-rate(p) * throws);
}

/** What dN/dt = −p·N would leave, taking the chance per throw for the rate: N₀·e^(−p·t). */
export function continuous(dice: number, p: number, throws: number): number {
  return dice * Math.exp(-p * throws);
}

/** The mean count and its spread before the first throw and after each of `throws`. */
export function curve(dice: number, p: number, throws: number): Curve {
  const q = 1 - p;
  const mean = [dice];
  const variance = [0.0];
  for (let k = 0; k < throws; k++) {
    variance.push(q * q * variance[k] + p * q * mean[k]);
    mean.push(q * mean[k]);
  }
  return { mean, spread: variance.map((v) => Math.sqrt(v)) };
}

/** The throws until the last die is out, on average: Σₖ (1 − (1 − qᵏ)^N₀). */
export function emptyAfter(dice: number, p: number): number {
  const q = 1 - p;
  let total = 1.0;
  for (let k = 1; k < 100 * MOST_THROWS; k++) {
    const term = -Math.expm1(dice * Math.log1p(-(q ** k)));
    total += term;
    if (term < 1e-16 * total) return total;
  }
  throw new Error("the box does not empty");
}

export function figures(dice: number, sides: number, marked: number): DecayFigures {
  const p = chance(sides, marked);
  const lam = rate(p);
  return {
    p,
    rate: lam,
    half_life: Math.log(2) / lam,
    continuous_half_life: Math.log(2) / p,
    mean_life: 1 / p,
    empty_after: emptyAfter(dice, p),
  };
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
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

/** A run of the box from `seed`, throw after throw until it is empty. */
export function throwDice(dice: number, sides: number, marked: number, seed: number): Run {
  const next = draws(seed);
  const outFrom = sides - marked;
  const faces: number[][] = Array.from({ length: dice }, () => []);
  const lifetimes = Array.from({ length: dice }, () => 0);
  let inside = Array.from({ length: dice }, (_, i) => i);
  const counts = [dice];
  for (let k = 1; k <= MOST_THROWS; k++) {
    if (inside.length === 0) break;
    const staying: number[] = [];
    for (const i of inside) {
      const face = Math.floor(next() * sides) + 1;
      faces[i].push(face);
      if (face > outFrom) lifetimes[i] = k;
      else staying.push(i);
    }
    inside = staying;
    counts.push(inside.length);
  }
  return { counts, faces, lifetimes };
}
