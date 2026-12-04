/**
 * The mirror angle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/kaleidoscope.py` — the block's copies
 * round the hinge, which of them are images, the eye's sight lines folded back
 * between the mirrors, and where the count changes — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader drags the hinge, the block and the eye, and every image
 * and sight line is drawn anew at each step. There is no route; a change to
 * the geometry is made in Python first. Not ported: the engine's check of a
 * hinge; the page keeps the angle, the block and the eye inside the engine's
 * bounds itself.
 */

import { pyMod, radians, roundHalfEven } from "./python";

export const ANGLE_LEAST_DEG = 10.0;
export const ANGLE_MOST_DEG = 180.0;
export const MIRROR_M = 0.4;
export const SAME_DEG = 1e-9;

/** The engine's `Hinge`. */
export interface Hinge {
  angle_deg: number;
  block_deg: number;
  block_m: number;
  eye_deg: number;
}

/** The engine's `Image`. */
export interface Image {
  reflections: number;
  at_deg: number;
  x_m: number;
  y_m: number;
  ways_deg: number[];
  turned: boolean;
}

/** The engine's `Sight`. */
export interface Sight {
  image: number;
  reflections: number;
  xs_m: number[];
  ys_m: number[];
  mirrors: number[];
  length_m: number;
}

/** The engine's `KaleidoscopeFigures`. */
export interface KaleidoscopeFigures {
  images: number;
  seen: number;
  parts: number;
  most_reflections: number;
}

export function parts(angleDeg: number): number {
  return 360.0 / angleDeg;
}

export function wholeParts(angleDeg: number): number | null {
  const m = parts(angleDeg);
  const k = roundHalfEven(m);
  return Math.abs(m - k) < 1e-9 ? k : null;
}

export function copyDeg(angleDeg: number, blockDeg: number, j: number): number {
  if (pyMod(j, 2) === 0) return j * angleDeg + blockDeg;
  return (j + 1) * angleDeg - blockDeg;
}

function there(angleDeg: number, j: number, at: number): boolean {
  if (j < 0) return at > -180.0 + SAME_DEG;
  return at < angleDeg + 180.0 - SAME_DEG;
}

function around(deg: number): number {
  const out = pyMod(deg, 360.0);
  return out >= 360.0 - SAME_DEG ? 0.0 : out;
}

function copies(angleDeg: number, blockDeg: number): [number, number][] {
  const out: [number, number][] = [];
  for (const side of [-1, 1]) {
    for (let j = side; ; j += side) {
      const at = copyDeg(angleDeg, blockDeg, j);
      if (!there(angleDeg, j, at)) break;
      out.push([j, at]);
    }
  }
  return out;
}

function merged(angleDeg: number, blockDeg: number): [number, number, number[]][] {
  const found: [number, number, number[]][] = [];
  for (const [j, at] of copies(angleDeg, blockDeg)) {
    const place = around(at);
    const k = found.findIndex(([, thereAt]) => {
      const gap = Math.abs(place - thereAt);
      return Math.min(gap, 360.0 - gap) < SAME_DEG;
    });
    if (k >= 0) {
      found[k][2].push(at);
      found[k] = [Math.min(found[k][0], Math.abs(j)), found[k][1], found[k][2]];
    } else found.push([Math.abs(j), place, [at]]);
  }
  // Python's sort is stable, as is this one: by reflections, the first mirror's side first.
  return found
    .map((entry, i) => ({ entry, i }))
    .sort((a, b) => a.entry[0] - b.entry[0] || Number(a.entry[2][0] > 0) - Number(b.entry[2][0] > 0) || a.i - b.i)
    .map(({ entry }) => entry);
}

export function count(angleDeg: number, blockDeg: number): number {
  if (!(angleDeg >= ANGLE_LEAST_DEG && angleDeg <= ANGLE_MOST_DEG))
    throw new Error("the mirrors stand between 10° and 180° apart");
  if (!(blockDeg > 0 && blockDeg < angleDeg)) throw new Error("the block stands between the mirrors");
  return merged(angleDeg, blockDeg).length;
}

export function images(h: Hinge): Image[] {
  return merged(h.angle_deg, h.block_deg).map(([reflections, at, ways]) => {
    const a = radians(at);
    return {
      reflections,
      at_deg: at,
      x_m: h.block_m * Math.cos(a),
      y_m: h.block_m * Math.sin(a),
      ways_deg: ways,
      turned: reflections % 2 === 1,
    };
  });
}

export function eyeXy(h: Hinge): [number, number] {
  const e = radians(h.eye_deg);
  return [MIRROR_M * Math.cos(e), MIRROR_M * Math.sin(e)];
}

function edges(angleDeg: number, wayDeg: number): number[] {
  const out: number[] = [];
  if (wayDeg < 0) {
    for (let k = 0; -k * angleDeg > wayDeg; k++) out.push(-k * angleDeg);
    return out;
  }
  for (let k = 1; k * angleDeg < wayDeg; k++) out.push(k * angleDeg);
  return out;
}

export function sight(h: Hinge, index: number, found: Image[] = images(h)): Sight | null {
  if (!(index >= 0 && index < found.length)) throw new Error("no such image");
  const image = found[index];
  const near = image.ways_deg.filter((w) => Math.abs(w - h.eye_deg) < 180.0 + SAME_DEG);
  if (near.length === 0) return null;
  // The first of the nearest, as Python's `min` takes it.
  const way = near.reduce((best, w) => (Math.abs(w - h.eye_deg) < Math.abs(best - h.eye_deg) ? w : best));
  const [ex, ey] = eyeXy(h);
  const a = radians(way);
  const ix = h.block_m * Math.cos(a);
  const iy = h.block_m * Math.sin(a);
  const dx = ix - ex;
  const dy = iy - ey;
  const xs = [ex];
  const ys = [ey];
  const mirrors: number[] = [];
  for (const edge of edges(h.angle_deg, way)) {
    const b = radians(edge);
    const ux = Math.cos(b);
    const uy = Math.sin(b);
    const t = -(ex * uy - ey * ux) / (dx * uy - dy * ux);
    const rho = (ex + t * dx) * ux + (ey + t * dy) * uy;
    const steps = roundHalfEven(edge / h.angle_deg);
    const mirror = pyMod(steps, 2) === 0 ? 1 : 2;
    const m = mirror === 1 ? 0.0 : radians(h.angle_deg);
    xs.push(rho * Math.cos(m));
    ys.push(rho * Math.sin(m));
    mirrors.push(mirror);
  }
  const b = radians(h.block_deg);
  xs.push(h.block_m * Math.cos(b));
  ys.push(h.block_m * Math.sin(b));
  return {
    image: index,
    reflections: image.reflections,
    xs_m: xs,
    ys_m: ys,
    mirrors,
    length_m: Math.hypot(dx, dy),
  };
}

/** The engine's `sights`; the images, when the caller has them, not worked out again. */
export function sights(h: Hinge, found: Image[] = images(h)): Sight[] {
  const out: Sight[] = [];
  for (let k = 0; k < found.length; k++) {
    const s = sight(h, k, found);
    if (s !== null) out.push(s);
  }
  return out;
}

export function changes(angleDeg: number): number[] {
  if (!(angleDeg >= ANGLE_LEAST_DEG && angleDeg <= ANGLE_MOST_DEG))
    throw new Error("the mirrors stand between 10° and 180° apart");
  const reach = Math.ceil(360.0 / angleDeg) + 2;
  const found: number[] = [];
  for (let j = -reach; j <= reach; j++) {
    if (j === 0) continue;
    const edge = j < 0 ? -180.0 : angleDeg + 180.0;
    const block = pyMod(j, 2) === 0 ? edge - j * angleDeg : (j + 1) * angleDeg - edge;
    if (block > SAME_DEG && block < angleDeg - SAME_DEG) found.push(block);
  }
  found.sort((p, q) => p - q);
  const out: number[] = [];
  for (const b of found) if (out.length === 0 || b - out[out.length - 1] > SAME_DEG) out.push(b);
  return out;
}

export function extremes(angleDeg: number): [number, number] {
  const cut = changes(angleDeg);
  const points = [0.0, ...cut, angleDeg];
  const places = [...points.slice(1).map((b, i) => (points[i] + b) / 2), ...cut];
  const counts = places.map((p) => count(angleDeg, p));
  return [Math.min(...counts), Math.max(...counts)];
}

export function figures(h: Hinge, found: Image[] = images(h)): KaleidoscopeFigures {
  return {
    images: found.length,
    seen: sights(h, found).length,
    parts: parts(h.angle_deg),
    most_reflections: found.reduce((most, i) => Math.max(most, i.reflections), 0),
  };
}
