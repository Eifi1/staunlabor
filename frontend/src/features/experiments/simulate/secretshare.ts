/**
 * Three of five open the safe, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/secret_sharing.py` — the shares, the number three of them open the safe with,
 * the numbers fewer leave possible, the curve tried, the draw and the cabinet with padlocks — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the curve follows every number tried. Every whole number stays below 2⁵³: with remainders each product is
 * of two numbers below 1613, in plain ones a share stays below 50 000. There is no route; a change is made in Python
 * first.
 */

/** The people, who are the places on the curve, and how many of them open the safe. */
export const PEOPLE: readonly number[] = [1, 2, 3, 4, 5];
export const NEEDED = 3;
/** The primes: the page's, for the numbers from 0 to 100, and that of Wikipedia's example. */
export const PRIMES: readonly number[] = [101, 1613];
export const MOST_SEED = 9999;
/** The cabinet with padlocks: the people it may have, and the fewest who open it. */
export const CABINET_PEOPLE: readonly [number, number] = [3, 11];
export const LEAST_NEEDED = 2;

/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

export type Reckoning = "remainders" | "plain";

/** The safe's number, the curve's two coefficients, the prime, how it is reckoned, who has come, the number tried. */
export interface Safe {
  secret: number;
  a1: number;
  a2: number;
  prime: number;
  reckoning: Reckoning;
  present: readonly number[];
  guess: number;
}

/** The curve from the tried number through the first two shares there are, and whom of those present it misses. */
export interface Trial {
  a1: number;
  a2: number;
  fits: boolean;
  missed: number[];
}

export interface SafeFigures {
  shares: number[];
  opened: number | null;
  possible: number[];
  trial: Trial;
}

/** A cabinet with padlocks: how many, the keys each person carries, and for every lock who lacks its key. */
interface Cabinet {
  locks: number;
  keys: number;
  without: number[][];
}

type Point = readonly [number, number];

function whole(value: number, least: number, most: number, what: string): void {
  if (!Number.isInteger(value) || value < least || value > most)
    throw new Error(`${what}: a whole number from ${least} to ${most}`);
}

function check(safe: Safe): void {
  if (!PRIMES.includes(safe.prime)) throw new Error(`the prime is one of ${PRIMES[0]} and ${PRIMES[1]}`);
  if (safe.reckoning !== "remainders" && safe.reckoning !== "plain")
    throw new Error("reckoned with remainders or in plain numbers");
  const most = safe.prime - 1;
  whole(safe.secret, 0, most, "the safe's number");
  whole(safe.a1, 0, most, "the first coefficient");
  whole(safe.a2, 0, most, "the second coefficient");
  whole(safe.guess, 0, most, "the number tried");
  if (safe.present.some((x, i) => !PEOPLE.includes(x) || (i > 0 && x <= safe.present[i - 1])))
    throw new Error("those present: the numbers of different people, in order");
}

/** The remainder, from 0 on also for a negative number. */
const mod = (value: number, prime: number) => ((value % prime) + prime) % prime;

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The curve's two coefficients drawn from `seed`, each from 0 to `prime − 1` with the same chance. */
export function coefficients(seed: number, prime: number): [number, number] {
  whole(seed, 0, MOST_SEED, "a seed is");
  return [Math.floor(draw(seed, 0) * prime), Math.floor(draw(seed, 1) * prime)];
}

/** The number that times `value` leaves the remainder 1: `value^(p−2)`, by Fermat's little theorem. */
function inverse(value: number, prime: number): number {
  let result = 1;
  let square = mod(value, prime);
  for (let left = prime - 2; left > 0; left = Math.floor(left / 2)) {
    if (left % 2) result = (result * square) % prime;
    square = (square * square) % prime;
  }
  return result;
}

/** The number three shares open the safe with: Lagrange's formula at nought. */
function openedBy(points: readonly Point[], prime: number | null): number {
  let [top, below] = [0, 1];
  for (const [x, y] of points) {
    const others = points.map(([m]) => m).filter((m) => m !== x);
    const over = others.reduce((product, m) => product * m, 1);
    const under = others.reduce((product, m) => product * (m - x), 1);
    [top, below] = [top * under + y * over * below, below * under];
    if (prime !== null) [top, below] = [mod(top, prime), mod(below, prime)];
  }
  return prime === null ? top / below : (top * inverse(below, prime)) % prime;
}

/** The remainder of `value` that lies nearest to nought. */
function nearest(value: number, prime: number): number {
  const rest = mod(value, prime);
  return 2 * rest > prime ? rest - prime : rest;
}

/** Plain coefficients with `a₁x + a₂x² = rise`, whole ones if there are any, else the straight line. */
function plainThroughOne(x: number, rise: number, prime: number): [number, number] {
  if (rise % x) return [rise / x, 0];
  const slope = rise / x;
  const a2 = Math.max(0, Math.ceil((slope - (prime - 1)) / x));
  return [slope - a2 * x, a2];
}

/** The coefficients of the curve from `guess` through at most two points; with fewer, the straightest. */
function curve(safe: Safe, points: readonly Point[], guess: number): [number, number] {
  const plain = safe.reckoning === "plain";
  const p = safe.prime;
  if (points.length === 0) return [0, 0];
  const [x1, r1] = [points[0][0], points[0][1] - guess];
  if (points.length === 1) return plain ? plainThroughOne(x1, r1, p) : [nearest(mod(r1, p) * inverse(x1, p), p), 0];
  const [x2, r2] = [points[1][0], points[1][1] - guess];
  const below = x1 * x2 * (x2 - x1);
  const [first, second] = [r1 * x2 * x2 - r2 * x1 * x1, r2 * x1 - r1 * x2];
  if (plain) return [first / below, second / below];
  const back = inverse(below, p);
  return [nearest(mod(first, p) * back, p), nearest(mod(second, p) * back, p)];
}

/** Whether the dealer may have drawn it as a plain coefficient. */
const drawable = (value: number, prime: number) => Number.isInteger(value) && value >= 0 && value < prime;

function trialOf(safe: Safe, points: readonly Point[], guess: number): Trial {
  const [a1, a2] = curve(safe, points.slice(0, 2), guess);
  const plain = safe.reckoning === "plain";
  // The first two are on the curve by its making; asked again, a fraction's rounding would miss them.
  const missed = points
    .slice(2)
    .filter(([x, y]) => {
      const off = guess + a1 * x + a2 * x * x - y;
      return plain ? Math.abs(off) > 1e-6 : off % safe.prime !== 0;
    })
    .map(([x]) => x);
  const drawn = !plain || (drawable(a1, safe.prime) && drawable(a2, safe.prime));
  return { a1, a2, fits: drawn && missed.length === 0, missed };
}

function sharesOf(safe: Safe): number[] {
  return PEOPLE.map((x) => {
    const y = safe.secret + safe.a1 * x + safe.a2 * x * x;
    return safe.reckoning === "plain" ? y : y % safe.prime;
  });
}

const pointsOf = (safe: Safe): Point[] => {
  const shares = sharesOf(safe);
  return safe.present.map((x) => [x, shares[x - 1]] as const);
};

/** Everything the page shows of one safe. */
export function figures(safe: Safe): SafeFigures {
  check(safe);
  const points = pointsOf(safe);
  const possible: number[] = [];
  for (let guess = 0; guess < safe.prime; guess++) if (trialOf(safe, points, guess).fits) possible.push(guess);
  return {
    shares: sharesOf(safe),
    opened:
      points.length >= NEEDED
        ? openedBy(points.slice(0, NEEDED), safe.reckoning === "plain" ? null : safe.prime)
        : null,
    possible,
    trial: trialOf(safe, points, safe.guess),
  };
}

/** The trick's curves: from each of the numbers through the first two shares, in plain numbers, fractions allowed. */
export function fan(safe: Safe, guesses: readonly number[]): Trial[] {
  const plain: Safe = { ...safe, reckoning: "plain" };
  check(plain);
  const points = pointsOf(plain);
  return guesses.map((guess) => trialOf(plain, points, guess));
}

/** Every group of `size` of the people from `from` to `most`, in order. */
function groups(from: number, most: number, size: number): number[][] {
  if (size === 0) return [[]];
  const out: number[][] = [];
  for (let first = from; first <= most - size + 1; first++)
    for (const rest of groups(first + 1, most, size - 1)) out.push([first, ...rest]);
  return out;
}

/** The padlocks that let any `needed` of the `people` in and no fewer: one for every group one short of that. */
export function cabinet(people: number, needed: number): Cabinet {
  whole(people, ...CABINET_PEOPLE, "the people at the cabinet");
  whole(needed, LEAST_NEEDED, people, "those who open it");
  const without = groups(1, people, needed - 1);
  return { locks: without.length, keys: without.filter((group) => !group.includes(1)).length, without };
}
