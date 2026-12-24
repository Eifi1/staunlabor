/**
 * The one comes first most often, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/benford.py` — the law of the first and
 * the second digit, a number's digits read from its decimal form, the lists
 * (`benford-lists.ts`, the powers of two, the house numbers, the sticks broken
 * by Mulberry32), a list counted in another unit, the broken stick's exact law
 * from the gamma tail, and Pearson's χ² with its chance and its 5 % limit — held
 * to it by `simulate.test.ts`.
 *
 * Why here: every slider counts a list anew (a thousand sticks broken, two
 * thousand house numbers, in another unit) while the reader drags it, and the
 * trick's chart counts the countries at a hundred and eighty units. The digits
 * come from `toExponential(14)`, which rounds as Python's `.14e` does, so a
 * number has the same digits here as in the engine; the generator works on
 * 32-bit integers (`Math.imul`, `>>>`), so a seed breaks the same sticks. There
 * is no route; a change is made in Python first. Not ported: the page's start,
 * which comes with the defaults.
 */

import { BENFORD_AVERAGE, BENFORD_TABLE, CONSTANTS, COUNTRIES } from "./benford-lists";

export type BenfordData = "countries" | "constants" | "benford" | "powers" | "houses" | "stick";
export const DATA: readonly BenfordData[] = ["countries", "constants", "benford", "powers", "houses", "stick"];
/** Benford's groups, A to T, and his table's mean row. */
export const GROUPS: readonly string[] = [...Object.keys(BENFORD_TABLE), "mean"];
const FIRST: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SECOND: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Sticks broken at once, and the most breaks, powers and houses the engine takes. */
export const PIECES = 1000;
const MOST_BREAKS = 50;
const MOST_POWERS = 1000;
const MOST_HOUSES = 10_000;
/** A change of unit the engine takes: from a millionth to a million. */
const FACTOR_RANGE: readonly [number, number] = [1e-6, 1e6];
/** The level of the χ² test. */
export const LEVEL = 0.05;
/** Where the stick's sum over the decades stops. */
const TAIL = 1e-18;
const MASK = 0xffffffff;

/** What the page shows (the engine's `Setup`). */
export interface Setup {
  data: BenfordData;
  position: number;
  factor: number;
  group: string;
  powers: number;
  houses: number;
  breaks: number;
  seed: number;
}

/** A list's digits against the law: `counts` null for Benford's tables, the
 *  test null for his mean row and an empty list, `exact` the broken stick's. */
export interface Tally {
  digits: number[];
  numbers: number;
  counts: number[] | null;
  shares: number[];
  law: number[];
  exact: number[] | null;
  chi2: number | null;
  freedom: number;
  p: number | null;
  limit: number;
}

function whole(value: number, low: number, high: number, what: string): void {
  if (!Number.isInteger(value) || value < low || value > high) {
    throw new Error(`${what} is a whole number from ${low} to ${high}`);
  }
}

function placeDigits(position: number): readonly number[] {
  if (position !== 1 && position !== 2) throw new Error("the place is the first digit (1) or the second (2)");
  return position === 1 ? FIRST : SECOND;
}

function factorOk(factor: number): void {
  const [low, high] = FACTOR_RANGE;
  if (!(factor >= low && factor <= high)) throw new Error(`a change of unit is a factor from ${low} to ${high}`);
}

function written(x: number): string {
  if (!Number.isFinite(x) || x === 0) throw new Error("a number with digits is finite and not naught");
  return Math.abs(x).toExponential(14);
}

/** The chance of a first digit `d`: `log₁₀(1 + 1/d)`. */
function firstLaw(d: number): number {
  whole(d, 1, 9, "a first digit");
  return Math.log10(1.0 + 1.0 / d);
}

/** The chance of a second digit `b`: `Σ_{a=1}^{9} log₁₀(1 + 1/(10a + b))`. */
function secondLaw(b: number): number {
  whole(b, 0, 9, "a second digit");
  let total = 0.0;
  for (const a of FIRST) total += Math.log10(1.0 + 1.0 / (10 * a + b));
  return total;
}

/** The law's chance of every digit of the place. */
export function law(position = 1): number[] {
  return placeDigits(position).map((d) => (position === 1 ? firstLaw(d) : secondLaw(d)));
}

/** `|x|` with its point after the first digit, as its fifteen significant digits write it. */
export function significand(x: number): number {
  return Number(written(x).slice(0, 16));
}

/** The first or the second significant digit of `x`. */
export function digit(x: number, position = 1): number {
  placeDigits(position);
  const text = written(x);
  return Number(position === 1 ? text[0] : text[2]);
}

/** How many of `values` times `factor` have each digit of the place; noughts are left out. */
export function counts(values: readonly number[], position = 1, factor = 1.0): number[] {
  const digits = placeDigits(position);
  factorOk(factor);
  const out = new Array<number>(10).fill(0);
  for (const v of values) if (v !== 0) out[digit(v * factor, position)] += 1;
  return digits.map((d) => out[d]);
}

/** The powers of two `2⁰ … 2^{n−1}`, exact in floats. */
export function powers(n: number): number[] {
  whole(n, 1, MOST_POWERS, "the powers");
  const out: number[] = [];
  let v = 1.0;
  for (let k = 0; k < n; k++) {
    out.push(v);
    v *= 2;
  }
  return out;
}

/** The house numbers `1 … n`. */
export function houses(n: number): number[] {
  whole(n, 1, MOST_HOUSES, "the houses");
  return Array.from({ length: n }, (_, k) => k + 1);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** `count` sticks of a metre, each broken `breaks` times: at its `j`-th break
 *  stick `r` keeps the share `1 − u` of the seed's draw `r·MOST_BREAKS + j`. */
export function pieces(seed: number, breaks: number, count = PIECES): number[] {
  whole(seed, 0, MASK, "a seed");
  whole(breaks, 1, MOST_BREAKS, "the breaks");
  whole(count, 1, 10 * PIECES, "the sticks");
  const out: number[] = [];
  for (let r = 0; r < count; r++) {
    let length = 1.0;
    for (let j = 0; j < breaks; j++) length *= 1.0 - draw(seed, r * MOST_BREAKS + j);
    out.push(length);
  }
  return out;
}

/** `P(Y > y)` for `Y` the sum of `k` exponentials of mean one. */
function gammaTail(k: number, y: number): number {
  if (y <= 0) return 1.0;
  let term = 1.0;
  let total = 1.0;
  for (let i = 1; i < k; i++) {
    term *= y / i;
    total += term;
  }
  return Math.exp(-y) * total;
}

/** The chance that `frac(shift − Y/ln 10)` lies in `[lo, hi)`. */
function band(k: number, shift: number, lo: number, hi: number): number {
  const ln10 = Math.log(10.0);
  let total = 0.0;
  for (let j = Math.floor(lo - shift) + 1; ; j++) {
    const near = gammaTail(k, Math.max(0.0, shift - hi + j) * ln10);
    total += near - gammaTail(k, (shift - lo + j) * ln10);
    if (near < TAIL) return total;
  }
}

/** The exact chance of every digit of the place of a stick of a metre broken
 *  `breaks` times, its length times `factor`. */
export function brokenLaw(breaks: number, factor = 1.0, position = 1): number[] {
  const digits = placeDigits(position);
  whole(breaks, 1, MOST_BREAKS, "the breaks");
  factorOk(factor);
  // Python's `%` on floats: the remainder, moved up by one where it is below naught.
  const rest = Math.log10(factor) % 1.0;
  const shift = rest < 0 ? rest + 1.0 : rest;
  return digits.map((d) => {
    if (position === 1) return band(breaks, shift, Math.log10(d), Math.log10(d + 1));
    let total = 0.0;
    for (const a of FIRST) total += band(breaks, shift, Math.log10(a + d / 10), Math.log10(a + (d + 1) / 10));
    return total;
  });
}

/** `ln Γ(s)` for `s` whole or a half, as a sum of logarithms. */
function logGamma(s: number): number {
  let total = 0.0;
  if (s === Math.round(s)) {
    for (let i = 1; i < Math.round(s); i++) total += Math.log(i);
    return total;
  }
  for (let i = 0; i < Math.round(s - 0.5); i++) total += Math.log(i + 0.5);
  return 0.5 * Math.log(Math.PI) + total;
}

/** The series for the lower tail, `Σ xⁿ/(s(s+1)…(s+n))`. */
function lowerSeries(s: number, x: number): number {
  let term = 1.0 / s;
  let total = term;
  let a = s;
  for (let i = 0; i < 1000; i++) {
    a += 1;
    term *= x / a;
    total += term;
    if (Math.abs(term) < Math.abs(total) * 1e-16) break;
  }
  return total;
}

/** Lentz's continued fraction for the upper tail. */
function upperFraction(s: number, x: number): number {
  const tiny = 1e-300;
  let b = x + 1 - s;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    d = Math.abs(d) > tiny ? d : tiny;
    c = b + an / c;
    c = Math.abs(c) > tiny ? c : tiny;
    d = 1 / d;
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-15) break;
  }
  return h;
}

/** The chance that χ² with `freedom` degrees of freedom is `chi2` or more: `Q(f/2, χ²/2)`. */
export function pValue(chi2: number, freedom: number): number {
  whole(freedom, 1, 100, "the degrees of freedom");
  if (!(chi2 >= 0) || !Number.isFinite(chi2)) throw new Error("χ² is naught or more");
  const s = freedom / 2;
  const x = chi2 / 2;
  if (x === 0) return 1.0;
  const front = Math.exp(-x + s * Math.log(x) - logGamma(s));
  return x < s + 1 ? 1.0 - front * lowerSeries(s, x) : front * upperFraction(s, x);
}

/** The χ² that `freedom` degrees of freedom reach by chance with `level`, by bisection. */
export function limit(freedom: number, level = LEVEL): number {
  if (!(level > 0 && level < 1)) throw new Error("a level is between naught and one");
  let low = 0.0;
  let high = 1000.0;
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    if (pValue(mid, freedom) > level) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** Pearson's `N·Σ (p̂ − P)²/P` of `numbers` numbers whose digits have these `shares`. */
export function chiSquare(shares: readonly number[], numbers: number, position = 1): number {
  const expected = law(position);
  if (shares.length !== expected.length) throw new Error("a share for every digit of the place");
  whole(numbers, 0, 1e9, "the numbers");
  let total = 0.0;
  shares.forEach((p, i) => {
    total += (p - expected[i]) ** 2 / expected[i];
  });
  return numbers * total;
}

/** The numbers of a list (not of Benford's tables, which are shares). */
export function values(setup: Setup): readonly number[] {
  switch (setup.data) {
    case "countries":
      return COUNTRIES;
    case "constants":
      return CONSTANTS;
    case "powers":
      return powers(setup.powers);
    case "houses":
      return houses(setup.houses);
    case "stick":
      return pieces(setup.seed, setup.breaks);
    default:
      throw new Error(`no numbers for the list ${setup.data}`);
  }
}

function benfordTally(setup: Setup): Tally {
  if (setup.position !== 1) throw new Error("Benford's tables count first digits only");
  if (!GROUPS.includes(setup.group)) throw new Error(`Benford's group is one of ${GROUPS.join(", ")}`);
  const [printed, numbers] = setup.group === "mean" ? BENFORD_AVERAGE : BENFORD_TABLE[setup.group];
  const shares = printed.map((p) => p / 100);
  const chi2 = setup.group === "mean" ? null : chiSquare(shares, numbers);
  const freedom = FIRST.length - 1;
  return {
    digits: [...FIRST],
    numbers,
    counts: null,
    shares,
    law: law(1),
    exact: null,
    chi2,
    freedom,
    p: chi2 === null ? null : pValue(chi2, freedom),
    limit: limit(freedom),
  };
}

/** The list's digits of the place, counted, against the law, with the test. */
export function tally(setup: Setup): Tally {
  if (!DATA.includes(setup.data)) throw new Error(`a list is one of ${DATA.join(", ")}`);
  if (setup.data === "benford") return benfordTally(setup);
  const digits = placeDigits(setup.position);
  const found = counts(values(setup), setup.position, setup.factor);
  const numbers = found.reduce((a, b) => a + b, 0);
  const shares = found.map((c) => (numbers ? c / numbers : 0.0));
  const chi2 = numbers ? chiSquare(shares, numbers, setup.position) : null;
  const freedom = digits.length - 1;
  return {
    digits: [...digits],
    numbers,
    counts: found,
    shares,
    law: law(setup.position),
    exact: setup.data === "stick" ? brokenLaw(setup.breaks, setup.factor, setup.position) : null,
    chi2,
    freedom,
    p: chi2 === null ? null : pValue(chi2, freedom),
    limit: limit(freedom),
  };
}
