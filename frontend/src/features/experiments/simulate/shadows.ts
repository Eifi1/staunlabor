/**
 * The coloured shadows, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/coloured_shadows.py` — each lamp's
 * shadow cast by the object, the half-shadow of a lamp with a size (a disc
 * against the outline, exactly), the light the lamps leave on a point of the
 * wall, and its colour on the screen and in the CIE's chart — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader drags the lamps and the hand with a finger and dims a
 * lamp with a slider, and the wall is recoloured point by point. Closed forms,
 * no time loop. There is no route; a change to the model is made in Python first.
 */

import type { ShadowsLampRequest, ShadowsSceneRequest } from "@/shared/types/experiments";

export const LAMP_HEIGHT_M = 1.2;
export const LAMPS = ["red", "green", "blue"] as const;
export const SHAPES = ["hand", "rod"] as const;
export const LAMP_X_MAX_M = 1.5;
export const LAMP_DISTANCE_MIN_M = 0.5;
export const LAMP_DISTANCE_MAX_M = 3.0;
export const LAMP_MAX_M = 0.2;
export const OBJECT_X_MAX_M = 0.5;
export const OBJECT_DISTANCE_MIN_M = 0.1;
export const OBJECT_GAP_M = 0.2;
export const SRGB_SLOPE = 12.92;
export const SRGB_KNEE = 0.0031308;
export const SRGB_SCALE = 1.055;
export const SRGB_OFFSET = 0.055;
export const SRGB_GAMMA = 2.4;
export const TO_XYZ: readonly (readonly [number, number, number])[] = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505],
];

type Point = readonly [number, number];

export const ROD: readonly Point[] = [
  [-0.02, -0.6],
  [0.02, -0.6],
  [0.02, 0.6],
  [-0.02, 0.6],
];

export const HAND: readonly Point[] = [
  [-0.032, -0.4],
  [0.034, -0.4],
  [0.038, -0.09],
  [0.048, -0.06],
  [0.056, -0.02],
  [0.06, 0.012],
  [0.076, 0.072],
  [0.075, 0.084],
  [0.066, 0.088],
  [0.058, 0.08],
  [0.042, 0.03],
  [0.039, 0.033],
  [0.043, 0.103],
  [0.038, 0.114],
  [0.028, 0.115],
  [0.022, 0.106],
  [0.017, 0.038],
  [0.012, 0.04],
  [0.011, 0.118],
  [0.005, 0.128],
  [-0.006, 0.128],
  [-0.012, 0.118],
  [-0.009, 0.04],
  [-0.015, 0.036],
  [-0.027, 0.104],
  [-0.035, 0.111],
  [-0.044, 0.107],
  [-0.045, 0.096],
  [-0.036, 0.026],
  [-0.041, 0.006],
  [-0.064, 0.024],
  [-0.089, 0.046],
  [-0.097, 0.042],
  [-0.096, 0.031],
  [-0.072, -0.004],
  [-0.048, -0.046],
  [-0.038, -0.09],
];

export type Shape = (typeof SHAPES)[number];
export type Lamp = ShadowsLampRequest;
/** The engine's `Scene`: the three lamps, their size, the object. */
export type Scene = ShadowsSceneRequest;
export type Rgb = [number, number, number];
type Box = readonly [number, number, number, number];

export const OUTLINES: Record<Shape, readonly Point[]> = { hand: HAND, rod: ROD };

function box(outline: readonly Point[]): Box {
  const us = outline.map(([u]) => u);
  const vs = outline.map(([, v]) => v);
  return [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)];
}

export const BOXES: Record<Shape, Box> = { hand: box(HAND), rod: box(ROD) };

/** The engine's `Lamp(...)`: the same lamp, or the engine's refusal. */
export function makeLamp(lamp: Lamp): Lamp {
  if (!(lamp.x_m >= -LAMP_X_MAX_M && lamp.x_m <= LAMP_X_MAX_M))
    throw new RangeError(`a lamp stands within ${LAMP_X_MAX_M} m of the wall's middle`);
  if (!(lamp.distance_m >= LAMP_DISTANCE_MIN_M && lamp.distance_m <= LAMP_DISTANCE_MAX_M))
    throw new RangeError("a lamp stands 0.5 to 3.0 m before the wall");
  if (!(lamp.brightness >= 0 && lamp.brightness <= 1))
    throw new RangeError("a lamp's brightness is 0 to 1 of its full light");
  return { x_m: lamp.x_m, distance_m: lamp.distance_m, brightness: lamp.brightness };
}

/** The engine's `Scene(...)`: the same scene, or the engine's refusal. */
export function makeScene(s: Scene): Scene {
  const [red, green, blue] = [makeLamp(s.red), makeLamp(s.green), makeLamp(s.blue)];
  if (!(s.lamp_m >= 0 && s.lamp_m <= LAMP_MAX_M)) throw new RangeError("a lamp is 0 to 20 cm across");
  if (!SHAPES.includes(s.shape)) throw new RangeError("the object is a hand or a rod");
  if (!(s.object_x_m >= -OBJECT_X_MAX_M && s.object_x_m <= OBJECT_X_MAX_M))
    throw new RangeError(`the object stands within ${OBJECT_X_MAX_M} m of the wall's middle`);
  const nearest = Math.min(red.distance_m, green.distance_m, blue.distance_m);
  if (!(s.object_distance_m >= OBJECT_DISTANCE_MIN_M && s.object_distance_m <= nearest - OBJECT_GAP_M))
    throw new RangeError(
      `the object stands at least ${OBJECT_DISTANCE_MIN_M} m from the wall and ${OBJECT_GAP_M} m before every lamp`,
    );
  return {
    red,
    green,
    blue,
    lamp_m: s.lamp_m,
    shape: s.shape,
    object_x_m: s.object_x_m,
    object_distance_m: s.object_distance_m,
  };
}

export const lampsOf = (s: Scene): [Lamp, Lamp, Lamp] => [s.red, s.green, s.blue];

// ── the shadows ──────────────────────────────────────────────────────────────

/** How much larger than the object its shadow from a point lamp is: `L/(L − d)`. */
export function scale(lamp: Lamp, objectDistanceM: number): number {
  return lamp.distance_m / (lamp.distance_m - objectDistanceM);
}

/** Where a point of the object at `xM`, `zM` throws its shadow from the lamp's middle. */
export function cast(lamp: Lamp, objectDistanceM: number, xM: number, zM: number): [number, number] {
  const k = scale(lamp, objectDistanceM);
  return [lamp.x_m + (xM - lamp.x_m) * k, LAMP_HEIGHT_M + (zM - LAMP_HEIGHT_M) * k];
}

/** The object's shadow from lamp `index`'s middle at the lamps' height: its left and right edge, m. */
export function span(s: Scene, index: number): [number, number] {
  const [uMin, , uMax] = BOXES[s.shape];
  const lamp = lampsOf(s)[index];
  const d = s.object_distance_m;
  return [cast(lamp, d, s.object_x_m + uMin, LAMP_HEIGHT_M)[0], cast(lamp, d, s.object_x_m + uMax, LAMP_HEIGHT_M)[0]];
}

/** The half-shadow along each edge: `D·d/(L − d)`, m. */
export function penumbraM(s: Scene, index: number): number {
  const lamp = lampsOf(s)[index];
  const d = s.object_distance_m;
  return (s.lamp_m * d) / (lamp.distance_m - d);
}

// The loops below walk the outline from its last corner round, each edge
// from the corner before to its own, as the engine's `outline[k - 1]` does;
// without a modulo or a destructured pair per step, since the wall is drawn
// from some 100 000 points, three lamps each (a loop written as the engine's,
// `[u1, v1] = outline[(k - 1 + n) % n]`, took 250 ms for the page's wall).

function inside(outline: readonly Point[], u: number, v: number): boolean {
  let within = false;
  const n = outline.length;
  let u2 = outline[n - 1][0];
  let v2 = outline[n - 1][1];
  for (let k = 0; k < n; k++) {
    const u1 = outline[k][0];
    const v1 = outline[k][1];
    if (v1 > v !== v2 > v && u < u1 + ((v - v1) * (u2 - u1)) / (v2 - v1)) within = !within;
    u2 = u1;
    v2 = v1;
  }
  return within;
}

/** The square of the distance from the origin to the edge from `a` to `b`. */
function reach2(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const qa = dx * dx + dy * dy;
  const t = qa <= 0 ? 0.0 : Math.min(1.0, Math.max(0.0, -(ax * dx + ay * dy) / qa));
  const px = ax + t * dx;
  const py = ay + t * dy;
  return px * px + py * py;
}

/** The nearest of the outline's edges to `(u, v)`, squared. */
function nearest2(outline: readonly Point[], u: number, v: number): number {
  let nearest = Infinity;
  const n = outline.length;
  let ax = outline[n - 1][0] - u;
  let ay = outline[n - 1][1] - v;
  for (let k = 0; k < n; k++) {
    const bx = outline[k][0] - u;
    const by = outline[k][1] - v;
    nearest = Math.min(nearest, reach2(ax, ay, bx, by));
    ax = bx;
    ay = by;
  }
  return nearest;
}

const sweep = (ax: number, ay: number, bx: number, by: number) => Math.atan2(ax * by - ay * bx, ax * bx + ay * by);

/** A whole turn, signed as the outline runs. */
function turn(outline: readonly Point[]): number {
  let twice = 0;
  const n = outline.length;
  for (let k = 0; k < n; k++) {
    const [u1, v1] = outline[(k - 1 + n) % n];
    const [u2, v2] = outline[k];
    twice += u1 * v2 - u2 * v1;
  }
  return twice > 0 ? 2 * Math.PI : -2 * Math.PI;
}

function piece(px: number, py: number, qx: number, qy: number, r: number, within: boolean): number {
  const cross = px * qy - py * qx;
  return within ? cross / 2 : (r * r * Math.atan2(cross, px * qx + py * qy)) / 2;
}

function wedge(ax: number, ay: number, bx: number, by: number, r: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const qa = dx * dx + dy * dy;
  const qb = ax * dx + ay * dy;
  const qc = ax * ax + ay * ay - r * r;
  let root = qb * qb - qa * qc;
  if (qa <= 0 || root <= 0) return piece(ax, ay, bx, by, r, false);
  root = Math.sqrt(root);
  const t1 = (-qb - root) / qa;
  const t2 = (-qb + root) / qa;
  const cuts = [0.0, ...[t1, t2].filter((t) => t > 0 && t < 1), 1.0];
  let area = 0.0;
  for (let k = 0; k + 1 < cuts.length; k++) {
    const s0 = cuts[k];
    const s1 = cuts[k + 1];
    const mid = (s0 + s1) / 2;
    area += piece(ax + s0 * dx, ay + s0 * dy, ax + s1 * dx, ay + s1 * dy, r, t1 < mid && mid < t2);
  }
  return area;
}

const ON_EDGE = 1e-9;

/** The area of the disc of radius `r` round `(u, v)` inside the outline, exactly:
 *  the near edges one by one, the far ones' sectors as what is left of a whole
 *  turn round a middle inside, or of none (the engine's `disc_inside`). */
export function discInside(outline: readonly Point[], u: number, v: number, r: number): number {
  const n = outline.length;
  let total = 0.0;
  let nearSweep = 0.0;
  let onEdge = false;
  let ax = outline[n - 1][0] - u;
  let ay = outline[n - 1][1] - v;
  for (let k = 0; k < n; k++) {
    const bx = outline[k][0] - u;
    const by = outline[k][1] - v;
    const reach = reach2(ax, ay, bx, by);
    if (reach < r * r) {
      total += wedge(ax, ay, bx, by, r);
      nearSweep += sweep(ax, ay, bx, by);
      if (reach < (ON_EDGE * r) ** 2) onEdge = true;
    }
    ax = bx;
    ay = by;
  }
  const far = onEdge ? farSweep(outline, u, v, r) : (inside(outline, u, v) ? turn(outline) : 0.0) - nearSweep;
  return Math.abs(total + (r * r * far) / 2);
}

/** The far edges' angles added one by one, for a middle on an edge. */
function farSweep(outline: readonly Point[], u: number, v: number, r: number): number {
  const n = outline.length;
  let sum = 0.0;
  let ax = outline[n - 1][0] - u;
  let ay = outline[n - 1][1] - v;
  for (let k = 0; k < n; k++) {
    const bx = outline[k][0] - u;
    const by = outline[k][1] - v;
    if (reach2(ax, ay, bx, by) >= r * r) sum += sweep(ax, ay, bx, by);
    ax = bx;
    ay = by;
  }
  return sum;
}

/** The share of lamp `index`'s light the object keeps off the wall at `(xM, zM)`. */
export function blocked(s: Scene, index: number, xM: number, zM: number): number {
  const lamp = lampsOf(s)[index];
  const f = s.object_distance_m / lamp.distance_m;
  const u = xM + (lamp.x_m - xM) * f - s.object_x_m;
  const v = (zM - LAMP_HEIGHT_M) * (1 - f);
  const r = (s.lamp_m / 2) * f;
  const [uMin, vMin, uMax, vMax] = BOXES[s.shape];
  if (u < uMin - r || u > uMax + r || v < vMin - r || v > vMax + r) return 0.0;
  const outline = OUTLINES[s.shape];
  if (r === 0 || nearest2(outline, u, v) >= r * r) return inside(outline, u, v) ? 1.0 : 0.0;
  return Math.min(1.0, discInside(outline, u, v, r) / (Math.PI * r * r));
}

/** The wall's light at `(xM, zM)`, linear red, green and blue. */
export function light(s: Scene, xM: number, zM: number): Rgb {
  const [r, g, b] = lampsOf(s).map((lamp, k) => lamp.brightness * (1 - blocked(s, k, xM, zM)));
  return [r, g, b];
}

// ── the colours ──────────────────────────────────────────────────────────────

/** sRGB's curve: from linear light (0 to 1) to the number a screen is given. */
export function encode(c: number): number {
  if (!(c >= 0 && c <= 1)) throw new RangeError("a channel's light is 0 to 1");
  return c <= SRGB_KNEE ? SRGB_SLOPE * c : SRGB_SCALE * c ** (1 / SRGB_GAMMA) - SRGB_OFFSET;
}

export function onScreen(rgb: readonly number[]): Rgb {
  return [encode(rgb[0]), encode(rgb[1]), encode(rgb[2])];
}

/** `X, Y, Z` of a patch; `Y` its brightness, the lit wall's 1. */
export function tristimulus(rgb: readonly number[]): Rgb {
  const [x, y, z] = TO_XYZ.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]);
  return [x, y, z];
}

/** A patch's chromaticity `x, y`; `null` for black. */
export function chromaticity(rgb: readonly number[]): [number, number] | null {
  const [x, y, z] = tristimulus(rgb);
  const total = x + y + z;
  if (total <= 0) return null;
  return [x / total, y / total];
}

export type Reach = [boolean, boolean, boolean];

/** The engine's `Mixture`: a patch reached whole by some of the lamps. */
export interface Mixture {
  reach: Reach;
  rgb: Rgb;
  screen: Rgb;
  luminance: number;
  xy: [number, number] | null;
}

export function mixture(s: Scene, reach: Reach): Mixture {
  const [r, g, b] = lampsOf(s).map((lamp, k) => (reach[k] ? lamp.brightness : 0.0));
  const rgb: Rgb = [r, g, b];
  return { reach, rgb, screen: onScreen(rgb), luminance: tristimulus(rgb)[1], xy: chromaticity(rgb) };
}

export const REACHES: readonly Reach[] = [
  [true, true, true],
  [false, true, true],
  [true, false, true],
  [true, true, false],
  [true, false, false],
  [false, true, false],
  [false, false, true],
  [false, false, false],
];

export function mixtures(s: Scene): Mixture[] {
  return REACHES.map((reach) => mixture(s, reach));
}

/** The engine's `ShadowFigures`. */
export interface ShadowFigures {
  scales: Rgb;
  centres_m: Rgb;
  widths_m: Rgb;
  penumbrae_m: Rgb;
  red_to_blue_m: number;
}

export function figures(s: Scene): ShadowFigures {
  const d = s.object_distance_m;
  const lamps = lampsOf(s);
  const spans = [0, 1, 2].map((k) => span(s, k));
  const centres = lamps.map((lamp) => cast(lamp, d, s.object_x_m, LAMP_HEIGHT_M)[0]);
  return {
    scales: [scale(s.red, d), scale(s.green, d), scale(s.blue, d)],
    centres_m: [centres[0], centres[1], centres[2]],
    widths_m: [spans[0][1] - spans[0][0], spans[1][1] - spans[1][0], spans[2][1] - spans[2][0]],
    penumbrae_m: [penumbraM(s, 0), penumbraM(s, 1), penumbraM(s, 2)],
    red_to_blue_m: Math.abs(centres[0] - centres[2]),
  };
}
