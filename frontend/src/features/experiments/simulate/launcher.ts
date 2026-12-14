/**
 * The ball launcher, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ball_launcher.py` — the throw from two
 * rims (the ball leaves at their mean and spins at their difference over its
 * diameter), the flight under gravity, drag and the Magnus force with the lift
 * coefficient from the spin factor, stepped by classical Runge–Kutta, the
 * landing and the chosen distance each placed within its step by halving —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the twin flies the ball twice, with the wheels' spin and without,
 * every time a slider moves, and draws it along its path sixty times a second.
 * There is no route; a change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { radians } from "./python";

export const BALL_KG = 0.145;
export const BALL_RADIUS_M = 0.0364;
export const AIR_KG_M3 = 1.23;
export const DRAG = 0.35;
export const LIFT_LOW = 1.5;
export const LIFT_KNEE = 0.1;
export const LIFT_OFFSET = 0.09;
export const LIFT_SLOPE = 0.6;
export const RIM_MAX_M_S = 50.0;
export const LAUNCH_MIN_M_S = 1.0;
export const ELEVATION_MAX_DEG = 45.0;
export const HEIGHT_MAX_M = 2.0;
export const AIR_MAX_KG_M3 = 1.5;
export const DISTANCE_MIN_M = 1.0;
export const DISTANCE_MAX_M = 60.0;
export const STEP_S = 5e-3;
export const CUT_HALVINGS = 40;
export const MAX_DURATION_S = 12.0;

export type Layout = "side" | "stacked";
export type Vec = readonly [number, number, number];

/** The engine's `Launcher`: `x` to the right, `y` forward, `z` up. */
export interface Launcher {
  wheel1_m_s: number;
  wheel2_m_s: number;
  layout: Layout;
  elevation_deg: number;
  height_m: number;
  distance_m: number;
  air_kg_m3: number;
}

/** The engine's `Launcher(...)`, its bounds checked as `__post_init__` checks them. */
export function makeLauncher(l: Launcher): Launcher {
  for (const rim of [l.wheel1_m_s, l.wheel2_m_s]) {
    if (!(rim >= 0.0 && rim <= RIM_MAX_M_S)) throw new Error("a wheel's rim turns at between 0 and 50 m/s");
  }
  if ((l.wheel1_m_s + l.wheel2_m_s) / 2 < LAUNCH_MIN_M_S)
    throw new Error("the wheels throw the ball at 1 m/s at least");
  if (l.layout !== "side" && l.layout !== "stacked")
    throw new Error("the wheels stand side by side or one above the other");
  if (!(l.elevation_deg >= 0.0 && l.elevation_deg <= ELEVATION_MAX_DEG))
    throw new Error("the machine throws at between 0° and 45° up");
  if (!(l.height_m >= 0.0 && l.height_m <= HEIGHT_MAX_M))
    throw new Error("the machine throws from between 0 and 2 m above the ground");
  if (!(l.distance_m >= DISTANCE_MIN_M && l.distance_m <= DISTANCE_MAX_M))
    throw new Error("the bend is read between 1 and 60 m away");
  if (!(l.air_kg_m3 >= 0.0 && l.air_kg_m3 <= AIR_MAX_KG_M3))
    throw new Error("the air's density is between 0 and 1.5 kg/m³");
  return { ...l };
}

/** `v = (v₁ + v₂)/2`. */
export const launchSpeedMS = (l: Launcher) => (l.wheel1_m_s + l.wheel2_m_s) / 2;

/** `ω = (v₁ − v₂)/(2r)`, positive when the first wheel is the faster. */
export const spinRadS = (l: Launcher) => (l.wheel1_m_s - l.wheel2_m_s) / (2 * BALL_RADIUS_M);

export const turnsPerS = (l: Launcher) => Math.abs(spinRadS(l)) / (2 * Math.PI);

/** `S = r·ω/v`, which is `|v₁ − v₂|/(v₁ + v₂)`. */
export const spinFactor = (l: Launcher) => (BALL_RADIUS_M * Math.abs(spinRadS(l))) / launchSpeedMS(l);

export function liftCoefficient(s: number): number {
  if (s < 0) throw new Error("a spin factor is naught or more");
  return s < LIFT_KNEE ? LIFT_LOW * s : LIFT_OFFSET + LIFT_SLOPE * s;
}

/** `d`: the direction of the throw. */
export function heading(l: Launcher): Vec {
  const a = radians(l.elevation_deg);
  return [0.0, Math.cos(a), Math.sin(a)];
}

/** `e`: from the first wheel's contact to the second's. */
export function across(l: Launcher): Vec {
  if (l.layout === "side") return [1.0, 0.0, 0.0];
  const a = radians(l.elevation_deg);
  return [0.0, -Math.sin(a), Math.cos(a)];
}

export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** `ω⃗ = ω·(d × e)`. */
export function spinVector(l: Launcher): Vec {
  const w = spinRadS(l);
  const axis = cross(heading(l), across(l));
  return [w * axis[0], w * axis[1], w * axis[2]];
}

const push = (air: number) => (air * Math.PI * BALL_RADIUS_M ** 2) / (2 * BALL_KG);

export function dragAccel(v: Vec, air: number): Vec {
  const k = -push(air) * DRAG * Math.hypot(...v);
  return [k * v[0], k * v[1], k * v[2]];
}

export function liftAccel(v: Vec, spin: Vec, air: number): Vec {
  const c = cross(spin, v);
  const turn = Math.hypot(...c);
  if (turn === 0.0) return [0.0, 0.0, 0.0];
  const speed2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
  const k = (push(air) * liftCoefficient((BALL_RADIUS_M * turn) / speed2) * speed2) / turn;
  return [k * c[0], k * c[1], k * c[2]];
}

/** `(ṙ, v̇)` of `(x, y, z, vx, vy, vz)`. */
export function rates(state: readonly number[], spin: Vec, air: number): number[] {
  const v: Vec = [state[3], state[4], state[5]];
  const d = dragAccel(v, air);
  const lift = liftAccel(v, spin, air);
  return [v[0], v[1], v[2], d[0] + lift[0], d[1] + lift[1], d[2] + lift[2] - G];
}

export function start(l: Launcher): number[] {
  const d = heading(l);
  const v = launchSpeedMS(l);
  return [0.0, 0.0, l.height_m, v * d[0], v * d[1], v * d[2]];
}

export interface Crossing {
  t_s: number;
  x_m: number;
  z_m: number;
}

/** The engine's `Flight`. */
export interface Flight {
  t: number[];
  x_m: number[];
  y_m: number[];
  z_m: number[];
  landed: boolean;
  end_s: number;
  crossing: Crossing | null;
}

/** The part of a step after which the coordinate `axis` reaches `limit`, by halving. */
function cut(y: readonly number[], spin: Vec, air: number, axis: number, limit: number): [number, number[]] {
  const f = (_t: number, s: readonly number[]) => rates(s, spin, air);
  let lo = 0.0;
  let hi = STEP_S;
  for (let i = 0; i < CUT_HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const at = rk4(f, 0.0, y, mid);
    const before = axis === 1 ? at[axis] < limit : at[axis] >= limit;
    if (before) lo = mid;
    else hi = mid;
  }
  return [hi, rk4(f, 0.0, y, hi)];
}

/** The ball from the machine to the ground, with the wheels' spin or without any. */
export function fly(l: Launcher, spinning = true): Flight {
  const spin: Vec = spinning ? spinVector(l) : [0.0, 0.0, 0.0];
  const air = l.air_kg_m3;
  const f = (_t: number, s: readonly number[]) => rates(s, spin, air);
  let y = start(l);
  const ts = [0.0];
  const xs = [y[0]];
  const ys = [y[1]];
  const zs = [y[2]];
  let t = 0.0;
  let crossing: Crossing | null = null;
  let landed = false;
  const steps = Math.round(MAX_DURATION_S / STEP_S);
  for (let i = 0; i < steps; i++) {
    const nxt = rk4(f, 0.0, y, STEP_S);
    const down = nxt[2] < 0.0;
    const [landS, land] = down ? cut(y, spin, air, 2, 0.0) : [STEP_S, nxt];
    if (crossing === null && nxt[1] >= l.distance_m) {
      const [crossS, at] = cut(y, spin, air, 1, l.distance_m);
      if (crossS <= landS) crossing = { t_s: t + crossS, x_m: at[0], z_m: at[2] };
    }
    t = t + landS;
    y = land;
    ts.push(t);
    xs.push(y[0]);
    ys.push(y[1]);
    zs.push(y[2]);
    if (down) {
      landed = true;
      break;
    }
  }
  return { t: ts, x_m: xs, y_m: ys, z_m: zs, landed, end_s: t, crossing };
}

/** The engine's `LauncherFigures`. */
export interface LauncherFigures {
  launch_m_s: number;
  spin_rad_s: number;
  turns_per_s: number;
  spin_factor: number;
  lift_coefficient: number;
  lift_m_s2: number;
  drag_m_s2: number;
  lift_share: number;
  flight_s: number;
  landing_m: number;
  landing_side_m: number;
  plain_landing_m: number;
  top_m: number;
  bend_m: number | null;
  distance_s: number | null;
  distance_height_m: number | null;
}

function bendM(l: Launcher, spun: Flight, plain: Flight): number | null {
  if (spun.crossing === null || plain.crossing === null) return null;
  if (l.layout === "side") return spun.crossing.x_m - plain.crossing.x_m;
  return spun.crossing.z_m - plain.crossing.z_m;
}

/** The figures from both flights, flown once by the caller. */
export function figuresOf(l: Launcher, spun: Flight, plain: Flight): LauncherFigures {
  const s = start(l);
  const v: Vec = [s[3], s[4], s[5]];
  const lift = Math.hypot(...liftAccel(v, spinVector(l), l.air_kg_m3));
  return {
    launch_m_s: launchSpeedMS(l),
    spin_rad_s: spinRadS(l),
    turns_per_s: turnsPerS(l),
    spin_factor: spinFactor(l),
    lift_coefficient: liftCoefficient(spinFactor(l)),
    lift_m_s2: lift,
    drag_m_s2: Math.hypot(...dragAccel(v, l.air_kg_m3)),
    lift_share: lift / G,
    flight_s: spun.end_s,
    landing_m: spun.y_m[spun.y_m.length - 1],
    landing_side_m: spun.x_m[spun.x_m.length - 1],
    plain_landing_m: plain.y_m[plain.y_m.length - 1],
    top_m: Math.max(...spun.z_m),
    bend_m: bendM(l, spun, plain),
    distance_s: spun.crossing ? spun.crossing.t_s : null,
    distance_height_m: spun.crossing ? spun.crossing.z_m : null,
  };
}

/** The engine's `figures`: both flights flown here. */
export const figures = (l: Launcher): LauncherFigures => figuresOf(l, fly(l), fly(l, false));
