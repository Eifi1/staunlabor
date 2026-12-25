/**
 * The flash that lags, in the browser: a port of
 * `backend/staunlabor/domain/experiments/flash_lag.py` — the bar's way before and after the flash, what three
 * explanations expect to be seen, the staircase of the reader's answers, the model that answers in his place, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the bar goes with the frames and the next pass follows from the last answer. Closed forms and a count, no
 * time loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

import { normalCdf } from "./guess";
import { uniforms } from "./wander";

export const AFTERS = ["on", "stops", "turns", "starts"] as const;
export type After = (typeof AFTERS)[number];

export const SPEEDS = [10.0, 40.0] as const;
export const LAGS_MS = [0.0, 120.0] as const;
export const CHANGES_MS = [0.0, 200.0] as const;
export const SCATTERS_MS = [5.0, 100.0] as const;
export const LEAD_IN_MS = 1000.0;
export const AFTER_MS = 700.0;
export const FLASH_MS = 10.0;
export const SEEN_LAGS_MS = [15.0, 60.0, 68.9] as const;
const TURNS = 8;
export const RUN_SCATTER_MS = 15.0;
export const LEADS_MS = [-160.0, 200.0] as const;
const OFF_MIDDLE = 5.0;
const GOLDEN = (Math.sqrt(5) - 1) / 2;
const RING_DEG_S = 360.0;
const MEASURED_DEG: Partial<Record<After, number>> = { on: 5.39, stops: -0.36, turns: -6.47 };
const FIRST_STEP_MS = 40.0;
const STEP_MS = 20.0;
const COUNTED = 6;
const MOST_ANSWERS = 60;

/** The engine's `Pass`: the bar's speed, percent of the picture's width a second, what it does after the flash and how
 *  long after it, the lag every explanation is given, and how far an impression scatters, ms. */
export interface Pass {
  speed_pct_s: number;
  after: After;
  change_ms: number;
  lag_ms: number;
  scatter_ms: number;
}

/** The engine's `Expected`: how far the bar seems ahead of the flash, ms. */
export interface Expected {
  foreseen: number;
  sooner: number;
  averaged: number;
}

/** The engine's `FlashlagFigures`. */
export interface FlashlagFigures {
  expected: Expected;
  foreseen_pct: number;
  sooner_pct: number;
  averaged_pct: number;
  window_ms: number;
  level_ms: number;
  behind_level: number;
}

/** The engine's `Course`. */
export interface Course {
  leads_ms: number[];
  next_ms: number;
  turns_ms: number[];
  found_ms: number | null;
}

const between = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Pass.__post_init__`: the same bounds, the same refusals. */
function checkPass(p: Pass): void {
  if (!AFTERS.includes(p.after)) throw new Error("after the flash the bar is one of on, stops, turns, starts");
  if (!between(p.speed_pct_s, SPEEDS)) throw new Error("the bar goes 10 to 40");
  if (!between(p.lag_ms, LAGS_MS)) throw new Error("the lag is 0 to 120");
  if (!between(p.change_ms, CHANGES_MS)) throw new Error("the bar stops or turns 0 to 200");
  if (!between(p.scatter_ms, SCATTERS_MS)) throw new Error("an impression scatters by 5 to 100");
}

/** How far from the picture's middle the pass `index` flashes, percent of its width. */
export function offMiddlePct(index: number): number {
  if (index < 0) throw new Error("the passes count from 0");
  return OFF_MIDDLE * (2 * ((index * GOLDEN) % 1) - 1);
}

/** The bar's place `t_ms` after the flash, in milliseconds' going; null while it is not there yet. */
export function wayMs(p: Pass, t_ms: number): number | null {
  if (!Number.isFinite(t_ms)) throw new Error("the time is a number");
  if (p.after === "starts" && t_ms < 0) return null;
  if (p.after === "on" || p.after === "starts" || t_ms <= p.change_ms) return t_ms;
  return p.after === "stops" ? p.change_ms : 2 * p.change_ms - t_ms;
}

/** The mean of `wayMs` over `h` ms after the flash. */
function meanWay(p: Pass, h: number): number {
  const c = p.change_ms;
  if (p.after === "on" || p.after === "starts" || c >= h) return h / 2;
  const stopped = ((c * c) / 2 + c * (h - c)) / h;
  return p.after === "stops" ? stopped : stopped - (h - c) ** 2 / (2 * h);
}

function expected(p: Pass): Expected {
  const averaged = meanWay(p, 2 * p.lag_ms);
  if (p.after === "starts") return { foreseen: 0, sooner: 0, averaged };
  return { foreseen: p.lag_ms, sooner: wayMs(p, p.lag_ms) ?? 0, averaged };
}

/** Eagleman and Sejnowski's figure for this bar, in time; null for the one that starts. */
export function measuredMs(after: After): number | null {
  const degrees = MEASURED_DEG[after];
  return degrees === undefined ? null : (1000 * degrees) / RING_DEG_S;
}

/** `Φ((T − s)/σ)`: how often the flash, set `lead_ms` ahead, is still called behind. */
function chanceBehind(lag_ms: number, lead_ms: number, scatter_ms: number): number {
  return normalCdf((lag_ms - lead_ms) / scatter_ms);
}

/** The staircase after these answers, true for "the flash was behind". */
export function course(behind: readonly boolean[]): Course {
  let lead = 0;
  const leads_ms: number[] = [];
  const turns_ms: number[] = [];
  behind.forEach((answer, i) => {
    if (turns_ms.length === TURNS) throw new Error("the staircase has ended");
    leads_ms.push(lead);
    if (i > 0 && answer !== behind[i - 1]) turns_ms.push(lead);
    const step = turns_ms.length > 0 ? STEP_MS : FIRST_STEP_MS;
    lead = Math.min(LEADS_MS[1], Math.max(LEADS_MS[0], lead + (answer ? step : -step)));
  });
  const done = turns_ms.length === TURNS;
  const found_ms = done ? turns_ms.slice(-COUNTED).reduce((sum, turn) => sum + turn, 0) / COUNTED : null;
  return { leads_ms, next_ms: lead, turns_ms, found_ms };
}

/** The model in the reader's place, until the staircase ends. */
export function answers(lag_ms: number, scatter_ms: number, seed: number): boolean[] {
  const said: boolean[] = [];
  for (const draw of uniforms(seed, MOST_ANSWERS)) {
    const now = course(said);
    if (now.found_ms !== null) break;
    said.push(draw < chanceBehind(lag_ms, now.next_ms, scatter_ms));
  }
  return said;
}

/** The page's numbers for one pass. */
export function figures(p: Pass): FlashlagFigures {
  checkPass(p);
  const e = expected(p);
  const per_ms = p.speed_pct_s / 1000;
  return {
    expected: e,
    foreseen_pct: e.foreseen * per_ms,
    sooner_pct: e.sooner * per_ms,
    averaged_pct: e.averaged * per_ms,
    window_ms: 2 * p.lag_ms,
    level_ms: 2 * p.lag_ms * (1 - Math.sqrt(0.5)),
    behind_level: chanceBehind(e.averaged, 0, p.scatter_ms),
  };
}
