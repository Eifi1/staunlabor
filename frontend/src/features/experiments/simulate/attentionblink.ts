/**
 * The blind moment, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/attentional_blink.py` — how much is left of a second digit that finds
 * the second stage busy, the visitor's seeded rows, and how often he caught the second digit — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the model follows the sliders at once. The
 * draws are Mulberry32's, as the engine's. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

/** How long the second stage's door stays open behind the first digit, ms. */
export const DOOR_MS = 120;
/** The share found by those who looked for the second target alone. */
export const ALONE = 0.745;
/** Every how many ms the first group measured saw a letter, on average. */
export const MEASURED_PACE_MS = 650 / 7;
/** The second group's, in Liverpool. */
export const SECOND_LAB_PACE_MS = 100;
/** Grassi et al. 2021, Table 2, one to eight letters after the first target. */
export const MEASURED: Record<"both" | "alone" | "second_lab", readonly number[]> = {
  both: [0.51, 0.33, 0.33, 0.43, 0.57, 0.66, 0.7, 0.7],
  alone: [0.79, 0.75, 0.74, 0.74, 0.75, 0.75, 0.73, 0.71],
  second_lab: [0.46, 0.28, 0.3, 0.42, 0.54, 0.62, 0.7, 0.65],
};
export const MOST_GAP = 8;

const LETTERS = "ACDEFHJKLMNPRTUVWXY";
export const DIGITS = "23456789";
const GAPS: readonly number[] = [1, 3, 8];
const BEFORE: readonly number[] = [5, 9];
const AFTER = 4;
export const COUNTS: readonly number[] = [24, 48];
const Z = 1.96;

/** The engine's `Setup`: ms from sign to sign, how many signs later the second digit comes, how long the first
 *  keeps the second stage busy, and in which time a waiting trace falls to 1/e. */
export interface Setup {
  pace_ms: number;
  gap: number;
  busy_ms: number;
  fade_ms: number;
}

/** When the second digit comes and how long it waits, ms; the share that slips in, what is left of one that
 *  waited, and the share kept. */
interface Figures {
  after_ms: number;
  wait_ms: number;
  slip: number;
  left: number;
  seen: number;
}

/** One row of the visitor's: its signs, where the first digit stands and how many signs later the second. */
export interface Row {
  signs: string[];
  first: number;
  gap: number;
}

/** A row answered: its gap, and whether each digit was named. */
export interface Answer {
  gap: number;
  first: boolean;
  second: boolean;
}

/** For one gap: the rows whose first digit was named, and in how many of them the second was too. */
export interface Tally {
  gap: number;
  rows: number;
  both: number;
}

/** The model for a second digit `after_ms` after the first. */
export function at(after_ms: number, busy_ms: number, fade_ms: number): Figures {
  if (!(after_ms >= 0)) throw new Error("the second digit comes after the first");
  const wait_ms = Math.max(0, busy_ms - after_ms);
  const slip = Math.exp(-((after_ms / DOOR_MS) ** 2));
  const left = Math.exp(-wait_ms / fade_ms);
  return { after_ms, wait_ms, slip, left, seen: ALONE * (slip + (1 - slip) * left) };
}

/** The page's numbers for `s`. */
export function figures(s: Setup): Figures {
  if (!(s.pace_ms >= 60 && s.pace_ms <= 120)) throw new Error("a sign every 60 to 120 ms");
  if (!(Number.isInteger(s.gap) && s.gap >= 1 && s.gap <= MOST_GAP)) {
    throw new Error("the second digit comes 1 to 8 signs after the first");
  }
  if (!(s.busy_ms >= 0 && s.busy_ms <= 1000)) throw new Error("the first digit is busy for 0 to 1000 ms");
  if (!(s.fade_ms >= 100 && s.fade_ms <= 2000)) throw new Error("a trace fades in 100 to 2000 ms");
  return at(s.gap * s.pace_ms, s.busy_ms, s.fade_ms);
}

/** A seeded row: letters, none like either of the two before it, and two different digits `gap` apart. */
export function row(seed: number, gap: number): Row {
  if (!GAPS.includes(gap)) throw new Error("the test's gaps are 1, 3 and 8");
  const first = BEFORE[0] + Math.floor(draw(seed, 0) * (BEFORE[1] - BEFORE[0] + 1));
  const one = Math.floor(draw(seed, 1) * DIGITS.length);
  const other = (one + 1 + Math.floor(draw(seed, 2) * (DIGITS.length - 1))) % DIGITS.length;
  const signs: string[] = [];
  for (let i = 0; i < first + gap + AFTER + 1; i++) {
    if (i === first || i === first + gap) {
      signs.push(DIGITS[i === first ? one : other]);
      continue;
    }
    const last = signs.slice(-2);
    const free = [...LETTERS].filter((letter) => !last.includes(letter));
    signs.push(free[Math.floor(draw(seed, 3 + i) * free.length)]);
  }
  return { signs, first, gap };
}

/** A run's gaps, each as often, shuffled. */
export function session(seed: number, count: number): number[] {
  if (!COUNTS.includes(count)) throw new Error("a run has 24 or 48 rows");
  const gaps = Array.from({ length: count }, (_, k) => GAPS[k % GAPS.length]);
  for (let k = count - 1; k > 0; k--) {
    const j = Math.floor(draw(seed, k) * (k + 1));
    [gaps[k], gaps[j]] = [gaps[j], gaps[k]];
  }
  return gaps;
}

/** For every gap how often the second digit was named, among the rows whose first was. */
export function tally(answers: readonly Answer[]): Tally[] {
  return GAPS.map((gap) => {
    const caught = answers.filter((a) => a.gap === gap && a.first);
    return { gap, rows: caught.length, both: caught.filter((a) => a.second).length };
  });
}

/** Wilson's 95 % interval for a share of which `hits` of `rows` were counted. */
export function span(hits: number, rows: number): [number, number] {
  if (!(hits >= 0 && hits <= rows && rows >= 1)) throw new Error("so many hits of at least one row");
  const p = hits / rows;
  const middle = p + (Z * Z) / (2 * rows);
  const half = Z * Math.sqrt((p * (1 - p)) / rows + (Z * Z) / (4 * rows * rows));
  const whole = 1 + (Z * Z) / rows;
  return [Math.max(0, (middle - half) / whole), Math.min(1, (middle + half) / whole)];
}
