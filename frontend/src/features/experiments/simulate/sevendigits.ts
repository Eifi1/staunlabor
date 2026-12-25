/**
 * How much fits into the head, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/memory_span.py` — the pieces a list makes in groups, what it
 * carries, the seeded lists of the visitor's test, how long the next one is and what a run says — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the count follows the sliders at once.
 * The draws are Mulberry32's, as the engine's. There is no route; a change to the model is made in
 * Python first.
 */

import { draw } from "./stroop";

export type Kind = "binary" | "digits" | "letters";

export const KINDS: Record<Kind, number> = { binary: 2, digits: 10, letters: 26 };
export const MOST_ITEMS = 60;
export const MOST_GROUP = 5;
export const MOST_SLOTS = 12;
/** What of, out of how many, and how many came back. */
export const SPANS: readonly (readonly ["binary" | "digits" | "letters" | "words", number, number])[] = [
  ["binary", 2, 9],
  ["digits", 10, 7],
  ["letters", 26, 6],
  ["words", 1000, 5],
];
const SEVEN = 7;

export const LISTS = 10;
export const FIRST = 5;
const SHORTEST = 2;
const LONGEST = 20;
const BIG_STEP = 2;
export const TEST_GROUP = 3;
export const DIGIT_S = 1.0;
export const BLANK_S = 0.2;
const PATTERNS_FROM = 10;

/** The engine's `Setup`: what the list is made of, how many items, how many to a group, how many places. */
export interface Setup {
  kind: Kind;
  items: number;
  group: number;
  slots: number;
}

/** The engine's `Figures`. */
interface SevendigitsFigures {
  pieces: number;
  over: number;
  fits: boolean;
  most_items: number;
  bits: number;
  piece_bits: number;
  names: number;
}

/** The engine's `Trial`: how long a list was, and whether it came back whole. */
export interface Trial {
  length: number;
  right: boolean;
}

/** The engine's `Result`. */
export interface Result {
  turns: number;
  span: number | null;
  low: number | null;
  high: number | null;
  /** How long the list after these is. */
  next: number;
}

function whole(what: string, value: number, most: number): void {
  if (!Number.isInteger(value) || value < 1 || value > most) throw new Error(`${what} are 1 to ${most}, whole`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(KINDS, s.kind)) throw new Error(`a list is made of one of ${Object.keys(KINDS).join(", ")}`);
  whole("the items of a list", s.items, MOST_ITEMS);
  whole("the items of a group", s.group, MOST_GROUP);
  whole("the places", s.slots, MOST_SLOTS);
}

/** The sizes of the pieces: `⌈items/group⌉` of them; a last item alone takes one from the group before. */
export function groups(items: number, group: number): number[] {
  whole("the items of a list", items, MOST_ITEMS);
  whole("the items of a group", group, MOST_GROUP);
  const full = Math.floor(items / group);
  const rest = items % group;
  const sizes = new Array<number>(full).fill(group);
  if (rest === 1 && full > 0 && group >= 3) return [...sizes.slice(0, -1), group - 1, 2];
  return rest > 0 ? [...sizes, rest] : sizes;
}

/** `list` cut into its pieces. */
export function cut<T>(list: readonly T[], group: number): T[][] {
  let at = 0;
  return groups(list.length, group).map((size) => {
    at += size;
    return list.slice(at - size, at);
  });
}

/** `log₂ a`: what one item out of `a` equally likely ones is worth, bits. */
function bitsEach(choices: number): number {
  if (!(choices >= 2)) throw new Error("an item is one of at least two");
  return Math.log2(choices);
}

/** How many items out of `choices` carry as many bits as seven digits. */
export function sameBitsSpan(choices: number): number {
  return (SEVEN * bitsEach(10)) / bitsEach(choices);
}

/** The page's numbers for one count. */
export function figures(s: Setup): SevendigitsFigures {
  checkSetup(s);
  const choices = KINDS[s.kind];
  const pieces = groups(s.items, s.group).length;
  return {
    pieces,
    over: Math.max(0, pieces - s.slots),
    fits: pieces <= s.slots,
    most_items: s.slots * s.group,
    bits: s.items * bitsEach(choices),
    piece_bits: s.group * bitsEach(choices),
    names: choices ** s.group,
  };
}

/** `count` items out of `choices`; out of ten and more, none twice running and no three in even steps. */
export function drawn(seed: number, count: number, choices: number): number[] {
  whole("the items of a list", count, MOST_ITEMS);
  if (!(choices >= 2 && choices <= 26)) throw new Error("an item is one of 2 to 26");
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    const last = out[k - 1];
    const even = 2 * last - out[k - 2];
    const barred = (i: number) => choices >= PATTERNS_FROM && (i === last || i === even);
    const free = Array.from({ length: choices }, (_, i) => i).filter((i) => !barred(i));
    out.push(free[Math.floor(draw(seed, k) * free.length)]);
  }
  return out;
}

/** How long the next list is: one digit up after a right answer, one down after a wrong one; two up until the first mistake. */
function nextLength(trials: readonly Trial[]): number {
  if (trials.length === 0) return FIRST;
  const last = trials[trials.length - 1];
  if (!last.right) return Math.max(SHORTEST, last.length - 1);
  return Math.min(LONGEST, last.length + (trials.every((t) => t.right) ? BIG_STEP : 1));
}

/** Where the lists of one run turned between right and wrong, and how long the next one is. */
export function result(trials: readonly Trial[]): Result {
  const middles = trials
    .slice(1)
    .flatMap((b, k) => (trials[k].right !== b.right ? [(trials[k].length + b.length) / 2] : []));
  const next = nextLength(trials);
  if (middles.length < 2) return { turns: middles.length, span: null, low: null, high: null, next };
  const sum = middles.reduce((a, b) => a + b, 0);
  return {
    turns: middles.length,
    span: sum / middles.length,
    low: Math.min(...middles),
    high: Math.max(...middles),
    next,
  };
}
