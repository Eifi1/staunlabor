/**
 * The port of `domain/experiments/binary_search.py`: a whole number found by
 * asking whether it is greater than another one. The page asks it for the next
 * cut, what an answer leaves, the answer of somebody who has settled on no
 * number, and how many questions a way of cutting takes.
 *
 * Held to the engine by `engine-cases.json` (`simulate.test.ts`). Every length up
 * to ten thousand million, times the share in per cent, is a whole number a
 * double holds exactly, so nothing here is rounded but the average's division.
 */

const LEAST_NUMBERS = 2;
const MOST_NUMBERS = 10_000_000_000;
/** The lower part's share of what is left, per cent. */
export const LEAST_SHARE = 5;
export const MOST_SHARE = 50;

/** The numbers still possible, both ends included. */
export interface Span {
  low: number;
  high: number;
}

/** The questions a way of cutting takes: at most, and on average over all numbers. */
interface Effort {
  most: number;
  average: number;
}

function check(numbers: number, share = MOST_SHARE): void {
  if (!(Number.isInteger(numbers) && numbers >= LEAST_NUMBERS && numbers <= MOST_NUMBERS))
    throw new RangeError(`the numbers are ${LEAST_NUMBERS} to ${MOST_NUMBERS}`);
  if (!(Number.isInteger(share) && share >= LEAST_SHARE && share <= MOST_SHARE))
    throw new RangeError(`the lower part gets ${LEAST_SHARE} to ${MOST_SHARE} per cent`);
}

export const sizeOf = ({ low, high }: Span): number => high - low + 1;

/** How many of `size` numbers the lower part gets. */
const lower = (size: number, share: number): number => Math.max(1, Math.floor((size * share) / 100));

/** The `m` of the next question, "greater than `m`?". */
export function middle(span: Span, share = MOST_SHARE): number {
  if (sizeOf(span) < 2) throw new RangeError("one number is left: there is nothing to ask");
  return span.low + lower(sizeOf(span), share) - 1;
}

/** What is left after "greater than `cut`?". */
export function answered(span: Span, cut: number, greater: boolean): Span {
  if (!(cut >= span.low && cut < span.high)) throw new RangeError("the question has to cut what is left in two");
  return greater ? { low: cut + 1, high: span.high } : { low: span.low, high: cut };
}

/** The answer that leaves the larger part; no, where both are alike. */
export const dodged = (span: Span, cut: number): boolean => span.high - cut > cut - span.low + 1;

/** The fewest questions that are sure to find one of so many: `⌈log₂ n⌉`. */
export function least(numbers: number): number {
  let q = 0;
  while (2 ** q < numbers) q += 1;
  return q;
}

/** Counted through the lengths of what is left, each length once. */
export function effort(numbers: number, share = MOST_SHARE): Effort {
  check(numbers, share);
  const known = new Map<number, readonly [number, number]>([[1, [0, 0]]]);
  const of = (size: number): readonly [number, number] => {
    const there = known.get(size);
    if (there) return there;
    const low = lower(size, share);
    const [deepA, sumA] = of(low);
    const [deepB, sumB] = of(size - low);
    const found = [1 + Math.max(deepA, deepB), size + sumA + sumB] as const;
    known.set(size, found);
    return found;
  };
  const [most, total] = of(numbers);
  return { most, average: total / numbers };
}

/** Looks on average, one entry after another until it is found. */
export function oneByOne(numbers: number): number {
  check(numbers);
  return (numbers + 1) / 2;
}

/** The fewest questions if at most one answer may be a lie (Pelc 1987). */
export function withALie(numbers: number): number {
  check(numbers);
  let q = 1;
  while (numbers * (q + 1) > 2 ** q - (numbers % 2 ? q - 1 : 0)) q += 1;
  return q;
}
