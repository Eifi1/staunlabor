/**
 * Thrown or made up?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/coin_runs.py` — the longest run's
 * chances by Schilling's partition (in its one-term form), the switches'
 * binomial chances, a row's measures and where they stand among thrown rows,
 * the seeded generator (Mulberry32, any draw at once) and the rows it throws —
 * held to it by `simulate.test.ts`.
 *
 * Why here: every toss the reader writes is measured at once, and the charts
 * follow the rows' length. The generator works on 32-bit integers
 * (`Math.imul`, `>>>`), so a seed gives the same tosses here as in the engine,
 * bit for bit. There is no route; a change is made in Python first. Not
 * ported: the page's start (its length and seed) and Schilling's two rows,
 * which come with the defaults and the check cases. Nothing a reader writes
 * leaves the page.
 */

export const HEADS = "H";
export const TAILS = "T";
/** The page's range of lengths. */
export const PAGE_TOSSES: readonly [number, number] = [4, 200];
/** A person's share of switches (Falk & Konold 1997, "about .6"). */
export const PEOPLE_SWITCH = 0.6;
/** Varga's rule: a run of six or more says "thrown". */
export const RULE_RUN = 6;
export const ROWS_A_PRESS = 1000;
export const MOST_ROWS = 10_000;

const MOST_TOSSES = 1000;
const SWITCH_RANGE: readonly [number, number] = [0.25, 0.75];
/** Where a distribution of the longest run stops. */
const TAIL = 1e-15;
const MASK = 0xffffffff;

/** What the page reads off a row. */
export interface Measures {
  tosses: number;
  heads: number;
  /** The longest run of either face, and where the first of that length starts (from 0). */
  longest: number;
  start: number;
  /** How often a toss differs from the one before. */
  switches: number;
}

/** Where a row stands among thrown ones of its length. */
interface Standing {
  /** The chance that a thrown row's longest run is longer. */
  longer: number;
  /** The chance that a thrown row switches as often, or more. */
  as_many: number;
}

/** Many thrown rows of one length, counted by their measures. */
export interface Tally {
  rows: number;
  longest: number[];
  switches: number[];
}

function whole(value: number, low: number, high: number, what: string): void {
  if (!Number.isInteger(value) || value < low || value > high)
    throw new Error(`${what} is a whole number from ${low} to ${high}`);
}

function tossesOk(n: number): void {
  whole(n, 0, MOST_TOSSES, "a row's length");
}

function switchOk(share: number): void {
  const [low, high] = SWITCH_RANGE;
  if (!(share >= low && share <= high)) throw new Error(`a share of switches is ${low} to ${high}`);
}

/** The chance that `m` pairs, each the same with `same`, hold no run of more
 *  than `x` the same: `Q_k = Q_{k−1} − (1 − p)·p^{x+1}·Q_{k−x−2}`. */
function noneOver(m: number, x: number, same: number): number {
  if (m <= x) return 1;
  const q = new Array<number>(m + 1).fill(1);
  const top = same ** (x + 1);
  q[x + 1] = 1 - top;
  const far = (1 - same) * top;
  for (let k = x + 2; k <= m; k++) q[k] = q[k - 1] - far * q[k - x - 2];
  return q[m];
}

/** The chance that the longest run of either face in `n` tosses is `x` or shorter. */
export function longestBelow(n: number, x: number, share = 0.5): number {
  tossesOk(n);
  whole(x, 0, MOST_TOSSES, "a run");
  switchOk(share);
  if (n === 0 || x >= n) return 1;
  if (x === 0) return 0;
  return noneOver(n - 1, x - 1, 1 - share);
}

/** The chance of each longest run, 0 to `n`; nothing past the run where less than `TAIL` is left. */
export function longestChances(n: number, share = 0.5): number[] {
  tossesOk(n);
  switchOk(share);
  const out = new Array<number>(n + 1).fill(0);
  let below = 0;
  for (let x = 0; x <= n; x++) {
    const cdf = longestBelow(n, x, share);
    out[x] = cdf - below;
    below = cdf;
    if (1 - cdf < TAIL) break;
  }
  return out;
}

/** The longest run in `n` tosses on average. */
export function meanLongest(n: number, share = 0.5): number {
  let total = 0;
  longestChances(n, share).forEach((p, x) => {
    total += x * p;
  });
  return total;
}

/** The chance of each number of switches, 0 to `n − 1`: binomial, from its likeliest count outwards. */
export function switchChances(n: number, share = 0.5): number[] {
  tossesOk(n);
  switchOk(share);
  const m = Math.max(n - 1, 0);
  const mode = Math.min(m, Math.floor((m + 1) * share));
  const weights = new Array<number>(m + 1).fill(0);
  weights[mode] = 1;
  const odds = share / (1 - share);
  for (let s = mode; s < m; s++) weights[s + 1] = ((weights[s] * (m - s)) / (s + 1)) * odds;
  for (let s = mode; s > 0; s--) weights[s - 1] = (weights[s] * s) / (m - s + 1) / odds;
  let total = 0;
  for (const w of weights) total += w;
  return weights.map((w) => w / total);
}

/** The row's length, heads, longest run (and where it starts) and switches. */
export function measure(row: string): Measures {
  if (row.length > MOST_TOSSES || [...row].some((c) => c !== HEADS && c !== TAILS))
    throw new Error(`a row is up to ${MOST_TOSSES} tosses, each ${HEADS} or ${TAILS}`);
  let longest = 0;
  let start = 0;
  let switches = 0;
  let run = 0;
  let heads = 0;
  for (let i = 0; i < row.length; i++) {
    if (i > 0 && row[i] !== row[i - 1]) {
      switches += 1;
      run = 0;
    }
    run += 1;
    if (row[i] === HEADS) heads += 1;
    if (run > longest) {
      longest = run;
      start = i - run + 1;
    }
  }
  return { tosses: row.length, heads, longest, start, switches };
}

/** Where a row of `n` tosses with this longest run and these switches stands among thrown rows of `n`. */
export function standing(n: number, longest: number, switches: number): Standing {
  tossesOk(n);
  whole(longest, 0, n, "a run");
  whole(switches, 0, Math.max(n - 1, 0), "the switches");
  const chances = switchChances(n);
  let asMany = 0;
  for (let s = chances.length - 1; s >= switches; s--) asMany += chances[s];
  return { longer: 1 - longestBelow(n, longest), as_many: asMany };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The first `n` tosses of the row thrown from `seed`: heads where the draw is below one half. */
export function throwRow(seed: number, n: number): string {
  whole(seed, 0, MASK, "a seed");
  tossesOk(n);
  let row = "";
  for (let i = 0; i < n; i++) row += draw(seed, i) < 0.5 ? HEADS : TAILS;
  return row;
}

/** `count` rows of `n` tosses, the rows of the seeds `seed`, `seed + 1` …, counted by their measures. */
export function tally(seed: number, count: number, n: number): Tally {
  whole(seed, 0, MASK, "a seed");
  whole(count, 0, MOST_ROWS, "the rows");
  tossesOk(n);
  const longest = new Array<number>(n + 1).fill(0);
  const switches = new Array<number>(Math.max(n, 1)).fill(0);
  for (let r = 0; r < count; r++) {
    const m = measure(throwRow((seed + r) >>> 0, n));
    longest[m.longest] += 1;
    switches[m.switches] += 1;
  }
  return { rows: count, longest, switches };
}
