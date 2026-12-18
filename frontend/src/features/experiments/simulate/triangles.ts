/**
 * One shadow for every triangle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/central_projection.py` — the wall's
 * triangle and the light to its corners, a point's shadow `(x, y)·H/z`, the
 * plane the reader holds and its cut of the light, the held triangle laid in by
 * the 2-D Procrustes fit, its shadow and how far that misses; the poses where
 * it covers (the perspective-three-point problem, scanned round its third
 * equation and halved), the light's spread and the map of the shapes it can
 * cut — held to it by `simulate.test.ts`.
 *
 * Why here: the plane follows the sliders at once, and "Find the pose" and the
 * map are a few thousand steps each. There is no route; a change to the model
 * is made in Python first. Not ported: the page's start as a request, which
 * the page takes from the defaults.
 */
import { degrees, radians, roundHalfEven } from "./python";

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Name = "equilateral" | "right" | "thin" | "obtuse";

export const SIDE_M = 0.4;
export const LEAST_LAMP_M = 0.5;
export const MOST_LAMP_M = 4.0;
export const MOST_TILT_DEG = 89.0;
export const MOST_TURN_DEG = 89.0;
export const LEAST_DISTANCE_M = 0.02;
/** The cardboard triangles: `a = |BC|`, `b = |CA|`, `c = |AB|`, m. */
export const TRIANGLES: Record<Name, Vec3> = {
  equilateral: [0.4, 0.4, 0.4],
  right: [0.5, 0.4, 0.3],
  thin: [0.15, 0.6, 0.6],
  obtuse: [0.2 * Math.sqrt(3.0), 0.2, 0.2],
};
export const NAMES = Object.keys(TRIANGLES) as Name[];
export const STEPS = 2000;
export const MAP_STEP_DEG = 5;
export const COVERS_M = 0.005;
export const WALL_SHARE = 1e-9;

/** The engine's `Setup`: H, the triangle, χ, ψ, d. */
export interface Setup {
  lamp_m: number;
  triangle: Name;
  tilt_deg: number;
  turn_deg: number;
  distance_m: number;
}

export interface Plane {
  origin: Vec3;
  normal: Vec3;
  right: Vec3;
  up: Vec3;
}

export interface Fit {
  order: [number, number, number];
  flipped: boolean;
  angle: number;
  center: Vec2;
  residual_m2: number;
}

export interface SideFigures {
  mid_share: number;
  cross_held: number;
  cross_wall: number;
}

/** The engine's `TrianglesFigures`. */
export interface TrianglesFigures {
  meets: [boolean, boolean, boolean];
  cut_m: Vec3 | null;
  held_m: Vec3;
  order: [number, number, number];
  flipped: boolean;
  corners_m: [Vec3, Vec3, Vec3];
  distances_m: Vec3;
  shadows_m: [Vec2 | null, Vec2 | null, Vec2 | null];
  miss_m: number | null;
  covers: boolean;
  behind_lamp: boolean;
  past_wall: boolean;
  side: SideFigures | null;
}

export interface Pose {
  tilt_deg: number;
  turn_deg: number;
  distance_m: number;
  along_m: Vec3;
}

export interface Shape {
  angles: [number, number, number];
  count: number;
}

const finite = Number.isFinite;

function checkLamp(lampM: number): void {
  if (!(finite(lampM) && LEAST_LAMP_M <= lampM && lampM <= MOST_LAMP_M)) {
    throw new Error("the lamp is 0.5 to 4 m from the wall");
  }
}

function checkName(name: string): asserts name is Name {
  if (!Object.hasOwn(TRIANGLES, name)) throw new Error("the triangle is one of the page's four");
}

/** The engine's `Setup.__post_init__`. */
export function checkSetup(setup: Setup): void {
  checkLamp(setup.lamp_m);
  checkName(setup.triangle);
  if (!(finite(setup.tilt_deg) && Math.abs(setup.tilt_deg) <= MOST_TILT_DEG)) {
    throw new Error("the plane is tilted by at most 89° either way");
  }
  if (!(finite(setup.turn_deg) && Math.abs(setup.turn_deg) <= MOST_TURN_DEG)) {
    throw new Error("the plane is turned by at most 89° either way");
  }
  if (!(finite(setup.distance_m) && LEAST_DISTANCE_M <= setup.distance_m && setup.distance_m <= setup.lamp_m)) {
    throw new Error("the plane crosses the lamp's perpendicular between 2 cm from it and the wall");
  }
}

const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const plus = (p: Vec3, q: Vec3): Vec3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const scale = (p: Vec3, k: number): Vec3 => [p[0] * k, p[1] * k, p[2] * k];
const length = (p: Vec3) => Math.sqrt(dot(p, p));
const cross = (p: Vec3, q: Vec3): Vec3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];

/** The wall's triangle: its middle on the lamp's perpendicular, `R = s/√3` from each corner. */
export function targets(lampM: number): [Vec3, Vec3, Vec3] {
  const r = SIDE_M / Math.sqrt(3.0);
  return [
    [0.0, r, lampM],
    [-SIDE_M / 2, -r / 2, lampM],
    [SIDE_M / 2, -r / 2, lampM],
  ];
}

/** The unit vectors from the lamp to the wall's three corners. */
export function rays(lampM: number): [Vec3, Vec3, Vec3] {
  const [a, b, c] = targets(lampM);
  return [scale(a, 1 / length(a)), scale(b, 1 / length(b)), scale(c, 1 / length(c))];
}

/** Where `point` throws its shadow, `(x, y)·H/z`; null from level with the lamp or behind it. */
export function shadow(point: Vec3, lampM: number): Vec2 | null {
  if (point[2] <= 0) return null;
  const k = lampM / point[2];
  return [point[0] * k, point[1] * k];
}

/** `(A, B; C, D) = (AC·BD)/(BC·AD)`, by the four points' places along one line. */
export function crossRatio(a: number, b: number, c: number, d: number): number {
  return ((c - a) * (d - b)) / ((c - b) * (d - a));
}

function checkSides(sides: Vec3): void {
  const [a, b, c] = sides;
  if (!sides.every((x) => finite(x) && x > 0) || !(a < b + c && b < c + a && c < a + b)) {
    throw new Error("three sides that make a triangle");
  }
}

/** The cardboard triangle in its own plane, centred: `B` and `C` level, `A` above. */
export function held(name: Name): [Vec2, Vec2, Vec2] {
  checkName(name);
  const [a, b, c] = TRIANGLES[name];
  const x = (a * a + c * c - b * b) / (2 * a);
  const y = Math.sqrt(c * c - x * x);
  const gx = (x + a) / 3;
  const gy = y / 3;
  return [
    [x - gx, y - gy],
    [-gx, -gy],
    [a - gx, -gy],
  ];
}

/** `|BC|, |CA|, |AB|` of three points. */
export function sidesOf([p, q, r]: [Vec3, Vec3, Vec3]): Vec3 {
  return [length(sub(q, r)), length(sub(r, p)), length(sub(p, q))];
}

/** The plane the reader holds: `(0, 0, d)`, turned by `R_y(ψ)·R_x(χ)`. */
export function plane(setup: Setup): Plane {
  const ct = Math.cos(radians(setup.tilt_deg));
  const st = Math.sin(radians(setup.tilt_deg));
  const cp = Math.cos(radians(setup.turn_deg));
  const sp = Math.sin(radians(setup.turn_deg));
  return {
    origin: [0.0, 0.0, setup.distance_m],
    normal: [ct * sp, -st, ct * cp],
    right: [cp, 0.0, -sp],
    up: [st * sp, ct, st * cp],
  };
}

/** How far along the light to each corner the plane lies, `s = d·n_z/(n·u)`; null where it misses. */
export function cut(setup: Setup): [number | null, number | null, number | null] {
  const p = plane(setup);
  const reach = setup.distance_m * p.normal[2];
  const [a, b, c] = rays(setup.lamp_m).map((u) => (dot(p.normal, u) > 0 ? reach / dot(p.normal, u) : null));
  return [a, b, c];
}

const flip = (x: Vec2, flipped: boolean): Vec2 => (flipped ? [-x[0], x[1]] : x);

/** Python's `itertools.permutations(range(3))`, in its order. */
const ORDERS: [number, number, number][] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** The held triangle laid onto `target` with the least squared distances (2-D Procrustes); ties: the first. */
export function fit(own: [Vec2, Vec2, Vec2], target: [Vec2, Vec2, Vec2]): Fit {
  const cx = (target[0][0] + target[1][0] + target[2][0]) / 3;
  const cy = (target[0][1] + target[1][1] + target[2][1]) / 3;
  const ys = target.map((t): Vec2 => [t[0] - cx, t[1] - cy]);
  let best: Fit | null = null;
  for (const order of ORDERS) {
    for (const flipped of [false, true]) {
      let dotSum = 0.0;
      let crs = 0.0;
      let sq = 0.0;
      for (let i = 0; i < 3; i++) {
        const fx = flip(own[i], flipped);
        const y = ys[order[i]];
        dotSum += fx[0] * y[0] + fx[1] * y[1];
        crs += fx[0] * y[1] - fx[1] * y[0];
        sq += fx[0] * fx[0] + fx[1] * fx[1] + y[0] * y[0] + y[1] * y[1];
      }
      const residual = Math.max(0.0, sq - 2 * Math.hypot(dotSum, crs));
      if (best === null || residual < best.residual_m2 - 1e-12 * sq) {
        best = { order: [...order], flipped, angle: Math.atan2(crs, dotSum), center: [cx, cy], residual_m2: residual };
      }
    }
  }
  return best!;
}

function placed(setup: Setup, own: [Vec2, Vec2, Vec2], found: Fit | null): [Vec3, Vec3, Vec3] {
  const p = plane(setup);
  const at = (x: Vec2): Vec3 => {
    let [u, v] = x;
    if (found !== null) {
      const fx = flip(x, found.flipped);
      const c = Math.cos(found.angle);
      const s = Math.sin(found.angle);
      u = found.center[0] + c * fx[0] - s * fx[1];
      v = found.center[1] + s * fx[0] + c * fx[1];
    }
    const [o, r, w] = [p.origin, p.right, p.up];
    return [o[0] + u * r[0] + v * w[0], o[1] + u * r[1] + v * w[1], o[2] + u * r[2] + v * w[2]];
  };
  return [at(own[0]), at(own[1]), at(own[2])];
}

function inPlane(p: Plane, point: Vec3): Vec2 {
  const rel = sub(point, p.origin);
  return [dot(rel, p.right), dot(rel, p.up)];
}

function sideOf(corners: [Vec3, Vec3, Vec3], lampM: number): SideFigures | null {
  const [a, b] = corners;
  const along = sub(b, a);
  const mid = plus(a, scale(along, 0.5));
  const quarter = plus(a, scale(along, 0.25));
  const [wa, wb, wm, wq] = [a, b, mid, quarter].map((q) => shadow(q, lampM));
  if (wa === null || wb === null || wm === null || wq === null || (wa[0] === wb[0] && wa[1] === wb[1])) return null;
  const d: Vec2 = [wb[0] - wa[0], wb[1] - wa[1]];
  const norm = d[0] * d[0] + d[1] * d[1];
  const share = (w: Vec2) => ((w[0] - wa[0]) * d[0] + (w[1] - wa[1]) * d[1]) / norm;
  const place = (q: Vec3) => dot(sub(q, a), along) / dot(along, along);
  return {
    mid_share: share(wm),
    cross_held: crossRatio(0.0, 1.0, place(mid), place(quarter)),
    cross_wall: crossRatio(0.0, 1.0, share(wm), share(wq)),
  };
}

function missOf(shadows: (Vec2 | null)[], goal: [Vec3, Vec3, Vec3], order: number[]): number | null {
  let worst = 0.0;
  for (let i = 0; i < 3; i++) {
    const w = shadows[i];
    if (w === null) return null;
    const k = order[i];
    worst = Math.max(worst, Math.hypot(w[0] - goal[k][0], w[1] - goal[k][1]));
  }
  return worst;
}

/** The page's numbers: the cut, the held triangle laid in, its shadow and how far that misses. */
export function figures(setup: Setup): TrianglesFigures {
  checkSetup(setup);
  const own = held(setup.triangle);
  const [s1, s2, s3] = cut(setup);
  let found: Fit | null = null;
  let cutM: Vec3 | null = null;
  if (s1 !== null && s2 !== null && s3 !== null) {
    const p = plane(setup);
    const u = rays(setup.lamp_m);
    const points: [Vec3, Vec3, Vec3] = [scale(u[0], s1), scale(u[1], s2), scale(u[2], s3)];
    found = fit(own, [inPlane(p, points[0]), inPlane(p, points[1]), inPlane(p, points[2])]);
    const o = found.order;
    cutM = sidesOf([points[o[0]], points[o[1]], points[o[2]]]);
  }
  const corners = placed(setup, own, found);
  const order = found ? found.order : ([0, 1, 2] as [number, number, number]);
  const shadows = corners.map((q) => shadow(q, setup.lamp_m)) as [Vec2 | null, Vec2 | null, Vec2 | null];
  const miss = missOf(shadows, targets(setup.lamp_m), order);
  const behind = corners.some((q) => q[2] <= 0);
  const past = corners.some((q) => q[2] > setup.lamp_m * (1 + WALL_SHARE));
  return {
    meets: [s1 !== null, s2 !== null, s3 !== null],
    cut_m: cutM,
    held_m: TRIANGLES[setup.triangle],
    order,
    flipped: found ? found.flipped : false,
    corners_m: corners,
    distances_m: [length(corners[0]), length(corners[1]), length(corners[2])],
    shadows_m: shadows,
    miss_m: miss,
    covers: miss !== null && miss < COVERS_M && !behind && !past,
    behind_lamp: behind,
    past_wall: past,
    side: sideOf(corners, setup.lamp_m),
  };
}

// ── the poses ────────────────────────────────────────────────────────────────

/** `cos α, cos β, cos γ`: the light to corners 2 and 3, 1 and 3, 1 and 2. */
export function cosines(lampM: number): Vec3 {
  const u = rays(lampM);
  return [dot(u[1], u[2]), dot(u[0], u[2]), dot(u[0], u[1])];
}

type Rest = (phi: number) => number | null;

/** Halves `[lo, hi]` round the change of sign until it cannot be halved; null off the remainder's ground. */
function halve(rest: Rest, lo: number, atLo: number, hi: number): number | null {
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid <= lo || mid >= hi) return mid;
    const r = rest(mid);
    if (r === null) return null;
    if (r === 0) return mid;
    if (r > 0 === atLo > 0) {
      lo = mid;
      atLo = r;
    } else {
      hi = mid;
    }
  }
}

/** The roots on one sign of `s₃`'s square root, `φ` rising. */
function branch(lampM: number, sides: Vec3, sign: number): Vec3[] {
  const [a, b, c] = sides;
  const [cosA, cosB, cosG] = cosines(lampM);
  const sinB = Math.sqrt(1 - cosB * cosB);
  const gamma = Math.acos(cosG);
  const sinG = Math.sin(gamma);
  const point = (phi: number): Vec3 | null => {
    const s1 = (c * Math.sin(phi + gamma)) / sinG;
    const s2 = (c * Math.sin(phi)) / sinG;
    const room = b * b - s1 * s1 * sinB * sinB;
    if (room < 0) return null;
    const s3 = s1 * cosB + sign * Math.sqrt(room);
    return s3 <= 0 ? null : [s1, s2, s3];
  };
  const rest: Rest = (phi) => {
    const p = point(phi);
    return p === null ? null : p[1] * p[1] + p[2] * p[2] - 2 * p[1] * p[2] * cosA - a * a;
  };
  const roots: number[] = [];
  const span = Math.PI - gamma;
  let before: [number, number] | null = null;
  for (let k = 1; k < STEPS; k++) {
    const phi = (span * k) / STEPS;
    const r = rest(phi);
    if (r === null) {
      before = null;
      continue;
    }
    if (r === 0) {
      roots.push(phi);
    } else if (before !== null && before[1] !== 0 && before[1] > 0 !== r > 0) {
      const root = halve(rest, before[0], before[1], phi);
      if (root !== null) roots.push(root);
    }
    before = [phi, r];
  }
  return roots.map(point).filter((q): q is Vec3 => q !== null);
}

/** Every `(s₁, s₂, s₃)` with the sides between the corners on the three lights: `+` first, then `−`. */
export function solve(lampM: number, sides: Vec3): Vec3[] {
  checkLamp(lampM);
  checkSides(sides);
  return [...branch(lampM, sides, 1.0), ...branch(lampM, sides, -1.0)];
}

/** The plane through the corners `s·u`: `χ = −asin n_y`, `ψ = atan2(n_x, n_z)`, `d = n·P₁/n_z`. */
export function poseOf(lampM: number, along: Vec3): Pose {
  const u = rays(lampM);
  const [p1, p2, p3] = [0, 1, 2].map((k) => scale(u[k], along[k]));
  let n = cross(sub(p2, p1), sub(p3, p1));
  n = scale(n, (n[2] > 0 ? 1 : -1) / length(n));
  const tilt = -degrees(Math.asin(Math.max(-1.0, Math.min(1.0, n[1]))));
  return { tilt_deg: tilt, turn_deg: degrees(Math.atan2(n[0], n[2])), distance_m: dot(n, p1) / n[2], along_m: along };
}

/** How far the plane is turned from the wall's: `acos(cos χ·cos ψ)`. */
export function steepnessDeg(pose: Pose): number {
  const c = Math.cos(radians(pose.tilt_deg)) * Math.cos(radians(pose.turn_deg));
  return degrees(Math.acos(Math.max(-1.0, Math.min(1.0, c))));
}

/** The poses that cover: each corner short of the wall, the plane within reach; the flattest first. */
export function poses(lampM: number, name: Name): Pose[] {
  checkName(name);
  const wall = length(targets(lampM)[0]) * (1 + WALL_SHARE);
  const out: Pose[] = [];
  for (const along of solve(lampM, TRIANGLES[name])) {
    if (Math.max(...along) > wall) continue;
    const p = poseOf(lampM, along);
    if (Math.abs(p.tilt_deg) > MOST_TILT_DEG || Math.abs(p.turn_deg) > MOST_TURN_DEG) continue;
    if (p.distance_m < LEAST_DISTANCE_M) continue;
    out.push({ ...p, distance_m: Math.min(p.distance_m, lampM) });
  }
  const key = (p: Pose) => roundHalfEven(steepnessDeg(p) * 1e6);
  return out
    .map((p) => ({ p, k: key(p) }))
    .sort((x, y) => x.k - y.k)
    .map(({ p }) => p);
}

/** θ: the angle between the light to two of the wall's corners. */
export function spreadDeg(lampM: number): number {
  checkLamp(lampM);
  return degrees(Math.acos(cosines(lampM)[2]));
}

/** The map: every shape with its angles whole multiples of the step, and how often the light cuts it. */
export function shapes(lampM: number): Shape[] {
  const known = new Map<string, number>();
  const out: Shape[] = [];
  const step = MAP_STEP_DEG;
  for (let a = step; a < 180; a += step) {
    for (let b = step; b < 180 - a; b += step) {
      const c = 180 - a - b;
      const canon = [a, b, c].sort((x, y) => y - x) as Vec3;
      const name = canon.join(",");
      if (!known.has(name)) {
        const sides: Vec3 = [Math.sin(radians(canon[0])), Math.sin(radians(canon[1])), Math.sin(radians(canon[2]))];
        known.set(name, solve(lampM, sides).length);
      }
      out.push({ angles: [a, b, c], count: known.get(name)! });
    }
  }
  return out;
}
