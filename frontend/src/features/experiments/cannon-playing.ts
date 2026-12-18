/**
 * The ball cannon's drop as the page plays it: the launch and the drop
 * computed a slice at a time (`Launching`, `Dropping` in `simulate/cannon.ts`)
 * within a budget each frame, ahead of the page's clock, so the stack falls
 * the moment it is let go. Computed whole first, five balls kept a laptop
 * busy for up to 0.8 s and a phone for two to three seconds before anything
 * moved (2026-12-17). Where the computation has not caught up — a slow phone
 * in the impact — the clock waits for it, so what is drawn is always the
 * engine's drop.
 *
 * What the reader is told follows the drop, not the computation: the launch
 * once the top ball is at its highest, the forces once the impact is over.
 * No React here: `cannon-page.tsx` holds a `Playing` in a ref and asks.
 */

import {
  CONTACT_STEP_S,
  Dropping,
  IMPACT_EVERY,
  IMPACT_WINDOW_S,
  Launching,
  MAX_S,
  SAMPLES_PER_S,
  type BallStack,
  type Launch,
} from "./simulate/cannon";
import { G } from "./simulate/constants";

/** How long a frame may compute, milliseconds: what a 60 Hz frame leaves after drawing. */
const BUDGET_MS = 10;
/** Large steps a slice, between two looks at the clock: in contact each is
 *  fifty small ones, and three of five balls take a phone some 12 ms. */
const SLICE = 3;

export interface Playing {
  stack: BallStack;
  launching: Launching;
  dropping: Dropping;
  /** The top ball's launch, once it has left the stack. */
  up: Launch | null;
  /** How far the launch's run was when the top ball left. */
  launchedS: number | null;
  /** When the top ball is highest, once the drop is past it. */
  apexS: number | null;
  /** How far into the drop the clock is, seconds. */
  age: number;
}

export function begin(stack: BallStack): Playing {
  return {
    stack,
    launching: new Launching(stack),
    dropping: new Dropping(stack),
    up: null,
    launchedS: null,
    apexS: null,
    age: 0,
  };
}

/** How long the drop is worth watching: the fall, the top ball's climb and
 *  its fall back, and a second more; the small bounces after that go on for
 *  seconds. Never before where the drop already is. */
function watchS(p: Playing, up: Launch): number {
  const climb = Math.max(up.apex_m - up.launch_height_m, 0);
  const watch = Math.sqrt((2 * p.stack.drop_m) / G) + 2 * Math.sqrt((2 * climb) / G) + 1;
  return Math.min(Math.max(watch, p.dropping.runS), MAX_S);
}

/** When the top ball is highest: known once the drop is done, or once the
 *  top ball, launched, is on its way down again. */
function apexOf(p: Playing): number | null {
  const d = p.dropping;
  const ys = d.y_m[d.y_m.length - 1];
  let past = d.done;
  for (let j = 1; !past && p.launchedS !== null && j < ys.length; j += 1) {
    past = d.t[j] > p.launchedS && ys[j] < ys[j - 1];
  }
  return past ? d.t[ys.indexOf(Math.max(...ys))] : null;
}

/** Whether the launch is known and the drop computed to its end. */
const finished = (p: Playing) => p.up !== null && p.dropping.done;

/** Computes on for at most `budgetMs`: the launch (it says how long the drop
 *  lasts, so the drop keeps behind it until it is known), then the drop. */
export function compute(p: Playing, budgetMs = BUDGET_MS, now: () => number = () => performance.now()): void {
  const start = now();
  while (!finished(p) && now() - start < budgetMs) {
    if (p.up === null) {
      p.up = p.launching.advance(SLICE);
      if (p.up !== null) {
        p.launchedS = p.launching.t;
        p.dropping.end(watchS(p, p.up));
      }
    }
    p.dropping.advance(SLICE, p.up === null ? p.launching.t : Infinity);
  }
  if (p.apexS === null) p.apexS = apexOf(p);
}

/** Moves the clock on by `dt`, as far as the drop is computed. */
export function tick(p: Playing, dt: number): void {
  p.age = Math.min(p.age + dt, p.dropping.sampledS);
}

/** Whether the impact is under way, with a little lead: slow motion's span. */
export function inImpact(p: Playing, leadS: number): boolean {
  const first = p.dropping.firstS;
  return first !== null && p.age >= first - leadS && p.age <= first + IMPACT_WINDOW_S;
}

export const struck = (p: Playing) => p.dropping.firstS !== null && p.age > p.dropping.firstS + IMPACT_WINDOW_S;
export const reached = (p: Playing) => p.apexS !== null && p.age >= p.apexS;
export const over = (p: Playing) => finished(p) && p.age >= p.dropping.sampledS;

/** Each ball's height at the clock: from the impact's fine record while it
 *  lasts, so the squash shows, and between two samples otherwise. */
export function heightsAt(p: Playing): number[] {
  const d = p.dropping;
  const first = d.firstS;
  const impact = d.impact;
  const fine = CONTACT_STEP_S * IMPACT_EVERY;
  const lerp = (rows: number[][], at: number) => {
    const i = Math.floor(at);
    const f = at - i;
    return rows.map((column) => (i + 1 < column.length ? column[i] * (1 - f) + column[i + 1] * f : column[i]));
  };
  if (first !== null && p.age >= first && p.age <= first + IMPACT_WINDOW_S && impact.t_ms.length > 1) {
    return lerp(impact.y_m, Math.min((p.age - first) / fine, impact.t_ms.length - 1));
  }
  return lerp(d.y_m, Math.min(p.age * SAMPLES_PER_S, d.t.length - 1));
}
