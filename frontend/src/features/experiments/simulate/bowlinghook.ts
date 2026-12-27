/**
 * The ball that turns late, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bowling_hook.py` — the ball's way over
 * oil and dry boards to the pins or over an edge, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks where the ball is at every frame, and the sliders
 * are answered at once. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

import { G } from "./constants";

export const RADIUS_M = 0.1085;
export const LANE_M = 18.288;
export const HALF_M = (39 * 0.0274) / 2;
const OIL = 0.04;
const DRY = 0.2;
export const POCKET_M: readonly [number, number] = [0.013, 0.14];
export const SPEEDS_M_S: readonly [number, number] = [5, 11];
export const REVS_RPM: readonly [number, number] = [0, 600];
export const ROTATIONS_DEG: readonly [number, number] = [0, 90];
export const OILS_M: readonly [number, number] = [0, LANE_M];
export const AIMS_DEG: readonly [number, number] = [0, 5];

/** The engine's `Throw`: the speed, the turns a minute, the axis rotation, the oil's length, the aim to the right. */
export interface Throw {
  speed_m_s: number;
  revs_rpm: number;
  rotation_deg: number;
  oil_m: number;
  aim_deg: number;
}

/** The engine's `Place`: `x` along the lane, `y` to the left of its middle, the velocity, and the slip. */
export interface Place {
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
  slip_m_s: number;
}

/** The engine's `Leg`: a stretch on one surface, with a steady acceleration. */
export interface Leg extends Place {
  surface: "oil" | "dry" | "rolling";
  start_s: number;
  lasts_s: number;
  ax_m_s2: number;
  ay_m_s2: number;
}

/** The engine's `BowlinghookFigures`. */
export interface BowlinghookFigures {
  outcome: "pocket" | "beside" | "gutter";
  side_m: number;
  end_m: number;
  entry_deg: number;
  slip_m_s: number;
  turn_deg: number;
  turned_deg: number;
  oil_turned_deg: number | null;
  roll_m: number | null;
  roll_s: number | null;
  end_speed_m_s: number;
  end_s: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(thrown: Throw): void {
  within(thrown.speed_m_s, SPEEDS_M_S, "the ball's speed, m/s,");
  within(thrown.revs_rpm, REVS_RPM, "the ball's turns a minute");
  within(thrown.rotation_deg, ROTATIONS_DEG, "the axis rotation, degrees,");
  within(thrown.oil_m, OILS_M, "the oil's length, m,");
  within(thrown.aim_deg, AIMS_DEG, "the aim, degrees,");
}

function at(leg: Leg, t: number): Place {
  return {
    x_m: leg.x_m + leg.vx_m_s * t + (leg.ax_m_s2 * t * t) / 2,
    y_m: leg.y_m + leg.vy_m_s * t + (leg.ay_m_s2 * t * t) / 2,
    vx_m_s: leg.vx_m_s + leg.ax_m_s2 * t,
    vy_m_s: leg.vy_m_s + leg.ay_m_s2 * t,
    slip_m_s: Math.max(0, leg.slip_m_s - (7 / 2) * Math.hypot(leg.ax_m_s2, leg.ay_m_s2) * t),
  };
}

/** When `v·t + a·t²/2` first comes to `gap`; never is infinity. */
function reachesS(gap: number, v: number, a: number): number {
  const root = v * v + 2 * a * gap;
  if (root < 0) return Infinity;
  const q = v < 0 || Object.is(v, -0) ? v - Math.sqrt(root) : v + Math.sqrt(root);
  const times = [q !== 0 ? (2 * gap) / q : 0, a !== 0 ? -q / a : 0].filter((t) => t > 0);
  return Math.min(Infinity, ...times);
}

/** The ball as it is let go, and the direction friction pushes it in, all the way. */
function begin(thrown: Throw): [Place, number, number] {
  const aim = radians(-thrown.aim_deg);
  const spin = radians(thrown.rotation_deg - thrown.aim_deg);
  const rim = (RADIUS_M * thrown.revs_rpm * 2 * Math.PI) / 60;
  const vx = thrown.speed_m_s * Math.cos(aim);
  const vy = thrown.speed_m_s * Math.sin(aim);
  const ux = vx - rim * Math.cos(spin);
  const uy = vy - rim * Math.sin(spin);
  const slip = Math.hypot(ux, uy);
  const start = { x_m: 0, y_m: 0, vx_m_s: vx, vy_m_s: vy };
  return slip < 1e-12 ? [{ ...start, slip_m_s: 0 }, 0, 0] : [{ ...start, slip_m_s: slip }, -ux / slip, -uy / slip];
}

/** The ball's way, stretch by stretch, to the head pin's line or over the lane's edge. */
export function course(thrown: Throw): Leg[] {
  checkThrow(thrown);
  const [first, ex, ey] = begin(thrown);
  const legs: Leg[] = [];
  let now = first;
  let clock = 0;
  let surface: Leg["surface"] = thrown.oil_m > 0 ? "oil" : "dry";
  for (;;) {
    if (now.slip_m_s === 0) surface = "rolling";
    const push = { oil: OIL * G, dry: DRY * G, rolling: 0 }[surface];
    const ax = push * ex;
    const ay = push * ey;
    const rolls = push ? (2 * now.slip_m_s) / (7 * push) : Infinity;
    const dries = surface === "oil" ? reachesS(thrown.oil_m - now.x_m, now.vx_m_s, ax) : Infinity;
    const over = Math.min(...[-HALF_M, HALF_M].map((end) => reachesS(end - now.y_m, now.vy_m_s, ay)));
    const done = Math.min(reachesS(LANE_M - now.x_m, now.vx_m_s, ax), over);
    const lasts = Math.min(rolls, dries, done);
    const leg: Leg = { ...now, surface, start_s: clock, lasts_s: lasts, ax_m_s2: ax, ay_m_s2: ay };
    legs.push(leg);
    if (lasts === done) return legs;
    clock += lasts;
    now = at(leg, lasts);
    // Rolling, the slip is naught: set, or the last bit would slip on.
    if (lasts === rolls) now = { ...now, slip_m_s: 0 };
    else surface = "dry";
  }
}

/** The stretch the ball is on `t` seconds after it was let go. */
export function legAt(legs: readonly Leg[], t: number): Leg {
  let leg = legs[0];
  for (const k of legs) if (k.start_s <= t) leg = k;
  return leg;
}

/** Where the ball is `t` seconds after it was let go: past its last stretch, where that ended. */
export function place(legs: readonly Leg[], t: number): Place {
  const leg = legAt(legs, t);
  return at(leg, Math.min(Math.max(t - leg.start_s, 0), leg.lasts_s));
}

/** The engine's `_turned_deg`: how far the ball has turned from the way it was sent. */
export function turnedDeg(p: Place, thrown: Throw): number {
  return degrees(Math.atan2(p.vy_m_s, p.vx_m_s)) + thrown.aim_deg;
}

export function figures(thrown: Throw): BowlinghookFigures {
  const legs = course(thrown);
  const last = legs[legs.length - 1];
  const endS = last.start_s + last.lasts_s;
  const end = place(legs, endS);
  const rolling = legs.find((k) => k.surface === "rolling");
  const dry = thrown.oil_m > 0 ? legs.find((k) => k.surface === "dry") : undefined;
  const rim = (RADIUS_M * thrown.revs_rpm * 2 * Math.PI) / 60;
  const alpha = radians(thrown.rotation_deg);
  const inPocket = POCKET_M[0] <= -end.y_m && -end.y_m <= POCKET_M[1];
  return {
    outcome: end.x_m < LANE_M - 1e-9 ? "gutter" : inPocket ? "pocket" : "beside",
    side_m: end.y_m,
    end_m: end.x_m,
    entry_deg: degrees(Math.atan2(end.vy_m_s, end.vx_m_s)),
    slip_m_s: legs[0].slip_m_s,
    turn_deg: degrees(Math.atan2(2 * rim * Math.sin(alpha), 5 * thrown.speed_m_s + 2 * rim * Math.cos(alpha))),
    turned_deg: turnedDeg(end, thrown),
    oil_turned_deg: dry ? turnedDeg(place([dry], dry.start_s), thrown) : null,
    roll_m: rolling?.x_m ?? null,
    roll_s: rolling?.start_s ?? null,
    end_speed_m_s: Math.hypot(end.vx_m_s, end.vy_m_s),
    end_s: endS,
  };
}
