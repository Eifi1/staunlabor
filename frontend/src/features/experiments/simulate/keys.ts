/**
 * A secret agreed in public, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/key_exchange.py` — the exchange with
 * its small prime, the power by squaring and multiplying with its steps
 * counted, the base's powers until they come round, the listener's tries and
 * her shorter way (Shanks' baby steps and giant steps), somebody in the middle,
 * the contest with a larger prime and the estimate for primes up to 256 binary
 * digits — held to it by `simulate.test.ts`.
 *
 * Why here: every step of a slider changes the numbers called and the way round
 * the clock. The products stay below 2⁵³ (primes of at most 26 binary digits),
 * so a double holds them whole. No route; a change is made in Python first. Not
 * ported: the exhibit's start, which comes with the defaults, and the record's
 * figures, which the text states.
 */

const LEAST_PRIME = 5;
const MOST_PRIME = 101;
const MOST_MODULUS = 94_906_265;
export const LEAST_BITS = 5;
export const MOST_DUEL_BITS = 26;
export const MOST_BITS = 256;
export const TRIES_PER_S = 1e9;
export const YEAR_S = 365.25 * 86_400;

/** For 5 to 26 binary digits the largest safe prime and its least primitive root. */
const DUEL_PRIMES: Record<number, readonly [number, number]> = {
  5: [23, 5],
  6: [59, 2],
  7: [107, 2],
  8: [227, 2],
  9: [503, 5],
  10: [1_019, 2],
  11: [2_039, 7],
  12: [4_079, 11],
  13: [8_147, 2],
  14: [16_223, 5],
  15: [32_603, 2],
  16: [65_267, 2],
  17: [130_787, 2],
  18: [262_127, 5],
  19: [524_243, 2],
  20: [1_048_343, 5],
  21: [2_097_143, 5],
  22: [4_194_287, 5],
  23: [8_388_287, 5],
  24: [16_776_899, 2],
  25: [33_553_799, 11],
  26: [67_108_187, 2],
};

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;

/** The engine's `Exchange`: the public prime and base, the two secrets, and that of somebody in the middle. */
export interface Exchange {
  p: number;
  g: number;
  a: number;
  b: number;
  m: number;
}

/** The engine's `Power`: a power modulo a number and the work it took. */
interface Power {
  value: number;
  squarings: number;
  multiplications: number;
}

/** The engine's `Leaps`: the exponent found, the table's length, the leaps, the place in the table. */
interface Leaps {
  exponent: number;
  table: number;
  leaps: number;
  place: number;
}

/** The engine's `Figures`: everything the page shows of one exchange. */
export interface KeyFigures {
  call_a: number;
  call_b: number;
  key: number;
  order: number;
  roots: number;
  steps: number;
  tries: number;
  leaps: Leaps;
  call_m: number;
  key_a: number;
  key_b: number;
}

/** The engine's `Duel`: an exchange with a larger prime, Anna's work against the listener's. */
interface Duel {
  p: number;
  g: number;
  a: number;
  b: number;
  call_a: number;
  call_b: number;
  key: number;
  steps: number;
  tries: number;
  leaps: Leaps;
}

/** The engine's `Work`: the estimate for a prime of so many binary digits. */
interface Work {
  most_steps: number;
  tries_log10: number;
  leaps_log10: number;
  years_log10: number;
}

function whole(value: number, least: number, most: number, what: string): void {
  if (!Number.isInteger(value) || value < least || value > most)
    throw new Error(`${what}: a whole number from ${least} to ${most}`);
}

function isPrime(n: number): boolean {
  if (n < 4) return n > 1;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

/** The primes the play offers. */
export function primes(): number[] {
  const out: number[] = [];
  for (let n = LEAST_PRIME; n <= MOST_PRIME; n++) if (isPrime(n)) out.push(n);
  return out;
}

/** `base^exponent mod modulus` along the exponent's binary digits, the highest first. */
function power(base: number, exponent: number, modulus: number): Power {
  whole(modulus, 2, MOST_MODULUS, "a modulus");
  whole(base, 1, modulus - 1, "a base");
  whole(exponent, 1, MOST_MODULUS, "an exponent");
  let value = base;
  let squarings = 0;
  let multiplications = 0;
  let bit = 1;
  while (bit * 2 <= exponent) bit *= 2;
  while (bit > 1) {
    bit /= 2;
    value = (value * value) % modulus;
    squarings += 1;
    if (Math.floor(exponent / bit) % 2 === 1) {
      value = (value * base) % modulus;
      multiplications += 1;
    }
  }
  return { value, squarings, multiplications };
}

/** The base's powers `g¹, g² …` until they come round to 1, the 1 the last. */
export function cycle(p: number, g: number): number[] {
  whole(g, 1, p - 1, "a base");
  const out = [g];
  while (out[out.length - 1] !== 1) out.push((out[out.length - 1] * g) % p);
  return out;
}

function tries(p: number, g: number, call: number): number {
  const at = cycle(p, g).indexOf(call);
  if (at < 0) throw new Error("no power of the base is this number");
  return at + 1;
}

/** Baby steps and giant steps to the exponent: the table's powers, then leaps back from `call`. */
function leaps(p: number, g: number, call: number): Leaps {
  whole(call, 1, p - 1, "a number called");
  const table = Math.floor(Math.sqrt(p - 2)) + 1;
  const places = new Map<number, number>();
  let value = 1;
  for (let j = 0; j < table; j++) {
    if (!places.has(value)) places.set(value, j);
    value = (value * g) % p;
  }
  // value is g^table; its inverse is value^(p − 2), after Fermat.
  const back = power(value, p - 2, p).value;
  let at = call;
  for (let i = 0; i < table; i++) {
    const place = places.get(at);
    if (place !== undefined) return { exponent: i * table + place, table, leaps: i, place };
    at = (at * back) % p;
  }
  throw new Error("no power of the base is this number");
}

/** The play's bounds: a prime it offers, a base from 2, exponents from 1 to `p − 1`. */
function check(e: Exchange): void {
  whole(e.p, LEAST_PRIME, MOST_PRIME, "the prime");
  if (!isPrime(e.p)) throw new Error(`${e.p} is no prime`);
  whole(e.g, 2, e.p - 1, "the base");
  for (const value of [e.a, e.b, e.m]) whole(value, 1, e.p - 1, "a secret");
}

/** Everything the page shows of one exchange. */
export function figures(e: Exchange): KeyFigures {
  check(e);
  const called = power(e.g, e.a, e.p);
  const call_b = power(e.g, e.b, e.p).value;
  const call_m = power(e.g, e.m, e.p).value;
  let roots = 0;
  for (let g = 1; g < e.p; g++) if (cycle(e.p, g).length === e.p - 1) roots += 1;
  return {
    call_a: called.value,
    call_b,
    key: power(call_b, e.a, e.p).value,
    order: cycle(e.p, e.g).length,
    roots,
    steps: called.squarings + called.multiplications,
    tries: tries(e.p, e.g, called.value),
    leaps: leaps(e.p, e.g, called.value),
    call_m,
    key_a: power(call_m, e.a, e.p).value,
    key_b: power(call_m, e.b, e.p).value,
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Two secrets drawn from 2 to `p − 2`: 1 and `p − 1` would give themselves away. */
export function secrets(p: number, seed: number): [number, number] {
  whole(p, LEAST_PRIME, MOST_MODULUS, "the prime");
  whole(seed, 0, MASK, "a seed");
  return [2 + Math.floor(draw(seed, 0) * (p - 3)), 2 + Math.floor(draw(seed, 1) * (p - 3))];
}

/** An exchange with the largest safe prime of `bits` binary digits. */
export function duel(bits: number, seed: number): Duel {
  whole(bits, LEAST_BITS, MOST_DUEL_BITS, "the length of the prime");
  const [p, g] = DUEL_PRIMES[bits];
  const [a, b] = secrets(p, seed);
  const called = power(g, a, p);
  const call_b = power(g, b, p).value;
  return {
    p,
    g,
    a,
    b,
    call_a: called.value,
    call_b,
    key: power(call_b, a, p).value,
    steps: called.squarings + called.multiplications,
    // g is a primitive root, so no smaller exponent gives A.
    tries: a,
    leaps: leaps(p, g, called.value),
  };
}

/** Diffie and Hellman's estimate for a prime just below `2^bits`. */
export function work(bits: number): Work {
  whole(bits, LEAST_BITS, MOST_BITS, "the length of the prime");
  const shorter = (bits / 2) * Math.log10(2);
  return {
    most_steps: 2 * bits,
    tries_log10: bits * Math.log10(2),
    leaps_log10: shorter,
    years_log10: shorter - Math.log10(TRIES_PER_S * YEAR_S),
  };
}
