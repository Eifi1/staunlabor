/**
 * The floating image, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mirage.py` — the two parabolic
 * mirrors, the rays from a point of the coin reflected between them, and
 * where those out through the hole bunch into its image — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader drags the coin and lifts the upper mirror, and three
 * fans of rays (the coin's edges and middle) are traced again with every
 * move. There is no route; a change to the optics is made in Python first.
 */

import { copysign } from "./python";

export const RIM = Math.sqrt(2);
export const IMAGE_RAYS = 241;
export const MAX_REFLECTIONS = 40;
const TOUCH = 1e-9;
export const FAN_LEAST = 3;
export const FAN_MOST = 41;
export const FIRST = 2;
export const SECOND = 4;
export const REACH = 0.8;
const PARALLEL = 1e-12;

/** The engine's `Mirage`. */
export interface Mirage {
  focal_m: number;
  hole_m: number;
  lift_m: number;
}

/** The engine's `Coin`. */
export interface Coin {
  x_m: number;
  width_m: number;
  raised_m: number;
}

export const rimM = (m: Mirage) => RIM * m.focal_m;
export const heightM = (m: Mirage) => m.focal_m + m.lift_m;
export const bottomY = (m: Mirage, x: number) => (x * x) / (4 * m.focal_m);
export const topY = (m: Mirage, x: number) => heightM(m) - (x * x) / (4 * m.focal_m);
export const holeRimY = (m: Mirage) => topY(m, m.hole_m / 2);

function roots(a: number, b: number, c: number): number[] {
  if (a === 0.0) return b === 0.0 ? [] : [-c / b];
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  const q = b >= 0 ? -0.5 * (b + s) : -0.5 * (b - s);
  if (q === 0.0) return [0.0];
  const r1 = q / a;
  const r2 = c / q;
  return r1 <= r2 ? [r1, r2] : [r2, r1];
}

function first(m: Mirage, a: number, b: number, c: number): number {
  for (const t of roots(a, b, c)) if (t > TOUCH * m.focal_m) return t;
  return Infinity;
}

export type RayEnd = "hole" | "side" | "trapped";

/** The engine's `Ray`. */
export interface Ray {
  angle_rad: number;
  xs: number[];
  ys: number[];
  reflections: number;
  end: RayEnd;
  out: [number, number];
}

export const inside = (m: Mirage, x: number, y: number) =>
  Math.abs(x) < rimM(m) && bottomY(m, x) - TOUCH * m.focal_m <= y && y <= topY(m, x);

export function trace(m: Mirage, x: number, y: number, angleRad: number): Ray {
  if (!inside(m, x, y)) throw new Error("a ray starts between the mirrors");
  const f = m.focal_m;
  const c4 = 1 / (4 * f);
  const d = heightM(m);
  const w = rimM(m);
  const hole = m.hole_m / 2;
  let px = x;
  let py = y;
  let ux = Math.sin(angleRad);
  let uy = Math.cos(angleRad);
  const xs = [px];
  const ys = [py];
  let k = 0;
  let end: RayEnd = "trapped";
  while (k < MAX_REFLECTIONS) {
    const a = c4 * ux * ux;
    const tBottom = first(m, a, 2 * c4 * px * ux - uy, c4 * px * px - py);
    const tTop = first(m, a, 2 * c4 * px * ux + uy, c4 * px * px + py - d);
    const t = Math.min(tBottom, tTop);
    const tSide = ux !== 0 ? (copysign(w, ux) - px) / ux : Infinity;
    if (tSide <= t) {
      xs.push(px + tSide * ux);
      ys.push(py + tSide * uy);
      end = "side";
      break;
    }
    const hx = px + t * ux;
    const hy = py + t * uy;
    xs.push(hx);
    ys.push(hy);
    if (tTop < tBottom && Math.abs(hx) < hole) {
      end = "hole";
      break;
    }
    let nx = tBottom <= tTop ? -2 * c4 * hx : 2 * c4 * hx;
    const norm = Math.sqrt(nx * nx + 1);
    nx = nx / norm;
    const ny = 1 / norm;
    const dot = ux * nx + uy * ny;
    [ux, uy] = [ux - 2 * dot * nx, uy - 2 * dot * ny];
    px = hx;
    py = hy;
    k += 1;
  }
  return { angle_rad: angleRad, xs, ys, reflections: k, end, out: [ux, uy] };
}

export function fanAngles(m: Mirage, x: number, y: number, n: number): number[] {
  if (n < 1) throw new Error("a fan has a ray at least");
  const w = rimM(m);
  const up = topY(m, w) - y;
  const lo = Math.atan2(-w - x, up);
  const hi = Math.atan2(w - x, up);
  return Array.from({ length: n }, (_, j) => lo + ((hi - lo) * (j + 0.5)) / n);
}

export const fan = (m: Mirage, x: number, y: number, n: number) =>
  fanAngles(m, x, y, n).map((angle) => trace(m, x, y, angle));

/** The engine's `Image`. */
export interface Image {
  x: number;
  y: number;
  spread_m: number;
  rays: number;
}

export function image(rays: Ray[], reflections: number): Image | null {
  const chosen = rays.filter((r) => r.end === "hole" && r.reflections === reflections);
  if (chosen.length < 2) return null;
  let sxx = 0.0;
  let sxy = 0.0;
  let syy = 0.0;
  let bx = 0.0;
  let by = 0.0;
  for (const r of chosen) {
    const px = r.xs[r.xs.length - 2];
    const py = r.ys[r.ys.length - 2];
    const [ux, uy] = r.out;
    const a = 1 - ux * ux;
    const b = -ux * uy;
    const c = 1 - uy * uy;
    sxx += a;
    sxy += b;
    syy += c;
    bx += a * px + b * py;
    by += b * px + c * py;
  }
  const det = sxx * syy - sxy * sxy;
  if (det <= PARALLEL * chosen.length * chosen.length) return null;
  const ix = (syy * bx - sxy * by) / det;
  const iy = (sxx * by - sxy * bx) / det;
  let squares = 0.0;
  for (const r of chosen) {
    const px = r.xs[r.xs.length - 2];
    const py = r.ys[r.ys.length - 2];
    const [ux, uy] = r.out;
    if ((ix - px) * ux + (iy - py) * uy < 0) return null;
    const off = (ix - px) * uy - (iy - py) * ux;
    squares += off * off;
  }
  return { x: ix, y: iy, spread_m: Math.sqrt(squares / chosen.length), rays: chosen.length };
}

export const imageOf = (m: Mirage, x: number, y: number, reflections: number = FIRST) =>
  image(fan(m, x, y, IMAGE_RAYS), reflections);

export type Point = [number, number];

export function coinPoints(m: Mirage, coin: Coin): [Point, Point, Point] {
  if (!(0.005 <= coin.width_m && coin.width_m <= m.focal_m / 2))
    throw new Error("a coin is 5 mm to half a focal length wide");
  if (!(Math.abs(coin.x_m) + coin.width_m / 2 <= REACH * rimM(m)))
    throw new Error("the coin lies on the lower mirror, well inside its rim");
  if (!(0 <= coin.raised_m && coin.raised_m <= m.focal_m / 2))
    throw new Error("the stand is at most half a focal length high");
  const half = coin.width_m / 2;
  const left: Point = [coin.x_m - half, bottomY(m, coin.x_m - half) + coin.raised_m];
  const right: Point = [coin.x_m + half, bottomY(m, coin.x_m + half) + coin.raised_m];
  const middle: Point = [coin.x_m, (left[1] + right[1]) / 2];
  return [left, middle, right];
}

export function mirrorImageY(m: Mirage, y: number): number | null {
  const f = m.focal_m;
  const s1 = heightM(m) - y;
  if (s1 === f) return f;
  const s1i = (s1 * f) / (s1 - f);
  const s2 = heightM(m) - s1i;
  if (s2 === f) return null;
  return (s2 * f) / (s2 - f);
}

/** The engine's `MirageFigures`. */
export interface MirageFigures {
  image_x_m: number | null;
  image_y_m: number | null;
  above_hole_m: number | null;
  magnification: number | null;
  spread_m: number | null;
  share: number;
  second_above_hole_m: number | null;
  second_share: number;
  mirror_above_hole_m: number | null;
}

export function figures(m: Mirage, coin: Coin): MirageFigures {
  const [left, middle, right] = coinPoints(m, coin);
  const rays = fan(m, middle[0], middle[1], IMAGE_RAYS);
  const firstImage = image(rays, FIRST);
  const second = image(rays, SECOND);
  const edges = [imageOf(m, left[0], left[1]), imageOf(m, right[0], right[1])];
  const rim = holeRimY(m);
  const paraxial = mirrorImageY(m, middle[1]);
  return {
    image_x_m: firstImage ? firstImage.x : null,
    image_y_m: firstImage ? firstImage.y : null,
    above_hole_m: firstImage ? firstImage.y - rim : null,
    magnification: edges[0] && edges[1] ? (edges[1].x - edges[0].x) / (right[0] - left[0]) : null,
    spread_m: firstImage ? firstImage.spread_m : null,
    share: (firstImage ? firstImage.rays : 0) / IMAGE_RAYS,
    second_above_hole_m: second ? second.y - rim : null,
    second_share: (second ? second.rays : 0) / IMAGE_RAYS,
    mirror_above_hole_m: paraxial !== null ? paraxial - rim : null,
  };
}
