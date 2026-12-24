/**
 * Three letters, one building block, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/genetic_code.py` — a strand read three
 * letters at a time, a letter changed, lost or doubled and what is left of the
 * chain, the wrong letters counted by their place, what they cost, and codes
 * dealt out at random — held to it by `simulate.test.ts`.
 *
 * Why here: the chain follows at every press. The page's start comes with the
 * defaults. The page shows the mean of the random codes it has drawn; the mean
 * over all of them is the engine's check `dealt`. A change to the model is made in
 * Python first.
 */

export const LETTERS = "UCAG";
export const MEANINGS = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
export const STOP = "*";
export const WORD = 3;
export const NEEDED = 21;
export const STRAND = "AUGGUGCAUCUGACUCCUGAGGAGAAGUCUGCCGUUACUGCCCUGUGGGGCAAGGUGAAC";
export const FIRST_PLACE = 4;
export const LEAST_LETTERS = 54;
export const MOST_LETTERS = 66;
export const BLOCKS = "ARNDCQEGHILKMFPSTWYV";
export const DRAWS = 10_000;
export const MOST_ROUNDS = 30;
export const EXHIBIT_SEED = 1991;
export const BIN_FROM = 4;
export const BIN_WIDTH = 0.5;
export const BINS = 24;

/** The amino acids' polar requirement (Woese's values as Geyer and Madany Mamlouk print them, 2018). */
export const POLAR: Readonly<Record<string, number>> = {
  A: 7,
  R: 9.1,
  N: 10,
  D: 13,
  C: 4.8,
  Q: 8.6,
  E: 12.5,
  G: 7.9,
  H: 8.4,
  I: 4.9,
  L: 4.9,
  K: 10.1,
  M: 5.3,
  F: 5,
  P: 6.6,
  S: 7.5,
  T: 6.6,
  W: 5.2,
  Y: 5.4,
  V: 5.6,
};

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;

/** The engine's `Setup`: the strand, the letter looked at (from 1), and the rounds of random codes. */
export interface Setup {
  strand: string;
  place: number;
  rounds: number;
}

/** The engine's `Reading`: the words up to the first stop word, that one included, and their blocks. */
export interface Reading {
  words: string[];
  chain: string;
  stopped: boolean;
}

/** The engine's `Outcome`: what the new chain has left of the old one, and what stands between. */
export interface Outcome {
  chain: string;
  stopped: boolean;
  shifted: boolean;
  front: number;
  back: number;
  gone: string;
  fresh: string;
}

/** What a wrong letter does to a word: the same block, another one, or the chain's end. */
export type Kind = "same" | "other" | "stop";

/** The engine's `Tally`: wrong letters of each kind. */
export type Tally = Record<Kind, number>;

/** The engine's `Heap`: random codes heaped up by their cost. */
export interface Heap {
  bins: number[];
  better: number;
  drawn: number;
  total: number;
}

function checkPlace(strand: string, place: number): void {
  if (!Number.isInteger(place) || place < FIRST_PLACE || place > strand.length) {
    throw new Error("a place is a letter after the start word");
  }
}

function checkStrand(strand: string): void {
  if (
    strand.length < LEAST_LETTERS ||
    strand.length > MOST_LETTERS ||
    [...strand].some((letter) => !LETTERS.includes(letter))
  ) {
    throw new Error(`a strand has ${LEAST_LETTERS} to ${MOST_LETTERS} letters of ${LETTERS}`);
  }
  if (!strand.startsWith(STRAND.slice(0, WORD))) throw new Error("the start word stays");
}

function checkRounds(rounds: number): void {
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > MOST_ROUNDS) {
    throw new Error(`1 to ${MOST_ROUNDS} rounds are drawn`);
  }
}

/** Refuses what the engine's `Setup` refuses. */
export function checkSetup(setup: Setup): void {
  checkStrand(setup.strand);
  checkPlace(setup.strand, setup.place);
  checkRounds(setup.rounds);
}

/** What a word means: a block's letter, or `STOP`. */
export function meaning(word: string): string {
  return MEANINGS[16 * LETTERS.indexOf(word[0]) + 4 * LETTERS.indexOf(word[1]) + LETTERS.indexOf(word[2])];
}

/** How many words of `length` letters there are. */
export function wordsOf(length: number): number {
  if (length < 0) throw new Error("a word has no fewer than no letters");
  return LETTERS.length ** length;
}

/** The strand with another letter at `place`, counted from 1. */
export function changed(strand: string, place: number, letter: string): string {
  checkPlace(strand, place);
  if (letter.length !== 1 || !LETTERS.includes(letter)) throw new Error(`a letter is one of ${LETTERS}`);
  return strand.slice(0, place - 1) + letter + strand.slice(place);
}

/** The strand without the letter at `place`. */
export function lost(strand: string, place: number): string {
  checkPlace(strand, place);
  return strand.slice(0, place - 1) + strand.slice(place);
}

/** The strand with the letter at `place` standing twice. */
export function doubled(strand: string, place: number): string {
  checkPlace(strand, place);
  return strand.slice(0, place) + strand.slice(place - 1);
}

/** The strand read from its first letter, to the first stop word or the last whole word. */
export function read(strand: string): Reading {
  const words: string[] = [];
  let chain = "";
  for (let at = 0; at + WORD <= strand.length; at += WORD) {
    const word = strand.slice(at, at + WORD);
    words.push(word);
    if (meaning(word) === STOP) return { words, chain, stopped: true };
    chain += meaning(word);
  }
  return { words, chain, stopped: false };
}

/** What the strand's chain has left of the old one's, from the front and, if the words are not shifted
 *  and the chain was not cut, from the back. */
export function compare(strand: string): Outcome {
  checkStrand(strand);
  const old = read(STRAND).chain;
  const { chain, stopped } = read(strand);
  const shifted = (strand.length - STRAND.length) % WORD !== 0;
  const short = Math.min(old.length, chain.length);
  let front = 0;
  while (front < short && old[front] === chain[front]) front += 1;
  let back = 0;
  if (!shifted && !stopped) {
    while (back < short - front && old[old.length - 1 - back] === chain[chain.length - 1 - back]) back += 1;
  }
  const gone = old.slice(front, old.length - back);
  return { chain, stopped, shifted, front, back, gone, fresh: chain.slice(front, chain.length - back) };
}

/** What a change from `word` to `meant` does. */
export function kindOf(word: string, meant: string): Kind {
  if (meaning(meant) === meaning(word)) return "same";
  return meaning(meant) === STOP ? "stop" : "other";
}

/** The nine words one wrong letter away, place by place. */
export function neighbours(word: string): string[] {
  return [0, 1, 2].flatMap((i) =>
    [...LETTERS].filter((letter) => letter !== word[i]).map((letter) => word.slice(0, i) + letter + word.slice(i + 1)),
  );
}

function count(kinds: readonly Kind[]): Tally {
  const tally = { same: 0, other: 0, stop: 0 };
  for (const kind of kinds) tally[kind] += 1;
  return tally;
}

/** The nine wrong letters of one word. */
export function tally(word: string): Tally {
  return count(neighbours(word).map((near) => kindOf(word, near)));
}

/** The table's words, the third letter fastest. */
const WORDS = [...LETTERS].flatMap((a) => [...LETTERS].flatMap((b) => [...LETTERS].map((c) => a + b + c)));

/** All single wrong letters of the 61 words that mean a block, by their place in the word. */
export function census(): Tally[] {
  const found: Kind[][] = [[], [], []];
  for (const word of WORDS) {
    if (meaning(word) === STOP) continue;
    neighbours(word).forEach((near, i) => found[Math.floor(i / (LETTERS.length - 1))].push(kindOf(word, near)));
  }
  return found.map(count);
}

/** How often one wrong letter leads from one group of words to another, by pairs of groups; and all
 *  changes from a block's word to a block's word. */
function borders(): { pairs: [number, number, number][]; changes: number } {
  const times = new Map<number, number>();
  let changes = 0;
  for (const word of WORDS) {
    if (meaning(word) === STOP) continue;
    for (const near of neighbours(word)) {
      if (meaning(near) === STOP) continue;
      changes += 1;
      const a = BLOCKS.indexOf(meaning(word));
      const b = BLOCKS.indexOf(meaning(near));
      if (a === b) continue;
      const key = BLOCKS.length * Math.min(a, b) + Math.max(a, b);
      times.set(key, (times.get(key) ?? 0) + 1);
    }
  }
  const pairs = [...times]
    .sort(([a], [b]) => a - b)
    .map(([key, n]): [number, number, number] => [Math.floor(key / BLOCKS.length), key % BLOCKS.length, n]);
  return { pairs, changes };
}

const TABLE = borders();
export const BORDERS = TABLE.pairs;
export const CHANGES = TABLE.changes;

/** What a wrong letter costs on average if the group of `BLOCKS[i]` means a block of the polar
 *  requirement `values[i]`. */
function cost(values: readonly number[]): number {
  let total = 0;
  for (const [a, b, n] of BORDERS) {
    const gap = values[a] - values[b];
    total += n * gap * gap;
  }
  return total / CHANGES;
}

const VALUES: readonly number[] = [...BLOCKS].map((block) => POLAR[block]);
export const NATURAL = cost(VALUES);

/** `draws` random codes: the twenty values shuffled again and again (Fisher and Yates, with
 *  Mulberry32's numbers) and each code's cost laid on the heap. */
export function batch(seed: number, draws: number = DRAWS): Heap {
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
  if (!Number.isInteger(draws) || draws < 1 || draws > DRAWS) throw new Error(`1 to ${DRAWS} codes to a round`);
  const values = [...VALUES];
  const bins = Array.from({ length: BINS }, () => 0);
  let better = 0;
  let total = 0;
  let state = seed;
  for (let n = 0; n < draws; n++) {
    for (let i = values.length - 1; i > 0; i--) {
      state = (state + STEP) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      const j = Math.floor((((t ^ (t >>> 14)) >>> 0) * (i + 1)) / 4294967296);
      [values[i], values[j]] = [values[j], values[i]];
    }
    const price = cost(values);
    total += price;
    if (price < NATURAL) better += 1;
    bins[Math.min(BINS - 1, Math.max(0, Math.floor((price - BIN_FROM) / BIN_WIDTH)))] += 1;
  }
  return { bins, better, drawn: draws, total };
}

/** Two heaps as one. */
function joined(one: Heap, other: Heap): Heap {
  return {
    bins: one.bins.map((n, i) => n + other.bins[i]),
    better: one.better + other.better,
    drawn: one.drawn + other.drawn,
    total: one.total + other.total,
  };
}

/** The heaps drawn so far, by their rounds: a press draws one round more, not all of them again. */
const heaps: Heap[] = [];

/** The page's heap after so many rounds. */
export function heap(rounds: number): Heap {
  checkRounds(rounds);
  while (heaps.length < rounds) {
    const next = batch(EXHIBIT_SEED + heaps.length);
    heaps.push(heaps.length > 0 ? joined(heaps[heaps.length - 1], next) : next);
  }
  return heaps[rounds - 1];
}
