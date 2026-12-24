/**
 * A gram more or less, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/just_noticeable.py` — how often the larger of two sizes is
 * told rightly, the difference that is just noticed, Fechner's steps, the visitor's pairs of lines
 * with the staircase that picks the next one, and what the answers say — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the model follows the sliders at
 * once. The draws are Mulberry32's on 32-bit integers, so a seed gives the same pairs here as in the
 * engine. There is no route; a change to the model is made in Python first.
 */

import { normalCdf } from "./guess";

export const NOTICED = 0.75;
export const LINE_SPREAD = 0.07;
export const LIGHT_G = 10.0;
export const LIGHT_SHARE = 0.29;
export const HEAVY_G = 112.0;
export const HEAVY_SHARE = 0.06;
export const LIFTED_RIGHT = 0.85;
export const SHORT = 60.0;
export const LONG = 240.0;
export const ROVE = 0.1;
export const STEPS: readonly number[] = Array.from({ length: 10 }, (_, k) => 0.24 * 2 ** (-k / 2));
export const PRACTICE = 2;
export const COUNTS = [40, 80];
export const SLIP = 0.02;
export const GRID_LEAST = 0.004;
export const GRID_PER_FOUR = 64;
export const GRID_LAST = 256;
export const SPAN = 1.92;
export const DECIDED = 20.0;
export const EXHIBIT_SEED = 1834;

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;
const ALIKE = 1e-9;
const DRAWS = 4;

/** The engine's `Hand`: the lighter weight and how much more the other weighs, g, one lift's spread as
 *  a share of the weight, and the spread that is always there, g. */
export interface Hand {
  weight_g: number;
  more_g: number;
  spread: number;
  floor_g: number;
}

/** The engine's `WeberFigures`. */
export interface WeberFigures {
  right: number;
  noticeable_g: number;
  noticeable_share: number;
  fraction: number;
  spread_g: number;
  spread_more_g: number;
  tenfold: number;
}

/** The engine's `Pair`: two lines, one above the other, and how far each is moved sideways, −1 to 1. */
export interface Pair {
  long: boolean;
  upper_longer: boolean;
  upper: number;
  lower: number;
  upper_at: number;
  lower_at: number;
}

/** The engine's `Answer`. */
export interface Answer {
  long: boolean;
  step: number;
  right: boolean;
}

/** The engine's `Fit`: one length's answers and the noticeable share they speak for, with its span. */
export interface Fit {
  count: number;
  right: number;
  share: number | null;
  low: number | null;
  high: number | null;
}

/** The engine's `Found`. */
export interface Found {
  short: Fit;
  long: Fit;
  for_share: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Hand.__post_init__`: the same bounds, the same refusals. */
export function checkHand(h: Hand): void {
  if (!within(h.weight_g, 1, 5000)) throw new Error("the weight is 1 to 5000 g");
  if (!within(h.more_g, 0.1, 1000)) throw new Error("the difference is 0.1 to 1000 g");
  if (!within(h.spread, 0.005, 0.3)) throw new Error("one lift's spread is 0.005 to 0.3 of the weight");
  if (!within(h.floor_g, 0, 20)) throw new Error("the constant spread is naught to 20 g");
}

// ── the model ───────────────────────────────────────────────────────────────

/** Φ⁻¹: how many spreads out `share` lies to the left; by halving. */
export function normalPoint(share: number): number {
  if (!within(share, 0.001, 0.999)) throw new Error("a share between 0.001 and 0.999");
  let [low, high] = [-4, 4];
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (normalCdf(middle) < share) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** `σ(I) = √((w·I)² + s²)`: how far one impression of `size` strays. */
export function scatter(size: number, spread: number, floor: number): number {
  return Math.sqrt((spread * size) ** 2 + floor ** 2);
}

/** `Φ(ΔI/√(σ(I)² + σ(I + ΔI)²))`: how often the larger of the two is named rightly. */
export function chance(size: number, more: number, spread: number, floor: number): number {
  const both = Math.sqrt(scatter(size, spread, floor) ** 2 + scatter(size + more, spread, floor) ** 2);
  return normalCdf(more / both);
}

/** The noticeable difference `z` spreads out: a quadratic. */
function solved(size: number, spread: number, floor: number, z: number): number {
  const zw = (z * spread) ** 2;
  if (zw >= 1) throw new Error("so wide a spread never gets there");
  const half = zw * size;
  const rest = 2 * z ** 2 * scatter(size, spread, floor) ** 2;
  return (half + Math.sqrt(half ** 2 + (1 - zw) * rest)) / (1 - zw);
}

/** The difference told rightly in `share` of the comparisons. */
export function noticeable(size: number, spread: number, floor: number, share: number = NOTICED): number {
  const z = normalPoint(share);
  if (z <= 0) throw new Error("a share above one half");
  return solved(size, spread, floor, z);
}

/** Fechner's steps: from `first` on each size just noticeably larger than the one before. */
export function ladder(first: number, last: number, spread: number, floor: number): number[] {
  if (!(first > 0 && first < last && last <= 1000 * first)) {
    throw new Error("the steps lead from a size to one up to a thousand times as large");
  }
  if (spread < 0.005) throw new Error("the steps would never end");
  const z = normalPoint(NOTICED);
  const steps = [first];
  for (let ahead = first; ;) {
    ahead += solved(ahead, spread, floor, z);
    if (ahead > last) return steps;
    steps.push(ahead);
  }
}

/** The model's numbers for the page. */
export function figures(h: Hand): WeberFigures {
  checkHand(h);
  const step = noticeable(h.weight_g, h.spread, h.floor_g);
  return {
    right: chance(h.weight_g, h.more_g, h.spread, h.floor_g),
    noticeable_g: step,
    noticeable_share: step / h.weight_g,
    fraction: noticeable(1, h.spread, 0),
    spread_g: scatter(h.weight_g, h.spread, h.floor_g),
    spread_more_g: scatter(h.weight_g + h.more_g, h.spread, h.floor_g),
    tenfold: ladder(h.weight_g, 10 * h.weight_g, h.spread, h.floor_g).length - 1,
  };
}

// ── the visitor's run ───────────────────────────────────────────────────────

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Which of a run's pairs are long, the practice ones first: one of each in every two. */
export function course(seed: number, count: number): boolean[] {
  checkSeed(seed);
  if (!Number.isInteger(count) || count < 2 || count > 200 || count % 2 !== 0) {
    throw new Error("a run has 2 to 200 pairs, in twos");
  }
  const out: boolean[] = [];
  for (let i = 0; i < (PRACTICE + count) / 2; i++) {
    const first = draw(seed, i) < 0.5;
    out.push(first, !first);
  }
  return out;
}

/** The next pair's step for one length: two right in a row, one on; one wrong, one back. */
export function stepAfter(answers: readonly Answer[], long: boolean): number {
  let [step, streak] = [0, 0];
  for (const answer of answers) {
    if (answer.long !== long) continue;
    if (!answer.right) [step, streak] = [Math.max(step - 1, 0), 0];
    else if (streak > 0) [step, streak] = [Math.min(step + 1, STEPS.length - 1), 0];
    else streak = 1;
  }
  return step;
}

/** Pair `index` (from 0) of a run at `step` of `STEPS`. */
export function pair(seed: number, index: number, long: boolean, step: number): Pair {
  checkSeed(seed);
  if (!Number.isInteger(step) || step < 0 || step >= STEPS.length) throw new Error("no such step");
  const at = 1000 + index * DRAWS;
  const size = (long ? LONG : SHORT) * (1 - ROVE + 2 * ROVE * draw(seed, at));
  const longer = size * (1 + STEPS[step]);
  const upperLonger = draw(seed, at + 1) < 0.5;
  return {
    long,
    upper_longer: upperLonger,
    upper: upperLonger ? longer : size,
    lower: upperLonger ? size : longer,
    upper_at: 2 * draw(seed, at + 2) - 1,
    lower_at: 2 * draw(seed, at + 3) - 1,
  };
}

/** The share of right answers at a step, slips counted in. */
function expectedRight(spread: number, step: number): number {
  return SLIP / 2 + (1 - SLIP) * chance(1, STEPS[step], spread, 0);
}

/** The model takes the run in the visitor's place. */
export function take(spread: number, seed: number, count: number): Answer[] {
  const answers: Answer[] = [];
  course(seed, count)
    .slice(PRACTICE)
    .forEach((long, i) => {
      const step = stepAfter(answers, long);
      answers.push({ long, step, right: draw((seed ^ STEP) >>> 0, i) < expectedRight(spread, step) });
    });
  return answers;
}

// ── what the answers say ────────────────────────────────────────────────────

const gridSpread = (index: number) => GRID_LEAST * 4 ** (index / GRID_PER_FOUR);

/** For every spread of the grid the logarithm of how likely it makes one length's answers. */
function likelihoods(answers: readonly Answer[], long: boolean): number[] {
  const tally = STEPS.map(() => ({ wrong: 0, right: 0 }));
  for (const answer of answers) {
    if (answer.long === long) tally[answer.step][answer.right ? "right" : "wrong"] += 1;
  }
  return Array.from({ length: GRID_LAST + 1 }, (_, i) =>
    tally.reduce((total, { wrong, right }, step) => {
      if (wrong + right === 0) return total;
      const p = expectedRight(gridSpread(i), step);
      return total + right * Math.log(p) + wrong * Math.log(1 - p);
    }, 0),
  );
}

function fit(answers: readonly Answer[], long: boolean, likely: readonly number[]): Fit {
  const mine = answers.filter((a) => a.long === long);
  const top = Math.max(...likely) - ALIKE;
  const best = likely[GRID_LAST] >= top ? GRID_LAST : likely.findIndex((value) => value >= top);
  const near = likely.flatMap((value, i) => (value >= likely[best] - SPAN ? [i] : []));
  // At the grid's ends the answers set no bound: all right, or no better than guessing.
  const share = (index: number) => (index > 0 && index < GRID_LAST ? noticeable(1, gridSpread(index), 0) : null);
  return {
    count: mine.length,
    right: mine.filter((a) => a.right).length,
    share: share(best),
    low: share(near[0]),
    high: share(near[near.length - 1]),
  };
}

/** The noticeable share at each length, and whether one share or one amount fits both better. */
export function compare(answers: readonly Answer[]): Found {
  const [short, long] = [likelihoods(answers, false), likelihoods(answers, true)];
  const sameShare = Math.max(...short.map((value, i) => value + long[i]));
  // The same amount is a quarter of the share on a line four times as long.
  const sameAmount = Math.max(...short.slice(GRID_PER_FOUR).map((value, i) => value + long[i]));
  return { short: fit(answers, false, short), long: fit(answers, true, long), for_share: sameShare - sameAmount };
}
