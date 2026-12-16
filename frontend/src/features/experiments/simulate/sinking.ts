/**
 * Sinking with closed eyes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vestibular.py` — the platform's
 * start, steady sinking and braking, the specific force the inner ear feels,
 * the threshold under which an acceleration goes unnoticed, and the felt
 * speed's first-order leak in closed form — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the drop, the acceleration and the top speed with
 * a finger, and the platform, the felt figure and the chart answer in the same
 * frame. Closed forms, no time loop: the frame clock only says how long the
 * platform has been under way. There is no route; a change to the model is
 * made in Python first.
 */

import { G } from "./constants";

export const THRESHOLD_M_S2 = 0.067;
export const TIME_CONSTANT_S = 2.0;
export const THRESHOLD_CYCLE_S = 1.0;
export const NOTICED_M_S = (THRESHOLD_M_S2 * THRESHOLD_CYCLE_S) / Math.PI;

export const DROP_M = [0.1, 3.0] as const;
export const ACCEL_M_S2 = [0.01, 2.0] as const;
export const TOP_M_S = [0.02, 1.0] as const;

/** The engine's `Platform`: the drop, its start's and braking's acceleration,
 *  its top speed, and whether the visitor's eyes are open. */
export interface Platform {
  drop_m: number;
  accel_m_s2: number;
  top_m_s: number;
  eyes_open: boolean;
}

/** The engine's `Platform(...)`: the same platform, or the engine's refusal. */
export function makePlatform(p: Platform): Platform {
  if (!(p.drop_m >= DROP_M[0] && p.drop_m <= DROP_M[1])) throw new RangeError("the platform sinks between 0.1 and 3 m");
  if (!(p.accel_m_s2 >= ACCEL_M_S2[0] && p.accel_m_s2 <= ACCEL_M_S2[1]))
    throw new RangeError("the platform starts and brakes at between 0.01 and 2 m/s²");
  if (!(p.top_m_s >= TOP_M_S[0] && p.top_m_s <= TOP_M_S[1]))
    throw new RangeError("the platform's top speed is between 0.02 and 1 m/s");
  return { drop_m: p.drop_m, accel_m_s2: p.accel_m_s2, top_m_s: p.top_m_s, eyes_open: p.eyes_open };
}

export interface Phase {
  start_s: number;
  duration_s: number;
  accel_m_s2: number;
  z_m: number;
  v_m_s: number;
}

/** The fastest the platform sinks: its top speed, or `√(a·H)` for a drop too short. */
export function peakMS(p: Platform): number {
  return Math.min(p.top_m_s, Math.sqrt(p.accel_m_s2 * p.drop_m));
}

/** Start, steady, braking, rest: each from the exact values where the last ends. */
export function phases(p: Platform): [Phase, Phase, Phase, Phase] {
  const a = p.accel_m_s2;
  const peak = peakMS(p);
  const ramp = peak / a;
  const rampM = (peak * peak) / (2 * a);
  const steady = Math.max(0.0, (p.drop_m - 2 * rampM) / peak);
  return [
    { start_s: 0.0, duration_s: ramp, accel_m_s2: -a, z_m: 0.0, v_m_s: 0.0 },
    { start_s: ramp, duration_s: steady, accel_m_s2: 0.0, z_m: -rampM, v_m_s: -peak },
    { start_s: ramp + steady, duration_s: ramp, accel_m_s2: a, z_m: -(p.drop_m - rampM), v_m_s: -peak },
    { start_s: 2 * ramp + steady, duration_s: Infinity, accel_m_s2: 0.0, z_m: -p.drop_m, v_m_s: 0.0 },
  ];
}

/** `â`: the acceleration as noticed, naught below the threshold. */
export function sensedMS2(accel: number): number {
  return Math.abs(accel) >= THRESHOLD_M_S2 ? accel : 0.0;
}

/** The felt speed and way `dt` on, the sensed acceleration constant. */
export function leak(feltV: number, feltZ: number, sensed: number, dt: number): [number, number] {
  const tau = TIME_CONSTANT_S;
  const kept = 1 - Math.exp(-dt / tau);
  const v = feltV * (1 - kept) + sensed * tau * kept;
  const z = feltZ + sensed * tau * dt + (feltV - sensed * tau) * tau * kept;
  return [v, z];
}

export interface State {
  t_s: number;
  accel_m_s2: number;
  z_m: number;
  v_m_s: number;
  specific_force_m_s2: number;
  felt_accel_m_s2: number;
  felt_v_m_s: number;
  felt_z_m: number;
}

/** The platform and what is felt `t` after it starts. */
export function state(p: Platform, t: number): State {
  if (t < 0) throw new RangeError("the platform starts at naught");
  if (t === 0) {
    return {
      t_s: 0.0,
      accel_m_s2: 0.0,
      z_m: 0.0,
      v_m_s: 0.0,
      specific_force_m_s2: G,
      felt_accel_m_s2: 0.0,
      felt_v_m_s: 0.0,
      felt_z_m: 0.0,
    };
  }
  let feltV = 0.0;
  let feltZ = 0.0;
  let ph = phases(p)[0];
  let sensed = 0.0;
  let dt = 0.0;
  for (const phase of phases(p)) {
    ph = phase;
    sensed = sensedMS2(ph.accel_m_s2);
    dt = Math.min(t - ph.start_s, ph.duration_s);
    [feltV, feltZ] = leak(feltV, feltZ, sensed, dt);
    if (t < ph.start_s + ph.duration_s) break;
  }
  const a = ph.accel_m_s2;
  const v = ph.v_m_s + a * dt;
  const z = ph.z_m + ph.v_m_s * dt + (a * dt * dt) / 2;
  if (p.eyes_open) {
    sensed = a;
    feltV = v;
    feltZ = z;
  }
  return {
    t_s: t,
    accel_m_s2: a,
    z_m: z,
    v_m_s: v,
    specific_force_m_s2: G + a,
    felt_accel_m_s2: sensed,
    felt_v_m_s: feltV,
    felt_z_m: feltZ,
  };
}

export type Direction = "down" | "up" | "still";

/** `down`, `up`, or `still` while the speed is naught or under `noticed`. */
export function direction(v: number, noticed: number = NOTICED_M_S): Direction {
  if (v === 0 || Math.abs(v) < noticed) return "still";
  return v < 0 ? "down" : "up";
}

/** What the visitor feels: the true direction with open eyes, else the felt speed's. */
export function feltDirection(p: Platform, s: State): Direction {
  return p.eyes_open ? direction(s.v_m_s, 0.0) : direction(s.felt_v_m_s);
}

function lowestFeltM(p: Platform): number {
  if (p.eyes_open) return -p.drop_m;
  const brake = phases(p)[2];
  const begun = state(p, brake.start_s);
  const sensed = sensedMS2(brake.accel_m_s2);
  if (sensed === 0.0) return begun.felt_z_m;
  const turn = TIME_CONSTANT_S * Math.log((sensed * TIME_CONSTANT_S - begun.felt_v_m_s) / (sensed * TIME_CONSTANT_S));
  return state(p, brake.start_s + Math.min(turn, brake.duration_s)).felt_z_m;
}

function feltForS(felt: number): number {
  return Math.abs(felt) > NOTICED_M_S ? TIME_CONSTANT_S * Math.log(Math.abs(felt) / NOTICED_M_S) : 0.0;
}

export interface SinkingFigures {
  peak_m_s: number;
  ramp_s: number;
  steady_s: number;
  stop_s: number;
  noticed: boolean;
  start_force_m_s2: number;
  brake_force_m_s2: number;
  felt_start_m_s: number;
  felt_brake_m_s: number;
  felt_stop_m_s: number;
  sinking_felt_s: number;
  rising_felt_s: number;
  lowest_felt_m: number;
}

export function figures(p: Platform): SinkingFigures {
  const [start, steady, brake, rest] = phases(p);
  const atStart = state(p, steady.start_s);
  const atBrake = state(p, brake.start_s);
  const atStop = state(p, rest.start_s);
  return {
    peak_m_s: -steady.v_m_s,
    ramp_s: start.duration_s,
    steady_s: steady.duration_s,
    stop_s: rest.start_s,
    noticed: sensedMS2(start.accel_m_s2) !== 0.0,
    start_force_m_s2: G + start.accel_m_s2,
    brake_force_m_s2: G + brake.accel_m_s2,
    felt_start_m_s: atStart.felt_v_m_s,
    felt_brake_m_s: atBrake.felt_v_m_s,
    felt_stop_m_s: atStop.felt_v_m_s,
    sinking_felt_s: p.eyes_open ? 0.0 : Math.min(steady.duration_s, feltForS(atStart.felt_v_m_s)),
    rising_felt_s: p.eyes_open || atStop.felt_v_m_s <= 0 ? 0.0 : feltForS(atStop.felt_v_m_s),
    lowest_felt_m: lowestFeltM(p),
  };
}
