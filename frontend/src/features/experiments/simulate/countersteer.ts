/**
 * Steering into a bend, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/motorbike_lean.py` — Fajans's two linear
 * equations for the lean and the bars of a motorbike or a bicycle, the hands' push,
 * the bars forced into the bend at once, a millisecond's Runge–Kutta step, a ride
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pushes the bars and watches the machine answer at 60 frames
 * a second. Everything is positive to the right, as in Python. A change to the model
 * is made in Python first.
 */

import { rk4, STEP_S } from "./numerics";
import { degrees, roundHalfEven } from "./python";

export const G_M_S2 = 9.81;
export const PUSH_PART_S = 0.5;
export const PUSH_S = 3 * PUSH_PART_S;
export const LEAN_END_DEG = 30.0;
export const LEAST_PUSH_N_M = 0.01;
export const MOST_PUSH_N_M = 50.0;
export const MOST_RUN_S = 30.0;
export const FIGURE_RUN_S = 5.0;

export type MachineName = "motorbike" | "bicycle";

/** The engine's `Machine`. */
interface Machine {
  height_m: number;
  ahead_m: number;
  wheelbase_m: number;
  trail_m: number;
  mass_kg: number;
  wheel_kg_m2: number;
  bars_kg_m2: number;
  fork_lean_kg_m2: number;
  lean_kg_m2: number;
  damping_n_m_s: number;
  wheel_m: number;
  bend_m: number;
  slowest_m_s: number;
  fastest_m_s: number;
}

export const MACHINES: Record<MachineName, Machine> = {
  motorbike: {
    height_m: 0.6,
    ahead_m: 0.77,
    wheelbase_m: 1.54,
    trail_m: 0.117,
    mass_kg: 300.0,
    wheel_kg_m2: 0.77,
    bars_kg_m2: 0.57,
    fork_lean_kg_m2: 4.0,
    lean_kg_m2: 118.0,
    damping_n_m_s: 3.0,
    wheel_m: 0.29,
    bend_m: 200.0,
    slowest_m_s: 10.0,
    fastest_m_s: 22.0,
  },
  bicycle: {
    height_m: 1.25,
    ahead_m: 0.33,
    wheelbase_m: 1.0,
    trail_m: 0.02,
    mass_kg: 100.0,
    wheel_kg_m2: 0.095,
    bars_kg_m2: 0.079,
    fork_lean_kg_m2: 0.84,
    lean_kg_m2: 163.0,
    damping_n_m_s: 0.65,
    wheel_m: 0.33,
    bend_m: 25.0,
    slowest_m_s: 4.0,
    fastest_m_s: 10.0,
  },
};

/** The engine's `Setup`. */
export interface Setup {
  machine: MachineName;
  speed_m_s: number;
  push_n_m: number;
}

/** The engine's `State`: lean and its rate, steer and its rate, the heading, the rear wheel's track. */
export type State = readonly number[];
export const UPRIGHT: State = [0, 0, 0, 0, 0, 0];

/** A push begun at a time, s, with its height, N·m, positive to the right. */
export type Push = readonly [number, number];

/** The engine's `Sample`. */
export interface Sample {
  t_s: number;
  torque_n_m: number;
  lean_deg: number;
  steer_deg: number;
  wheels_m: number;
  weight_m: number;
}

/** The engine's `CountersteerFigures`. */
export interface CountersteerFigures {
  bend_m: number;
  bend_lean_deg: number;
  bend_steer_deg: number;
  hold_n_m: number;
  spin_share: number;
  fall_s: number;
  first_steer_deg: number;
  back_s: number;
  aside_cm: number;
  most_lean_deg: number;
  most_lean_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const m = MACHINES[s.machine];
  if (!m) throw new Error("the machine is the motorbike or the bicycle");
  if (!(s.speed_m_s >= m.slowest_m_s && s.speed_m_s <= m.fastest_m_s)) {
    throw new Error(`this machine rolls at ${m.slowest_m_s} to ${m.fastest_m_s} m/s`);
  }
  if (!(s.push_n_m >= LEAST_PUSH_N_M && s.push_n_m <= MOST_PUSH_N_M)) {
    throw new Error(`the push is ${LEAST_PUSH_N_M} to ${MOST_PUSH_N_M} N*m`);
  }
}

function terms(s: Setup) {
  const m = MACHINES[s.machine];
  const v = s.speed_m_s;
  const spin = (m.wheel_kg_m2 * v) / m.wheel_m;
  return {
    lean_inertia: m.lean_kg_m2 + m.fork_lean_kg_m2,
    gravity: m.height_m * m.mass_kg * G_M_S2,
    away: (m.height_m * m.mass_kg * v * v + 2 * v * spin) / m.wheelbase_m,
    kick: (m.height_m * m.ahead_m * m.mass_kg * v) / m.wheelbase_m + spin,
    spin,
    trail_lean: (m.mass_kg * G_M_S2 * m.ahead_m * m.trail_m) / m.wheelbase_m,
    trail_steer: (m.mass_kg * m.ahead_m * v * v * m.trail_m) / m.wheelbase_m ** 2,
  };
}

function pushShape(since: number): number {
  if (since <= 0 || since >= PUSH_S) return 0;
  const edge = Math.min(since, PUSH_S - since);
  return edge >= PUSH_PART_S ? 1 : Math.sin(((Math.PI / 2) * edge) / PUSH_PART_S) ** 2;
}

/** The hands' torque on the bars: pushes that overlap add. */
function torqueNM(pushes: readonly Push[], t: number): number {
  return pushes.reduce((sum, [at, height]) => sum + height * pushShape(t - at), 0);
}

function bendSteerRad(s: Setup): number {
  const m = MACHINES[s.machine];
  return m.wheelbase_m / m.bend_m;
}

/** The bars wrenched at once to the bend's angle: the kick throws the machine the other way. */
export function forcedStart(s: Setup): State {
  const steer = bendSteerRad(s);
  const k = terms(s);
  return [0, (-k.kick * steer) / k.lean_inertia, steer, 0, 0, 0];
}

/** A millisecond on; `forced` bars stay where they are. */
export function step(s: Setup, pushes: readonly Push[], forced: boolean, t: number, y: State): State {
  const m = MACHINES[s.machine];
  const k = terms(s);
  const rates = (at: number, [lean, leanRate, steer, steerRate, heading]: readonly number[]) => {
    const leanAcc = (k.gravity * lean - k.away * steer - k.kick * steerRate) / k.lean_inertia;
    const steerAcc = forced
      ? 0
      : (torqueNM(pushes, at) +
          k.spin * leanRate +
          k.trail_lean * lean -
          k.trail_steer * steer -
          m.damping_n_m_s * steerRate) /
        m.bars_kg_m2;
    return [leanRate, leanAcc, steerRate, steerAcc, (s.speed_m_s * steer) / m.wheelbase_m, s.speed_m_s * heading];
  };
  return rk4(rates, t, y, STEP_S);
}

export function sample(s: Setup, pushes: readonly Push[], t: number, y: State): Sample {
  const m = MACHINES[s.machine];
  const wheels = y[5] + m.ahead_m * y[4];
  return {
    t_s: t,
    torque_n_m: torqueNM(pushes, t),
    lean_deg: degrees(y[0]),
    steer_deg: degrees(y[2]),
    wheels_m: wheels,
    weight_m: wheels + m.height_m * y[0],
  };
}

/** A ride from upright and straight, a sample every step, until its time is up or 30 degrees of lean are passed. */
export function run(s: Setup, pushes: readonly Push[], forced: boolean, seconds: number): Sample[] {
  checkSetup(s);
  if (!(seconds > 0 && seconds <= MOST_RUN_S)) throw new Error(`a ride lasts up to ${MOST_RUN_S} s`);
  let y = forced ? forcedStart(s) : UPRIGHT;
  const out = [sample(s, pushes, 0, y)];
  const steps = roundHalfEven(seconds / STEP_S);
  for (let i = 0; i < steps; i++) {
    y = step(s, pushes, forced, i * STEP_S, y);
    const now = sample(s, pushes, (i + 1) * STEP_S, y);
    out.push(now);
    if (Math.abs(now.lean_deg) >= LEAN_END_DEG) break;
  }
  return out;
}

function fallS(s: Setup): number {
  const [before, after] = run(s, [], true, MOST_RUN_S).slice(-2);
  const share = (LEAN_END_DEG - Math.abs(before.lean_deg)) / (Math.abs(after.lean_deg) - Math.abs(before.lean_deg));
  return before.t_s + share * (after.t_s - before.t_s);
}

export function figures(s: Setup): CountersteerFigures {
  // A push to the left, the page's way into a bend to the right.
  const ride = run(s, [[0, -s.push_n_m]], false, FIGURE_RUN_S);
  const m = MACHINES[s.machine];
  const k = terms(s);
  const steer = bendSteerRad(s);
  const lean = (k.away * steer) / k.gravity;
  const widest = ride.reduce((best, p) => (p.steer_deg < best.steer_deg ? p : best));
  const back = ride.find((p) => p.t_s > widest.t_s && p.steer_deg >= 0) ?? ride[ride.length - 1];
  const most = ride.reduce((best, p) => (p.lean_deg > best.lean_deg ? p : best));
  const aside = ride.reduce((least, p) => Math.min(least, p.wheels_m), 0);
  return {
    bend_m: m.bend_m,
    bend_lean_deg: degrees(lean),
    bend_steer_deg: degrees(steer),
    hold_n_m: k.trail_lean * lean - k.trail_steer * steer,
    spin_share: (2 * s.speed_m_s * k.spin) / (m.height_m * m.mass_kg * s.speed_m_s ** 2),
    fall_s: fallS(s),
    first_steer_deg: -widest.steer_deg,
    back_s: back.t_s,
    aside_cm: -100 * aside,
    most_lean_deg: most.lean_deg,
    most_lean_s: most.t_s,
  };
}
