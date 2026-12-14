/**
 * The slanting mortar lines, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cafe_wall.py` — the error function's
 * series, the wall's tiles and mortar blurred by the two Gaussians, the
 * filtered picture on a grid, its bright and dark pieces and their lean, the
 * charts and the close view — held to it by `simulate.test.ts`.
 *
 * Why here: every slider asks for a new filtered picture, some 3500 points
 * and 13 000 triangles, and the charts for dozens of them; the page answers at
 * once. Closed forms and sums, no time loop. There is no route; a change to
 * the model is made in Python first.
 */

import { degrees, pyMod } from "./python";

export const DARK = 0.0;
export const LIGHT = 1.0;
export const PERIOD = 2.0;
export const CENTRE_SIGMA = 0.02;
export const SURROUND_RATIO = 1.6;
export const SURROUND_SIGMA = CENTRE_SIGMA * SURROUND_RATIO;
export const REACH = 6.0;
export const MORTAR_MIN = 0.005;
export const MORTAR_MAX = 0.15;
export const ALONG = 200;
export const ACROSS = 16;
export const EVEN = 1e-9;
export const GREY_STEPS = 20;
export const OFFSET_STEPS = 20;
export const WIDTH_STEPS = 29;
export const ZOOM_HALF = 0.125;
export const ZOOM_ALONG = 160;
export const ZOOM_UP = 80;
export const GH_TILE_M = 0.075;
export const GH_DISTANCE_M = 2.0;

const SQRT_PI = Math.sqrt(Math.PI);
const SERIES_STOP = 1e-17;

/** The engine's `Wall`: the offset of the row below in tiles, the mortar's
 *  grey (0 black, 1 white) and its width in tile heights. */
export interface Wall {
  offset: number;
  grey: number;
  mortar: number;
}

/** The engine's `erf`: `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`, ±1 from `REACH` on. */
export function erf(x: number): number {
  if (x >= REACH) return 1.0;
  if (x <= -REACH) return -1.0;
  let term = x;
  let total = x;
  let n = 0;
  while (Math.abs(term) > SERIES_STOP * Math.abs(total)) {
    n += 1;
    term *= (2 * x * x) / (2 * n + 1);
    total += term;
  }
  return (2 / SQRT_PI) * Math.exp(-x * x) * total;
}

/** The share of a Gaussian of spread `σ` about `x` that falls on `[a, b]`. */
export function blur(a: number, b: number, x: number, sigma: number): number {
  const r = sigma * Math.sqrt(2);
  return 0.5 * (erf((b - x) / r) - erf((a - x) / r));
}

export function rowOffset(wall: Wall, k: number): number {
  return pyMod(k, 2) === 0 ? 0.0 : wall.offset;
}

export function rowSpan(wall: Wall, k: number): [number, number] {
  const foot = wall.mortar / 2 + k * (1 + wall.mortar);
  return [foot, foot + 1];
}

export function mortarSpan(wall: Wall, k: number): [number, number] {
  const middle = k * (1 + wall.mortar);
  return [middle - wall.mortar / 2, middle + wall.mortar / 2];
}

/** A row's tiles blurred along it at `x`. */
export function along(offset: number, x: number, sigma: number): number {
  const first = Math.floor((x - offset) / PERIOD) - 1;
  let total = 0.0;
  for (let j = first; j < first + 3; j++) {
    const start = offset + PERIOD * j;
    total += DARK * blur(start, start + 1, x, sigma) + LIGHT * blur(start + 1, start + 2, x, sigma);
  }
  return total;
}

/** The rows (and mortar lines) whose blur can reach height `y`. */
export function rowsNear(wall: Wall, y: number): number[] {
  const k = Math.floor(y / (1 + wall.mortar));
  return [k - 2, k - 1, k, k + 1, k + 2];
}

export function mortarPart(wall: Wall, y: number): number {
  let total = 0.0;
  for (const k of rowsNear(wall, y)) {
    const [a, b] = mortarSpan(wall, k);
    total += blur(a, b, y, CENTRE_SIGMA) - blur(a, b, y, SURROUND_SIGMA);
  }
  return total;
}

/** The engine's `parts`: the tiles' filtered picture `T[j][i]` and the mortar's `M[j]` per unit of grey. */
export function parts(wall: Wall, xs: number[], ys: number[]): [number[][], number[]] {
  const profile = (offset: number) => [
    xs.map((x) => along(offset, x, CENTRE_SIGMA)),
    xs.map((x) => along(offset, x, SURROUND_SIGMA)),
  ];
  const even = profile(0.0);
  const odd = profile(wall.offset);
  const tiles: number[][] = [];
  for (const y of ys) {
    const line = new Array<number>(xs.length).fill(0.0);
    for (const k of rowsNear(wall, y)) {
      const [a, b] = rowSpan(wall, k);
      const upC = blur(a, b, y, CENTRE_SIGMA);
      const upS = blur(a, b, y, SURROUND_SIGMA);
      if (upC === 0 && upS === 0) continue;
      // The engine keys the profiles by the row's offset: the even rows'
      // naught, the odd rows' the wall's (the same profile when it is naught).
      const [centre, surround] = pyMod(k, 2) === 0 ? even : odd;
      for (let i = 0; i < xs.length; i++) line[i] += centre[i] * upC - surround[i] * upS;
    }
    tiles.push(line);
  }
  return [tiles, ys.map((y) => mortarPart(wall, y))];
}

/** The middle of the stretch where a dark tile lies above a dark tile. */
export function middle(wall: Wall): number {
  return (1 + wall.offset) / 2;
}

export function band(wall: Wall): [number[], number[]] {
  const x0 = middle(wall) - PERIOD / 2;
  const xs = Array.from({ length: ALONG + 1 }, (_, i) => x0 + (PERIOD * i) / ALONG);
  const ys = Array.from({ length: ACROSS + 1 }, (_, j) => -wall.mortar / 2 + (wall.mortar * j) / ACROSS);
  return [xs, ys];
}

type Point = [number, number];
type Triangle = [Point, Point, Point];
type Three = [number, number, number];

function clip(triangle: Triangle, values: Three, sign: number): Point[] {
  const out: Point[] = [];
  for (let k = 0; k < 3; k++) {
    const p = triangle[(k + 2) % 3];
    const q = triangle[k];
    const fp = sign * values[(k + 2) % 3];
    const fq = sign * values[k];
    if (fq >= 0) {
      if (fp < 0) {
        const t = fp / (fp - fq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
      out.push(q);
    } else if (fp >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

function areaCentroid(polygon: Point[]): Three {
  let area = 0.0;
  let cx = 0.0;
  let cy = 0.0;
  const n = polygon.length;
  for (let k = 0; k < n; k++) {
    const [x0, y0] = polygon[(k + n - 1) % n];
    const [x1, y1] = polygon[k];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  area /= 2;
  if (area <= 0) return [0.0, 0.0, 0.0];
  return [area, cx / (6 * area), cy / (6 * area)];
}

const SIGNS = [1, -1] as const;

const even = (f: number) => (Math.abs(f) <= EVEN ? 0.0 : f);

/** The engine's `_Sums`: `D` and `C`, their real and imaginary parts. */
export interface Sums {
  d_re: number;
  d_im: number;
  c_re: number;
  c_im: number;
}

function add(sums: Sums, sign: number, polygon: Point[]): void {
  const [area, x, y] = areaCentroid(polygon);
  if (area === 0) return;
  const turn = ((2 * Math.PI) / PERIOD) * x;
  const re = sign * area * Math.cos(turn);
  const im = sign * area * Math.sin(turn);
  sums.d_re += re;
  sums.d_im += im;
  sums.c_re += re * y;
  sums.c_im += im * y;
}

function triangle(sums: Sums, corners: Triangle, values: Three): void {
  const [a, b, c] = values;
  if (a === 0 && b === 0 && c === 0) return;
  // The engine's `all(sign·v ≥ 0)` and `any(sign·v > 0)`, written out: this
  // runs some 13 000 times a picture.
  for (const sign of SIGNS) {
    const sa = sign * a;
    const sb = sign * b;
    const sc = sign * c;
    if (sa >= 0 && sb >= 0 && sc >= 0) add(sums, sign, corners);
    else if (sa > 0 || sb > 0 || sc > 0) add(sums, sign, clip(corners, values, sign));
  }
}

function cell(sums: Sums, box: [number, number, number, number], f: [number, number, number, number]): void {
  const [x0, y0, x1, y1] = box;
  const centre: Point = [(x0 + x1) / 2, (y0 + y1) / 2];
  const fc = even((f[0] + f[1] + f[2] + f[3]) / 4);
  const corners: Point[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  for (let k = 0; k < 4; k++) {
    triangle(sums, [corners[k], corners[(k + 1) % 4], centre], [f[k], f[(k + 1) % 4], fc]);
  }
}

/** The engine's `lean_sums`: `D` and `C` over the grid, `x` from `origin`. */
export function leanSums(xs: number[], ys: number[], picture: number[][], origin: number): Sums {
  const sums: Sums = { d_re: 0.0, d_im: 0.0, c_re: 0.0, c_im: 0.0 };
  for (let j = 0; j < ys.length - 1; j++) {
    const low = picture[j].map(even);
    const high = picture[j + 1].map(even);
    for (let i = 0; i < xs.length - 1; i++) {
      const box: [number, number, number, number] = [xs[i] - origin, ys[j], xs[i + 1] - origin, ys[j + 1]];
      cell(sums, box, [low[i], low[i + 1], high[i + 1], high[i]]);
    }
  }
  return sums;
}

function tiltOf(wall: Wall, xs: number[], ys: number[], shown: number[][]): number {
  const s = leanSums(xs, ys, shown, middle(wall));
  const width = PERIOD * wall.mortar;
  return degrees((3 * Math.PI * (s.d_re * s.c_im - s.d_im * s.c_re)) / (width * width));
}

export function picture(wall: Wall, xs: number[], ys: number[]): number[][] {
  const [tiles, mortar] = parts(wall, xs, ys);
  return tiles.map((line, j) => line.map((t) => t + wall.grey * mortar[j]));
}

/** The engine's `tilt_deg`: the line under the unshifted row, positive rising to the right. */
export function tiltDeg(wall: Wall): number {
  const [xs, ys] = band(wall);
  return tiltOf(wall, xs, ys, picture(wall, xs, ys));
}

export function tiltPathDeg(offset: number, mortar: number): [number[], number[]] {
  const wall: Wall = { offset, grey: 0.5, mortar };
  const [xs, ys] = band(wall);
  const [tiles, mortarLine] = parts(wall, xs, ys);
  const greys = Array.from({ length: GREY_STEPS + 1 }, (_, k) => k / GREY_STEPS);
  const tilts = greys.map((grey) => {
    const shown = tiles.map((line, j) => line.map((t) => t + grey * mortarLine[j]));
    return tiltOf({ offset, grey, mortar }, xs, ys, shown);
  });
  return [greys, tilts];
}

export function offsetPathDeg(grey: number, mortar: number): [number[], number[]] {
  const offsets = Array.from({ length: OFFSET_STEPS + 1 }, (_, k) => k / OFFSET_STEPS);
  return [offsets, offsets.map((offset) => tiltDeg({ offset, grey, mortar }))];
}

export function widthPathDeg(offset: number, grey: number): [number[], number[]] {
  const step = (MORTAR_MAX - MORTAR_MIN) / WIDTH_STEPS;
  const widths = Array.from({ length: WIDTH_STEPS + 1 }, (_, k) => MORTAR_MIN + k * step);
  return [widths, widths.map((w) => tiltDeg({ offset, grey, mortar: Math.min(w, MORTAR_MAX) }))];
}

/** The engine's `zoom`: the filtered picture over one period from the dark tile above, `ZOOM_HALF` up and down. */
export function zoom(wall: Wall): [number[], number[], number[][]] {
  const xs = Array.from({ length: ZOOM_ALONG }, (_, i) => (PERIOD * (i + 0.5)) / ZOOM_ALONG);
  const ys = Array.from({ length: ZOOM_UP }, (_, j) => ZOOM_HALF * (1 - (2 * (j + 0.5)) / ZOOM_UP));
  return [xs, ys, picture(wall, xs, ys)];
}

export function arcmin(width: number): number {
  return degrees(Math.atan((width * GH_TILE_M) / GH_DISTANCE_M)) * 60;
}

export interface TilesFigures {
  tilt_deg: number;
  wedge_deg: number;
  mortar_arcmin: number;
}

export function figures(wall: Wall): TilesFigures {
  const tilt = tiltDeg(wall);
  return { tilt_deg: tilt, wedge_deg: 2 * Math.abs(tilt), mortar_arcmin: arcmin(wall.mortar) };
}
