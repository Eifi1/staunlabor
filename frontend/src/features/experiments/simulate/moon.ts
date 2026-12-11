/**
 * The moon walk, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moon_walk.py` — the Froude number, the
 * walk–run change and the walking limit on any world, the hip on its arc and
 * the energy it swaps, a step's time, a run's stride and a jump — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves the speed and the world's gravity with a finger
 * and the walker answers in the same frame, its figures and the chart's
 * curves with it. Closed forms, no time loop: the frame clock only moves the
 * drawing along the arc. There is no route; a change to the model is made in
 * Python first.
 */

import { G } from "./constants";
import { radians } from "./python";

export const MOON_G = 1.62;
export const MARS_G = 3.73;
export const WORLDS = { earth: G, moon: MOON_G, mars: MARS_G } as const;
export type World = keyof typeof WORLDS;

export const CHANGE_C = 0.42;
export const CHANGE_K = -0.42;
export const LIMIT_FROUDE = 1.0;

export const WALK_SWEEP_RAD = radians(20.0);
export const RUN_SWEEP_RAD = radians(15.0);
export const RUN_PUSH_M_S = 0.6;
export const STEP_PANELS = 512;

/** The engine's `Walker`: the world's gravity, the leg, the speed over the
 *  top of the arc, a jump's push. */
export interface Walker {
  gravity_m_s2: number;
  leg_m: number;
  speed_m_s: number;
  jump_m_s: number;
}

/** The engine's `Walker(...)`: the same walker, or the engine's refusal. */
export function makeWalker(w: Walker): Walker {
  if (!(w.gravity_m_s2 >= 1.0 && w.gravity_m_s2 <= 25.0)) throw new RangeError("gravity is between 1 and 25 m/s²");
  if (!(w.leg_m >= 0.3 && w.leg_m <= 1.3)) throw new RangeError("the leg is between 0.3 and 1.3 m long");
  if (!(w.speed_m_s >= 0.05 && w.speed_m_s <= 5.0)) throw new RangeError("the walker goes between 0.05 and 5 m/s");
  if (!(w.jump_m_s >= 0.1 && w.jump_m_s <= 3.0))
    throw new RangeError("a jump leaves the ground at between 0.1 and 3 m/s");
  return { gravity_m_s2: w.gravity_m_s2, leg_m: w.leg_m, speed_m_s: w.speed_m_s, jump_m_s: w.jump_m_s };
}

/** `Fr = v²/(g·L)`. */
export function froude(w: Walker): number {
  return w.speed_m_s ** 2 / (w.gravity_m_s2 * w.leg_m);
}

/** `Fr* = min(1, C·(g/g₀)^k)`. */
export function changeFroude(gravity: number): number {
  return Math.min(LIMIT_FROUDE, CHANGE_C * (gravity / G) ** CHANGE_K);
}

/** `v* = √(Fr*·g·L)`. */
export function changeSpeedMS(gravity: number, leg: number): number {
  return Math.sqrt(changeFroude(gravity) * gravity * leg);
}

/** `√(g·L)`. */
export function limitSpeedMS(gravity: number, leg: number): number {
  return Math.sqrt(gravity * leg);
}

export type Gait = "walk" | "run" | "beyond";

export function gait(w: Walker): Gait {
  const fr = froude(w);
  if (fr < changeFroude(w.gravity_m_s2)) return "walk";
  return fr < LIMIT_FROUDE ? "run" : "beyond";
}

/** `v(θ) = √(v² + 2·g·L·(1 − cos θ))`. */
export function hipSpeedMS(w: Walker, angleRad: number): number {
  return Math.sqrt(w.speed_m_s ** 2 + 2 * w.gravity_m_s2 * w.leg_m * (1 - Math.cos(angleRad)));
}

/** Kinetic and potential energy per kilogram, J/kg, the latter above the step's ends. */
export function energiesJKg(w: Walker, angleRad: number): [number, number] {
  const kinetic = hipSpeedMS(w, angleRad) ** 2 / 2;
  const potential = w.gravity_m_s2 * w.leg_m * (Math.cos(angleRad) - Math.cos(WALK_SWEEP_RAD));
  return [kinetic, potential];
}

/** One walking step's time, `∫ L/v(θ) dθ` over `±θ₀`, by Simpson's rule. */
export function stepTimeS(w: Walker): number {
  const a = -WALK_SWEEP_RAD;
  const h = (2 * WALK_SWEEP_RAD) / STEP_PANELS;
  const f = (angle: number) => w.leg_m / hipSpeedMS(w, angle);
  let inner = 0;
  for (let j = 1; j < STEP_PANELS; j++) inner += (j % 2 ? 4 : 2) * f(a + j * h);
  return (h / 3) * (f(a) + inner + f(WALK_SWEEP_RAD));
}

/** After a push straight up: how high, m, and how long in the air, s. */
export function flight(pushMS: number, gravity: number): [number, number] {
  return [pushMS ** 2 / (2 * gravity), (2 * pushMS) / gravity];
}

/** The engine's `Stride`. */
export interface Stride {
  gait: "walk" | "run";
  sweep_rad: number;
  contact_s: number;
  flight_s: number;
  rise_m: number;
  length_m: number;
}

export function stride(w: Walker): Stride {
  if (gait(w) === "walk") {
    const length = 2 * w.leg_m * Math.sin(WALK_SWEEP_RAD);
    return {
      gait: "walk",
      sweep_rad: WALK_SWEEP_RAD,
      contact_s: stepTimeS(w),
      flight_s: 0.0,
      rise_m: 0.0,
      length_m: length,
    };
  }
  const reach = 2 * w.leg_m * Math.sin(RUN_SWEEP_RAD);
  const [rise, airborne] = flight(RUN_PUSH_M_S, w.gravity_m_s2);
  return {
    gait: "run",
    sweep_rad: RUN_SWEEP_RAD,
    contact_s: reach / w.speed_m_s,
    flight_s: airborne,
    rise_m: rise,
    length_m: reach + w.speed_m_s * airborne,
  };
}

/** The engine's `MoonFigures`. */
export interface MoonFigures {
  froude: number;
  change_froude: number;
  change_speed_m_s: number;
  limit_speed_m_s: number;
  gait: Gait;
  jump_height_m: number;
  jump_time_s: number;
  jump_ratio: number;
  step_length_m: number;
  step_time_s: number;
  mean_speed_m_s: number;
  swap_j_kg: number;
}

export function figures(w: Walker): MoonFigures {
  const [height, airborne] = flight(w.jump_m_s, w.gravity_m_s2);
  const length = 2 * w.leg_m * Math.sin(WALK_SWEEP_RAD);
  const time = stepTimeS(w);
  return {
    froude: froude(w),
    change_froude: changeFroude(w.gravity_m_s2),
    change_speed_m_s: changeSpeedMS(w.gravity_m_s2, w.leg_m),
    limit_speed_m_s: limitSpeedMS(w.gravity_m_s2, w.leg_m),
    gait: gait(w),
    jump_height_m: height,
    jump_time_s: airborne,
    jump_ratio: G / w.gravity_m_s2,
    step_length_m: length,
    step_time_s: time,
    mean_speed_m_s: length / time,
    swap_j_kg: w.gravity_m_s2 * w.leg_m * (1 - Math.cos(WALK_SWEEP_RAD)),
  };
}
