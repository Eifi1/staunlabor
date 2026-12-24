/**
 * The padlock anyone can close, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/public_key.py` — the lock `m^e mod n`, its secret key by Euclid's
 * algorithm, the powers' steps, the burglar's lock of 4 to 15 digits, the long locks' work and the trick's powers —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the lock follows every step of a slider. Every whole number stays below 2⁵³: only the play's small
 * locks (`n` below 9409) are raised to a power; of the burglar's, with up to 15 digits, only the key and its steps are
 * worked out. There is no route; a change is made in Python first.
 */

/** The primes the play offers: 17 divides none of them less one, so 17 always has a key. */
export const PRIMES: readonly number[] = [
  11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
];
/** The public exponent. */
export const E = 17;

/** The burglar's locks: two primes for each number of digits. */
export const RACE_PRIMES: Readonly<Record<string, readonly [number, number]>> = {
  4: [89, 97],
  5: [311, 313],
  6: [991, 997],
  7: [3121, 3137],
  8: [9967, 9973],
  9: [31601, 31607],
  10: [99989, 99991],
  11: [316219, 316223],
  12: [999979, 999983],
  13: [3162253, 3162277],
  14: [9999973, 9999991],
  15: [31622741, 31622743],
};
/** The page's burglar divides this often a second. */
export const RACE_PER_S = 1e6;

/** The long locks' digits. */
export const LEAST_LENGTH = 50;
export const MOST_LENGTH = 617;
/** The divisions of a long lock a second, and the 1978 paper's steps. */
export const DIVISIONS_PER_S = 1e9;
export const PAPER_PER_S = 1e6;
export const YEAR_S = 365.25 * 86_400;

/** Numbers of the public contest that have been split: digits and year, RSA-200 and RSA-896. */
export const BROKEN: readonly (readonly [number, number])[] = [
  [200, 2005],
  [270, 2026],
];

/** The trick's lock, 11 · 13, and the number whose powers it shows. */
export const ROUND_N = 143;
export const ROUND_BASE = 2;

/** One step of a power: a square or times the base, and the remainder after it. */
export interface Step {
  kind: "square" | "times";
  value: number;
}

export interface PadlockFigures {
  /** Public: the product, and what the lock makes of `m`. */
  n: number;
  c: number;
  /** Secret: the period of the powers, and the key. */
  period: number;
  d: number;
  /** What the secret key makes of `c`, and what the public number makes of it. */
  opened: number;
  twice: number;
  lock_steps: Step[];
  open_steps: Step[];
}

/** A lock to break: its primes, the product, the key, the owner's steps, the burglar's divisions. */
interface Contest {
  p: number;
  q: number;
  n: number;
  d: number;
  steps: number;
  divisions: number;
}

/** A long lock's work, the large numbers as powers of ten. */
interface LongLock {
  most_steps: number;
  divisions_log10: number;
  division_years_log10: number;
  paper_log10: number;
  paper_years_log10: number;
}

function whole(value: number, least: number, most: number, what: string): void {
  if (!Number.isInteger(value) || value < least || value > most)
    throw new Error(`${what}: a whole number from ${least} to ${most}`);
}

/** `λ = lcm(p − 1, q − 1)`. */
function period(p: number, q: number): number {
  let [a, b] = [p - 1, q - 1];
  while (b) [a, b] = [b, a % b];
  return ((p - 1) / a) * (q - 1);
}

/** The `d` below `modulus` with `e·d mod modulus = 1`, by Euclid's algorithm. */
function inverse(e: number, modulus: number): number {
  let [rest, nextRest] = [modulus, e % modulus];
  let [factor, nextFactor] = [0, 1];
  while (nextRest) {
    const over = rest % nextRest;
    const times = (rest - over) / nextRest;
    [rest, nextRest] = [nextRest, over];
    [factor, nextFactor] = [nextFactor, factor - times * nextFactor];
  }
  if (rest !== 1) throw new Error("the two numbers have a common divisor: there is no key");
  return ((factor % modulus) + modulus) % modulus;
}

/** `base^exponent mod modulus` along the exponent's binary digits after the first. */
function powerSteps(base: number, exponent: number, modulus: number): Step[] {
  let value = base;
  const steps: Step[] = [];
  for (const digit of exponent.toString(2).slice(1)) {
    value = (value * value) % modulus;
    steps.push({ kind: "square", value });
    if (digit === "1") {
      value = (value * base) % modulus;
      steps.push({ kind: "times", value });
    }
  }
  return steps;
}

/** Everything the page shows of one lock and one number. */
export function figures(p: number, q: number, m: number): PadlockFigures {
  if (!PRIMES.includes(p) || !PRIMES.includes(q) || p === q)
    throw new Error(`the lock needs two different primes from ${PRIMES[0]} to ${PRIMES[PRIMES.length - 1]}`);
  const n = p * q;
  whole(m, 0, n - 1, "the number to lock up");
  const around = period(p, q);
  const d = inverse(E, around);
  const last = (steps: Step[]) => steps[steps.length - 1].value;
  const lock_steps = powerSteps(m, E, n);
  const c = last(lock_steps);
  const open_steps = powerSteps(c, d, n);
  return {
    n,
    c,
    period: around,
    d,
    opened: last(open_steps),
    twice: last(powerSteps(c, E, n)),
    lock_steps,
    open_steps,
  };
}

/** The lock of so many digits, and what it costs its owner to open and the burglar to break. */
export function contest(digits: number): Contest {
  const lengths = Object.keys(RACE_PRIMES).map(Number);
  whole(digits, Math.min(...lengths), Math.max(...lengths), "the digits of the burglar's lock");
  const [p, q] = RACE_PRIMES[digits];
  const d = inverse(E, period(p, q));
  const binary = d.toString(2);
  const ones = [...binary].filter((x) => x === "1").length;
  return { p, q, n: p * q, d, steps: binary.length - 1 + ones - 1, divisions: 1 + (p - 1) / 2 };
}

/** The work at a lock of `length` digits, `n` taken as `10^length`. */
export function longLock(length: number): LongLock {
  whole(length, LEAST_LENGTH, MOST_LENGTH, "the digits of the long lock");
  const lnN = length * Math.log(10);
  const divisions = length / 2 - Math.log10(2);
  const paper = Math.sqrt(lnN * Math.log(lnN)) / Math.log(10);
  return {
    most_steps: Math.floor(2 * length * Math.log2(10)),
    divisions_log10: divisions,
    division_years_log10: divisions - Math.log10(DIVISIONS_PER_S * YEAR_S),
    paper_log10: paper,
    paper_years_log10: paper - Math.log10(PAPER_PER_S * YEAR_S),
  };
}

/** The trick's powers `2¹, 2², …` modulo 143, `count` of them. */
export function roundTrip(count: number): number[] {
  whole(count, 1, 1000, "the powers shown");
  const powers = [ROUND_BASE];
  while (powers.length < count) powers.push((powers[powers.length - 1] * ROUND_BASE) % ROUND_N);
  return powers;
}
