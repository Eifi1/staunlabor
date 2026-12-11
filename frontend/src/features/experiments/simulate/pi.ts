/**
 * Your birthday in π, in the browser: a port of the closed forms of
 * `backend/staunlabor/domain/experiments/pi_digits.py` — the chance to find a
 * string among so many decimals, a string's borders and how long it waits, a
 * date's two strings — and the first decimals, for the overview's preview, held
 * to it by `simulate.test.ts`.
 *
 * Why here: the chart of the chance against the decimals searched and the
 * table of waits answer as the page draws them, with no round trip. What is
 * not here is the million: the server computes it once a process and answers
 * where a date stands (`POST /experiments/pi`); the browser never downloads it.
 * The preview's first thousand decimals are the same series in whole numbers
 * (BigInt), split in halves as the engine splits them, its square root by
 * Newton's steps in whole numbers too: a few milliseconds, and the same digits.
 */

/** The decimals the page searches, and the exhibit's station. */
export const DECIMALS = 1_000_000;
export const STATION_DECIMALS = 10_000_000;
/** The longest string the chance is asked for (the engine's), and a date's two lengths. */
const LONGEST = 12;
export const SHORT_DATE = 6;
export const LONG_DATE = 8;
/** The strings the page tabulates. */
export const EXAMPLES = ["123456", "111111", "121212", "123123", "999999"] as const;
/** The years the random dates span, and the page's count of dates found. */
export const FIRST_YEAR = 1925;
export const LAST_YEAR = 2024;
/** The most decimals the browser computes itself. */
const BROWSER_DECIMALS = 2000;

/** The chance that a string of `length` digits stands among `count` random
 *  decimals: `1 − exp(−(N − k + 1)/10^k)`, the Poisson approximation. */
export function foundChance(count: number, length: number): number {
  if (!(length >= 1 && length <= LONGEST)) throw new RangeError(`a string of 1 to ${LONGEST} digits`);
  if (count < 0) throw new RangeError("a count of decimals is not negative");
  const places = count - length + 1;
  return places > 0 ? -Math.expm1(-places / 10 ** length) : 0;
}

/** The lengths `L` from 1 to `k − 1` whose first `L` digits are also its last. */
export function borders(string: string): number[] {
  const out: number[] = [];
  for (let n = 1; n < string.length; n++) if (string.slice(0, n) === string.slice(-n)) out.push(n);
  return out;
}

/** How many random digits are read on average until `string` first appears:
 *  `10^k` plus `10^L` for each of its borders. */
export function expectedWait(string: string): number {
  return borders(string).reduce((sum, n) => sum + 10 ** n, 10 ** string.length);
}

const leap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** A date as `DDMMYY` and `DDMMYYYY`; `null` for a day the calendar does not
 *  have, which the engine refuses. */
export function dateStrings(day: number, month: number, year: number): [string, string] | null {
  if (![day, month, year].every(Number.isInteger) || year < 1 || year > 9999 || month < 1 || month > 12) return null;
  const last = month === 2 && leap(year) ? 29 : MONTH_DAYS[month - 1];
  if (day < 1 || day > last) return null;
  const two = (n: number) => String(n).padStart(2, "0");
  const dm = two(day) + two(month);
  return [dm + two(year % 100), dm + String(year).padStart(4, "0")];
}

// ── the first decimals ──────────────────────────────────────────────────────

const A = 13591409n;
const B = 545140134n;
const C3_24 = 640320n ** 3n / 24n;
/** Decimals each term adds: log10(640320³/1728). */
const PER_TERM = Math.log10(640320 ** 3 / 1728);
/** Digits computed past those asked for. */
const GUARD = 10;

/** `P`, `Q`, `T` of the terms `a … b − 1`, two halves joined as the engine
 *  joins them. */
function terms(a: number, b: number): [bigint, bigint, bigint] {
  if (b - a === 1) {
    const k = BigInt(a);
    const p = a === 0 ? 1n : (6n * k - 5n) * (2n * k - 1n) * (6n * k - 1n);
    const q = a === 0 ? 1n : k * k * k * C3_24;
    const t = p * (A + B * k);
    return [p, q, a % 2 === 1 ? -t : t];
  }
  const m = Math.floor((a + b) / 2);
  const [p1, q1, t1] = terms(a, m);
  const [p2, q2, t2] = terms(m, b);
  return [p1 * p2, q1 * q2, q2 * t1 + p1 * t2];
}

/** The whole square root of `n`, by Newton's steps from above. */
function wholeRoot(n: bigint): bigint {
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/** The first `count` decimals of π, after the point: `π = 426880·√10005·Q/T`
 *  in whole numbers, `GUARD` digits past them. */
export function decimals(count: number): string {
  if (!(Number.isInteger(count) && count >= 1 && count <= BROWSER_DECIMALS)) {
    throw new RangeError(`1 to ${BROWSER_DECIMALS} decimals`);
  }
  const one = 10n ** BigInt(count + GUARD);
  const [, q, t] = terms(0, Math.floor(count / PER_TERM) + 2);
  const scaled = (426880n * wholeRoot(10005n * one * one) * q) / t;
  return scaled.toString().slice(1, 1 + count);
}
