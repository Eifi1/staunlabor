/**
 * Sticks standing in the air, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tensegrity.py` — the tensegrity
 * prism's side string over the twist, the shape it settles in with the top
 * held or let go (the radius found by halving), the strings' and sticks'
 * forces, the hand's torque, where it comes to rest, the slack range of a
 * loose prism, Guest's stiffness matrix and its eigenvalues by Jacobi's
 * rotations, the sticks' clearance and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the top by hand and ties the strings tighter,
 * and the drawing, the torque and the figures follow at once. No time loop:
 * every shape is the one the strings settle in. Not ported: nothing; the
 * page takes its prism from the defaults. A change to the model is made in
 * Python first.
 */

export const INCH_M = 0.0254;
export const STRUT_M = 7 * INCH_M;
export const END_M = 3 * INCH_M;
export const DOWEL_M = 0.008;
export const LINE_M = 0.0005;
export const NYLON_PA = 2.93e9;
export const LINE_EA_N = NYLON_PA * Math.PI * (LINE_M / 2) ** 2;
export const WOOD_PA = 1.0e10;
export const DOWEL_EA_N = WOOD_PA * Math.PI * (DOWEL_M / 2) ** 2;
export const START_TIGHTEN_M = 0.001;
export const REST_DEG = 150.0;
export const LEAST_DEG = 90.0;
export const MOST_DEG = 170.0;
export const HALVINGS = 100;
export const TAUT = 1e-9;
export const ZERO = 1e-12;
export const SWEEPS = 60;

const ROOT3 = Math.sqrt(3.0);
/** As Python's `math.radians` and `math.degrees`: one product each, the same bits. */
const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);

/** The engine's `Prism`: the sticks' and end strings' lengths, how much shorter the side strings are tied, m. */
export interface Prism {
  strut_m: number;
  end_m: number;
  tighten_m: number;
}

/** The engine's `Shape`: the prism at a twist. */
export interface Shape {
  twist_deg: number;
  radius_m: number;
  height_m: number;
  side_m: number;
  end_m: number;
  side_n: number;
  end_n: number;
  strut_n: number;
  torque_nm: number;
  slack: boolean;
}

/** The engine's `TensegrityFigures`. */
export interface TensegrityFigures {
  now: Shape;
  held: boolean;
  shortest_side_m: number;
  rest_side_m: number;
  rest: Shape;
  q_side: number;
  q_end: number;
  q_strut: number;
  stiffness_nm: number;
  modes: number[];
  twist_mode: number;
  zero_modes: number;
  free_range_deg: [number, number] | null;
  gap_m: number;
}

export type Kind = "strut" | "side" | "end";
export type Corner = [number, number, number];

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Prism.__post_init__`: the same bounds, the same refusals. */
export function checkPrism(p: Prism): void {
  if (!(finite(p.strut_m) && p.strut_m >= 0.1 && p.strut_m <= 0.4)) {
    throw new Error("the sticks are 10 to 40 cm long");
  }
  if (!(finite(p.end_m) && p.end_m >= 0.04 && p.end_m <= 0.15)) {
    throw new Error("the end strings are 4 to 15 cm long");
  }
  if (p.strut_m < 1.4 * p.end_m) throw new Error("the sticks are at least 1.4 times the end strings");
  if (!(finite(p.tighten_m) && p.tighten_m >= -0.01 && p.tighten_m <= 0.005)) {
    throw new Error("the side strings are tied 1 cm longer to 5 mm shorter than they just fit");
  }
}

function twistRad(twistDeg: number): number {
  if (!(finite(twistDeg) && twistDeg >= LEAST_DEG && twistDeg <= MOST_DEG)) {
    throw new Error(`a hand holds the top at ${LEAST_DEG}° to ${MOST_DEG}°`);
  }
  return radians(twistDeg);
}

export function radiusM(p: Prism): number {
  return p.end_m / ROOT3;
}

export function sideM(p: Prism, r: number, twist: number): number {
  return Math.sqrt(p.strut_m ** 2 - 2 * ROOT3 * r * r * Math.sin(twist - Math.PI / 3));
}

export function heightM(p: Prism, r: number, twist: number): number {
  return Math.sqrt(p.strut_m ** 2 - 2 * r * r * (1 - Math.cos(twist)));
}

export function shortestSideM(p: Prism): number {
  const r = radiusM(p);
  return Math.sqrt(p.strut_m ** 2 - 2 * ROOT3 * r * r);
}

export function restSideM(p: Prism): number {
  return shortestSideM(p) - p.tighten_m;
}

export function tensionN(length: number, rest: number): number {
  return length > rest ? (LINE_EA_N * (length - rest)) / rest : 0.0;
}

function radial(p: Prism, r: number, twist: number, rest: number): number {
  const t = sideM(p, r, twist);
  const dtDr = (-2 * ROOT3 * r * Math.sin(twist - Math.PI / 3)) / t;
  return 6 * ROOT3 * tensionN(ROOT3 * r, p.end_m) + 3 * tensionN(t, rest) * dtDr;
}

function settle(p: Prism, twist: number, rest: number): number {
  let lo = radiusM(p);
  let hi = p.strut_m / Math.sqrt(2 * (1 - Math.cos(twist)));
  for (let k = 0; k < HALVINGS; k++) {
    const mid = 0.5 * (lo + hi);
    if (radial(p, mid, twist, rest) > 0) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

export function shape(p: Prism, twistDeg: number): Shape {
  checkPrism(p);
  const theta = twistRad(twistDeg);
  const rest = restSideM(p);
  const r0 = radiusM(p);
  const slack = sideM(p, r0, theta) <= rest;
  const r = slack ? r0 : settle(p, theta, rest);
  const t = sideM(p, r, theta);
  const side = tensionN(t, rest);
  const torque = (-3 * ROOT3 * side * r * r * Math.cos(theta - Math.PI / 3)) / t;
  return {
    twist_deg: twistDeg,
    radius_m: r,
    height_m: heightM(p, r, theta),
    side_m: t,
    end_m: ROOT3 * r,
    side_n: side,
    end_n: tensionN(ROOT3 * r, p.end_m),
    strut_n: (side * p.strut_m) / t,
    torque_nm: torque,
    slack,
  };
}

export function freeRangeDeg(p: Prism): [number, number] | null {
  if (p.tighten_m >= 0) return null;
  const r = radiusM(p);
  const x = (p.strut_m ** 2 - restSideM(p) ** 2) / (2 * ROOT3 * r * r);
  const half = degrees(Math.acos(Math.max(-1.0, Math.min(1.0, x))));
  return [REST_DEG - half, REST_DEG + half];
}

export function letGo(p: Prism, fromDeg: number): number {
  const torque = shape(p, fromDeg).torque_nm;
  if (torque === 0) return fromDeg;
  let lo = fromDeg;
  let hi = torque > 0 ? LEAST_DEG : MOST_DEG;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = 0.5 * (lo + hi);
    const m = shape(p, mid).torque_nm;
    if (m !== 0 && m > 0 === torque > 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

// ── the corners, the members and the stiffness ────────────────────────────

const range3 = [0, 1, 2];
export const MEMBERS: readonly (readonly [number, number, Kind])[] = [
  ...range3.map((i) => [i, 3 + i, "strut"] as const),
  ...range3.map((i) => [i, 3 + ((i + 2) % 3), "side"] as const),
  ...range3.map((i) => [i, (i + 1) % 3, "end"] as const),
  ...range3.map((i) => [3 + i, 3 + ((i + 1) % 3), "end"] as const),
];

export function corners(s: Shape): Corner[] {
  const theta = radians(s.twist_deg);
  const out: Corner[] = [];
  for (const [base, z] of [
    [0.0, 0.0],
    [theta, s.height_m],
  ]) {
    for (let k = 0; k < 3; k++) {
      const a = base + (2 * Math.PI * k) / 3;
      out.push([s.radius_m * Math.cos(a), s.radius_m * Math.sin(a), z]);
    }
  }
  return out;
}

function member(p: Prism, s: Shape, kind: Kind): [number, number] {
  if (kind === "strut") return [-s.strut_n, DOWEL_EA_N / p.strut_m];
  const [length, rest, force] = kind === "side" ? [s.side_m, restSideM(p), s.side_n] : [s.end_m, p.end_m, s.end_n];
  return [force, length >= rest * (1 - TAUT) ? LINE_EA_N / rest : 0.0];
}

export function stiffnessMatrix(p: Prism, s: Shape): number[][] {
  const x = corners(s);
  const k = Array.from({ length: 18 }, () => new Array<number>(18).fill(0.0));
  for (const [i, j, kind] of MEMBERS) {
    const d = range3.map((c) => x[i][c] - x[j][c]);
    const length = Math.sqrt(d.reduce((sum, v) => sum + v * v, 0));
    const n = d.map((v) => v / length);
    const [force, g] = member(p, s, kind);
    const q = force / length;
    for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 3; b++) {
        const v = n[a] * (g - q) * n[b] + (a === b ? q : 0.0);
        k[3 * i + a][3 * i + b] += v;
        k[3 * j + a][3 * j + b] += v;
        k[3 * i + a][3 * j + b] -= v;
        k[3 * j + a][3 * i + b] -= v;
      }
    }
  }
  return k;
}

function rotate(a: number[][], p: number, q: number): void {
  const zeta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
  const t = (zeta >= 0 ? 1.0 : -1.0) / (Math.abs(zeta) + Math.sqrt(zeta * zeta + 1));
  const c = 1 / Math.sqrt(t * t + 1);
  const sn = t * c;
  for (const row of a) {
    const rp = row[p];
    const rq = row[q];
    row[p] = c * rp - sn * rq;
    row[q] = sn * rp + c * rq;
  }
  const ap = a[p];
  const aq = a[q];
  for (let col = 0; col < a.length; col++) {
    const vp = ap[col];
    const vq = aq[col];
    ap[col] = c * vp - sn * vq;
    aq[col] = sn * vp + c * vq;
  }
}

/** Python's `sum` of a generator: added one by one from naught, in the same order. */
function offAndDiagonal(a: number[][]): [number, number] {
  const n = a.length;
  let diagonal = 0;
  for (let i = 0; i < n; i++) diagonal += a[i][i] ** 2;
  let off = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) if (i !== j) off += a[i][j] ** 2;
  }
  return [off, diagonal];
}

export function eigenvalues(matrix: number[][]): number[] {
  const a = matrix.map((row) => row.slice());
  const n = a.length;
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    const [off, diagonal] = offAndDiagonal(a);
    if (off <= 1e-30 * diagonal) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) if (a[p][q] !== 0) rotate(a, p, q);
    }
  }
  return a.map((row, i) => row[i]).sort((u, v) => u - v);
}

export function modes(p: Prism, s: Shape): number[] {
  const values = eigenvalues(stiffnessMatrix(p, s));
  const largest = Math.max(...values.map(Math.abs));
  return values.map((v) => (Math.abs(v) < ZERO * largest ? 0.0 : v));
}

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp01 = (v: number) => Math.min(1.0, Math.max(0.0, v));

export function strutGapM(s: Shape): number {
  const x = corners(s);
  const [p1, q1, p2, q2] = [x[0], x[3], x[1], x[4]];
  const d1 = range3.map((c) => q1[c] - p1[c]);
  const d2 = range3.map((c) => q2[c] - p2[c]);
  const w = range3.map((c) => p1[c] - p2[c]);
  const [a, b, e] = [dot(d1, d1), dot(d1, d2), dot(d2, d2)];
  const [c, f] = [dot(d1, w), dot(d2, w)];
  let u = clamp01((b * f - c * e) / (a * e - b * b));
  const v = clamp01((b * u + f) / e);
  u = clamp01((b * v - c) / a);
  const gap = range3.map((k) => w[k] + u * d1[k] - v * d2[k]);
  return Math.sqrt(dot(gap, gap)) - DOWEL_M;
}

export function twistStiffnessNm(s: Shape): number {
  return (3 * ROOT3 * s.radius_m ** 2 * s.side_n) / s.side_m;
}

export function figures(p: Prism, heldDeg: number | null = null): TensegrityFigures {
  const rest = shape(p, REST_DEG);
  const now = heldDeg === null ? rest : shape(p, heldDeg);
  const values = modes(p, rest);
  return {
    now,
    held: heldDeg !== null,
    shortest_side_m: shortestSideM(p),
    rest_side_m: restSideM(p),
    rest,
    q_side: rest.side_n / rest.side_m,
    q_end: rest.end_n / rest.end_m,
    q_strut: -rest.strut_n / p.strut_m,
    stiffness_nm: twistStiffnessNm(rest),
    modes: values,
    twist_mode: values[6],
    zero_modes: values.filter((v) => v === 0).length,
    free_range_deg: freeRangeDeg(p),
    gap_m: strutGapM(now),
  };
}
