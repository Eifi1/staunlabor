/**
 * Rollers of constant width, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rollers.py` — each roller's support
 * function, the outline rolled out on the ground, its turn for a push of the
 * board, its pose under the board, its outline and its figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader pushes the board with a finger, or lets it glide, and
 * both rollers are set down sixty times a second. There is no route; a
 * change to the model is made in Python first. Not ported: the width across
 * a direction (`width_m`): the page reads it off the pose, as the board's
 * height over the floor.
 */

import { pyMod } from "./python";

export const SHAPES = ["circle", "triangle", "pentagon", "oval"] as const;
export type Shape = (typeof SHAPES)[number];
export const CORNERS: Record<"triangle" | "pentagon", number> = { triangle: 3, pentagon: 5 };
export const OVAL_SPREAD = 0.15;
export const NEWTON_STEPS = 12;

/** The engine's `Roller`: its cross-section and its width. */
export interface Roller {
  shape: Shape;
  width_m: number;
}

type Point = [number, number];

export function constantWidth(r: Roller): boolean {
  return r.shape !== "oval";
}

function cornersOf(r: Roller): number | null {
  return r.shape === "triangle" || r.shape === "pentagon" ? CORNERS[r.shape] : null;
}

export function cornerM(r: Roller): number {
  const n = cornersOf(r);
  if (n === null) throw new Error("only a Reuleaux polygon has corners");
  return r.width_m / (2 * Math.cos(Math.PI / (2 * n)));
}

function ovalD(r: Roller): number {
  return (OVAL_SPREAD * r.width_m) / 2;
}

/** The nearest of the 2n directions a corner or an arc's middle points along, and θ from it. */
function key(n: number, theta: number): [number, number] {
  const step = Math.PI / n;
  const m = Math.floor((theta - Math.PI / 2) / step + 0.5);
  return [m, theta - Math.PI / 2 - m * step];
}

/** `h(θ)` and `h′(θ)`. */
export function support(r: Roller, theta: number): [number, number] {
  const w = r.width_m;
  if (r.shape === "circle") return [w / 2, 0.0];
  if (r.shape === "oval") {
    const d = ovalD(r);
    return [w / 2 + d * Math.cos(2 * theta), -2 * d * Math.sin(2 * theta)];
  }
  const bigR = cornerM(r);
  const [m, delta] = key(CORNERS[r.shape], theta);
  if (pyMod(m, 2) === 0) return [bigR * Math.cos(delta), -bigR * Math.sin(delta)];
  return [w - bigR * Math.cos(delta), bigR * Math.sin(delta)];
}

/** `S(θ) = ∫ρ dθ`: the outline's length from a fixed point on to the normal along θ. */
export function rolledM(r: Roller, theta: number): number {
  const w = r.width_m;
  if (r.shape === "circle") return (w / 2) * theta;
  if (r.shape === "oval") return (w / 2) * theta - 1.5 * ovalD(r) * Math.sin(2 * theta);
  const n = CORNERS[r.shape];
  const step = Math.PI / n;
  const [m, delta] = key(n, theta);
  const part = pyMod(m, 2) === 1 ? delta / step + 0.5 : 0.0;
  return w * step * (Math.floor(m / 2) + part);
}

export function boundary(r: Roller, theta: number): Point {
  const [h, dh] = support(r, theta);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [h * c - dh * s, h * s + dh * c];
}

export function turnRad(r: Roller, startRad: number, pushM: number): number {
  const w = r.width_m;
  if (constantWidth(r)) return startRad + pushM / w;
  const d = ovalD(r);
  const target = w * startRad - d * Math.sin(2 * startRad) + pushM;
  let psi = startRad + pushM / w;
  for (let i = 0; i < NEWTON_STEPS; i++) {
    psi -= (w * psi - d * Math.sin(2 * psi) - target) / (w - 2 * d * Math.cos(2 * psi));
  }
  return psi;
}

/** The engine's `Pose`. */
export interface Pose {
  push_m: number;
  turn_rad: number;
  centre_x_m: number;
  centre_m: number;
  contact_x_m: number;
  top_x_m: number;
  board_m: number;
}

export function pose(r: Roller, pushM: number, startRad = 0.0, placeM = 0.0): Pose {
  const psi = turnRad(r, startRad, pushM);
  const downAtStart = -Math.PI / 2 + startRad;
  const down = -Math.PI / 2 + psi;
  const [, slopeAtStart] = support(r, downAtStart);
  const [height, slope] = support(r, down);
  const [above, slopeAbove] = support(r, down + Math.PI);
  const contact = placeM + slopeAtStart + rolledM(r, down) - rolledM(r, downAtStart);
  const centre = contact - slope;
  return {
    push_m: pushM,
    turn_rad: psi,
    centre_x_m: centre,
    centre_m: height,
    contact_x_m: contact,
    top_x_m: centre - slopeAbove,
    board_m: height + above,
  };
}

export function outline(r: Roller, points: number): Point[] {
  if (points < 8) throw new Error("an outline needs at least 8 points");
  if (r.shape === "circle" || r.shape === "oval") {
    return Array.from({ length: points }, (_, k) => boundary(r, (2 * Math.PI * k) / points));
  }
  const n = CORNERS[r.shape];
  const step = Math.PI / n;
  const per = Math.floor(points / n);
  const out: Point[] = [];
  for (let arc = 0; arc < n; arc++) {
    const start = Math.PI / 2 + (2 * arc + 0.5) * step;
    for (let i = 0; i < per; i++) out.push(boundary(r, start + (step * i) / per));
  }
  return out;
}

export function placed(p: Pose, points: readonly (readonly [number, number])[]): Point[] {
  const c = Math.cos(p.turn_rad);
  const s = Math.sin(p.turn_rad);
  return points.map(([x, y]) => [p.centre_x_m + x * c + y * s, p.centre_m - x * s + y * c]);
}

export function areaM2(r: Roller): number {
  const w = r.width_m;
  if (r.shape === "circle") return (Math.PI * w * w) / 4;
  if (r.shape === "oval") {
    const d = ovalD(r);
    return (Math.PI * w * w) / 4 - 1.5 * Math.PI * d * d;
  }
  const n = CORNERS[r.shape];
  const bigR = cornerM(r);
  return (
    n * bigR * bigR * Math.sin(Math.PI / n) + (Math.PI * w * w) / 2 - 2 * n * w * bigR * Math.sin(Math.PI / (2 * n))
  );
}

/** The engine's `RollerFigures`. */
export interface RollerFigures {
  width_m: number;
  constant: boolean;
  perimeter_m: number;
  area_m2: number;
  centre_low_m: number;
  centre_high_m: number;
  centre_bob_m: number;
  centre_bob_share: number;
  board_low_m: number;
  board_high_m: number;
  board_bob_m: number;
  board_per_turn_m: number;
  corner_m: number | null;
}

export function figures(r: Roller): RollerFigures {
  const w = r.width_m;
  let low: number;
  let high: number;
  let boardLow: number;
  let boardHigh: number;
  let corner: number | null;
  if (r.shape === "circle") {
    [low, high, boardLow, boardHigh, corner] = [w / 2, w / 2, w, w, null];
  } else if (r.shape === "oval") {
    const d = ovalD(r);
    [low, high, boardLow, boardHigh, corner] = [w / 2 - d, w / 2 + d, w - 2 * d, w + 2 * d, null];
  } else {
    corner = cornerM(r);
    [low, high, boardLow, boardHigh] = [w - corner, corner, w, w];
  }
  return {
    width_m: w,
    constant: constantWidth(r),
    perimeter_m: rolledM(r, 1.5 * Math.PI) - rolledM(r, -0.5 * Math.PI),
    area_m2: areaM2(r),
    centre_low_m: low,
    centre_high_m: high,
    centre_bob_m: high - low,
    centre_bob_share: (high - low) / w,
    board_low_m: boardLow,
    board_high_m: boardHigh,
    board_bob_m: boardHigh - boardLow,
    board_per_turn_m: 2 * Math.PI * w,
    corner_m: corner,
  };
}
