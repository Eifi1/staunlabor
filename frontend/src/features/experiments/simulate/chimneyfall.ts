/**
 * The falling chimney, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/falling_chimney.py` — the bending moment and the pull along the front edge,
 * where that is greatest, the top's gain of speed, and the fall itself, whole and in two pieces — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and runs through the fall, and the drawing and the chart follow at once.
 * A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const G0 = 9.80665;
export const DENSITY = 2000.0;
export const STEPS = 200;
export const HEIGHT_M: [number, number] = [0.5, 200.0];
export const SLENDER: [number, number] = [4.0, 60.0];
export const STRENGTH_KPA: [number, number] = [0.0, 5000.0];
export const TILT_DEG: [number, number] = [0.5, 85.0];

/** The engine's `Chimney`: the height, the height over the width, the pull that breaks it, the lean at the start. */
export interface Chimney {
  height_m: number;
  slender: number;
  strength_kpa: number;
  tilt_deg: number;
}

/** The engine's `Weakest`: where the front side is pulled hardest, and how hard, Pa. */
export interface Weakest {
  share: number;
  pull_pa: number;
}

/** The engine's `Moment`: the time, the two pieces' leans in radians, how far the stone has dropped. */
export interface Moment {
  t: number;
  lower: number;
  upper: number;
  stone_m: number;
}

/** The engine's `Fall`. */
export interface Fall {
  moments: Moment[];
  break_s: number | null;
  break_rad: number | null;
  break_share: number | null;
  ground_s: number;
  stone_s: number;
  top_m_s: number;
}

/** The engine's `Chimney.__post_init__`: the same bounds, the same refusals. */
export function checkChimney(c: Chimney): void {
  const bounds: [number, [number, number], string][] = [
    [c.height_m, HEIGHT_M, "the height is 0.5 to 200 m"],
    [c.slender, SLENDER, "the height is 4 to 60 widths"],
    [c.strength_kpa, STRENGTH_KPA, "the strength is 0 to 5000 kPa"],
    [c.tilt_deg, TILT_DEG, "the lean at the start is 0.5 to 85 degrees"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
}

export function lean(c: Chimney): number {
  return (c.tilt_deg * Math.PI) / 180;
}

export function demand(share: number): number {
  return 1.5 * share;
}

export function bending(share: number, theta: number): number {
  return (Math.sin(theta) * share * (1 - share) ** 2) / 4;
}

export function pullPa(c: Chimney, theta: number, share: number): number {
  const gone = Math.cos(lean(c)) - Math.cos(theta);
  const along = (1 - share) * (1.5 * (1 + share) * gone - Math.cos(theta));
  return DENSITY * G0 * c.height_m * (along + 6 * c.slender * bending(share, theta));
}

export function weakest(c: Chimney, theta: number): Weakest | null {
  const a = 1.5 * (Math.cos(lean(c)) - Math.cos(theta));
  const b = 1.5 * c.slender * Math.sin(theta);
  const half = 2 * b + a;
  const root = half * half - 3 * b * (b + Math.cos(theta));
  if (root < 0) return null;
  const share = (half - Math.sqrt(root)) / (3 * b);
  return share < 1 ? { share, pull_pa: pullPa(c, theta, share) } : null;
}

function breaks(c: Chimney, theta: number): boolean {
  const worst = weakest(c, theta);
  return worst !== null && worst.pull_pa >= c.strength_kpa * 1000;
}

export function topDrop(c: Chimney, theta: number): number {
  return demand(1) * Math.sin(theta) ** 2 + 3 * Math.cos(theta) * (Math.cos(lean(c)) - Math.cos(theta));
}

/** The engine's `_rates`: one rod while whole, two on a hinge once broken at `share`. */
function rates(c: Chimney, share: number | null, y: readonly number[]): number[] {
  const [lower, spin, upper, turn] = y;
  if (share === null) {
    const speeding = ((1.5 * G0) / c.height_m) * Math.sin(lower);
    return [spin, speeding, turn, speeding];
  }
  const a = share * c.height_m;
  const b = (1 - share) * c.height_m;
  const m11 = a * a * (a / 3 + b);
  const m12 = ((a * b * b) / 2) * Math.cos(lower - upper);
  const m22 = b ** 3 / 3;
  const swing = ((a * b * b) / 2) * Math.sin(lower - upper);
  const f1 = (a / 2 + b) * a * G0 * Math.sin(lower) - swing * turn * turn;
  const f2 = ((b * b) / 2) * G0 * Math.sin(upper) + swing * spin * spin;
  const det = m11 * m22 - m12 * m12;
  return [spin, (m22 * f1 - m12 * f2) / det, turn, (m11 * f2 - m12 * f1) / det];
}

/** The engine's `_down`: whether the joint or the top touches the ground. */
function down(share: number | null, y: readonly number[]): boolean {
  const x = share ?? 1;
  return y[0] >= Math.PI / 2 || x * Math.cos(y[0]) + (1 - x) * Math.cos(y[2]) <= 0;
}

/** The engine's `_first`: the part of the step `h` after which `over` first holds, by bisection. */
function first(step: (h: number) => number[], over: (y: number[]) => boolean, h: number): number {
  let low = 0;
  let high = h;
  for (let k = 0; k < 50; k++) {
    const middle = (low + high) / 2;
    if (over(step(middle))) high = middle;
    else low = middle;
  }
  return high;
}

export function fall(c: Chimney): Fall {
  checkChimney(c);
  const start = lean(c);
  const drop = c.height_m * Math.cos(start);
  const h = Math.sqrt(c.height_m / G0) / STEPS;
  let t = 0;
  let y = [start, 0, start, 0];
  let broken: { t: number; lean: number; share: number } | null = null;
  const moments: Moment[] = [];
  const split = (state: readonly number[]) => breaks(c, Math.min(state[0], Math.PI / 2));
  for (;;) {
    if (broken === null && split(y)) broken = { t, lean: y[0], share: weakest(c, y[0])?.share ?? 0 };
    const share: number | null = broken === null ? null : broken.share;
    moments.push({ t, lower: y[0], upper: y[2], stone_m: Math.min(drop, (G0 * t * t) / 2) });
    if (down(share, y)) break;
    const from = y;
    const step = (part: number) => rk4((_, now) => rates(c, share, now), 0, from, part);
    const ended = (state: number[]) => down(share, state) || (share === null && split(state));
    const part = ended(step(h)) ? first(step, ended, h) : h;
    t += part;
    y = step(part);
  }
  const low = (broken?.share ?? 0) * c.height_m;
  const high = (1 - (broken?.share ?? 0)) * c.height_m;
  const across = low * Math.cos(y[0]) * y[1] + high * Math.cos(y[2]) * y[3];
  const downwards = low * Math.sin(y[0]) * y[1] + high * Math.sin(y[2]) * y[3];
  return {
    moments,
    break_s: broken?.t ?? null,
    break_rad: broken?.lean ?? null,
    break_share: broken?.share ?? null,
    ground_s: t,
    top_m_s: Math.hypot(across, downwards),
    stone_s: Math.sqrt((2 * drop) / G0),
  };
}
