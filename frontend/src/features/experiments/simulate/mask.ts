/**
 * The hollow face, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hollow_face.py` — the face's relief
 * and grid, the mask turned inside out, the picture from far off and the true
 * one, the turn the eye reads from a picture, each cell's shading, the figures
 * — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor is dragged round the mask with a finger, each move a
 * new picture of some 1300 points and a new reading of the face's turn.
 * Closed forms, no time loop. There is no route; a change to the model is
 * made in Python first.
 */

import { degrees, radians, roundHalfEven } from "./python";

export const HALF_WIDTH_M = 0.075;
export const HALF_HEIGHT_M = 0.105;
export const DOME_M = 0.04;
/** `(height m, across, up, width across, width up)`, as shares of the half width and height. */
export const FEATURES: readonly (readonly [number, number, number, number, number])[] = [
  [0.009, 0.0, 0.02, 0.13, 0.24],
  [0.011, 0.0, -0.17, 0.16, 0.09],
  [0.003, -0.19, -0.21, 0.09, 0.06],
  [0.003, 0.19, -0.21, 0.09, 0.06],
  [-0.012, -0.38, 0.14, 0.17, 0.09],
  [-0.012, 0.38, 0.14, 0.17, 0.09],
  [0.007, -0.38, 0.13, 0.09, 0.055],
  [0.007, 0.38, 0.13, 0.09, 0.055],
  [0.006, -0.38, 0.32, 0.2, 0.05],
  [0.006, 0.38, 0.32, 0.2, 0.05],
  [0.006, -0.5, -0.15, 0.17, 0.15],
  [0.006, 0.5, -0.15, 0.17, 0.15],
  [0.007, 0.0, -0.47, 0.22, 0.05],
  [0.006, 0.0, -0.56, 0.18, 0.045],
  [0.007, 0.0, -0.8, 0.22, 0.09],
];
export const EYES: readonly (readonly [number, number])[] = [
  [-0.38, 0.13],
  [0.38, 0.13],
];
export const ROWS = 40;
export const COLUMNS = 30;
export const PROFILE_ROW = 17;
export const PANE_M = 1.0;
export const ARC_DEG = 35.0;
export const PATH_STEP_DEG = 1.0;
export const LIGHT_DEG = 45.0;
export const LIGHTS = ["above", "below"] as const;
export const DISTANCE_MIN_M = 1.0;
export const DISTANCE_MAX_M = 20.0;
export const GAP_STEPS = 40;

export type Light = (typeof LIGHTS)[number];
export type Vec = [number, number, number];

/** The engine's `Mask`: the eye's distance, the hollow side or the raised face, the lamp. */
export interface Mask {
  distance_m: number;
  hollow: boolean;
  light: Light;
}

/** The engine's `Mask(...)`: the same mask, or the engine's refusal. */
export function makeMask(m: Mask): Mask {
  if (!(m.distance_m >= DISTANCE_MIN_M && m.distance_m <= DISTANCE_MAX_M))
    throw new RangeError("the eye is 1 to 20 m from the mask");
  if (!LIGHTS.includes(m.light)) throw new RangeError("the lamp stands above or below the face");
  return { distance_m: m.distance_m, hollow: m.hollow, light: m.light };
}

function shares(xM: number, yM: number): [number, number] {
  const across = xM / HALF_WIDTH_M;
  const up = yM / HALF_HEIGHT_M;
  if (across * across + up * up > 1 + 1e-9) throw new RangeError("the point is outside the face");
  return [across, up];
}

/** How far the raised face stands out at `(x, y)`, m. */
export function reliefM(xM: number, yM: number): number {
  const [across, up] = shares(xM, yM);
  let out = DOME_M * Math.max(0.0, 1 - across * across - up * up) ** 1.5;
  for (const [height, atX, atY, wide, tall] of FEATURES) {
    out += height * Math.exp(-((across - atX) ** 2) / (2 * wide * wide) - (up - atY) ** 2 / (2 * tall * tall));
  }
  return out;
}

/** The raised face's point at a place given as shares of the half width and height. */
export function pointAt(across: number, up: number): Vec {
  const x = across * HALF_WIDTH_M;
  const y = up * HALF_HEIGHT_M;
  return [x, y, reliefM(x, y)];
}

let grid: Vec[] | null = null;

/** The raised face's grid points, row by row from the chin up, each row from the left. */
export function mesh(): Vec[] {
  if (grid) return grid;
  const out: Vec[] = [];
  for (let j = 0; j <= ROWS; j++) {
    const up = -1 + (2 * j) / ROWS;
    const half = Math.sqrt(Math.max(0.0, 1 - up * up));
    for (let i = 0; i <= COLUMNS; i++) out.push(pointAt((-1 + (2 * i) / COLUMNS) * half, up));
  }
  grid = out;
  return out;
}

/** One cell's grid points, counterclockwise seen from the front. */
export function corners(row: number, column: number): [number, number, number, number] {
  if (!(row >= 0 && row < ROWS && column >= 0 && column < COLUMNS)) throw new RangeError("no such cell");
  const low = row * (COLUMNS + 1);
  const high = (row + 1) * (COLUMNS + 1);
  return [low + column, low + column + 1, high + column + 1, high + column];
}

/** The mask's point for the raised face's: the relief turned inside out. */
export const hollow = (p: Vec): Vec => [p[0], p[1], -p[2]];

/** The point turned about the vertical axis by `turnRad`, `R_y(φ)·P`. */
export function turned(p: Vec, turnRad: number): Vec {
  const [x, y, z] = p;
  const c = Math.cos(turnRad);
  const s = Math.sin(turnRad);
  return [x * c + z * s, y, -x * s + z * c];
}

/** The picture from far off, `θ` right of the face's axis, at the face's own size, m. */
export function parallelPicture(p: Vec, viewRad: number): [number, number] {
  const [x, y, z] = p;
  return [x * Math.cos(viewRad) - z * Math.sin(viewRad), y];
}

/** The true picture from the eye `D` from the face's middle, m on the pane. */
export function perspectivePicture(p: Vec, viewRad: number, distanceM: number): [number, number] {
  const [x, y, z] = p;
  const c = Math.cos(viewRad);
  const s = Math.sin(viewRad);
  const depth = distanceM - x * s - z * c;
  if (depth <= 0) throw new RangeError("the point is not in front of the eye");
  return [(PANE_M * (x * c - z * s)) / depth, (PANE_M * y) / depth];
}

const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Each cell's direction out of its front, row by row. */
export function normals(points: Vec[]): Vec[] {
  const out: Vec[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const [a, b, c, d] = corners(row, column).map((k) => points[k]);
      const n = cross([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]);
      const size = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
      out.push([n[0] / size, n[1] / size, n[2] / size]);
    }
  }
  return out;
}

/** Towards the lamp, from the face: `LIGHT_DEG` above or below its axis. */
export function lightDirection(light: Light): Vec {
  if (!LIGHTS.includes(light)) throw new RangeError("the lamp stands above or below the face");
  const e = radians(LIGHT_DEG);
  return [0.0, light === "above" ? Math.sin(e) : -Math.sin(e), Math.cos(e)];
}

/** Lambert's law: `B = max(0, n·L)`. */
export function brightness(n: Vec, towards: Vec): number {
  return Math.max(0.0, n[0] * towards[0] + n[1] * towards[1] + n[2] * towards[2]);
}

/** Which way the raised face is turned that gives a picture with these places across. */
export function apparentTurnRad(us: number[], viewRad: number): number {
  const points = mesh();
  if (us.length !== points.length) throw new RangeError("one place in the picture for each point of the face");
  let sxx = 0.0;
  let sxz = 0.0;
  let szz = 0.0;
  let sxu = 0.0;
  let szu = 0.0;
  points.forEach(([x, , z], k) => {
    const u = us[k];
    sxx += x * x;
    sxz += x * z;
    szz += z * z;
    sxu += x * u;
    szu += z * u;
  });
  const det = sxx * szz - sxz * sxz;
  const c = (szz * sxu - sxz * szu) / det;
  const s = (sxz * sxu - sxx * szu) / det;
  return viewRad - Math.atan2(s, c);
}

function checkView(viewRad: number): void {
  if (Math.abs(viewRad) > radians(ARC_DEG) + 1e-12)
    throw new RangeError("the visitor stays on the arc before the mask");
}

/** The face the visitor has before them: the mask's inside, or the raised face. */
export function shown(hollowSide: boolean): Vec[] {
  const points = mesh();
  return hollowSide ? points.map(hollow) : points;
}

/** The true picture of every grid point from the visitor's eye, m on the pane. */
export function picture(m: Mask, viewRad: number): [number, number][] {
  checkView(viewRad);
  return shown(m.hollow).map((p) => perspectivePicture(p, viewRad, m.distance_m));
}

/** The face's turn the eye reads from the true picture. */
export function turnRad(m: Mask, viewRad: number): number {
  return apparentTurnRad(
    picture(m, viewRad).map(([u]) => u),
    viewRad,
  );
}

function angle(a: Vec, b: Vec): number {
  const n = cross(a, b);
  return Math.atan2(Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
}

/** The largest angle at the eye between the hollow mask's true picture and the raised face's turned by 2θ. */
export function gapRad(viewRad: number, distanceM: number): number {
  checkView(viewRad);
  let most = 0.0;
  for (const p of mesh()) {
    const [u1, v1] = perspectivePicture(hollow(p), viewRad, distanceM);
    const [u2, v2] = perspectivePicture(turned(p, 2 * viewRad), viewRad, distanceM);
    most = Math.max(most, angle([u1, v1, PANE_M], [u2, v2, PANE_M]));
  }
  return most;
}

/** The face's width seen from `D` straight on, radians. */
export const widthRad = (distanceM: number) => 2 * Math.atan(HALF_WIDTH_M / distanceM);

/** The relief's steepest slope across, along the grid's rows. */
export function steepestSlope(): number {
  const points = mesh();
  let most = 0.0;
  for (let row = 0; row <= ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const a = points[row * (COLUMNS + 1) + column];
      const b = points[row * (COLUMNS + 1) + column + 1];
      if (b[0] > a[0]) most = Math.max(most, Math.abs((b[2] - a[2]) / (b[0] - a[0])));
    }
  }
  return most;
}

/** The raised face cut across at `PROFILE_ROW`, from the left: `(x, z)`, m. */
export function profile(): [number, number][] {
  return mesh()
    .slice(PROFILE_ROW * (COLUMNS + 1), (PROFILE_ROW + 1) * (COLUMNS + 1))
    .map(([x, , z]) => [x, z]);
}

/** The raised face's eyes, where the drawing puts the pupils. */
export const eyePoints = (): Vec[] => EYES.map(([across, up]) => pointAt(across, up));

/** The engine's `Seen`. */
export interface Seen {
  view_deg: number;
  apparent_deg: number;
  parallel_deg: number;
  past_deg: number;
  gap_arcmin: number;
  gap_share: number;
}

export function seen(m: Mask, viewDeg: number): Seen {
  const view = radians(viewDeg);
  const near = turnRad(m, view);
  const far = apparentTurnRad(
    shown(m.hollow).map((p) => parallelPicture(p, view)[0]),
    view,
  );
  const gap = gapRad(view, m.distance_m);
  return {
    view_deg: viewDeg,
    apparent_deg: degrees(near),
    parallel_deg: degrees(far),
    past_deg: degrees(near) - viewDeg,
    gap_arcmin: 60 * degrees(gap),
    gap_share: gap / widthRad(m.distance_m),
  };
}

/** The turn the eye reads over the visitor's arc: the angles, the hollow mask's turns and the raised face's. */
export function turnPathDeg(distanceM: number): [number[], number[], number[]] {
  const steps = roundHalfEven((2 * ARC_DEG) / PATH_STEP_DEG);
  const views = Array.from({ length: steps + 1 }, (_, k) => -ARC_DEG + k * PATH_STEP_DEG);
  const along = (side: boolean) =>
    views.map((v) => degrees(turnRad({ distance_m: distanceM, hollow: side, light: "below" }, radians(v))));
  return [views, along(true), along(false)];
}

/** The gap over the page's distances, 1 to 5 m in tenths: the distances, m, and the gaps, minutes of arc. */
export function gapPathArcmin(viewDeg: number): [number[], number[]] {
  const distances = Array.from({ length: GAP_STEPS + 1 }, (_, k) => DISTANCE_MIN_M + k / 10);
  const view = radians(viewDeg);
  return [distances, distances.map((d) => 60 * degrees(gapRad(view, d)))];
}

/** The engine's `MaskFigures`. */
export interface MaskFigures {
  width_deg: number;
  steepest: number;
  widest_deg: number;
  depth_m: number;
}

export function figures(m: Mask): MaskFigures {
  const steep = steepestSlope();
  return {
    width_deg: degrees(widthRad(m.distance_m)),
    steepest: steep,
    widest_deg: degrees(Math.atan(1 / steep)),
    depth_m: Math.max(...mesh().map(([, , z]) => z)),
  };
}
