/**
 * The fingerprint of a text, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hash_avalanche.py`: SHA-256 round
 * by round for two texts, how their difference spreads, and the search for a second text with the same shortened fingerprint; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the fingerprints follow every letter the reader types. SHA-256's constants are those of the chain of blocks (`blockchain.ts`),
 * which works them out too; its own calculation has only the end of the rounds, and here they are looked into. A change to the model is made
 * in Python first.
 */

import { ROUND, START, turn } from "./blockchain";

export const ROUNDS = 64;
export const BITS = 256;
export const MOST_BYTES = 55;
export const LEAST_SHORT = 4;
export const MOST_SHORT = 12;

/** The engine's `Setup`. */
export interface Setup {
  text: string;
  changed: string;
  rounds: number;
  short_bits: number;
}

/** The engine's `Look`. */
export interface Look {
  first: number[];
  second: number[];
  course: number[];
  trail: [number, number][];
  first_sum: number;
  second_sum: number;
}

/** The engine's `Sweep`. */
interface Sweep {
  flips: number;
  low: number;
  mean: number;
  high: number;
}

/** The engine's `Luck`. */
export interface Luck {
  own: number;
  match: number;
  match_mean: number;
  twin: number;
  twins: number;
  twins_mean: number;
}

const bytesOf = (text: string) => new TextEncoder().encode(text);

/** What of a text fits into one block: whole characters from its beginning. */
export function fitting(text: string): string {
  const characters = [...text];
  while (bytesOf(characters.join("")).length > MOST_BYTES) characters.pop();
  return characters.join("");
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusal. */
function checkSetup(s: Setup): void {
  if (Math.max(bytesOf(s.text).length, bytesOf(s.changed).length) > MOST_BYTES) {
    throw new Error(`a text has at most ${MOST_BYTES} bytes`);
  }
  if (!Number.isInteger(s.rounds) || s.rounds < 0 || s.rounds > ROUNDS) {
    throw new Error(`the rounds are a whole number from 0 to ${ROUNDS}`);
  }
  if (!Number.isInteger(s.short_bits) || s.short_bits < LEAST_SHORT || s.short_bits > MOST_SHORT) {
    throw new Error(`the fingerprint is cut to a whole number of ${LEAST_SHORT} to ${MOST_SHORT} bits`);
  }
}

/** The block as 64 words, one a round: the text, a one bit, zeros and the length, then each word mixed from earlier ones. */
function schedule(data: Uint8Array): Int32Array {
  const w = new Int32Array(ROUNDS);
  data.forEach((byte, at) => {
    w[at >> 2] |= byte << (24 - 8 * (at & 3));
  });
  w[data.length >> 2] |= 0x80 << (24 - 8 * (data.length & 3));
  w[15] = 8 * data.length;
  for (let t = 16; t < ROUNDS; t += 1) {
    const x = w[t - 15];
    const y = w[t - 2];
    const s0 = turn(x, 7) ^ turn(x, 18) ^ (x >>> 3);
    const s1 = turn(y, 17) ^ turn(y, 19) ^ (y >>> 10);
    w[t] = w[t - 16] + s0 + w[t - 7] + s1;
  }
  return w;
}

/** Eight words of 32 bits, as `Int32Array.of` makes them. */
type Words = ReturnType<typeof Int32Array.of>;

/** The eight words after one more round. */
function round(state: Words, k: number, w: number): Words {
  const [a, b, c, d, e, f, g, h] = state;
  const one = (h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + k + w) | 0;
  const two = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
  return Int32Array.of(one + two, a, b, c, d + one, e, f, g);
}

/** The eight words at the start and after every round. */
function states(data: Uint8Array): Words[] {
  const w = schedule(data);
  const out = [START];
  for (let t = 0; t < ROUNDS; t += 1) out.push(round(out[t], ROUND[t], w[t]));
  return out;
}

const printOf = (state: Words) => Array.from(state, (word, i) => (word + START[i]) >>> 0);
const wholePrint = (data: Uint8Array) => printOf(states(data)[ROUNDS]);

/** How many bits of a word are one. */
function ones(word: number): number {
  let count = 0;
  for (let rest = word; rest !== 0; rest &= rest - 1) count += 1;
  return count;
}

const apart = (first: readonly number[], second: readonly number[]) =>
  first.reduce((sum, word, i) => sum + ones(word ^ second[i]), 0);
const sumOf = (data: Uint8Array) => data.reduce((sum, byte) => sum + byte, 0);

/** Both texts, round by round. */
export function look(setup: Setup): Look {
  checkSetup(setup);
  const first = bytesOf(setup.text);
  const second = bytesOf(setup.changed);
  const ours = states(first);
  const theirs = states(second);
  const pairs = ours.map((state, r) => [printOf(state), printOf(theirs[r])] as const);
  return {
    first: pairs[setup.rounds][0],
    second: pairs[setup.rounds][1],
    course: pairs.map(([x, y]) => apart(x, y)),
    trail: ours.slice(1).map((x, r) => [(x[0] ^ theirs[r + 1][0]) >>> 0, (x[4] ^ theirs[r + 1][4]) >>> 0]),
    first_sum: sumOf(first),
    second_sum: sumOf(second),
  };
}

/** Every bit of `text` flipped in turn; nothing for a text without a letter. */
export function sweep(text: string): Sweep | null {
  const data = bytesOf(text);
  if (!data.length) return null;
  const own = wholePrint(data);
  const counts: number[] = [];
  data.forEach((_, at) => {
    for (let bit = 0; bit < 8; bit += 1) {
      const flipped = Uint8Array.from(data);
      flipped[at] ^= 1 << bit;
      counts.push(apart(own, wholePrint(flipped)));
    }
  });
  const sum = counts.reduce((total, count) => total + count, 0);
  return { flips: counts.length, low: Math.min(...counts), mean: sum / counts.length, high: Math.max(...counts) };
}

const firstWord = (text: string) => wholePrint(bytesOf(text))[0];
/** The first word of the fingerprint of "1", "2", "3" …, as far as they have been asked for: the search goes over them at every letter typed. */
const numbers: number[] = [];
function firstWordOf(n: number): number {
  while (numbers.length < n) numbers.push(firstWord(String(numbers.length + 1)));
  return numbers[n - 1];
}

/** How many draws from `size` equally likely values it takes on average until one comes twice: `1 + Q(size)`. */
export function twinsMean(size: number): number {
  let total = 1;
  let term = 1;
  for (let k = 1; term > 1e-17 * total; k += 1) {
    total += term;
    term *= (size - k) / size;
  }
  return total;
}

/** The numbers 1, 2, 3 … as texts, searched for the short fingerprint of the reader's text and for two that agree. */
export function luck(setup: Setup): Luck {
  checkSetup(setup);
  const bits = setup.short_bits;
  const own = firstWord(setup.text) >>> (32 - bits);
  const seen = new Map<number, number>();
  let match = 0;
  let twin = 0;
  let twins = 0;
  for (let n = 1; !match || !twins; n += 1) {
    const short = firstWordOf(n) >>> (32 - bits);
    if (!match && short === own && String(n) !== setup.text) match = n;
    const before = seen.get(short);
    if (!twins && before !== undefined) {
      twin = before;
      twins = n;
    }
    if (before === undefined) seen.set(short, n);
  }
  return { own, match, match_mean: 2 ** bits, twin, twins, twins_mean: twinsMean(2 ** bits) };
}
