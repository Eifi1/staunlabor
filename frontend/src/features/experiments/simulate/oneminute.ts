/**
 * The browser's port of a minute without a clock (`domain/experiments/interval_sense.py`, the page `oneminute`), held to the
 * engine by `simulate.test.ts` over `simulate/cases`: when one presses at a given pace of the inner clock, how the presses
 * scatter guessed or counted, what the study's judgements say, and the reading of the visitor's own presses. What it leaves
 * out stands in the engine's docstring.
 */

import { erf } from "./hermann";

/** Polti et al. 2018: how long people judged so many seconds to be, only waiting and with a memory task beside it, s. */
export const STUDY: Readonly<Record<number, readonly [number, number]>> = {
  30: [37, 29],
  60: [66.5, 55],
  90: [97, 77],
};
/** "Near" is within this share of the time asked for. */
export const NEAR = 0.1;
/** A run ends at this many times the time asked for. */
export const LONGEST = 4;

export type Way = "guess" | "count";

export interface Setup {
  /** The time asked for, s. */
  target_s: number;
  /** The inner seconds that go by in sixty outside. */
  inner_s: number;
  /** The scatter of a guess, or of one counted second, per cent of it. */
  spread_pct: number;
  way: Way;
}

/** The engine's `Figures`. */
export interface OneminuteFigures {
  press_s: number;
  scatter_s: number;
  judged_s: number;
  near: number;
}

const within = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;

function checkTarget(target: number): void {
  if (!within(target, 10, 180)) throw new Error("the time asked for is 10 to 180 s");
}

function check(s: Setup): void {
  checkTarget(s.target_s);
  if (!within(s.inner_s, 45, 75)) throw new Error("45 to 75 inner seconds go by in sixty");
  if (!within(s.spread_pct, 2, 20)) throw new Error("the presses scatter by 2 to 20 per cent");
  if (s.way !== "guess" && s.way !== "count") throw new Error("the time is guessed or counted");
}

/** The share of a bell curve below `z` standard deviations. */
const below = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

/** Where the presses fall in this setting. */
export function figures(s: Setup): OneminuteFigures {
  check(s);
  const press = (s.target_s * 60) / s.inner_s;
  // So many inner seconds are counted, each with a scatter of its own.
  const share = s.spread_pct / 100 / (s.way === "count" ? Math.sqrt(s.target_s) : 1);
  const scatter = press * share;
  const late = (s.target_s * (1 + NEAR) - press) / scatter;
  const early = (s.target_s * (1 - NEAR) - press) / scatter;
  return {
    press_s: press,
    scatter_s: scatter,
    judged_s: (s.target_s * s.inner_s) / 60,
    near: below(late) - below(early),
  };
}

/** The study's two groups of judgements at 30, 60 or 90 s, turned into presses, s. */
export function studied(target: number): { waiting_s: number; busy_s: number } {
  if (!(target in STUDY)) throw new Error("the study asked for 30, 60 and 90 s");
  const [waiting, busy] = STUDY[target];
  return { waiting_s: target ** 2 / waiting, busy_s: target ** 2 / busy };
}

/** What presses at `pressed` s say, all of them asked for `target` s. */
export function own(target: number, pressed: readonly number[]): { mean_s: number; inner_s: number } {
  checkTarget(target);
  if (!pressed.length || !pressed.every((p) => Number.isFinite(p) && p > 0 && p <= LONGEST * target)) {
    throw new Error("at least one press, each after naught and within four times the time asked for");
  }
  const mean = pressed.reduce((sum, p) => sum + p, 0) / pressed.length;
  return { mean_s: mean, inner_s: (60 * target) / mean };
}
