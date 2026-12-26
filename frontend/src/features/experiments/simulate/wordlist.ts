/**
 * The words of a list, place by place, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/serial_position.py` — Atkinson and Shiffrin's rehearsal buffer, the measured curves, the
 * seeded lists of the visitor's test and what they say together — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the curve follows the sliders at once. There is no route; a change to
 * the model is made in Python first.
 */

import { draw } from "./stroop";

const PLACES = 4;
const RATE_S = 0.04;
const SEARCHES = 34;

export const WORDS: readonly [number, number] = [10, 40];
export const PACE_S: readonly [number, number] = [1.0, 2.5];
export const PAUSE_S: readonly [number, number] = [0.0, 30.0];

export const LIST = 15;
export const SHOWN_S = 2.0;
export const BLANK_S = 0.2;
export const COUNTING_S = 30;
const POOL = 60;
export const ENDS = 4;

/** The measured curves: the words, seconds a word, the pause, and the share recalled at each place. */
export const MEASURED: readonly (readonly [number, number, number, readonly number[]])[] = [
  [15, 2.0, 0.0, [0.63, 0.51, 0.45, 0.41, 0.38, 0.38, 0.4, 0.4, 0.42, 0.49, 0.58, 0.62, 0.79, 0.88, 0.98]],
  [
    20,
    1.0,
    0.0,
    [
      0.51, 0.4, 0.24, 0.18, 0.11, 0.24, 0.29, 0.2, 0.32, 0.23, 0.25, 0.25, 0.31, 0.28, 0.27, 0.26, 0.35, 0.55, 0.65,
      0.83,
    ],
  ],
  [
    20,
    1.0,
    30.0,
    [
      0.46, 0.26, 0.23, 0.16, 0.2, 0.2, 0.26, 0.16, 0.16, 0.18, 0.21, 0.23, 0.2, 0.27, 0.24, 0.29, 0.26, 0.24, 0.16,
      0.25,
    ],
  ],
];

/** The engine's `Setup`: how many words, seconds a word, seconds of counting backwards, and the word looked at, from 1. */
export interface Setup {
  words: number;
  pace_s: number;
  pause_s: number;
  place: number;
}

/** The engine's `Word`: one place of the list. */
export interface Word {
  /** How likely the word is still kept going when recall begins; no longer, but found; both; and how long it was kept going, s. */
  kept: number;
  found: number;
  recall: number;
  going_s: number;
}

/** The engine's `Figures`. */
interface WordlistFigures {
  recalled: number;
  start: number;
  middle: number;
  end: number;
  word: Word;
}

/** The engine's `Tally`: the visitor's lists of one kind together. */
export interface Tally {
  recalled: number;
  places: number[];
  start: number;
  middle: number;
  end: number;
}

const within = (value: number, [least, most]: readonly [number, number]) => value >= least && value <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.words) || !within(s.words, WORDS)) throw new Error("a list has 10 to 40 words, whole");
  if (!within(s.pace_s, PACE_S)) throw new Error("a word stands for 1 to 2.5 s");
  if (!within(s.pause_s, PAUSE_S)) throw new Error("the pause is 0 to 30 s");
  if (!Number.isInteger(s.place) || !within(s.place, [1, s.words])) {
    throw new Error("the word looked at is one of the list");
  }
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const mean = (values: readonly number[]) => sum(values) / values.length;

/** `N`: the words shown and, at the same pace, the steps of counting backwards after them. */
const steps = (s: Setup): number => s.words + Math.ceil(s.pause_s / s.pace_s - 1e-9);

/** Every place of the list. */
export function curve(s: Setup): Word[] {
  checkSetup(s);
  const last = steps(s);
  const stay = 1 - 1 / PLACES;
  // Nobody pushes a word out before the places are full: word i can go from step max(i, r) + 1 on.
  const full = Array.from({ length: s.words }, (_, k) => Math.max(k + 1, PLACES));
  const going = full.map((first, k) => {
    const after = Array.from({ length: last - first }, (_, j) => stay ** (j + 1));
    return s.pace_s * (first - k + sum(after));
  });
  const traces = RATE_S * sum(going);
  return full.map((first, k) => {
    const kept = stay ** (last - first);
    let found = 0;
    for (let gone = first + 1; gone <= last; gone++) {
      const trace = RATE_S * s.pace_s * (gone - (k + 1));
      const named = (trace / traces) * (1 - Math.exp(-trace));
      found += (stay ** (gone - first - 1) / PLACES) * (1 - (1 - named) ** SEARCHES);
    }
    return { kept, found, recall: kept + found, going_s: going[k] };
  });
}

/** The page's numbers for one list. */
export function figures(s: Setup): WordlistFigures {
  const words = curve(s);
  const shares = words.map((w) => w.recall);
  return {
    recalled: sum(shares),
    start: mean(shares.slice(0, ENDS)),
    middle: mean(shares.slice(ENDS, -ENDS)),
    end: mean(shares.slice(-ENDS)),
    word: words[s.place - 1],
  };
}

/** The visitor's list `number` (from 0): fifteen of the sixty words, by their numbers. Every four lists show all sixty. */
export function drawn(seed: number, number: number): number[] {
  if (!(number >= 0)) throw new Error("the lists are counted from 0");
  const lists = POOL / LIST;
  const order = Array.from({ length: POOL }, (_, k) => k);
  for (let left = POOL - 1; left > 0; left--) {
    const other = Math.floor(draw(seed + Math.floor(number / lists), POOL - 1 - left) * (left + 1));
    [order[left], order[other]] = [order[other], order[left]];
  }
  const start = (number % lists) * LIST;
  return order.slice(start, start + LIST);
}

/** The visitor's lists, place by place: `true` where the word came back. */
export function tally(lists: readonly (readonly boolean[])[]): Tally {
  if (lists.length === 0 || lists.some((one) => one.length !== LIST)) {
    throw new Error("a list has 15 words, and there is at least one");
  }
  const places = Array.from({ length: LIST }, (_, k) => mean(lists.map((one) => (one[k] ? 1 : 0))));
  return {
    recalled: sum(places),
    places,
    start: mean(places.slice(0, ENDS)),
    middle: mean(places.slice(ENDS, -ENDS)),
    end: mean(places.slice(-ENDS)),
  };
}
