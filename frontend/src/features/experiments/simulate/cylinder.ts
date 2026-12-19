/**
 * One wire, two shapes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/two_views.py` — the outlines' corners,
 * their distances from the middle and their lengths round, the wire's point at
 * each azimuth where the front eye's line of sight meets the back eye's, its
 * length, the reader's eye walking round it, the picture it sees, how far that
 * picture is from each outline, how far round the front outline still holds,
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader walks round the wire frame by frame and changes its
 * outlines while doing so. Closed forms, no time loop. Not ported: the
 * exhibit's start, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

export const SHAPES = ["square", "circle", "triangle", "star"] as const;
export const STAR_INNER = Math.cos(72 * (Math.PI / 180)) / Math.cos(36 * (Math.PI / 180));
export const STEPS = 720;
export const LOOKS_M = 0.005;
export const WINDOW_STEP_DEG = 0.25;
export const WINDOW_HALVINGS = 40;
export const WIDTH_M = [0.05, 0.4] as const;
export const EYE_M = [0.4, 4.0] as const;
export const MOST_UP_DEG = 60.0;

export type Shape = (typeof SHAPES)[number];
export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

/** The engine's `Wire`: the outline each eye sees, their widths, each eye point's distance from the middle. */
export interface Wire {
  front: Shape;
  back: Shape;
  front_m: number;
  back_m: number;
  eye_m: number;
}

/** The engine's `CylinderFigures`. */
export interface CylinderFigures {
  front_z_m: number;
  back_z_m: number;
  depth_m: number;
  nearest_deg: number;
  length_m: number;
  front_perimeter_m: number;
  back_perimeter_m: number;
  window_deg: number | null;
}

/** The engine's `CylinderView`. */
export interface CylinderView {
  front_miss_m: number;
  back_miss_m: number;
  looks: Shape | null;
}

const finite = Number.isFinite;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

function checkShape(shape: string): asserts shape is Shape {
  if (!(SHAPES as readonly string[]).includes(shape)) {
    throw new Error("an outline is a square, a circle, a triangle or a star");
  }
}

/** The engine's `Wire.__post_init__`. */
export function checkWire(w: Wire): void {
  checkShape(w.front);
  checkShape(w.back);
  for (const width of [w.front_m, w.back_m]) {
    if (!(finite(width) && WIDTH_M[0] <= width && width <= WIDTH_M[1])) {
      throw new Error("an outline is 5 to 40 cm wide");
    }
  }
  if (!(finite(w.eye_m) && EYE_M[0] <= w.eye_m && w.eye_m <= EYE_M[1])) {
    throw new Error("the eye points are 0.4 to 4 m from the middle");
  }
}

/** Python's `%` for a positive modulus: the result has the modulus's sign. */
function modulo(x: number, m: number): number {
  const r = x % m;
  return r < 0 ? r + m : r;
}

/** A polygon's corners as [angle, distance from the middle], anticlockwise from the first; none for the circle. */
export function corners(shape: Shape, widthM: number): [number, number][] {
  checkShape(shape);
  if (shape === "circle") return [];
  if (shape === "square") {
    const far = (widthM / 2) * Math.SQRT2;
    return [0, 1, 2, 3].map((k) => [Math.PI / 4 + (k * Math.PI) / 2, far]);
  }
  if (shape === "triangle") {
    const far = widthM / Math.sqrt(3);
    return [0, 1, 2].map((k) => [Math.PI / 2 + (k * 2 * Math.PI) / 3, far]);
  }
  const far = widthM / (2 * Math.cos(18 * RAD));
  return Array.from({ length: 10 }, (_, k) => [Math.PI / 2 + (k * Math.PI) / 5, k % 2 === 0 ? far : far * STAR_INNER]);
}

/** `ρ(φ)`: how far the outline is from its middle in the direction `φ`. */
export function outlineM(shape: Shape, widthM: number, phi: number): number {
  const found = corners(shape, widthM);
  if (found.length === 0) return widthM / 2;
  const n = found.length;
  const step = (2 * Math.PI) / n;
  const past = modulo(phi - found[0][0], 2 * Math.PI);
  const k = Math.min(n - 1, Math.floor(past / step));
  const alpha = past - k * step;
  const rP = found[k][1];
  const rQ = found[(k + 1) % n][1];
  return (rP * rQ * Math.sin(step)) / (rP * Math.sin(alpha) + rQ * Math.sin(step - alpha));
}

/** The outline's length round: `π·w` for the circle, its sides for a polygon. */
export function perimeterM(shape: Shape, widthM: number): number {
  const found = corners(shape, widthM);
  if (found.length === 0) return Math.PI * widthM;
  const points = found.map(([a, r]) => [r * Math.cos(a), r * Math.sin(a)]);
  let total = 0;
  for (let k = 0; k < points.length; k++) {
    const q = points[(k + 1) % points.length];
    total += Math.hypot(q[0] - points[k][0], q[1] - points[k][1]);
  }
  return total;
}

/** The wire's point at azimuth `φ`: where the front eye's line of sight meets the back eye's. */
export function point(w: Wire, phi: number): Vec3 {
  const front = outlineM(w.front, w.front_m, phi);
  const back = outlineM(w.back, w.back_m, phi);
  const z = (w.eye_m * (back - front)) / (front + back);
  const r = (2 * front * back) / (front + back);
  return [r * Math.cos(phi), r * Math.sin(phi), z];
}

/** The `k`-th of the wire's `STEPS` azimuths. */
export const azimuth = (k: number) => (2 * Math.PI * k) / STEPS;

/** The wire's `STEPS` points, a closed loop. */
export function wire(w: Wire): Vec3[] {
  checkWire(w);
  return Array.from({ length: STEPS }, (_, k) => point(w, azimuth(k)));
}

/** The wire's length: its points joined by straight pieces, round the loop. */
export function lengthM(w: Wire): number {
  const points = wire(w);
  let total = 0;
  for (let k = 0; k < STEPS; k++) {
    const p = points[k];
    const q = points[(k + 1) % STEPS];
    total += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  }
  return total;
}

function checkTurn(aroundDeg: number, upDeg: number): void {
  if (!(finite(aroundDeg) && -360 <= aroundDeg && aroundDeg <= 360)) {
    throw new Error("one walks at most once round, either way");
  }
  if (!(finite(upDeg) && Math.abs(upDeg) <= MOST_UP_DEG)) {
    throw new Error(`one looks at most ${MOST_UP_DEG}° up or down`);
  }
}

/** Where the reader's eye is: `D` from the middle, `ψ` round from the front eye towards the right, `ε` up. */
export function eye(w: Wire, aroundDeg: number, upDeg: number): Vec3 {
  checkTurn(aroundDeg, upDeg);
  const psi = aroundDeg * RAD;
  const eps = upDeg * RAD;
  return [w.eye_m * Math.sin(psi) * Math.cos(eps), w.eye_m * Math.sin(eps), -w.eye_m * Math.cos(psi) * Math.cos(eps)];
}

/** `b = |E|·(d·e_r, d·e_u)/(d·e_f)`: where an upright pinhole eye at `seenFrom`, looking at the middle, sees `p`. */
export function image(seenFrom: Vec3, p: Vec3): Vec2 {
  const dist = Math.sqrt(seenFrom[0] ** 2 + seenFrom[1] ** 2 + seenFrom[2] ** 2);
  const f: Vec3 = [-seenFrom[0] / dist, -seenFrom[1] / dist, -seenFrom[2] / dist];
  const side = Math.hypot(f[2], f[0]);
  const r: Vec3 = [f[2] / side, 0.0, -f[0] / side];
  const u: Vec3 = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const d: Vec3 = [p[0] - seenFrom[0], p[1] - seenFrom[1], p[2] - seenFrom[2]];
  const ahead = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (ahead <= 0) throw new Error("the point is not in front of the eye");
  return [
    (dist * (d[0] * r[0] + d[1] * r[1] + d[2] * r[2])) / ahead,
    (dist * (d[0] * u[0] + d[1] * u[1] + d[2] * u[2])) / ahead,
  ];
}

/** The wire as the reader's eye sees it, point by point. */
export function picture(w: Wire, aroundDeg: number, upDeg: number): Vec2[] {
  const seenFrom = eye(w, aroundDeg, upDeg);
  return wire(w).map((p) => image(seenFrom, p));
}

/** How far the picture is from an outline: the largest difference of a point's and the outline's distance. */
export function missM(w: Wire, shape: Shape, widthM: number, aroundDeg: number, upDeg: number): number {
  let worst = 0.0;
  for (const b of picture(w, aroundDeg, upDeg)) {
    worst = Math.max(worst, Math.abs(Math.hypot(b[0], b[1]) - outlineM(shape, widthM, Math.atan2(b[1], b[0]))));
  }
  return worst;
}

/** How far round from the front eye, level, the picture stays within `LOOKS_M` of the front outline. */
export function windowDeg(w: Wire): number | null {
  const outside = (around: number) => missM(w, w.front, w.front_m, around, 0.0) > LOOKS_M;
  let k = 1;
  while (k * WINDOW_STEP_DEG <= 180 && !outside(k * WINDOW_STEP_DEG)) k += 1;
  if (k * WINDOW_STEP_DEG > 180) return null;
  let lo = (k - 1) * WINDOW_STEP_DEG;
  let hi = k * WINDOW_STEP_DEG;
  for (let i = 0; i < WINDOW_HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (outside(mid)) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** The page's numbers for the wire itself, wherever it is seen from. */
export function figures(w: Wire): CylinderFigures {
  const zs = wire(w).map((p) => p[2]);
  let nearest = 0;
  for (let k = 1; k < STEPS; k++) if (zs[k] < zs[nearest]) nearest = k;
  const least = Math.min(...zs);
  const most = Math.max(...zs);
  return {
    front_z_m: least,
    back_z_m: most,
    depth_m: most - least,
    nearest_deg: azimuth(nearest) * DEG,
    length_m: lengthM(w),
    front_perimeter_m: perimeterM(w.front, w.front_m),
    back_perimeter_m: perimeterM(w.back, w.back_m),
    window_deg: windowDeg(w),
  };
}

/** What the reader sees of `w` from `ψ` round and `ε` up: how far it is from each outline, which it is taken for. */
export function view(w: Wire, aroundDeg: number, upDeg: number): CylinderView {
  const frontMiss = missM(w, w.front, w.front_m, aroundDeg, upDeg);
  const backMiss = missM(w, w.back, w.back_m, aroundDeg, upDeg);
  const looks = frontMiss <= LOOKS_M ? w.front : backMiss <= LOOKS_M ? w.back : null;
  return { front_miss_m: frontMiss, back_miss_m: backMiss, looks };
}
