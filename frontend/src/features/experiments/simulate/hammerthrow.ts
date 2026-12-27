/**
 * The thrower who leans back, in the browser: a port of
 * `backend/staunlabor/domain/experiments/hammer_throw.py` — the ball's speed turn by turn, the wire's pull, how far the
 * thrower's centre of mass is behind the common axis, the lean that would hold the pull standing still, the turns' time
 * and the flight without air — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing turns at 60 frames a second and follows the sliders at once. Closed forms, no time loop. A
 * change to the model is made in Python first.
 */

import { G } from "./constants";

export type Hammer = "men" | "women";

export const HAMMER_KG: Record<Hammer, number> = { men: 7.26, women: 4 };
export const WINDS_MS = 14;
export const RELEASE_UP_M = 1.7;
export const CENTRE_UP_M = 1;

/** The engine's `Throw`: the hammer, the thrower's mass, the ball's circle, its speed and angle as it is let go, the turns. */
export interface Throw {
  hammer: Hammer;
  thrower_kg: number;
  radius_m: number;
  release_ms: number;
  turns: number;
  angle_deg: number;
}

/** The engine's `HammerFigures`. */
export interface HammerFigures {
  speed_ms: number;
  turns_s: number;
  pull_n: number;
  weights: number;
  back_m: number;
  centre_ms: number;
  lean_deg: number;
  stand_deg: number;
  time_s: number;
  total_s: number;
  range_m: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(t: Throw): void {
  if (!(t.hammer in HAMMER_KG)) throw new Error("the hammer is the men's or the women's");
  if (!within(t.thrower_kg, 40, 200)) throw new Error("the thrower weighs 40 to 200 kg");
  if (!within(t.radius_m, 1, 2.5)) throw new Error("the ball's circle is 1 to 2.5 m in radius");
  if (!(within(t.release_ms, WINDS_MS, 40) && t.release_ms > WINDS_MS)) {
    throw new Error(`the ball is let go faster than ${WINDS_MS} and at most at 40 m/s`);
  }
  if (![3, 4, 5].includes(t.turns)) throw new Error("a throw has three, four or five turns");
  if (!within(t.angle_deg, 0, 80)) throw new Error("the ball is let go 0 to 80 degrees up");
}

function speedMs(t: Throw, turned: number): number {
  if (!within(turned, 0, t.turns)) throw new Error("the thrower turns from the start to the release");
  return Math.sqrt(WINDS_MS ** 2 + ((t.release_ms ** 2 - WINDS_MS ** 2) * turned) / t.turns);
}

function timeS(t: Throw, turned: number): number {
  return (2 * (2 * Math.PI * t.radius_m * turned)) / (WINDS_MS + speedMs(t, turned));
}

function rangeM(t: Throw): number {
  const v = t.release_ms;
  const up = (t.angle_deg * Math.PI) / 180;
  const rise = Math.sin(up) + Math.sqrt(Math.sin(up) ** 2 + (2 * G * RELEASE_UP_M) / v ** 2);
  return (v ** 2 * Math.cos(up) * rise) / G;
}

export function figures(t: Throw, turned: number): HammerFigures {
  checkThrow(t);
  const m = HAMMER_KG[t.hammer];
  const v = speedMs(t, turned);
  const omega = v / t.radius_m;
  const pull = (m * v ** 2) / t.radius_m;
  const weights = pull / (t.thrower_kg * G);
  const back = (m * t.radius_m) / t.thrower_kg;
  return {
    speed_ms: v,
    turns_s: omega / (2 * Math.PI),
    pull_n: pull,
    weights,
    back_m: back,
    centre_ms: omega * back,
    lean_deg: degrees(Math.asin(back / CENTRE_UP_M)),
    stand_deg: degrees(Math.atan(weights)),
    time_s: timeS(t, turned),
    total_s: timeS(t, t.turns),
    range_m: rangeM(t),
  };
}
