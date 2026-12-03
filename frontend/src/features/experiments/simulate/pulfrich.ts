/**
 * The Pulfrich pendulum, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pulfrich.py` — where each eye sees
 * the bob, where their lines of sight cross, the oval that makes and which way
 * it runs — held to it by `simulate.test.ts`.
 *
 * Why here: the pendulum swings on the page sixty times a second, and the
 * reader moves the glass from eye to eye and darkens it with a finger. There
 * is no route; a change to the model is made in Python first.
 */

import { G } from "./constants";

export const DELAY_S_PER_DENSITY = 0.015;
export const EYES_M = 0.063;
export const GLASS_EYES = ["none", "left", "right"] as const;
export const PATH_POINTS = 240;
export const FLAT_M2 = 1e-12;

export type GlassEye = (typeof GLASS_EYES)[number];
export type Sense = "clockwise" | "anticlockwise" | "none";

/** The engine's `Pulfrich`: the pendulum, the glass and the eye behind it. */
export interface Pulfrich {
  length_m: number;
  amplitude_m: number;
  distance_m: number;
  density: number;
  eye: GlassEye;
}

export function omegaRadS(lengthM: number): number {
  return Math.sqrt(G / lengthM);
}

export function periodS(lengthM: number): number {
  return (2 * Math.PI) / omegaRadS(lengthM);
}

export function delayS(density: number): number {
  return DELAY_S_PER_DENSITY * density;
}

export function lagS(p: Pulfrich): number {
  return p.eye === "none" ? 0.0 : delayS(p.density);
}

export function lightShare(density: number): number {
  return 10.0 ** -density;
}

export function swingM(p: Pulfrich, t: number): number {
  return p.amplitude_m * Math.sin(omegaRadS(p.length_m) * t);
}

/** Where the left eye and the right eye see the bob at `t`, sideways. */
export function eyesSeeM(p: Pulfrich, t: number): [number, number] {
  const now = swingM(p, t);
  const late = swingM(p, t - lagS(p));
  if (p.eye === "left") return [late, now];
  if (p.eye === "right") return [now, late];
  return [now, now];
}

/** Where the two lines of sight cross, `[x, z]` from the middle between the eyes. */
export function crossingM(leftM: number, rightM: number, distanceM: number, eyesM: number = EYES_M): [number, number] {
  const gap = eyesM + (leftM - rightM);
  if (gap <= 0) throw new RangeError("the lines of sight do not cross in front of the eyes");
  const s = eyesM / gap;
  return [-eyesM / 2 + s * (leftM + eyesM / 2), s * distanceM];
}

export function seenM(p: Pulfrich, t: number): [number, number] {
  const [left, right] = eyesSeeM(p, t);
  return crossingM(left, right, p.distance_m);
}

export function depthM(p: Pulfrich, t: number): number {
  return seenM(p, t)[1] - p.distance_m;
}

/** The path seen over one swing, as the sideways and the away coordinates. */
export function pathM(p: Pulfrich, points: number = PATH_POINTS): [number[], number[]] {
  const period = periodS(p.length_m);
  const xs: number[] = [];
  const zs: number[] = [];
  for (let k = 0; k < points; k++) {
    const [x, z] = seenM(p, (period * k) / points);
    xs.push(x);
    zs.push(z);
  }
  return [xs, zs];
}

export function turnM2(p: Pulfrich): number {
  const [xs, zs] = pathM(p);
  const n = xs.length;
  let area = 0.0;
  // Python's `zs[k - 1]` is the last one at k = 0.
  for (let k = 0; k < n; k++) area += xs[k] * (zs[(k + 1) % n] - zs[(k - 1 + n) % n]);
  return area / 2;
}

export function sense(p: Pulfrich): Sense {
  const area = turnM2(p);
  if (Math.abs(area) < FLAT_M2) return "none";
  return area > 0 ? "anticlockwise" : "clockwise";
}

export function largestShiftM(p: Pulfrich): number {
  return 2 * p.amplitude_m * Math.abs(Math.sin((omegaRadS(p.length_m) * lagS(p)) / 2));
}

/** The engine's `PulfrichFigures`. */
export interface PulfrichFigures {
  period_s: number;
  speed_m_s: number;
  light_share: number;
  delay_s: number;
  shift_m: number;
  farthest_m: number;
  nearest_m: number;
  depth_m: number;
  sense: Sense;
}

export function figures(p: Pulfrich): PulfrichFigures {
  const shift = largestShiftM(p);
  const farthest = (p.distance_m * shift) / (EYES_M - shift);
  const nearest = (p.distance_m * shift) / (EYES_M + shift);
  return {
    period_s: periodS(p.length_m),
    speed_m_s: p.amplitude_m * omegaRadS(p.length_m),
    light_share: lightShare(p.density),
    delay_s: lagS(p),
    shift_m: shift,
    farthest_m: farthest,
    nearest_m: nearest,
    depth_m: farthest + nearest,
    sense: sense(p),
  };
}
