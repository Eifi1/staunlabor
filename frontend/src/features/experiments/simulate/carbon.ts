/**
 * How old the man from the ice is, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/radiocarbon.py` — the carbon-14 left in a
 * sample, a run of counts from a seed, the age they stand for with its error, and the
 * calendar years that fit it on a piece of the IntCal20 curve (`carbon-curve.ts`) —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the counts come in as the reader watches, and a slider starts a new
 * measurement at once. Not ported: the page's start and what the ETH found for Ötzi,
 * which the page takes from the defaults. A change to the model is made in Python first.
 */

import { CURVE_AGES, CURVE_FROM, CURVE_STEP } from "./carbon-curve";

export const LIBBY_MEAN_LIFE = 8033.0;
export const HALF_LIFE = 5700.0;
export const MODERN_PER_MIN = 0.226 * 60;
export const YEAR_MIN = 365.25 * 24 * 60;
export const PRESENT = 1950;
export const STEPS = 240;
export const SIGMAS = 2.0;
export const MODERN_AGE = 200.0;
export const CURVE_ERROR = 16.0;
export const CERTAIN = 0.954;

const INVERSION_MEAN = 30.0;
const STEP = 0x6d2b79f5;

export type MethodName = "decays" | "atoms";

/** The engine's `Method`: a way to count. */
export interface Method {
  fresh_per_min: number;
  blank_per_min: number;
  step_min: number;
  by_mass: boolean;
  floor: number;
}

const FRESH_ATOMS = 3e5 / 1.3407 / 48;
export const METHODS: Readonly<Record<MethodName, Method>> = {
  decays: { fresh_per_min: 50.3 / 4.5, blank_per_min: 0.87, step_min: 30.0, by_mass: true, floor: 0.0 },
  atoms: {
    fresh_per_min: FRESH_ATOMS,
    blank_per_min: 0.0018 * FRESH_ATOMS,
    step_min: 0.2,
    by_mass: false,
    floor: 0.0018,
  },
};

/** The engine's `Sample`. */
export interface Sample {
  age: number;
  grams: number;
  fresh_percent: number;
  dead: boolean;
}

/** The engine's `Run`: all the counts so far, step by step, the sample's and a blank's. */
export interface Run {
  counts: number[];
  blanks: number[];
}

/** The engine's `Dated`: what a count says. */
export interface Dated {
  kind: "nothing" | "modern" | "age" | "older";
  share: number;
  share_error: number;
  age: number;
  age_error: number;
}

/** The engine's `Span`: calendar years that belong together, before 1950. */
export interface Span {
  earliest: number;
  latest: number;
  weight: number;
}

/** The engine's `Calendar`. */
export interface Calendar {
  weights: number[];
  spans: Span[];
  mean: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

function checkSample(s: Sample): void {
  if (!within(s.age, 0, 60_000)) throw new Error("a sample is 0 to 60000 years old");
  if (!within(s.grams, 0.001, 10)) throw new Error("the counter takes 0.001 to 10 g of carbon");
  if (!within(s.fresh_percent, 0, 50)) throw new Error("0 to 50 % of the carbon got in later");
}

export function shareAt(age: number): number {
  if (!(Number.isFinite(age) && age >= 0)) throw new Error("an age is 0 or more");
  return Math.exp(-age / LIBBY_MEAN_LIFE);
}

export function ageOf(share: number): number {
  if (!(Number.isFinite(share) && share > 0)) throw new Error("only a share above 0 has an age");
  return -LIBBY_MEAN_LIFE * Math.log(share);
}

export function shareIn(s: Sample): number {
  checkSample(s);
  const fresh = s.fresh_percent / 100;
  const own = s.dead ? 0 : shareAt(s.age);
  return own * (1 - fresh) + fresh;
}

export function atomsIn(grams: number, share: number): number {
  return MODERN_PER_MIN * grams * share * (HALF_LIFE / Math.log(2)) * YEAR_MIN;
}

function freshRate(s: Sample, m: Method): number {
  return m.fresh_per_min * (m.by_mass ? s.grams : 1);
}

function checkSteps(steps: number): void {
  if (!(Number.isInteger(steps) && steps >= 1 && steps <= STEPS)) {
    throw new Error(`a measurement has 1 to ${STEPS} whole steps`);
  }
}

export function oldest(s: Sample, m: Method, steps = STEPS): number {
  checkSample(s);
  checkSteps(steps);
  const minutes = steps * m.step_min;
  const least = (SIGMAS * Math.sqrt(2 * m.blank_per_min * minutes)) / (freshRate(s, m) * minutes);
  return Math.max(0, ageOf(Math.max(least, m.floor)));
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
}

function poisson(mean: number, seed: number, index: number): number {
  const u = draw(seed, 2 * index);
  if (mean > INVERSION_MEAN) {
    const normal = Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * draw(seed, 2 * index + 1));
    return Math.max(0, Math.floor(mean + Math.sqrt(mean) * normal + 0.5));
  }
  let count = 0;
  let term = Math.exp(-mean);
  let below = term;
  while (u >= below && count < 200) {
    count += 1;
    term *= mean / count;
    below += term;
  }
  return count;
}

export function run(s: Sample, m: Method, seed: number): Run {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const due = (freshRate(s, m) * shareIn(s) + m.blank_per_min) * m.step_min;
  const counts = [0];
  const blanks = [0];
  for (let k = 0; k < STEPS; k++) {
    counts.push(counts[k] + poisson(due, seed, 2 * k));
    blanks.push(blanks[k] + poisson(m.blank_per_min * m.step_min, seed, 2 * k + 1));
  }
  return { counts, blanks };
}

export function measure(s: Sample, m: Method, counts: number, blanks: number, steps: number): Dated {
  checkSample(s);
  checkSteps(steps);
  const fresh = freshRate(s, m) * steps * m.step_min;
  const share = (counts - blanks) / fresh;
  const share_error = Math.sqrt(Math.max(1, counts + blanks)) / fresh;
  if (share < SIGMAS * share_error || share < m.floor) {
    const most = Math.max(Math.max(share, 0) + SIGMAS * share_error, m.floor);
    if (most >= 1) return { kind: "nothing", share, share_error, age: 0, age_error: 0 };
    return { kind: "older", share, share_error, age: ageOf(most), age_error: 0 };
  }
  const age = ageOf(share);
  const age_error = (LIBBY_MEAN_LIFE * share_error) / share;
  return { kind: age < MODERN_AGE ? "modern" : "age", share, share_error, age, age_error };
}

/** The years before 1950 of the curve's entry `k`. */
const yearAt = (k: number) => CURVE_FROM + CURVE_STEP * k;

export function calibrate(age: number, error: number): Calendar | null {
  if (!(Number.isFinite(age) && Number.isFinite(error) && error >= 0)) {
    throw new Error("an age and an error of 0 or more");
  }
  const wide = Math.sqrt(error ** 2 + CURVE_ERROR ** 2);
  if (age - 3 * wide < Math.min(...CURVE_AGES) || age + 3 * wide > Math.max(...CURVE_AGES)) return null;
  const raw = CURVE_AGES.map((at) => Math.exp(-((age - at) ** 2) / (2 * wide ** 2)));
  const total = raw.reduce((sum, w) => sum + w, 0);
  const weights = raw.map((w) => w / total);
  const kept = new Set<number>();
  let held = 0;
  for (const k of weights.map((_, i) => i).sort((a, b) => weights[b] - weights[a] || a - b)) {
    if (held >= CERTAIN) break;
    kept.add(k);
    held += weights[k];
  }
  const spans: Span[] = [];
  let first: number | null = null;
  for (let k = 0; k < weights.length; k++) {
    if (kept.has(k) && first === null) first = k;
    if (first !== null && !kept.has(k + 1)) {
      const weight = weights.slice(first, k + 1).reduce((sum, w) => sum + w, 0);
      spans.unshift({ earliest: yearAt(k), latest: yearAt(first), weight });
      first = null;
    }
  }
  return { weights, spans, mean: weights.reduce((sum, w, k) => sum + w * yearAt(k), 0) };
}

export function yearBc(beforePresent: number): number {
  return beforePresent - (PRESENT - 1);
}
