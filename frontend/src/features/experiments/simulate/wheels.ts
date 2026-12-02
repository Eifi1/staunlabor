/**
 * Square wheels, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wheels.py` — the road of catenary
 * bumps, the wheel set on it with its axle over a place, its corners, how far
 * it stays above the road, and the deepest a triangle cuts into its bumps —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the tricycle along with a finger, or lets it
 * ride, and both wheels are set down sixty times a second. There is no
 * route; a change to the model is made in Python first.
 */

import { degrees } from "./python";

export const ROADS = ["catenary", "flat"] as const;
export type Road = (typeof ROADS)[number];
export const FEWEST_SIDES = 3;
export const MOST_SIDES = 12;
export const TOUCH = 1e-9;
export const CUT_SCAN = 360;
export const CUT_STEPS = 80;

const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The engine's `Wheel`: its sides and its inradius. */
export interface Wheel {
  sides: number;
  inradius_m: number;
}

export function halfAngle(w: Wheel): number {
  return Math.PI / w.sides;
}

export function sideM(w: Wheel): number {
  return 2 * w.inradius_m * Math.tan(halfAngle(w));
}

export function cornerM(w: Wheel): number {
  return w.inradius_m / Math.cos(halfAngle(w));
}

export function halfBumpM(w: Wheel): number {
  return w.inradius_m * Math.asinh(Math.tan(halfAngle(w)));
}

export function bumpM(w: Wheel, road: Road): number {
  return road === "catenary" ? 2 * halfBumpM(w) : sideM(w);
}

/** The bump under `x` and `x` from its top; a valley belongs to the bump after it. */
export function arc(w: Wheel, x: number): [number, number] {
  const period = 2 * halfBumpM(w);
  const k = Math.floor(x / period + 0.5);
  return [k, x - k * period];
}

export function roadM(w: Wheel, road: Road, x: number): number {
  if (road === "flat") return 0.0;
  const [, u] = arc(w, x);
  return cornerM(w) - w.inradius_m * Math.cosh(u / w.inradius_m);
}

export function roadSlope(w: Wheel, road: Road, x: number): number {
  if (road === "flat") return 0.0;
  const [, u] = arc(w, x);
  return -Math.sinh(u / w.inradius_m);
}

/** The engine's `Pose`. */
export interface Pose {
  x_m: number;
  axle_m: number;
  turn_rad: number;
  contact_x_m: number;
  contact_m: number;
}

export function pose(w: Wheel, road: Road, x: number): Pose {
  const a = w.inradius_m;
  const step = 2 * halfAngle(w);
  if (road === "flat") {
    const side = sideM(w);
    const k = Math.floor(x / side);
    const pivot = (k + 0.5) * side;
    const reach = cornerM(w);
    const d = x - pivot;
    return {
      x_m: x,
      axle_m: Math.sqrt(Math.max(reach * reach - d * d, 0.0)),
      turn_rad: k * step + halfAngle(w) + Math.asin(Math.max(-1.0, Math.min(1.0, d / reach))),
      contact_x_m: pivot,
      contact_m: 0.0,
    };
  }
  const [k, u] = arc(w, x);
  const height = roadM(w, road, x);
  const tilt = Math.atan(-Math.sinh(u / a));
  const rolled = a * Math.sinh(u / a);
  return {
    x_m: x,
    axle_m: height + a * Math.cos(tilt) - rolled * Math.sin(tilt),
    turn_rad: k * step - tilt,
    contact_x_m: x,
    contact_m: height,
  };
}

export function corners(w: Wheel, p: Pose): [number, number][] {
  const reach = cornerM(w);
  const out: [number, number][] = [];
  for (let j = 0; j < w.sides; j++) {
    const angle = -Math.PI / 2 + halfAngle(w) + j * 2 * halfAngle(w) - p.turn_rad;
    out.push([p.x_m + reach * Math.cos(angle), p.axle_m + reach * Math.sin(angle)]);
  }
  return out;
}

export function reachM(w: Wheel, turnRad: number): number {
  const step = 2 * halfAngle(w);
  const local = turnRad - step * Math.floor(turnRad / step + 0.5);
  return w.inradius_m / Math.cos(local);
}

function sideClearance(w: Wheel, road: Road, start: [number, number], end: [number, number]): number {
  // Python's `sorted` of two pairs: by x, then by height.
  const [[x0, y0], [x1, y1]] =
    start[0] < end[0] || (start[0] === end[0] && start[1] <= end[1]) ? [start, end] : [end, start];
  if (road === "flat") return Math.min(y0, y1);
  const a = w.inradius_m;
  if (x1 - x0 <= 1e-12 * a) return Math.min(y0, y1) - roadM(w, road, x0);
  const slope = (y1 - y0) / (x1 - x0);
  const period = 2 * halfBumpM(w);
  const top = cornerM(w);
  let least = Infinity;
  const [k0] = arc(w, x0);
  const [k1] = arc(w, x1);
  for (let k = k0; k <= k1; k++) {
    const lo = Math.max(x0, (k - 0.5) * period);
    const hi = Math.min(x1, (k + 0.5) * period);
    const places = [lo, hi];
    const flat = k * period - a * Math.asinh(slope);
    if (lo < flat && flat < hi) places.push(flat);
    for (const x of places) {
      const line = y0 + slope * (x - x0);
      least = Math.min(least, line - (top - a * Math.cosh((x - k * period) / a)));
    }
  }
  return least;
}

export function clearanceM(w: Wheel, road: Road, x: number): number {
  const points = corners(w, pose(w, road, x));
  const n = w.sides;
  let least = Infinity;
  for (let j = 0; j < n; j++) least = Math.min(least, sideClearance(w, road, points[j], points[(j + 1) % n]));
  return least;
}

export function cutM(w: Wheel, road: Road, x: number): number {
  const depth = -clearanceM(w, road, x);
  return depth > TOUCH * w.inradius_m ? depth : 0.0;
}

/** The engine's `Cut`. */
export interface Cut {
  depth_m: number;
  at_m: number | null;
}

export function deepestCut(w: Wheel): Cut {
  const half = halfBumpM(w);
  const places = Array.from({ length: CUT_SCAN + 1 }, (_, i) => (half * i) / CUT_SCAN);
  const gaps = places.map((x) => clearanceM(w, "catenary", x));
  // Python's `min` by key: the first of the least.
  let i = 0;
  for (let j = 1; j < gaps.length; j++) if (gaps[j] < gaps[i]) i = j;
  let bestX = places[i];
  let best = gaps[i];
  let lo = places[Math.max(i - 1, 0)];
  let hi = places[Math.min(i + 1, CUT_SCAN)];
  let left = hi - GOLDEN * (hi - lo);
  let right = lo + GOLDEN * (hi - lo);
  let atLeft = clearanceM(w, "catenary", left);
  let atRight = clearanceM(w, "catenary", right);
  for (let s = 0; s < CUT_STEPS; s++) {
    if (atLeft < atRight) {
      hi = right;
      right = left;
      atRight = atLeft;
      left = hi - GOLDEN * (hi - lo);
      atLeft = clearanceM(w, "catenary", left);
    } else {
      lo = left;
      left = right;
      atLeft = atRight;
      right = lo + GOLDEN * (hi - lo);
      atRight = clearanceM(w, "catenary", right);
    }
  }
  for (const [x, gap] of [
    [left, atLeft],
    [right, atRight],
  ]) {
    if (gap < best) {
      bestX = x;
      best = gap;
    }
  }
  if (-best <= TOUCH * w.inradius_m) return { depth_m: 0.0, at_m: null };
  return { depth_m: -best, at_m: bestX };
}

/** The engine's `WheelFigures`. */
export interface WheelFigures {
  side_m: number;
  corner_m: number;
  bump_length_m: number;
  bump_height_m: number;
  arc_m: number;
  flat_bob_m: number;
  flat_length_m: number;
  valley_deg: number;
  corner_deg: number;
  turn_top_rad_m: number;
  turn_valley_rad_m: number;
  cut_m: number;
  cut_at_m: number | null;
}

export function figures(w: Wheel): WheelFigures {
  const a = w.inradius_m;
  const half = halfBumpM(w);
  const flat = pose(w, "flat", 0.0);
  const high = pose(w, "flat", sideM(w) / 2);
  const valleySlope = Math.sinh(half / a);
  const cut = deepestCut(w);
  return {
    side_m: sideM(w),
    corner_m: cornerM(w),
    bump_length_m: 2 * half,
    bump_height_m: roadM(w, "catenary", 0.0) - roadM(w, "catenary", half),
    arc_m: 2 * a * Math.sinh(half / a),
    flat_bob_m: high.axle_m - flat.axle_m,
    flat_length_m: sideM(w),
    valley_deg: 180 - 2 * degrees(Math.atan(valleySlope)),
    corner_deg: (180 * (w.sides - 2)) / w.sides,
    turn_top_rad_m: 1 / a,
    turn_valley_rad_m: 1 / (a * Math.cosh(half / a)),
    cut_m: cut.depth_m,
    cut_at_m: cut.at_m,
  };
}
