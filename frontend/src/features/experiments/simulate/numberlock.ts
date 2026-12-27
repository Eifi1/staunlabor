/**
 * The combination lock (`experiments.numberlock`): the browser port of the engine's `combination_lock.py`, held to it by
 * `simulate/cases/numberlock.json`. The lock's number, how many tries it is worth to a lock that answers for all wheels at once and
 * to one that answers for each, what stands on the wheels at a try, and the chance to be done by then.
 */

import { uniforms } from "./wander";

/** The wheels, the positions on each and the seconds a try takes, as the engine bounds them. */
export const FEWEST_WHEELS = 2;
export const MOST_WHEELS = 6;
export const FEWEST_POSITIONS = 4;
export const MOST_POSITIONS = 100;
export const SHORTEST_TRY_S = 0.5;
export const LONGEST_TRY_S = 30;

/** What the lock says after a try: open or not, or of each wheel whether it stands right. */
export const WAYS = ["whole", "wheels"] as const;
export type Way = (typeof WAYS)[number];

export interface Setup {
  wheels: number;
  positions: number;
  way: Way;
  try_s: number;
  seed: number;
}

/** The engine's `Figures`: the number, its settings and bits, the tries both ways, and the mean ones' time in seconds. */
export interface NumberlockFigures {
  code: number[];
  settings: number;
  bits: number;
  whole_needed: number;
  whole_mean: number;
  wheels_needed: number;
  wheels_mean: number;
  wheels_most: number;
  safe_most: number;
  whole_s: number;
  wheels_s: number;
}

/** What stands on a wheel: a position, or null for between two of them. */
export type Shown = number | null;

function check({ wheels, positions, way, try_s }: Setup): void {
  const within = (value: number, lowest: number, highest: number) =>
    Number.isInteger(value) && value >= lowest && value <= highest;
  if (!within(wheels, FEWEST_WHEELS, MOST_WHEELS)) {
    throw new Error(`a lock here has ${FEWEST_WHEELS} to ${MOST_WHEELS} wheels`);
  }
  if (!within(positions, FEWEST_POSITIONS, MOST_POSITIONS)) {
    throw new Error(`a wheel here has ${FEWEST_POSITIONS} to ${MOST_POSITIONS} positions`);
  }
  if (!WAYS.includes(way)) throw new Error("a lock answers for the whole or for its wheels");
  if (!(try_s >= SHORTEST_TRY_S && try_s <= LONGEST_TRY_S)) {
    throw new Error(`a try takes ${SHORTEST_TRY_S} to ${LONGEST_TRY_S} s here`);
  }
}

/** `base` to a whole power, multiplied out: exact as long as the result is below 2⁵³, which 100⁶ is. */
function power(base: number, exponent: number): number {
  let result = 1;
  for (let k = 0; k < exponent; k++) result *= base;
  return result;
}

/** The lock's number and how many tries it is worth. */
export function figures(setup: Setup): NumberlockFigures {
  check(setup);
  const { wheels: n, positions: m, try_s, seed } = setup;
  const code = uniforms(seed, n).map((u) => Math.floor(u * m));
  const settings = power(m, n);
  const whole_mean = (settings + 1) / 2;
  const wheels_mean = (n * (m + 1)) / 2;
  return {
    code,
    settings,
    bits: n * Math.log2(m),
    whole_needed: code.reduce((place, digit) => place * m + digit, 0) + 1,
    whole_mean,
    wheels_needed: code.reduce((sum, digit) => sum + digit, n),
    wheels_mean,
    wheels_most: n * m,
    safe_most: m * n + n * (n - 1) - 1,
    whole_s: whole_mean * try_s,
    wheels_s: wheels_mean * try_s,
  };
}

/** What stands on the wheels at try number `tries`: all wheels counted up, or one after another, the ones to come between two
 *  numbers. */
export function dial(setup: Setup, tries: number): Shown[] {
  const { wheels: n, positions: m, way } = setup;
  const { code, whole_needed, wheels_needed } = figures(setup);
  const needed = way === "whole" ? whole_needed : wheels_needed;
  if (!(Number.isInteger(tries) && tries >= 1 && tries <= needed))
    throw new Error(`this lock is open at try ${needed}`);
  if (way === "whole") return code.map((_, wheel) => Math.floor((tries - 1) / power(m, n - 1 - wheel)) % m);
  let left = tries;
  return code.map((digit) => {
    if (left <= 0) return null;
    const at = Math.min(left - 1, digit);
    left -= digit + 1;
    return at;
  });
}

/** The chance that a number drawn by lot is found within so many tries: by a lock that answers for all wheels at once, and by one
 *  that answers for each. */
export function chances(setup: Setup, tries: readonly number[]): [whole: number, wheels: number][] {
  check(setup);
  const { wheels: n, positions: m } = setup;
  let ways = [1];
  for (let wheel = 0; wheel < n; wheel++) {
    const longer = new Array<number>(ways.length + m).fill(0);
    ways.forEach((count, total) => {
      for (let wait = 1; wait <= m; wait++) longer[total + wait] += count;
    });
    ways = longer;
  }
  let count = 0;
  const done = ways.map((more) => (count += more));
  const settings = power(m, n);
  return tries.map((k) => {
    if (k < 0) throw new Error("tries are counted from 0");
    return [Math.min(k, settings) / settings, done[Math.min(k, n * m)] / settings];
  });
}
