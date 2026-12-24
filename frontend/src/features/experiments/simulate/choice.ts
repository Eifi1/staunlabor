/**
 * More keys, more thinking time, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reaction_choice.py` — the seeded lamps and waits of a run, the
 * line through the middle times at 1, 2, 4 and 8 lamps and how sure its slope is, and the model's
 * `a + b·H` — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own times never leave the page, and the model follows the sliders at once. The
 * draws are Mulberry32's on 32-bit integers, so a seed gives the same lamps here as in the engine. There
 * is no route; a change to the model is made in Python first.
 */

export const COUNTS = [1, 2, 4, 8];
export const PRACTICE = 2;
export const REPEATS = [8, 16];
export const WAIT_MS = [800, 1800];
export const ANTICIPATED_MS = 100;
export const RESAMPLES = 1000;
export const FEWEST = 3;
export const EXHIBIT_SEED = 1952;
export const SCATTER_MS = 150;
export const MOST_LAMPS = 16;
export const MEASURED_LAMPS = [1, 2, 4, 8, 16];
export const YOUNG_MS = [308, 384, 493, 569, 600];
export const DIRECT = [300, 31];

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;

/** The engine's `Chooser`: how many lamps, how far one is preferred, and the line, ms. */
export interface Chooser {
  lamps: number;
  lean: number;
  start_ms: number;
  bit_ms: number;
}

/** The engine's `Trial`: among how many lamps, which one, after what wait, and whether it counts. */
export interface Trial {
  lamps: number;
  lamp: number;
  wait_ms: number;
  counts: boolean;
}

/** The engine's `Answer`. */
export interface Answer {
  lamps: number;
  right: boolean;
  ms: number;
}

/** The engine's `Line`: `start + slope·log₂ n` and its share of the scatter. */
export interface Line {
  start_ms: number;
  bit_ms: number;
  r2: number;
}

/** The engine's `Block`: a run's answers at one number of lamps. */
export interface Block {
  lamps: number;
  right: number;
  wrong: number;
  median_ms: number | null;
}

/** The engine's `Found`. */
export interface Found {
  blocks: Block[];
  line: Line | null;
  low_ms: number | null;
  high_ms: number | null;
}

/** The engine's `ChoiceFigures`. */
export interface ChoiceFigures {
  favourite: number;
  other: number;
  bits: number;
  equal_bits: number;
  time_ms: number;
  equal_ms: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Chooser.__post_init__`: the same bounds, the same refusals. */
export function checkChooser(c: Chooser): void {
  if (!Number.isInteger(c.lamps) || !within(c.lamps, 1, MOST_LAMPS)) throw new Error("there are 1 to 16 lamps");
  if (!within(c.lean, 0, 1)) throw new Error("one lamp is preferred by naught to 1");
  if (!within(c.start_ms, 100, 600)) throw new Error("a press with nothing to decide takes 100 to 600 ms");
  if (!within(c.bit_ms, 0, 200)) throw new Error("a bit costs naught to 200 ms");
}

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

/** The drawn wait `index` of a run. */
export function waitMs(seed: number, index: number): number {
  const [low, high] = WAIT_MS;
  return low + (high - low) * draw(seed, 2 * index + 1);
}

/** A run as the page shows it: the four numbers of lamps in a drawn order, each with `PRACTICE` trials that
 *  do not count and `repeats` that do. */
export function session(seed: number, repeats: number): Trial[] {
  checkSeed(seed);
  if (!Number.isInteger(repeats) || !within(repeats, FEWEST, 50)) throw new Error("a block has 3 to 50 counted trials");
  const order = [...COUNTS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(draw((seed + 1) >>> 0, i) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const out: Trial[] = [];
  for (const lamps of order) {
    for (let k = 0; k < PRACTICE + repeats; k++) {
      const at = out.length;
      const lamp = Math.floor(draw(seed, 2 * at) * lamps);
      out.push({ lamps, lamp, wait_ms: waitMs(seed, at), counts: k >= PRACTICE });
    }
  }
  return out;
}

/** The key that answers `lamp`: its own, or the one opposite, through the middle of them all. */
export function keyFor(lamp: number, lamps: number, opposite: boolean): number {
  return opposite ? lamps - 1 - lamp : lamp;
}

function median(times: readonly number[]): number {
  const row = [...times].sort((a, b) => a - b);
  const half = Math.floor(row.length / 2);
  return row.length % 2 ? row[half] : (row[half - 1] + row[half]) / 2;
}

const sum = (row: readonly number[]) => row.reduce((a, b) => a + b, 0);

/** The least-squares line through `times` over `log₂` of the numbers of lamps. */
export function fit(lamps: readonly number[], times: readonly number[]): Line {
  if (lamps.length !== times.length || new Set(lamps).size < 2 || Math.min(...lamps) < 1) {
    throw new Error("a line needs a time at two numbers of lamps or more");
  }
  const xs = lamps.map(Math.log2);
  const xMean = sum(xs) / xs.length;
  const yMean = sum(times) / times.length;
  const across = sum(xs.map((x) => (x - xMean) ** 2));
  const slope = sum(xs.map((x, i) => (x - xMean) * (times[i] - yMean))) / across;
  const start = yMean - slope * xMean;
  const left = sum(xs.map((x, i) => (times[i] - start - slope * x) ** 2));
  const whole = sum(times.map((y) => (y - yMean) ** 2));
  return { start_ms: start, bit_ms: slope, r2: whole > 0 ? 1 - left / whole : 1 };
}

function spread(heaps: readonly number[][], seed: number): [number, number] {
  const found: number[] = [];
  let at = 0;
  const middle = (heap: readonly number[]) => {
    const drawn = heap.map((_, i) => heap[Math.floor(draw(seed, at + i) * heap.length)]);
    at += heap.length;
    return median(drawn);
  };
  for (let k = 0; k < RESAMPLES; k++) found.push(fit(COUNTS, heaps.map(middle)).bit_ms);
  found.sort((a, b) => a - b);
  const out = Math.floor(RESAMPLES / 40);
  return [found[out], found[RESAMPLES - 1 - out]];
}

/** The run's middle times, their line and how sure its slope is; only right answers' times count. */
export function compare(answers: readonly Answer[], seed: number): Found {
  checkSeed(seed);
  const heaps = COUNTS.map((n) => answers.filter((a) => a.lamps === n && a.right).map((a) => a.ms));
  const blocks = COUNTS.map((n, i) => ({
    lamps: n,
    right: heaps[i].length,
    wrong: answers.filter((a) => a.lamps === n && !a.right).length,
    median_ms: heaps[i].length ? median(heaps[i]) : null,
  }));
  if (Math.min(...heaps.map((heap) => heap.length)) < FEWEST) {
    return { blocks, line: null, low_ms: null, high_ms: null };
  }
  const [low, high] = spread(heaps, seed);
  return { blocks, line: fit(COUNTS, heaps.map(median)), low_ms: low, high_ms: high };
}

/** How often each lamp lights, the preferred one first. */
export function shares(c: Chooser): number[] {
  const even = 1 / c.lamps;
  return [even + c.lean * (1 - even), ...new Array<number>(c.lamps - 1).fill(even * (1 - c.lean))];
}

/** Shannon's entropy `−Σ p·log₂ p`, bits; what never happens adds nothing. */
function bits(parts: readonly number[]): number {
  return sum(parts.filter((p) => p > 0).map((p) => -p * Math.log2(p)));
}

const timeMs = (c: Chooser, information: number) => c.start_ms + c.bit_ms * information;

/** How many yes-or-no questions leave one lamp of `lamps`, a half going with each. */
export function halvings(lamps: number): number {
  return Math.ceil(Math.log2(lamps));
}

/** The model's numbers for the page. */
export function figures(c: Chooser): ChoiceFigures {
  checkChooser(c);
  const parts = shares(c);
  const information = bits(parts);
  const equal = Math.log2(c.lamps);
  return {
    favourite: parts[0],
    other: parts[parts.length - 1],
    bits: information,
    equal_bits: equal,
    time_ms: timeMs(c, information),
    equal_ms: timeMs(c, equal),
  };
}

/** The model's visitor sits the run: his line with every lamp equally often, and a drawn scatter. */
export function take(c: Chooser, seed: number, repeats: number): Answer[] {
  checkChooser(c);
  const own = (seed + 2) >>> 0;
  return session(seed, repeats).flatMap((trial, i) => {
    if (!trial.counts) return [];
    const stray = SCATTER_MS * (draw(own, 2 * i) + draw(own, 2 * i + 1) - 1);
    return [{ lamps: trial.lamps, right: true, ms: Math.max(0, timeMs(c, Math.log2(trial.lamps)) + stray) }];
  });
}
