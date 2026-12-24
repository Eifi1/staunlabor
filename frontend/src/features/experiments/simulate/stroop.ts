/**
 * It says red and it is blue, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stroop_effect.py` — the seeded cards of a run, the
 * middle times of its two heaps and how sure their difference is, and the model's walk between two
 * barriers, exactly and drawn — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the model follows the sliders at
 * once. The draws are Mulberry32's on 32-bit integers, so a seed gives the same cards and walks here
 * as in the engine. There is no route; a change to the model is made in Python first.
 */

export const SQUARES_S = 63.3;
export const CLASH_S = 110.3;
export const READING_MORE_S = 2.3;
export const CHOICES = 4;
export const PRACTICE = 4;
export const COUNTS = [24, 48];
export const STEP_MS = 5.0;
export const MOST_STEPS = 6000;
export const LEFT = 1e-9;
export const RESAMPLES = 1000;
export const FEWEST = 3;
export const EXHIBIT_SEED = 1935;

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;
const TRIAL = 1_000_003;

/** The engine's `Reader`: the word's and the colour's lean, the word's first share of the attention
 *  and how fast it fades, the barrier in steps, and seeing and pressing. */
export interface Reader {
  word: number;
  colour: number;
  first: number;
  shift_ms: number;
  barrier: number;
  rest_ms: number;
}

/** The engine's `Trial`: which word a card says and which colour (or shape) it is, 0 to 3. */
export interface Trial {
  word: number;
  ink: number;
}

/** The engine's `Answer`. */
export interface Answer {
  fits: boolean;
  right: boolean;
  ms: number;
}

/** The engine's `Heap`. */
export interface Heap {
  mean_ms: number;
  median_ms: number;
  fast_ms: number;
  slow_ms: number;
  wrong: number;
}

/** The engine's `Comparison`. */
export interface Comparison {
  fits_right: number;
  fits_wrong: number;
  clash_right: number;
  clash_wrong: number;
  fits_ms: number | null;
  clash_ms: number | null;
  difference_ms: number | null;
  low_ms: number | null;
  high_ms: number | null;
}

/** The engine's `StroopFigures`. */
export interface StroopFigures {
  fits: Heap;
  clash: Heap;
  delay_ms: number;
  rule_ms: number;
  turn_ms: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Reader.__post_init__`: the same bounds, the same refusals. */
export function checkReader(r: Reader): void {
  if (!within(r.word, 0, 0.6)) throw new Error("the word's lean is naught to 0.6");
  if (!within(r.colour, 0.05, 0.6)) throw new Error("the colour's lean is 0.05 to 0.6");
  if (!within(r.first, 0, 1)) throw new Error("the word's first share is naught to 1");
  if (!within(r.shift_ms, 10, 400)) throw new Error("the attention shifts within 10 to 400 ms");
  if (!Number.isInteger(r.barrier) || !within(r.barrier, 5, 25)) {
    throw new Error("the barrier is 5 to 25 whole steps away");
  }
  if (!within(r.rest_ms, 0, 1000)) throw new Error("seeing and pressing take naught to 1000 ms");
}

export function increasePct(): number {
  return (100 * (CLASH_S - SQUARES_S)) / SQUARES_S;
}

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
export function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** `count` cards, half fitting and half clashing, each colour as often in both, shuffled. */
export function deck(seed: number, count: number): Trial[] {
  checkSeed(seed);
  if (!Number.isInteger(count) || count < 8 || count > 96 || count % 8 !== 0) {
    throw new Error("a run has 8 to 96 cards, in eights");
  }
  const cards: Trial[] = [];
  for (let i = 0; i < count / 2; i++) {
    const ink = i % CHOICES;
    cards.push({ word: ink, ink });
    cards.push({ word: (ink + 1 + Math.floor(draw(seed, i) * (CHOICES - 1))) % CHOICES, ink });
  }
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(draw(seed, count + i) * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** A run as the page shows it: `PRACTICE` cards that do not count, then `count` that do. */
export function session(seed: number, count: number): Trial[] {
  checkSeed(seed);
  return [...deck((seed + 1) >>> 0, 8).slice(0, PRACTICE), ...deck(seed, count)];
}

/** The middle one, or the mean of the middle two. */
export function median(times: readonly number[]): number {
  if (times.length === 0) throw new Error("the middle of no times");
  const row = [...times].sort((a, b) => a - b);
  const half = Math.floor(row.length / 2);
  return row.length % 2 ? row[half] : (row[half - 1] + row[half]) / 2;
}

function spread(fits: readonly number[], clash: readonly number[], seed: number): [number, number] {
  const found: number[] = [];
  let at = 0;
  const middle = (heap: readonly number[]) => {
    const drawn = heap.map((_, i) => heap[Math.floor(draw(seed, at + i) * heap.length)]);
    at += heap.length;
    return median(drawn);
  };
  for (let k = 0; k < RESAMPLES; k++) {
    const first = middle(fits);
    found.push(middle(clash) - first);
  }
  found.sort((a, b) => a - b);
  const out = Math.floor(RESAMPLES / 40);
  return [found[out], found[RESAMPLES - 1 - out]];
}

/** The run's two heaps and how sure their difference is; only right answers' times count. */
export function compare(answers: readonly Answer[], seed: number): Comparison {
  checkSeed(seed);
  const fits = answers.filter((a) => a.fits && a.right).map((a) => a.ms);
  const clash = answers.filter((a) => !a.fits && a.right).map((a) => a.ms);
  const enough = Math.min(fits.length, clash.length) >= FEWEST;
  const [low, high] = enough ? spread(fits, clash, seed) : [null, null];
  return {
    fits_right: fits.length,
    fits_wrong: answers.filter((a) => a.fits && !a.right).length,
    clash_right: clash.length,
    clash_wrong: answers.filter((a) => !a.fits && !a.right).length,
    fits_ms: fits.length ? median(fits) : null,
    clash_ms: clash.length ? median(clash) : null,
    difference_ms: enough ? median(clash) - median(fits) : null,
    low_ms: low,
    high_ms: high,
  };
}

/** `w(t) = w₀·e^(−t/T)`: the word's share of the attention. */
export function share(r: Reader, tMs: number): number {
  return r.first * Math.exp(-tMs / r.shift_ms);
}

/** `±w·word + (1 − w)·colour`: how strongly the walk leans to the right answer. */
export function lean(r: Reader, fits: boolean, tMs: number): number {
  const w = share(r, tMs);
  return (fits ? w : -w) * r.word + (1 - w) * r.colour;
}

/** The share of the trials that reach the right and the wrong barrier at each step. */
export function arrivals(r: Reader, fits: boolean): { right: number[]; wrong: number[] } {
  const size = 2 * r.barrier + 1;
  let row = new Array<number>(size).fill(0);
  row[r.barrier] = 1;
  const right: number[] = [];
  const wrong: number[] = [];
  let left = 1;
  for (let k = 0; k < MOST_STEPS; k++) {
    const up = (1 + lean(r, fits, k * STEP_MS)) / 2;
    const down = 1 - up;
    const ahead = new Array<number>(size).fill(0);
    for (let i = 1; i < size - 1; i++) {
      ahead[i + 1] += row[i] * up;
      ahead[i - 1] += row[i] * down;
    }
    right.push(ahead[size - 1]);
    wrong.push(ahead[0]);
    left -= ahead[size - 1] + ahead[0];
    ahead[size - 1] = 0;
    ahead[0] = 0;
    row = ahead;
    if (left < LEFT) break;
  }
  return { right, wrong };
}

const sum = (row: readonly number[]) => row.reduce((a, b) => a + b, 0);

function quantile(right: readonly number[], total: number, part: number): number {
  let soFar = 0;
  for (let k = 0; k < right.length; k++) {
    soFar += right[k];
    if (soFar >= part * total) return k + 1;
  }
  return right.length;
}

/** The model's trials of one kind, exactly. */
export function heap(r: Reader, fits: boolean): Heap {
  const { right, wrong } = arrivals(r, fits);
  const total = sum(right);
  const mean = right.reduce((a, p, k) => a + (k + 1) * p, 0) / total;
  const missed = sum(wrong);
  return {
    mean_ms: r.rest_ms + STEP_MS * mean,
    median_ms: r.rest_ms + STEP_MS * quantile(right, total, 0.5),
    fast_ms: r.rest_ms + STEP_MS * quantile(right, total, 0.1),
    slow_ms: r.rest_ms + STEP_MS * quantile(right, total, 0.9),
    wrong: missed / (total + missed),
  };
}

/** One trial drawn: where the evidence stands after every step, from 0 to a barrier. */
export function walk(r: Reader, fits: boolean, seed: number): number[] {
  checkSeed(seed);
  let at = 0;
  const path = [0];
  for (let k = 0; k < MOST_STEPS; k++) {
    at += draw(seed, k) < (1 + lean(r, fits, k * STEP_MS)) / 2 ? 1 : -1;
    path.push(at);
    if (Math.abs(at) === r.barrier) break;
  }
  return path;
}

/** The model sits the test: the answers of `deck`'s cards, one drawn walk each. */
export function take(r: Reader, seed: number, count: number): Answer[] {
  checkReader(r);
  return deck(seed, count).map((card, i) => {
    const fits = card.word === card.ink;
    const path = walk(r, fits, (seed + (i + 1) * TRIAL) >>> 0);
    return { fits, right: path[path.length - 1] > 0, ms: r.rest_ms + STEP_MS * (path.length - 1) };
  });
}

/** Where the evidence of many trials would stand on average if no barrier stopped any. */
export function middlePath(r: Reader, fits: boolean): number[] {
  let at = 0;
  const path = [0];
  for (let k = 0; k < MOST_STEPS; k++) {
    at += lean(r, fits, k * STEP_MS);
    path.push(at);
    if (at >= r.barrier) break;
  }
  return path;
}

/** `T·ln(w₀·(word + colour)/colour)`: until then a clashing word pulls harder than the colour. */
export function turnMs(r: Reader): number {
  const ratio = (r.first * (r.word + r.colour)) / r.colour;
  return ratio > 1 ? r.shift_ms * Math.log(ratio) : 0;
}

/** `2·w₀·word·T/colour`: what the word pushed forward or back, made up at the colour's pace. */
export function ruleMs(r: Reader): number {
  return (2 * r.first * r.word * r.shift_ms) / r.colour;
}

/** The model's numbers for the page. */
export function figures(r: Reader): StroopFigures {
  checkReader(r);
  const fits = heap(r, true);
  const clash = heap(r, false);
  return { fits, clash, delay_ms: clash.mean_ms - fits.mean_ms, rule_ms: ruleMs(r), turn_ms: turnMs(r) };
}
