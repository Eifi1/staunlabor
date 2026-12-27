/**
 * The peg and the shallow line, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/tent_guy.py`
 * (the line's pull, what the peg holds, its best lean and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders at once. Closed forms, no time loop. Not ported: the page's start,
 * which it takes from the defaults. A change to the model is made in Python first.
 */

const LBF_N = 0.45359237 * 9.80665;

/** Which peg in which ground: 9 or 6 inches long, in loam or in sand. */
export type Peg = "loam_long" | "loam_short" | "sand_long" | "sand_short";

const GRIPS_LBF: Readonly<Record<Peg, readonly [number, number]>> = {
  loam_long: [12.2, 54.7],
  loam_short: [5.5, 18.7],
  sand_long: [8.4, 24.2],
  sand_short: [3.0, 7.1],
};
/** The guide's correction for the lean: degrees, and the share of the upright stake's hold. */
export const MEASURED_LEAN: readonly (readonly [number, number])[] = [
  [0, 1],
  [15, 1],
  [30, 0.77],
];

export const WIND_N: readonly [number, number] = [0, 300];
export const LINE_DEG: readonly [number, number] = [15, 70];
export const LEAN_DEG: readonly [number, number] = [-20, 70];

/** The engine's `Pitch`: the wind's push, N, the line's slope and the peg's lean, degrees, and the peg. */
export interface Pitch {
  wind_n: number;
  line_deg: number;
  lean_deg: number;
  peg: Peg;
}

/** The engine's `TentpegFigures`. */
export interface TentpegFigures {
  pull_n: number;
  lift_n: number;
  reach_m: number;
  along_n: number;
  across_n: number;
  hold_n: number;
  holds: boolean;
  most_wind_n: number;
  best_lean_deg: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Pitch.__post_init__`: the same bounds, the same refusals. */
function checkPitch(pitch: Pitch): void {
  if (!within(pitch.wind_n, WIND_N)) throw new Error("the wind pushes with 0 to 300 N");
  if (!within(pitch.line_deg, LINE_DEG)) throw new Error("the line slopes by 15 to 70 degrees");
  if (!within(pitch.lean_deg, LEAN_DEG)) throw new Error("the peg leans by -20 to 70 degrees");
  if (!(pitch.peg in GRIPS_LBF)) throw new Error("the peg is a long or a short one in loam or in sand");
}

export function pullN(windN: number, lineDeg: number): number {
  return windN / Math.cos(radians(lineDeg));
}

export function holdN(peg: Peg, lineDeg: number, leanDeg: number): number {
  const [along, across] = GRIPS_LBF[peg].map((pounds) => LBF_N * pounds);
  // Leaning past square, the pull presses the peg in: counted as going sideways, all of it.
  const off = radians(Math.max(0, lineDeg - leanDeg));
  return Math.cos(radians(leanDeg)) / Math.hypot(Math.sin(off) / along, Math.cos(off) / across);
}

function bestLeanDeg(peg: Peg, lineDeg: number): number {
  const [along, across] = GRIPS_LBF[peg];
  const a = 1 / along ** 2;
  const b = 1 / across ** 2;
  const s = Math.sin(radians(lineDeg));
  const c = Math.cos(radians(lineDeg));
  return (Math.atan(((a - b) * s * c) / (a * c * c + b * s * s)) * 180) / Math.PI;
}

export function figures(pitch: Pitch): TentpegFigures {
  checkPitch(pitch);
  const beta = radians(pitch.line_deg);
  const off = radians(pitch.line_deg - pitch.lean_deg);
  const pull = pullN(pitch.wind_n, pitch.line_deg);
  const hold = holdN(pitch.peg, pitch.line_deg, pitch.lean_deg);
  return {
    pull_n: pull,
    lift_n: pitch.wind_n * Math.tan(beta),
    reach_m: 1 / Math.tan(beta),
    along_n: pull * Math.sin(off),
    across_n: pull * Math.cos(off),
    hold_n: hold,
    holds: pull <= hold,
    most_wind_n: hold * Math.cos(beta),
    best_lean_deg: bestLeanDeg(pitch.peg, pitch.line_deg),
  };
}
