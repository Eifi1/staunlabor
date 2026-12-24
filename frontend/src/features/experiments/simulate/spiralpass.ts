/**
 * The ball that does not tumble, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/spinning_football.py` — the air's torque and drag on a pointed ball, its
 * flight with a spin, without one and without air, the spin it needs, the range over the spin and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the flight, the nose's way and the chart follow at once. The page's
 * start comes with the defaults. A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const MASS_KG = 0.41;
export const WIDTH_M = 6.8 * 0.0254;
export const SPIN_KG_M2 = 0.00194;
export const CROSS_KG_M2 = 0.00321;
export const TORQUE = 0.165;
export const DRAG_NOSE = 0.19;
export const DRAG_SIDE = 0.775;
export const AIR_KG_M3 = 1.225;
export const G_M_S2 = 9.81;
export const SPEED_M_S: readonly [number, number] = [10, 30];
export const LAUNCH_DEG: readonly [number, number] = [10, 60];
export const SPIN_RPM: readonly [number, number] = [0, 1000];
export const TILT_DEG: readonly [number, number] = [0, 15];
export const STEP_S = 0.002;
export const KEPT = 5;
export const LONGEST_S = 8;
export const CHART_RPM: readonly number[] = Array.from({ length: 21 }, (_, i) => 50 * i);

const AREA_M2 = (Math.PI * WIDTH_M ** 2) / 4;

/** The engine's `Throw`. */
export interface Throw {
  speed_m_s: number;
  launch_deg: number;
  spin_rpm: number;
  tilt_deg: number;
  air: boolean;
}

/** The engine's `Moment`: the place, where the nose points (ahead, above, right) and how far off the path. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  ahead: number;
  above: number;
  right: number;
  off_deg: number;
  pitch_deg: number;
}

/** The engine's `Flight`. */
export interface Flight {
  moments: Moment[];
  range_m: number;
  time_s: number;
  top_m: number;
  greatest_deg: number;
}

/** The throw, the same without a spin, and the same without a spin and without air. */
export type Flights = readonly [Flight, Flight, Flight];

/** The engine's `SpiralpassFigures`. */
export interface SpiralpassFigures {
  range_m: number;
  time_s: number;
  top_m: number;
  greatest_deg: number;
  landing_deg: number;
  still_range_m: number;
  airless_range_m: number;
  needed_rpm: number | null;
  slow_hz: number | null;
  quick_hz: number | null;
  lean_deg: number | null;
  nose_drag_n: number;
  side_drag_n: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const within = (v: number, [lo, hi]: readonly [number, number]) => lo <= v && v <= hi;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(thrown: Throw): void {
  if (!within(thrown.speed_m_s, SPEED_M_S)) throw new Error("the ball leaves the hand at 10 to 30 m/s");
  if (!within(thrown.launch_deg, LAUNCH_DEG)) throw new Error("the ball leaves the hand at 10 to 60 degrees");
  if (!within(thrown.spin_rpm, SPIN_RPM)) throw new Error("the ball spins at 0 to 1000 turns a minute");
  if (!within(thrown.tilt_deg, TILT_DEG)) throw new Error("the nose stands 0 to 15 degrees above the path");
}

const pushN = (speedMS: number) => 0.5 * AIR_KG_M3 * speedMS ** 2 * AREA_M2;

const stiffness = (speedMS: number) => (2 * TORQUE * pushN(speedMS) * WIDTH_M) / CROSS_KG_M2;

function rates(y: readonly number[], air: boolean): number[] {
  const [, , vx, vy, lx, ly, lz, sx, sy, sz] = y;
  const speed = Math.sqrt(vx * vx + vy * vy);
  const ux = vx / speed;
  const uy = vy / speed;
  const push = air ? pushN(speed) : 0;
  const ahead = ux * sx + uy * sy;
  const turn = push * WIDTH_M * TORQUE * 2 * ahead;
  const drag = (push * (DRAG_NOSE + (DRAG_SIDE - DRAG_NOSE) * (1 - ahead * ahead))) / MASS_KG;
  return [
    vx,
    vy,
    -drag * ux,
    -drag * uy - G_M_S2,
    turn * uy * sz,
    -turn * ux * sz,
    turn * (ux * sy - uy * sx),
    (ly * sz - lz * sy) / CROSS_KG_M2,
    (lz * sx - lx * sz) / CROSS_KG_M2,
    (lx * sy - ly * sx) / CROSS_KG_M2,
  ];
}

function momentOf(t_s: number, y: readonly number[]): Moment {
  const [x_m, y_m, vx, vy, , , , sx, sy, right] = y;
  const speed = Math.sqrt(vx * vx + vy * vy);
  const ahead = (vx * sx + vy * sy) / speed;
  const above = (vx * sy - vy * sx) / speed;
  const off_deg = degrees(Math.atan2(Math.sqrt(above * above + right * right), ahead));
  return { t_s, x_m, y_m, ahead, above, right, off_deg, pitch_deg: degrees(Math.atan2(sy, sx)) };
}

export function fly(thrown: Throw): Flight {
  checkThrow(thrown);
  const a = radians(thrown.launch_deg);
  const nose = radians(thrown.launch_deg + thrown.tilt_deg);
  const spin = (SPIN_KG_M2 * thrown.spin_rpm * Math.PI) / 30;
  const sx = Math.cos(nose);
  const sy = Math.sin(nose);
  const v = thrown.speed_m_s;
  let y = [0, 0, v * Math.cos(a), v * Math.sin(a), spin * sx, spin * sy, 0, sx, sy, 0];
  let now = momentOf(0, y);
  const moments = [now];
  let top_m = 0;
  let greatest_deg = now.off_deg;
  for (let i = 1; i <= Math.round(LONGEST_S / STEP_S); i++) {
    const before = y;
    const after = rk4((_t, s) => rates(s, thrown.air), 0, before, STEP_S);
    const down = after[1] < 0;
    const share = down ? before[1] / (before[1] - after[1]) : 1;
    y = down ? before.map((p, j) => p + share * (after[j] - p)) : after;
    now = momentOf((i - 1 + share) * STEP_S, y);
    top_m = Math.max(top_m, now.y_m);
    greatest_deg = Math.max(greatest_deg, now.off_deg);
    if (down || i % KEPT === 0) moments.push(now);
    if (down) break;
  }
  return { moments, range_m: now.x_m, time_s: now.t_s, top_m, greatest_deg };
}

function neededRpm(speedMS: number): number {
  return (((2 * Math.sqrt(stiffness(speedMS)) * CROSS_KG_M2) / SPIN_KG_M2) * 30) / Math.PI;
}

function leanRad(thrown: Throw, h: number): number {
  const bend = (G_M_S2 * Math.cos(radians(thrown.launch_deg))) / thrown.speed_m_s;
  return (bend * h) / stiffness(thrown.speed_m_s);
}

/** How far the same throw goes with each spin of the chart: `[turns a minute, m]`. */
export function bySpin(thrown: Throw): [number, number][] {
  return CHART_RPM.map((spin_rpm) => [spin_rpm, fly({ ...thrown, spin_rpm }).range_m]);
}

export function flights(thrown: Throw): Flights {
  const still = { ...thrown, spin_rpm: 0 };
  return [fly(thrown), fly(still), fly({ ...still, air: false })];
}

/** The page's numbers; `flown` where the caller has the three flights already. */
export function figures(thrown: Throw, flown: Flights = flights(thrown)): SpiralpassFigures {
  const [shown, still, airless] = flown;
  const push = thrown.air ? pushN(thrown.speed_m_s) : 0;
  let slow_hz: number | null = null;
  let quick_hz: number | null = null;
  let lean_deg: number | null = null;
  if (thrown.air) {
    const h = (SPIN_KG_M2 * thrown.spin_rpm * Math.PI) / 30 / CROSS_KG_M2;
    const left = h * h - 4 * stiffness(thrown.speed_m_s);
    if (left > 0) {
      const root = Math.sqrt(left);
      slow_hz = (h - root) / (4 * Math.PI);
      quick_hz = (h + root) / (4 * Math.PI);
      lean_deg = degrees(leanRad(thrown, h));
    }
  }
  return {
    range_m: shown.range_m,
    time_s: shown.time_s,
    top_m: shown.top_m,
    greatest_deg: shown.greatest_deg,
    landing_deg: shown.moments[shown.moments.length - 1].off_deg,
    still_range_m: still.range_m,
    airless_range_m: airless.range_m,
    needed_rpm: thrown.air ? neededRpm(thrown.speed_m_s) : null,
    slow_hz,
    quick_hz,
    lean_deg,
    nose_drag_n: DRAG_NOSE * push,
    side_drag_n: DRAG_SIDE * push,
  };
}
