/**
 * The text nobody wrote, in the browser: a port of
 * `backend/staunlabor/domain/experiments/letter_babble.py` — which sign follows
 * a few letters how often in a text, a die that writes by these odds, how much
 * the letters before leave open, and which words and passages the text has
 * itself — held to it by `simulate.test.ts`.
 *
 * Why here: every letter is drawn as the reader watches, and the whole text
 * anew as the memory is moved. The throws are the engine's, bit for bit
 * (Mulberry32). A change to the model is made in Python first.
 */

import { ENGLISH } from "./babble-english";
import { GERMAN } from "./babble-german";

export const TEXTS = { german: GERMAN, english: ENGLISH, abra: "abrakadabra " } as const;
export type TextName = keyof typeof TEXTS;

/** Eight letters before the next: more only copies. */
export const MOST_ORDER = 9;
/** How many letters the page draws, and how many signs in a row count as copied. */
export const LENGTH = 2000;
export const COPIED = 20;
const SEEDS = 2 ** 32;

/** By memory, 0 to 8 letters: the bits a letter leaves open, the share of words the text has, and the
 *  share copied, in 20,000 letters drawn from seed 1. */
export const CURVES = {
  german: {
    bits: [4.075, 3.101, 2.257, 1.677, 1.254, 0.915, 0.636, 0.411, 0.266],
    known: [0.027, 0.072, 0.358, 0.677, 0.871, 0.969, 0.992, 0.998, 1.0],
    copied: [0.0, 0.0, 0.0, 0.0, 0.006, 0.073, 0.26, 0.614, 0.887],
  },
  english: {
    bits: [4.015, 3.124, 2.322, 1.675, 1.192, 0.843, 0.614, 0.415, 0.278],
    known: [0.064, 0.135, 0.405, 0.748, 0.933, 0.993, 1.0, 1.0, 1.0],
    copied: [0.0, 0.0, 0.0, 0.0, 0.014, 0.103, 0.309, 0.652, 0.87],
  },
} as const;

/** The commonest first, alike ones by the alphabet. */
export type Counts = ReadonlyMap<string, number>;
export type Table = ReadonlyMap<string, Counts>;

const sum = (values: Iterable<number>) => [...values].reduce((all, value) => all + value, 0);

function checked(text: TextName, order: number): string {
  if (!Object.keys(TEXTS).includes(text)) throw new Error(`the texts are ${Object.keys(TEXTS).join(", ")}`);
  if (!Number.isInteger(order) || order < 0 || order > MOST_ORDER)
    throw new Error(`the order is a whole number from 0 to ${MOST_ORDER}`);
  return TEXTS[text];
}

/** The text and `more` signs of it over again, from the beginning. */
const ring = (signs: string, more: number) =>
  signs.repeat(Math.floor(more / signs.length) + 2).slice(0, signs.length + more);

// ── the table and the die ────────────────────────────────────────────────────

/** After each group of `order - 1` letters, how often each sign follows it. At order 0 every sign once. */
export function followers(text: TextName, order: number): Table {
  const signs = checked(text, order);
  if (order === 0) return new Map([["", new Map([...new Set(signs)].sort().map((sign) => [sign, 1]))]]);
  const memory = order - 1;
  const round = ring(signs, memory);
  const table = new Map<string, Map<string, number>>();
  for (let at = 0; at < signs.length; at++) {
    const before = round.slice(at, at + memory);
    let counts = table.get(before);
    if (!counts) table.set(before, (counts = new Map()));
    counts.set(round[at + memory], (counts.get(round[at + memory]) ?? 0) + 1);
  }
  const ranked = (counts: Counts): Counts => new Map([...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  return new Map([...table].map(([before, counts]) => [before, ranked(counts)]));
}

/** At how many places of the text these letters stand. */
export const placesOf = (counts: Counts): number => sum(counts.values());

/** Mulberry32 from `seed`: draws in `[0, 1)`. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / SEEDS;
  };
}

/** One of all the places at which these letters stand, each as likely, and the sign after it. */
function drawn(counts: Counts, chance: number): string {
  let place = Math.floor(chance * placesOf(counts));
  for (const [sign, count] of counts) {
    place -= count;
    if (place < 0) return sign;
  }
  throw new Error("a chance lies from 0 to below 1");
}

/** A beginning as long as the memory, from where a word of the text begins, and `letters` after it. */
export function babble(text: TextName, order: number, seed: number, table: Table, letters: number = LENGTH): string {
  const signs = checked(text, order);
  if (!Number.isInteger(seed) || seed < 0 || seed >= SEEDS)
    throw new Error(`the seed is a whole number from 0 to ${SEEDS - 1}`);
  const memory = Math.max(0, order - 1);
  const next = draws(seed);
  const begins = [...signs].flatMap((_, at) => (signs.at(at - 1) === " " ? [at] : []));
  const at = begins[Math.floor(next() * begins.length)];
  let written = ring(signs, memory).slice(at, at + memory);
  for (let k = 0; k < letters; k++) written += drawn(table.get(written.slice(k, k + memory))!, next());
  return written;
}

// ── what is left to chance ───────────────────────────────────────────────────

/** The bits a letter still carries on average, how many groups of letters the table lists, and the share
 *  of the text's places at which only one sign can follow. */
export function spread(table: Table): { bits: number; groups: number; settled: number } {
  let places = 0;
  let bits = 0;
  let settled = 0;
  for (const counts of table.values()) {
    const total = placesOf(counts);
    places += total;
    for (const count of counts.values()) bits += count * Math.log2(total / count);
    if (counts.size === 1) settled += total;
  }
  return { bits: bits / places, groups: table.size, settled: settled / places };
}

// ── own or copied ────────────────────────────────────────────────────────────

/** A set per text, kept: twenty signs from each of some 36,000 places. */
function kept(make: (signs: string) => string[]): (text: TextName) => ReadonlySet<string> {
  const sets = new Map<TextName, ReadonlySet<string>>();
  return (text) => {
    const set = sets.get(text) ?? new Set(make(TEXTS[text]));
    sets.set(text, set);
    return set;
  };
}

/** The words a text has. */
export const wordsOf = kept((signs) => signs.trim().split(" "));
const runsOf = kept((signs) => {
  const round = ring(signs, COPIED);
  return [...signs].map((_, at) => round.slice(at, at + COPIED));
});

/** The share of the whole words written that the text has; the last counts once a space follows it. */
export function knownShare(text: TextName, written: string): number | null {
  const words = written
    .slice(0, written.lastIndexOf(" ") + 1)
    .split(" ")
    .filter(Boolean);
  const known = wordsOf(text);
  return words.length ? words.filter((word) => known.has(word)).length / words.length : null;
}

/** From where to before where the text is copied: every sign in a passage belongs to twenty in a row
 *  that stand in the text just so. */
export function copied(text: TextName, written: string): [number, number][] {
  const known = runsOf(text);
  const spans: [number, number][] = [];
  for (let at = 0; at + COPIED <= written.length; at++) {
    if (!known.has(written.slice(at, at + COPIED))) continue;
    const last = spans.at(-1);
    if (last && at <= last[1]) last[1] = at + COPIED;
    else spans.push([at, at + COPIED]);
  }
  return spans;
}
