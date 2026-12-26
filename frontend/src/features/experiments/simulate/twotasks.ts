/**
 * Two things at once, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/task_switching.py` — the seeded
 * cards of a run, its three heaps with what a new question and a mixed block cost, and the two decisions of which the second waits —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the model follows the sliders at once. There is no route; a change to
 * the model is made in Python first. The draws and the middle are the ones of `stroop.ts`, as in the engine.
 */

import { draw, median } from "./stroop";

export const ALONE_MS = 733.0;
export const STAYED_MS = 800.0;
export const CHANGED_MS = 836.0;
export const COUNTS = [16, 32];
export const EXHIBIT_SEED = 1927;

const DIGITS = [1, 2, 3, 4, 6, 7, 8, 9];
const MIDDLE = 5;
const RESAMPLES = 1000;
const FEWEST = 3;
const MASK = 0xffffffff;
const BLOCK = 1_000_003;

/** What a card counts as: its question alone, the same again within the mixed block, a new one there; a block's first does not count. */
export type Kind = "alone" | "same" | "new";

/** The engine's `Card`: the question is 0 (smaller or larger) or 1 (odd or even). */
export interface Card {
  digit: number;
  question: number;
  block: number;
  kind: Kind | "first";
  /** The right key: 0 the left one, 1 the right one. */
  key: number;
}

/** The engine's `Answer`. */
export interface Answer {
  kind: Kind;
  right: boolean;
  ms: number;
}

/** The engine's `Heap`. */
export interface Heap {
  right: number;
  wrong: number;
  ms: number | null;
}

/** The engine's `Difference`. */
export interface Difference {
  ms: number;
  low_ms: number;
  high_ms: number;
}

/** The engine's `Comparison`. */
export interface Comparison {
  alone: Heap;
  same: Heap;
  new: Heap;
  switching: Difference | null;
  mixing: Difference | null;
}

/** The engine's `Pair`. */
export interface Pair {
  delay_ms: number;
  see_ms: number;
  decide_ms: number;
  switch_ms: number;
  press_ms: number;
}

/** The engine's `TwotasksFigures`. */
export interface TwotasksFigures {
  alone_ms: number;
  second_from_ms: number;
  second_ms: number;
  wait_ms: number;
  both_ms: number;
  in_turn_ms: number;
  free_ms: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Pair.__post_init__`: the same bounds, the same refusals. */
function checkPair(p: Pair): void {
  if (!within(p.delay_ms, 0, 1000)) throw new Error("the second card comes naught to 1000 ms after the first");
  if (!within(p.see_ms, 50, 400)) throw new Error("seeing takes 50 to 400 ms");
  if (!within(p.decide_ms, 100, 800)) throw new Error("deciding takes 100 to 800 ms");
  if (!within(p.switch_ms, 0, 400)) throw new Error("the change takes naught to 400 ms");
  if (!within(p.press_ms, 50, 400)) throw new Error("pressing takes 50 to 400 ms");
}

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
}

/** The two costs in Hirsch and others' means, ms. */
export function published(): { mixing_ms: number; switch_ms: number } {
  return { mixing_ms: STAYED_MS - ALONE_MS, switch_ms: CHANGED_MS - STAYED_MS };
}

/** `count` digits, the eight shuffled anew for every eight, none twice in a row. */
function digits(seed: number, count: number): number[] {
  const out: number[] = [];
  let at = 0;
  while (out.length < count) {
    const bag = [...DIGITS];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(draw(seed, at) * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
      at += 1;
    }
    if (out.length > 0 && bag[0] === out[out.length - 1]) [bag[0], bag[1]] = [bag[1], bag[0]];
    out.push(...bag);
  }
  return out.slice(0, count);
}

/** The right key: 0 (left) for smaller and for odd, 1 (right) for larger and for even. */
function answerTo(digit: number, question: number): number {
  return Number(question === 0 ? digit > MIDDLE : digit % 2 === 0);
}

/** A run: each question alone, both in turn, each alone again in the reverse order. */
export function session(seed: number, count: number): Card[] {
  checkSeed(seed);
  if (!COUNTS.includes(count)) throw new Error("a run has 16 or 32 mixed cards");
  const few = count / 4;
  return [few, few, count, few, few].flatMap((size, block) => {
    const mixed = block === 2;
    return digits((seed + block * BLOCK) >>> 0, size + 1).map((digit, i): Card => {
      const question = mixed ? Math.floor(i / 2) % 2 : [0, 1, 0, 1, 0][block];
      const kind = i === 0 ? "first" : !mixed ? "alone" : i % 2 ? "same" : "new";
      return { digit, question, block, kind, key: answerTo(digit, question) };
    });
  });
}

function difference(more: readonly number[], less: readonly number[], seed: number): Difference | null {
  if (Math.min(more.length, less.length) < FEWEST) return null;
  const found: number[] = [];
  let at = 0;
  const middle = (heap: readonly number[]) => {
    const drawn = heap.map((_, i) => heap[Math.floor(draw(seed, at + i) * heap.length)]);
    at += heap.length;
    return median(drawn);
  };
  for (let k = 0; k < RESAMPLES; k++) {
    const first = middle(more);
    found.push(first - middle(less));
  }
  found.sort((a, b) => a - b);
  const out = Math.floor(RESAMPLES / 40);
  return { ms: median(more) - median(less), low_ms: found[out], high_ms: found[RESAMPLES - 1 - out] };
}

/** The run's three heaps and its two costs; only right answers' times count. */
export function compare(answers: readonly Answer[], seed: number): Comparison {
  checkSeed(seed);
  const times = (kind: Kind) => answers.filter((a) => a.kind === kind && a.right).map((a) => a.ms);
  const [alone, same, fresh] = [times("alone"), times("same"), times("new")];
  const heap = (kind: Kind, row: number[]): Heap => ({
    right: row.length,
    wrong: answers.filter((a) => a.kind === kind && !a.right).length,
    ms: row.length ? median(row) : null,
  });
  return {
    alone: heap("alone", alone),
    same: heap("same", same),
    new: heap("new", fresh),
    switching: difference(fresh, same, seed),
    mixing: difference(same, alone, (seed + 1) >>> 0),
  };
}

/** The second answer's time from its own card on, if that comes `delayMs` after the first. */
export function secondMs(p: Pair, delayMs: number): number {
  const begins = Math.max(p.see_ms + p.decide_ms + p.switch_ms, delayMs + p.see_ms);
  return begins + p.decide_ms + p.press_ms - delayMs;
}

/** The model's numbers for the page. */
export function figures(p: Pair): TwotasksFigures {
  checkPair(p);
  const alone = p.see_ms + p.decide_ms + p.press_ms;
  const second = secondMs(p, p.delay_ms);
  return {
    alone_ms: alone,
    second_from_ms: p.delay_ms + second - p.decide_ms - p.press_ms,
    second_ms: second,
    wait_ms: second - alone,
    both_ms: p.delay_ms + second,
    in_turn_ms: alone + secondMs(p, alone),
    free_ms: p.decide_ms + p.switch_ms,
  };
}
