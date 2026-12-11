/**
 * Euler's disk, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/euler_disk.py` — the steady motion's
 * whirr `Ω² = 4g/(a·α)`, the energy `(3/2)·M·g·a·α`, Moffatt's tilt
 * `α³ = A³·(t₀ − t)`, the turns made, and the lift-off `τ` before `t₀` — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the twin draws the disc sixty times a second, at a clock the
 * reader runs fast, slow or to the end, and the chart and the figures follow
 * the sliders. Closed forms, no time loop; there is no route, and a change to
 * the model is made in Python first.
 */

import { G } from "./constants";
import { degrees, radians } from "./python";

export const AIR_VISCOSITY_PA_S = 1.82e-5;
export const TOY_RADIUS_M = 0.0375;
export const TOY_MASS_KG = 0.4;
export const DIAMETER_INERTIA = 0.25;

/** The engine's `Disc`. */
export interface Disc {
  radius_m: number;
  mass_kg: number;
  tilt_deg: number;
}

export function makeDisc(radius_m: number, mass_kg: number, tilt_deg: number): Disc {
  if (!(radius_m >= 0.005 && radius_m <= 0.2)) throw new Error("the disc's radius is between 5 mm and 20 cm");
  if (!(mass_kg >= 0.001 && mass_kg <= 50.0)) throw new Error("the disc weighs between 1 g and 50 kg");
  if (!(tilt_deg >= 1.0 && tilt_deg <= 20.0)) throw new Error("the disc starts tilted between 1° and 20°");
  return { radius_m, mass_kg, tilt_deg };
}

/** The toy's disc made larger or smaller, every length alike: its mass with the cube of its radius. */
export const scaled = (radiusM: number, tiltDeg: number): Disc =>
  makeDisc(radiusM, TOY_MASS_KG * (radiusM / TOY_RADIUS_M) ** 3, tiltDeg);

/** `A³ = 2π·μ·a/M`, rad³/s. */
export const drainRad3S = (d: Disc) => (2 * Math.PI * AIR_VISCOSITY_PA_S * d.radius_m) / d.mass_kg;

/** `t₀ = α₀³·M/(2π·μ·a)`. */
export const stopS = (d: Disc) => radians(d.tilt_deg) ** 3 / drainRad3S(d);

/** `τ`, where `(2/9)·a·A·τ^(−5/3) = g`. */
export const liftOffS = (d: Disc) => ((2 * d.radius_m * drainRad3S(d) ** (1 / 3)) / (9 * G)) ** 0.6;

export const endS = (d: Disc) => stopS(d) - liftOffS(d);

export function tiltRad(d: Disc, t: number): number {
  const t0 = stopS(d);
  if (!(t >= 0 && t <= t0)) throw new Error("the tilt is the model's from the start until the disc lies flat");
  return (drainRad3S(d) * (t0 - t)) ** (1 / 3);
}

/** `Ω = √(4g/(a·α))`. */
export const whirrRadS = (radiusM: number, tilt: number) => Math.sqrt((4 * G) / (radiusM * tilt));

export const potentialJ = (d: Disc, tilt: number) => d.mass_kg * G * d.radius_m * tilt;

export function kineticJ(d: Disc, tilt: number): number {
  const omega = whirrRadS(d.radius_m, tilt) * tilt;
  return 0.5 * DIAMETER_INERTIA * d.mass_kg * d.radius_m ** 2 * omega ** 2;
}

/** The engine's `DiscState`. */
export interface DiscState {
  t_s: number;
  tilt_rad: number;
  whirr_rad_s: number;
  face_rad_s: number;
  turned_rad: number;
  face_turned_rad: number;
  potential_j: number;
  kinetic_j: number;
  fall_m_s2: number;
  still: boolean;
}

function turnedBy(d: Disc, t: number): [number, number] {
  const t0 = stopS(d);
  const a0 = radians(d.tilt_deg);
  const w0 = whirrRadS(d.radius_m, a0);
  const x = (t0 - t) / t0;
  return [1.2 * w0 * t0 * (1 - x ** (5 / 6)), ((w0 * a0 * a0 * t0) / 3) * (1 - x ** 1.5)];
}

export function state(d: Disc, t: number): DiscState {
  if (t < 0) throw new Error("the clock starts at naught");
  const end = endS(d);
  if (t >= end) {
    const [turned, face] = turnedBy(d, end);
    return {
      t_s: t,
      tilt_rad: 0.0,
      whirr_rad_s: 0.0,
      face_rad_s: 0.0,
      turned_rad: turned,
      face_turned_rad: face,
      potential_j: 0.0,
      kinetic_j: 0.0,
      fall_m_s2: 0.0,
      still: true,
    };
  }
  const alpha = tiltRad(d, t);
  const whirr = whirrRadS(d.radius_m, alpha);
  const [turned, face] = turnedBy(d, t);
  const left = stopS(d) - t;
  return {
    t_s: t,
    tilt_rad: alpha,
    whirr_rad_s: whirr,
    face_rad_s: (whirr * alpha * alpha) / 2,
    turned_rad: turned,
    face_turned_rad: face,
    potential_j: potentialJ(d, alpha),
    kinetic_j: kineticJ(d, alpha),
    fall_m_s2: (2 / 9) * d.radius_m * drainRad3S(d) ** (1 / 3) * left ** (-5 / 3),
    still: false,
  };
}

/** The engine's `DiskFigures`. */
export interface DiskFigures {
  mass_kg: number;
  start_hz: number;
  energy_j: number;
  kinetic_share: number;
  stop_s: number;
  lift_off_s: number;
  end_tilt_deg: number;
  end_hz: number;
  second_tilt_deg: number;
  second_hz: number;
  turns: number;
  face_turns: number;
}

export function figures(d: Disc): DiskFigures {
  const t0 = stopS(d);
  const tau = liftOffS(d);
  const a0 = radians(d.tilt_deg);
  const endTilt = tiltRad(d, t0 - tau);
  const second = tiltRad(d, Math.max(0.0, t0 - 1.0));
  const energy = potentialJ(d, a0) + kineticJ(d, a0);
  const [turned, face] = turnedBy(d, t0 - tau);
  return {
    mass_kg: d.mass_kg,
    start_hz: whirrRadS(d.radius_m, a0) / (2 * Math.PI),
    energy_j: energy,
    kinetic_share: kineticJ(d, a0) / energy,
    stop_s: t0,
    lift_off_s: tau,
    end_tilt_deg: degrees(endTilt),
    end_hz: whirrRadS(d.radius_m, endTilt) / (2 * Math.PI),
    second_tilt_deg: degrees(second),
    second_hz: whirrRadS(d.radius_m, second) / (2 * Math.PI),
    turns: turned / (2 * Math.PI),
    face_turns: face / (2 * Math.PI),
  };
}
