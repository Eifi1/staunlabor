/**
 * How many in the jar, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/crowd_guess.py` — Kao et al.'s crowd
 * for a jar, the seeded guesses (Mulberry32 and Marsaglia's polar method),
 * their middles, the median's scatter and the chance it lands within a share,
 * Galton's figures — held to it by `simulate.test.ts`.
 *
 * Why here: a press asks a thousand people at once, the chart takes the median
 * of every first `n` of them, and the trick draws a thousand crowds of a
 * hundred. The generator works on 32-bit integers (`Math.imul`, `>>>`), so a
 * seed gives the same draws here as in the engine, bit for bit; a guess is a
 * whole number, so a logarithm's last bit rounding the other way changes none.
 * There is no route; a change is made in Python first. Not ported: the
 * exhibit's jar and seed, which come with the defaults the page fetches; the
 * bounds the engine refuses beyond (the page offers four jars and asks at
 * most `MOST_GUESSES`); and Galton's figures the page's words carry.
 */

/** The jars the page offers, their counts. */
export const JARS = [54, 139, 659, 5897] as const;
/** The most people one crowd asks. */
export const MOST_GUESSES = 10_000;
/** Kao et al.'s fit: μ = 0.87·ln J + 0.68, σ = 0.16·ln J − 0.30. */
export const MU_SLOPE = 0.87;
export const MU_OFFSET = 0.68;
export const SIGMA_SLOPE = 0.16;
export const SIGMA_OFFSET = -0.3;
/** Galton's ox as published: the middlemost guess and the ox, pounds. */
export const GALTON_MEDIAN_LB = 1207;
export const GALTON_OX_LB = 1198;

/** ln √(2π), Marsaglia's 0.91893853320467274178 as a double holds it. */
const LN_ROOT_TWO_PI = 0.9189385332046728;
const PHI_REACH = 8;

/** The engine's `Crowd`. */
export interface Crowd {
  mu: number;
  sigma: number;
  lean: number;
  median: number;
  mean: number;
}

/** The engine's `Middles`. */
export interface Middles {
  median: number;
  mean: number;
  geometric: number;
}

/** Kao et al.'s crowd for a jar of `count`. */
export function crowd(count: number): Crowd {
  const lnJ = Math.log(count);
  const mu = MU_SLOPE * lnJ + MU_OFFSET;
  const sigma = SIGMA_SLOPE * lnJ + SIGMA_OFFSET;
  return { mu, sigma, lean: mu - lnJ, median: Math.exp(mu), mean: Math.exp(mu + (sigma * sigma) / 2) };
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normals from `seed` by Marsaglia's polar method, both of a pair in turn. */
function normals(seed: number): () => number {
  const draw = draws(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const z = spare;
      spare = null;
      return z;
    }
    for (;;) {
      const u = 2 * draw() - 1;
      const v = 2 * draw() - 1;
      const s = u * u + v * v;
      if (s > 0 && s < 1) {
        const f = Math.sqrt((-2 * Math.log(s)) / s);
        spare = v * f;
        return u * f;
      }
    }
  };
}

/** The next `n` guesses: e^(μ + σ·z) to the nearest whole number, halves up, at least one. */
function nextGuesses(c: Crowd, n: number, normal: () => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(Math.max(1, Math.floor(Math.exp(c.mu + c.sigma * normal()) + 0.5)));
  return out;
}

/** The first `n` people's guesses at a jar of `count`, from `seed`. */
export function guesses(count: number, n: number, seed: number): number[] {
  return nextGuesses(crowd(count), n, normals(seed));
}

/** The median (of an even number, the mean of the middle two), the mean and the geometric mean. */
export function middles(values: readonly number[]): Middles {
  const ordered = [...values].sort((a, b) => a - b);
  const half = Math.floor(ordered.length / 2);
  const median = ordered.length % 2 ? ordered[half] : (ordered[half - 1] + ordered[half]) / 2;
  let logs = 0;
  let total = 0;
  for (const v of values) {
    logs += Math.log(v);
    total += v;
  }
  return { median, mean: total / values.length, geometric: Math.exp(logs / values.length) };
}

/** How far `estimate` is off, as a share of `truth`: positive too high. */
export function error(estimate: number, truth: number): number {
  return (estimate - truth) / truth;
}

/** How many of `values` lie further from `truth` than `estimate`. */
export function beaten(values: readonly number[], estimate: number, truth: number): number {
  const off = Math.abs(estimate - truth);
  let count = 0;
  for (const v of values) if (Math.abs(v - truth) > off) count += 1;
  return count;
}

/** How far the median of `n` guesses scatters in the logarithm about μ, for many guesses: σ·√(π/(2n)). */
export function scatter(count: number, n: number): number {
  return crowd(count).sigma * Math.sqrt(Math.PI / (2 * n));
}

/** Where the median of `n` guesses lands about two times in three, as errors: e^(b ∓ s) − 1. */
export function band(count: number, n: number): [number, number] {
  const lean = crowd(count).lean;
  const s = scatter(count, n);
  return [Math.exp(lean - s) - 1, Math.exp(lean + s) - 1];
}

/** Φ(x) by Marsaglia's series, summed until a term no longer changes the sum. */
export function normalCdf(x: number): number {
  if (x <= -PHI_REACH) return 0;
  if (x >= PHI_REACH) return 1;
  const q = x * x;
  let term = x;
  let total = x;
  let previous = 0;
  let i = 1;
  while (total !== previous) {
    previous = total;
    i += 2;
    term *= q / i;
    total = previous + term;
  }
  return 0.5 + total * Math.exp(-0.5 * q - LN_ROOT_TWO_PI);
}

/** The chance that the median of `n` guesses lands within `share` of the count, for many guesses. */
export function within(count: number, n: number, share: number): number {
  const lean = crowd(count).lean;
  const s = scatter(count, n);
  return normalCdf((Math.log(1 + share) - lean) / s) - normalCdf((Math.log(1 - share) - lean) / s);
}

/** The medians of `number` crowds of `size` people each, one stretch of the stream from `seed` after the other. */
export function crowds(count: number, size: number, number: number, seed: number): number[] {
  const c = crowd(count);
  const normal = normals(seed);
  const out: number[] = [];
  for (let k = 0; k < number; k++) out.push(middles(nextGuesses(c, size, normal)).median);
  return out;
}
