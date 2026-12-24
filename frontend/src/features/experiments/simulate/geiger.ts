/**
 * The clicks of a Geiger counter, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/geiger_statistics.py`: a minute of particles drawn from
 * Mulberry32 and sorted into clicks and lost ones, as many clicks at equal gaps, the gaps' classes and what
 * chance makes of them, the closed forms, and Rutherford and Geiger's count beside Poisson's; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the minute runs before the reader's eyes and is drawn anew with every slider. The page's start
 * comes with the defaults. A change to the model is made in Python first.
 */

export const SLOWEST_S = 0.5;
export const FASTEST_S = 20;
export const LONGEST_DEAD_MS = 200;
export const MINUTE_S = 60;
export const CLASS = 0.25;
export const CLASSES = 16;
export const EDGE = 1e-9;
export const ONE_PER_CENT = 10_000;
export const RUTHERFORD: readonly number[] = [57, 203, 383, 525, 532, 408, 273, 139, 45, 27, 10, 4, 0, 1, 1];
export const INTERVAL_S = 7.5;
const MASK = 0xffffffff;

/** The engine's `Counter`: particles a second, and the dead time in ms. */
export interface Counter {
  rate_s: number;
  dead_ms: number;
}

/** The engine's `Minute`: when the counter clicked and when a particle came unseen, s. */
export interface Minute {
  clicks: number[];
  lost: number[];
}

/** The engine's `SoFar`: `null` before the second click. */
export interface SoFar {
  clicks: number;
  lost: number;
  shortest_s: number | null;
  longest_s: number | null;
  longest_from_s: number | null;
  counts: number[];
}

/** The engine's `GeigerFigures`. */
export interface GeigerFigures {
  clicks_s: number;
  mean_gap_s: number;
  lost_share: number;
  a_minute: number;
  scatter: number;
  short_share: number;
  long_share: number;
  one_per_cent_s: number;
}

/** The engine's check of a `Counter`. */
function counterOk(counter: Counter): Counter {
  if (!(counter.rate_s >= SLOWEST_S && counter.rate_s <= FASTEST_S))
    throw new Error(`the particles a second are ${SLOWEST_S} to ${FASTEST_S}`);
  if (!(counter.dead_ms >= 0 && counter.dead_ms <= LONGEST_DEAD_MS))
    throw new Error(`a dead time in milliseconds is 0 to ${LONGEST_DEAD_MS}`);
  return counter;
}

/** Mulberry32 from `seed`: a draw in `[0, 1)` at every call, the engine's bit for bit. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const meanGapS = (counter: Counter) => 1 / counter.rate_s + counter.dead_ms / 1000;

/** The part of the gaps longer than so many mean gaps. */
function longer(counter: Counter, meanGaps: number): number {
  const beyond = meanGaps * meanGapS(counter) - counter.dead_ms / 1000;
  return Math.exp(-counter.rate_s * Math.max(0, beyond));
}

export function minute(counter: Counter, seed: number): Minute {
  counterOk(counter);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MASK))
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  const next = draws(seed);
  const clicks: number[] = [];
  const lost: number[] = [];
  let alive = 0;
  for (
    let now = -Math.log(1 - next()) / counter.rate_s;
    now <= MINUTE_S;
    now -= Math.log(1 - next()) / counter.rate_s
  ) {
    if (now < alive) lost.push(now);
    else {
      clicks.push(now);
      alive = now + counter.dead_ms / 1000;
    }
  }
  return { clicks, lost };
}

export function evenly(counter: Counter): Minute {
  const gap = meanGapS(counterOk(counter));
  return { clicks: Array.from({ length: Math.floor(MINUTE_S / gap + EDGE) }, (_, k) => (k + 1) * gap), lost: [] };
}

export function soFar(run: Minute, untilS: number, counter: Counter): SoFar {
  const clicks = run.clicks.filter((t) => t <= untilS);
  const lost = run.lost.filter((t) => t <= untilS).length;
  const counts = gapCounts(clicks, counter);
  if (clicks.length < 2)
    return { clicks: clicks.length, lost, shortest_s: null, longest_s: null, longest_from_s: null, counts };
  const gaps = clicks.slice(1).map((t, i) => t - clicks[i]);
  const longest = Math.max(...gaps);
  return {
    clicks: clicks.length,
    lost,
    shortest_s: Math.min(...gaps),
    longest_s: longest,
    longest_from_s: clicks[gaps.indexOf(longest)],
    counts,
  };
}

function gapCounts(clicks: readonly number[], counter: Counter): number[] {
  const counts = new Array<number>(CLASSES + 1).fill(0);
  const gap = meanGapS(counter);
  for (let i = 1; i < clicks.length; i++)
    counts[Math.min(CLASSES, Math.floor((clicks[i] - clicks[i - 1]) / gap / CLASS + EDGE))] += 1;
  return counts;
}

export function gapShares(counter: Counter): number[] {
  const beyond = Array.from({ length: CLASSES + 1 }, (_, k) => longer(counter, k * CLASS));
  return beyond.map((share, k) => (k < CLASSES ? share - beyond[k + 1] : share));
}

export function figures(counter: Counter): GeigerFigures {
  const gap = meanGapS(counterOk(counter));
  const blind = (counter.rate_s * counter.dead_ms) / 1000;
  const aMinute = MINUTE_S / gap;
  const shares = gapShares(counter);
  return {
    clicks_s: 1 / gap,
    mean_gap_s: gap,
    lost_share: blind / (1 + blind),
    a_minute: aMinute,
    scatter: Math.sqrt(aMinute) / (1 + blind),
    short_share: sum(shares.slice(0, 0.5 / CLASS)),
    long_share: sum(shares.slice(2 / CLASS)),
    one_per_cent_s: ONE_PER_CENT * gap,
  };
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const mean = (counts: readonly number[]) => sum(counts.map((k, n) => n * k)) / sum(counts);

export function intervals(counts: readonly number[]): number[] {
  const x = mean(counts);
  let term = sum(counts) * Math.exp(-x);
  return counts.map((_, n) => {
    if (n > 0) term *= x / n;
    return term;
  });
}

export function scatterRatio(counts: readonly number[]): number {
  const x = mean(counts);
  return sum(counts.map((k, n) => k * (n - x) ** 2)) / sum(counts) / x;
}
