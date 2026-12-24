/**
 * The sieve of primes, in the browser: a port of
 * `backend/staunlabor/domain/experiments/prime_sieve.py` — the table struck out
 * number by number and what is surely prime by then, Euclid's product plus one
 * taken apart, and how many primes there are against two estimates — held to it
 * by `simulate.test.ts`.
 *
 * Why here: every click on the table strikes and counts anew. The numbers are
 * whole and below 10¹², which a double holds exactly. Not ported: the
 * Euclid–Mullin sequence, which the reader makes by hand, and the digits of the
 * largest known prime, which the engine's tests count. A change to the model is
 * made in Python first.
 */

export const LEAST_HIGHEST = 30;
export const MOST_HIGHEST = 1000;
export const LEAST_COLUMNS = 4;
export const MOST_COLUMNS = 30;
const MOST_NUMBER = 1e12;
const MOST_COUNTED = 1e6;
const BILLION = 1e9;
const BILLION_PRIMES = 50_847_534;
const EULER_GAMMA = 0.5772156649015329;

/** The engine's `Sieve`: the table after some numbers have been taken. */
export interface Sieve {
  /** For each number from 0 on: the taken number that struck it, 0 if it stands. */
  struck_by: readonly number[];
  /** For each number taken: how many it struck that stood until then. */
  fresh: readonly number[];
  left: number;
  /** The smallest number that stands and has not been taken. */
  next: number;
  /** How many stand below its square: these are prime. */
  sure: number;
  twins: number;
  /** Only primes are left. */
  done: boolean;
}

function checkHighest(highest: number): void {
  if (!(Number.isInteger(highest) && highest >= LEAST_HIGHEST && highest <= MOST_HIGHEST))
    throw new Error(`the table ends between ${LEAST_HIGHEST} and ${MOST_HIGHEST}`);
}

/** Refuses a start the engine's `Table` would refuse. */
export function checkTable(table: { highest: number; columns: number; primes: readonly number[] }): void {
  checkHighest(table.highest);
  if (!(Number.isInteger(table.columns) && table.columns >= LEAST_COLUMNS && table.columns <= MOST_COLUMNS))
    throw new Error(`a row holds ${LEAST_COLUMNS} to ${MOST_COLUMNS} numbers`);
  productOf(table.primes);
}

export function sieve(highest: number, taken: readonly number[]): Sieve {
  checkHighest(highest);
  if (new Set(taken).size !== taken.length || taken.some((k) => !(Number.isInteger(k) && k >= 2 && k <= highest)))
    throw new Error("a number is taken once, and from 2 to the table's last");
  const struckBy = Array.from({ length: highest + 1 }, () => 0);
  const fresh = taken.map((k) => {
    let count = 0;
    for (let n = 2 * k; n <= highest; n += k) {
      if (struckBy[n] !== 0) continue;
      struckBy[n] = k;
      count++;
    }
    return count;
  });
  const standing: number[] = [];
  for (let n = 2; n <= highest; n++) if (struckBy[n] === 0) standing.push(n);
  const next = standing.find((n) => !taken.includes(n)) ?? highest + 1;
  const sure = new Set(standing.filter((n) => n < next ** 2));
  return {
    struck_by: struckBy,
    fresh,
    left: standing.length,
    next,
    sure: sure.size,
    twins: [...sure].filter((n) => sure.has(n + 2)).length,
    done: next ** 2 > highest,
  };
}

/** The primes a number is a product of, the smallest first, each as often as it divides. */
function factors(number: number): number[] {
  if (!(Number.isInteger(number) && number >= 2 && number <= MOST_NUMBER))
    throw new Error("a number from 2 to 10¹² is taken apart");
  const found: number[] = [];
  let rest = number;
  for (let p = 2; p * p <= rest; p += p === 2 ? 1 : 2) {
    while (rest % p === 0) {
      found.push(p);
      rest /= p;
    }
  }
  return rest > 1 ? [...found, rest] : found;
}

/** Whether the list can take one more prime: its product stays small enough to take apart. */
export const fits = (primes: readonly number[], more: number): boolean =>
  primes.reduce((product, p) => product * p, more) < MOST_NUMBER;

function productOf(primes: readonly number[]): number {
  if (primes.some((p) => !(p >= 2)) || !fits(primes, 1)) throw new Error("the list's product stays below 10¹²");
  if (new Set(primes).size !== primes.length || primes.some((p) => factors(p).length !== 1))
    throw new Error("the list holds primes, each once");
  return primes.reduce((product, p) => product * p, 1);
}

/** What Euclid's product plus one shows of a list of primes: the engine's `Missing`. */
export interface Missing {
  product: number;
  number: number;
  /** How often each prime of the list goes into it; 1 is left over each time. */
  parts: number[];
  /** The primes it is a product of, none of them on the list. */
  factors: number[];
}

export function missing(primes: readonly number[]): Missing {
  const product = productOf(primes);
  return { product, number: product + 1, parts: primes.map((p) => product / p), factors: factors(product + 1) };
}

/** π(x): the primes up to `x`, counted with the sieve; for 10⁹ as published. */
export function countPrimes(x: number): number {
  if (x === BILLION) return BILLION_PRIMES;
  if (!(Number.isInteger(x) && x >= 2 && x <= MOST_COUNTED)) throw new Error("primes are counted up to a million");
  const struck = new Uint8Array(x + 1);
  let count = 0;
  for (let p = 2; p <= x; p++) {
    if (struck[p]) continue;
    count++;
    for (let n = p * p; n <= x; n += p) struck[n] = 1;
  }
  return count;
}

function checkEstimate(x: number): void {
  if (!(x >= 2 && x <= BILLION)) throw new Error("estimates run from 2 to 10⁹");
}

/** x/ln x. */
export function simpleEstimate(x: number): number {
  checkEstimate(x);
  return x / Math.log(x);
}

/** li(x), the integral of 1/ln t from 0, from its series. */
export function logIntegral(x: number): number {
  checkEstimate(x);
  const u = Math.log(x);
  let total = EULER_GAMMA + Math.log(u);
  let power = 1;
  for (let k = 1; k < 200; k++) {
    power *= u / k;
    total += power / k;
  }
  return total;
}
