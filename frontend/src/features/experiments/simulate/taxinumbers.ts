/**
 * How many are there, if one saw five?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/serial_numbers.py` — the hidden town and the taxis met in it, what their numbers
 * say (the largest, the mean gap, the largest plus that gap, the limit), and four rules in a thousand towns and over all
 * samples there are — held to it by `simulate.test.ts`.
 *
 * Why here: a further taxi, a number typed or a slider moved answers at once. The generator (Mulberry32) works on 32-bit
 * integers, so a seed gives the same taxis here as in the engine. There is no route; a change is made in Python first.
 */

/** The page's towns: the fewest and the most taxis one is drawn with. */
export const FLEET_LOW = 100;
export const FLEET_HIGH = 999;
/** The most taxis seen, and the largest number a reader may type. */
export const MOST_SEEN = 10;
export const MOST_NUMBER = 9999;
/** The fleets the thousand towns may have. */
export const TRIAL_LOW = 20;
export const TRIAL_HIGH = 2000;
/** How many towns are drawn, and the bars their guesses are counted in, from 0 to twice the fleet. */
export const TOWNS = 1000;
export const BINS = 40;
/** The limit's chance: once in twenty times. */
const RARE = 0.05;

/** Year, month, by serial numbers, by the usual intelligence, by the German records. */
export const HISTORY: readonly (readonly [number, number, number, number, number])[] = [
  [1940, 6, 169, 1000, 122],
  [1941, 6, 244, 1550, 271],
  [1942, 8, 327, 1550, 342],
];

/** What the numbers seen say, `gaps` from below: the numbers passed over before each one. */
export interface Reading {
  largest: number;
  gaps: number[];
  gap: number;
  estimate: number;
  limit: number;
}

/** One rule over many towns: the mean of its guesses and their typical miss (root mean square). */
export interface Rule {
  mean: number;
  miss: number;
}

/** A thousand towns: the four rules, their guesses counted in bars, and how often twice the mean fell below a number seen. */
export interface Trial {
  rules: Rule[];
  bars: number[][];
  impossible: number;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The hidden town's taxis: every size between the bounds as likely as any other. */
export function fleet(seed: number): number {
  return FLEET_LOW + Math.floor(draw(seed, 0) * (FLEET_HIGH - FLEET_LOW + 1));
}

/** `seen` different numbers from 1 to `taxis`, in the order seen, from the draws `start` on. */
function sample(taxis: number, seen: number, seed: number, start: number): number[] {
  const chosen: number[] = [];
  for (let j = 0; j < seen; j++) {
    let number = 1 + Math.floor(draw(seed, start + j) * (taxis - j));
    for (const taken of [...chosen].sort((a, b) => a - b)) if (taken <= number) number += 1;
    chosen.push(number);
  }
  return chosen;
}

/** The first `seen` taxis met in the hidden town of `seed`. */
export function sightings(seed: number, seen: number): number[] {
  if (!(seen >= 1 && seen <= MOST_SEEN)) throw new RangeError(`1 to ${MOST_SEEN} taxis seen`);
  return sample(fleet(seed), seen, seed, 1);
}

/** The largest fleet in which all numbers seen are at most `largest` in one case of twenty or more. */
function limitOf(largest: number, seen: number): number {
  const chance = (taxis: number) => {
    let out = 1;
    for (let i = 0; i < seen; i++) out *= (largest - i) / (taxis - i);
    return out;
  };
  let low = largest;
  let high = 20 * largest + 1;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (chance(middle) >= RARE) low = middle;
    else high = middle;
  }
  return low;
}

/** What the numbers seen say about the fleet. */
export function reading(numbers: readonly number[]): Reading {
  if (!(numbers.length >= 1 && numbers.length <= MOST_SEEN)) throw new RangeError(`1 to ${MOST_SEEN} taxis seen`);
  if (numbers.some((number) => !Number.isInteger(number) || number < 1 || number > MOST_NUMBER))
    throw new RangeError(`whole numbers from 1 to ${MOST_NUMBER}`);
  if (new Set(numbers).size !== numbers.length) throw new RangeError("every taxi once");
  const ordered = [...numbers].sort((a, b) => a - b);
  const seen = ordered.length;
  const largest = ordered[seen - 1];
  const gaps = ordered.map((number, i) => number - (i === 0 ? 0 : ordered[i - 1]) - 1);
  const gap = (largest - seen) / seen;
  return { largest, gaps, gap, estimate: largest + gap, limit: limitOf(largest, seen) };
}

function checkTrial(taxis: number, seen: number): void {
  if (!(taxis >= TRIAL_LOW && taxis <= TRIAL_HIGH && Number.isInteger(taxis)))
    throw new RangeError(`a fleet of ${TRIAL_LOW} to ${TRIAL_HIGH}`);
  if (!(seen >= 1 && seen <= MOST_SEEN && Number.isInteger(seen))) throw new RangeError(`1 to ${MOST_SEEN} taxis seen`);
}

/** The four rules over all samples there are: largest alone, twice the mean, largest and smallest, largest plus gap. */
export function exact(taxis: number, seen: number): Rule[] {
  checkTrial(taxis, seen);
  const k = seen;
  const spread = (taxis - k) * (taxis + 1);
  const largest = (k * (taxis + 1)) / (k + 1);
  const short = taxis - largest;
  return [
    { mean: largest, miss: Math.sqrt((k * spread) / ((k + 1) * (k + 1) * (k + 2)) + short * short) },
    { mean: taxis, miss: Math.sqrt(spread / (3 * k)) },
    { mean: taxis, miss: Math.sqrt((2 * spread) / ((k + 1) * (k + 2))) },
    { mean: taxis, miss: Math.sqrt(spread / (k * (k + 2))) },
  ];
}

/** A thousand towns of `taxis` taxis, `seen` met in each, and what the four rules guess. */
export function trial(taxis: number, seen: number, seed: number): Trial {
  checkTrial(taxis, seen);
  const sums = [0, 0, 0, 0];
  const squares = [0, 0, 0, 0];
  const bars = sums.map(() => new Array<number>(BINS).fill(0));
  let impossible = 0;
  for (let town = 0; town < TOWNS; town++) {
    const numbers = sample(taxis, seen, seed, seen * town);
    const largest = Math.max(...numbers);
    const twice = (2 * numbers.reduce((sum, number) => sum + number, 0)) / seen - 1;
    if (twice < largest) impossible += 1;
    const guesses = [largest, twice, largest + Math.min(...numbers) - 1, largest + (largest - seen) / seen];
    guesses.forEach((guess, rule) => {
      sums[rule] += guess;
      squares[rule] += (guess - taxis) * (guess - taxis);
      bars[rule][Math.min(BINS - 1, Math.floor((BINS * guess) / (2 * taxis)))] += 1;
    });
  }
  const rules = sums.map((total, rule) => ({ mean: total / TOWNS, miss: Math.sqrt(squares[rule] / TOWNS) }));
  return { rules, bars, impossible };
}
