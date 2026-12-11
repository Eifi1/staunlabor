/**
 * The millstone in a circle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/edge_mill.py` — the wheel's spin as it
 * rolls, `ω = Ω·R/a`, its angular momentum and the torque the turning shaft
 * takes, the extra push `ΔN = I_s·Ω²/a`, the axle's pull to the middle, the
 * turn that doubles the weight, and the figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the shaft by its crank or a slider, makes the
 * wheel larger, heavier or a ring, and the scale, the arrows and the chart
 * follow at once. Closed forms, no time loop: the drawing turns by `Ω·Δt` a
 * frame, and a change to the model is made in Python first.
 */

import { G } from "./constants";

export const SHAPES = ["disc", "ring"] as const;
export type Shape = (typeof SHAPES)[number];
export const SPIN_SHARE: Record<Shape, number> = { disc: 0.5, ring: 1.0 };
export const SMALLEST_RADIUS_M = 0.05;
export const LARGEST_RADIUS_M = 2.0;
export const NEAREST_TRACK_M = 0.1;
export const FARTHEST_TRACK_M = 5.0;
export const LIGHTEST_KG = 0.1;
export const HEAVIEST_KG = 100_000.0;
export const FASTEST_RPM = 600.0;

/** The engine's `Mill`: one wheel, its track and the shaft's turns a minute. */
export interface Mill {
  radius_m: number;
  track_m: number;
  mass_kg: number;
  shape: Shape;
  rpm: number;
}

/** The engine's `Mill(...)`: the same bounds, the same refusals. */
export function makeMill(m: Mill): Mill {
  if (!(m.radius_m >= SMALLEST_RADIUS_M && m.radius_m <= LARGEST_RADIUS_M)) {
    throw new Error(`the wheel's radius is between ${SMALLEST_RADIUS_M} and ${LARGEST_RADIUS_M} m`);
  }
  if (!(m.track_m >= NEAREST_TRACK_M && m.track_m <= FARTHEST_TRACK_M)) {
    throw new Error(`the wheel stands between ${NEAREST_TRACK_M} and ${FARTHEST_TRACK_M} m from the shaft`);
  }
  if (!(m.mass_kg >= LIGHTEST_KG && m.mass_kg <= HEAVIEST_KG)) {
    throw new Error(`a wheel weighs between ${LIGHTEST_KG} and ${HEAVIEST_KG} kg`);
  }
  if (!SHAPES.includes(m.shape)) throw new Error("a wheel is a disc or a ring");
  if (!(m.rpm >= -FASTEST_RPM && m.rpm <= FASTEST_RPM)) {
    throw new Error(`the shaft turns at most ${FASTEST_RPM} times a minute either way`);
  }
  return { radius_m: m.radius_m, track_m: m.track_m, mass_kg: m.mass_kg, shape: m.shape, rpm: m.rpm };
}

export function turnRadS(m: Mill): number {
  return (m.rpm * 2 * Math.PI) / 60;
}

export function spinInertiaKgM2(m: Mill): number {
  return SPIN_SHARE[m.shape] * m.mass_kg * m.radius_m ** 2;
}

export function spinRadS(m: Mill): number {
  return (turnRadS(m) * m.track_m) / m.radius_m;
}

export function spinMomentum(m: Mill): number {
  return spinInertiaKgM2(m) * Math.abs(spinRadS(m));
}

export function torqueNm(m: Mill): number {
  return spinMomentum(m) * Math.abs(turnRadS(m));
}

export function weightN(m: Mill): number {
  return m.mass_kg * G;
}

export function extraPressN(m: Mill): number {
  return (spinInertiaKgM2(m) * turnRadS(m) ** 2) / m.radius_m;
}

export function pullN(m: Mill): number {
  return m.mass_kg * m.track_m * turnRadS(m) ** 2;
}

export function twiceRadS(m: Mill): number {
  return Math.sqrt((weightN(m) * m.radius_m) / spinInertiaKgM2(m));
}

/** The engine's `MillFigures`. */
export interface MillFigures {
  turn_rad_s: number;
  spin_rad_s: number;
  spin_inertia_kg_m2: number;
  spin_momentum: number;
  torque_n_m: number;
  weight_n: number;
  extra_n: number;
  press_n: number;
  press_ratio: number;
  scale_kg: number;
  pull_n: number;
  twice_rpm: number;
}

export function figures(m: Mill): MillFigures {
  const weight = weightN(m);
  const extra = extraPressN(m);
  return {
    turn_rad_s: turnRadS(m),
    spin_rad_s: spinRadS(m),
    spin_inertia_kg_m2: spinInertiaKgM2(m),
    spin_momentum: spinMomentum(m),
    torque_n_m: torqueNm(m),
    weight_n: weight,
    extra_n: extra,
    press_n: weight + extra,
    press_ratio: (weight + extra) / weight,
    scale_kg: (weight + extra) / G,
    pull_n: pullN(m),
    twice_rpm: (twiceRadS(m) * 60) / (2 * Math.PI),
  };
}
