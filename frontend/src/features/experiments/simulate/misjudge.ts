/**
 * Equal by eye, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/size_illusions.py` — how far an arrowhead's wings pull a
 * line's end, the error that makes, how closely the mean of some settings is known, what the
 * visitor's own settings come to and the charts' lines — held to it by `simulate.test.ts`.
 *
 * Why here: the figure and its numbers follow the sliders at once, and the visitor's settings stay
 * on the page. Closed forms, no time loop. Not ported: the start, which the page takes from the
 * defaults, and the measured figures, which only the text names. A change to the model is made in
 * Python first.
 */

import { pySum } from "./cartpole-matrix";
import { erf } from "./hermann";

export const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262] as const;
export const TRIES_MAX = T95.length + 1;
/** The settings' rounds: the length to match and where the other one starts, in the drawing's units. */
export const ROUNDS = [
  [170, 215],
  [150, 110],
  [180, 235],
  [160, 122],
  [175, 225],
  [155, 116],
  [165, 212],
  [185, 140],
  [158, 205],
  [172, 128],
] as const;
export const ANGLES = Array.from({ length: 65 }, (_, k) => 20 + 5 * k);
export const WINGS = Array.from({ length: 36 }, (_, k) => k / 100);

/** The engine's `Setup`. */
export interface Setup {
  wing: number;
  angle_deg: number;
  sigma: number;
  weight: number;
  scatter: number;
  tries: number;
}

/** The engine's `Tries`. */
export interface Tries {
  count: number;
  mean: number;
  scatter: number | null;
  band: number | null;
}

/** The engine's `MisjudgeFigures`. */
export interface MisjudgeFigures {
  reach: number;
  shift: number;
  error: number;
  band: number;
  low: number;
  high: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.wing >= 0 && s.wing <= 0.35)) throw new Error("a wing is 0 to 0.35 lines long");
  if (!(s.angle_deg >= 20 && s.angle_deg <= 340)) throw new Error("the wings open by 20 to 340 degrees");
  if (!(s.sigma >= 0.03 && s.sigma <= 0.15)) throw new Error("the window is 0.03 to 0.15 lines wide");
  if (!(s.weight >= 1 && s.weight <= 4)) throw new Error("the error is one to four shifts");
  if (!(s.scatter >= 0 && s.scatter <= 0.2)) throw new Error("a setting scatters by 0 to 20 per cent");
  if (!Number.isInteger(s.tries) || s.tries < 2 || s.tries > TRIES_MAX) {
    throw new Error("two to ten settings are averaged");
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** `τ`: how far an end's centre of mass lies from its tip, towards the wings' side, in lines. */
function shift(wing: number, angleDeg: number, sigma: number): number {
  if (wing === 0) return 0;
  const c = Math.cos(radians(angleDeg) / 2);
  const x = wing / (sigma * Math.SQRT2);
  const both = 1 + c * c;
  return (wing * c * (1 - Math.exp(-x * x * both))) / (both * Math.sqrt(Math.PI) * x * erf(x));
}

/** `A·τ`: by how much too long the other line is set, a share of the line. */
function error(wing: number, angleDeg: number, sigma: number, weight: number): number {
  return weight * shift(wing, angleDeg, sigma);
}

/** `t·s/√n`: how far the mean of `tries` settings may lie off, at 95 %. */
function band(scatter: number, tries: number): number {
  return (T95[tries - 2] * scatter) / Math.sqrt(tries);
}

/** What the visitor's settings of one figure come to. Added as the engine adds: with a plain running sum, ten equal
 *  settings would scatter by a hair instead of not at all. */
export function summary(errors: readonly number[]): Tries {
  const n = errors.length;
  if (n < 1 || n > TRIES_MAX) throw new Error("one to ten settings are averaged");
  const mean = pySum(errors) / n;
  if (n === 1) return { count: 1, mean, scatter: null, band: null };
  const scatter = Math.sqrt(pySum(errors.map((e) => (e - mean) ** 2)) / (n - 1));
  return { count: n, mean, scatter, band: band(scatter, n) };
}

export function figures(s: Setup): MisjudgeFigures {
  checkSetup(s);
  const off = error(s.wing, s.angle_deg, s.sigma, s.weight);
  const wide = band(s.scatter, s.tries);
  return {
    reach: s.wing * Math.cos(radians(s.angle_deg) / 2),
    shift: shift(s.wing, s.angle_deg, s.sigma),
    error: off,
    band: wide,
    low: off - wide,
    high: off + wide,
  };
}

/** The error over the wings' angle, for wings of this length. */
export function byAngle(s: Setup, wing: number): [number, number][] {
  return ANGLES.map((angle) => [angle, error(wing, angle, s.sigma, s.weight)]);
}

/** The error over the wings' length, at the setup's angle. */
export function byWing(s: Setup): [number, number][] {
  return WINGS.map((wing) => [wing, error(wing, s.angle_deg, s.sigma, s.weight)]);
}
