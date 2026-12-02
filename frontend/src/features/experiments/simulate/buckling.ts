/**
 * The buckling ruler, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/buckling.py` — Euler's critical load,
 * the grid's eigenvalues by counting negative pivots, the elastica past the
 * critical load by elliptic integrals — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the weight, and the ruler must stand straight or
 * bow at once; the grid is asked again with every piece the slider adds.
 * There is no route; a change to the mechanics is made in Python first.
 */

import { G } from "./constants";
import { degrees } from "./python";

export type Ends = "clamped_free" | "pinned_pinned" | "clamped_clamped";
export const ENDS: readonly Ends[] = ["clamped_free", "pinned_pinned", "clamped_clamped"];

export const LENGTH_FACTOR: Record<Ends, number> = { clamped_free: 2.0, pinned_pinned: 1.0, clamped_clamped: 0.5 };
export const QUARTER_WAVES: Record<Ends, number> = { clamped_free: 1, pinned_pinned: 2, clamped_clamped: 4 };

export const FEWEST_PIECES = 4;
export const MOST_PIECES = 200;
export const PIECES = 20;
export const MOST_RATIO = 2.0;
export const SHAPE_STEPS = 24;

const HALVINGS = 64;
const AGM_STEPS = 12;

/** The engine's `Ruler`. */
export interface Ruler {
  length_m: number;
  width_m: number;
  thickness_m: number;
  youngs_gpa: number;
}

export const secondMomentM4 = (r: Ruler) => (r.width_m * r.thickness_m ** 3) / 12;

export const stiffnessNM2 = (r: Ruler) => r.youngs_gpa * 1e9 * secondMomentM4(r);

/** Euler's critical load, π²EI/(KL)². */
export const criticalN = (r: Ruler, ends: Ends) =>
  (Math.PI ** 2 * stiffnessNM2(r)) / (LENGTH_FACTOR[ends] * r.length_m) ** 2;

export const criticalKg = (r: Ruler, ends: Ends) => criticalN(r, ends) / G;

// ── the grid: A·w = P·B·w ────────────────────────────────────────────────────

type Band = number[][];

function add(band: Band, coefficients: Array<[number, number]>, weight: number) {
  const n = band.length;
  const kept = coefficients.filter(([i]) => i >= 0 && i < n);
  for (const [i, ci] of kept)
    for (const [j, cj] of kept) if (j - i >= 0 && j - i <= 2) band[i][j - i] += weight * ci * cj;
}

/** `A` and `B` of a ruler of unit length and stiffness, as bands. */
export function gridMatrices(ends: Ends, pieces: number): [Band, Band] {
  if (pieces < FEWEST_PIECES || pieces > MOST_PIECES)
    throw new Error(`the grid has ${FEWEST_PIECES} to ${MOST_PIECES} pieces`);
  const h = 1 / pieces;
  const freeTop = ends === "clamped_free";
  const clampedFoot = ends !== "pinned_pinned";
  const clampedTop = ends === "clamped_clamped";
  const size = freeTop ? pieces : pieces - 1;
  const a: Band = Array.from({ length: size }, () => [0.0, 0.0, 0.0]);
  const b: Band = Array.from({ length: size }, () => [0.0, 0.0, 0.0]);
  const inv = 1 / (h * h);
  if (clampedFoot) add(a, [[0, 2 * inv]], h / 2);
  for (let j = 1; j < pieces; j++)
    add(
      a,
      [
        [j - 2, inv],
        [j - 1, -2 * inv],
        [j, inv],
      ],
      h,
    );
  if (clampedTop) add(a, [[pieces - 2, 2 * inv]], h / 2);
  for (let j = 0; j < pieces; j++)
    add(
      b,
      [
        [j - 1, -1 / h],
        [j, 1 / h],
      ],
      h,
    );
  return [a, b];
}

/** How many eigenvalues lie below `sigma`: the negative pivots of `A − σB`. */
function below(a: Band, b: Band, sigma: number): number {
  const n = a.length;
  const m = a.map((row, i) => row.map((x, j) => x - sigma * b[i][j]));
  let negative = 0;
  for (let k = 0; k < n; k++) {
    let d = m[k][0];
    if (d < 0) negative += 1;
    else if (d === 0) d = 1e-300;
    if (k + 1 < n) {
      m[k + 1][0] -= (m[k][1] * m[k][1]) / d;
      if (k + 2 < n) m[k + 1][1] -= (m[k][1] * m[k][2]) / d;
    }
    if (k + 2 < n) m[k + 2][0] -= (m[k][2] * m[k][2]) / d;
  }
  return negative;
}

/** The `count` smallest eigenvalues of the grid, in units of EI/L². */
export function gridEigenvalues(ends: Ends, pieces: number, count = 2): number[] {
  const [a, b] = gridMatrices(ends, pieces);
  const out: number[] = [];
  for (let j = 1; j <= count; j++) {
    let lo = 0.0;
    let hi = 1.0;
    while (below(a, b, hi) < j) {
      lo = hi;
      hi = 2 * hi;
    }
    for (let i = 0; i < HALVINGS; i++) {
      const mid = (lo + hi) / 2;
      if (below(a, b, mid) >= j) hi = mid;
      else lo = mid;
    }
    out.push((lo + hi) / 2);
  }
  return out;
}

export function gridLoadsN(r: Ruler, ends: Ends, pieces: number, count = 2): number[] {
  const scale = stiffnessNM2(r) / r.length_m ** 2;
  return gridEigenvalues(ends, pieces, count).map((mu) => mu * scale);
}

// ── the elastica ─────────────────────────────────────────────────────────────

/** K(k) and E(k) by the arithmetic-geometric mean. */
export function complete(k: number): [number, number] {
  let a = 1.0;
  let b = Math.sqrt(1 - k * k);
  let c = k;
  let total = 0.5 * c * c;
  let power = 0.5;
  for (let i = 0; i < AGM_STEPS; i++) {
    [a, b, c] = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    power *= 2;
    total += power * c * c;
  }
  const bigK = Math.PI / (2 * a);
  return [bigK, bigK * (1 - total)];
}

function rf(x: number, y: number, z: number): number {
  let dx: number, dy: number, dz: number, ave: number;
  for (;;) {
    const sx = Math.sqrt(x);
    const sy = Math.sqrt(y);
    const sz = Math.sqrt(z);
    const lam = sx * (sy + sz) + sy * sz;
    [x, y, z] = [0.25 * (x + lam), 0.25 * (y + lam), 0.25 * (z + lam)];
    ave = (x + y + z) / 3;
    [dx, dy, dz] = [(ave - x) / ave, (ave - y) / ave, (ave - z) / ave];
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) <= 0.0025) break;
  }
  const e2 = dx * dy - dz * dz;
  const e3 = dx * dy * dz;
  return (1 + (e2 / 24 - 0.1 - (3 * e3) / 44) * e2 + e3 / 14) / Math.sqrt(ave);
}

function rd(x: number, y: number, z: number): number {
  let total = 0.0;
  let factor = 1.0;
  let dx: number, dy: number, dz: number, ave: number;
  for (;;) {
    const sx = Math.sqrt(x);
    const sy = Math.sqrt(y);
    const sz = Math.sqrt(z);
    const lam = sx * (sy + sz) + sy * sz;
    total += factor / (sz * (z + lam));
    factor *= 0.25;
    [x, y, z] = [0.25 * (x + lam), 0.25 * (y + lam), 0.25 * (z + lam)];
    ave = 0.2 * (x + y + 3 * z);
    [dx, dy, dz] = [(ave - x) / ave, (ave - y) / ave, (ave - z) / ave];
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) <= 0.0015) break;
  }
  const ea = dx * dy;
  const eb = dz * dz;
  const ec = ea - eb;
  const ed = ea - 6 * eb;
  const ee = ed + ec + ec;
  const [c1, c2, c3, c4] = [3 / 14, 1 / 6, 9 / 22, 3 / 26];
  const series = 1 + ed * (-c1 + 0.25 * c3 * ed - 1.5 * c4 * dz * ee) + dz * (c2 * ee + dz * (-c3 * ec + dz * c4 * ea));
  return 3 * total + (factor * series) / (ave * Math.sqrt(ave));
}

/** F(φ, k) and E(φ, k), 0 ≤ φ ≤ π/2, by Carlson's integrals. */
export function incomplete(phi: number, k: number): [number, number] {
  const s = Math.sin(phi);
  if (s === 0) return [0.0, 0.0];
  const c = Math.cos(phi);
  const q = 1 - k * k * s * s;
  const f = s * rf(c * c, q, 1.0);
  return [f, f - ((k * k * s * s * s) / 3) * rd(c * c, q, 1.0)];
}

/** k with (2K(k)/π)² = `ratio`: 0 up to the critical load. */
export function modulusFor(ratio: number): number {
  if (ratio < 0 || ratio > MOST_RATIO)
    throw new Error(`the load lies between nothing and ${MOST_RATIO} times the critical load`);
  if (ratio <= 1) return 0.0;
  const target = (Math.sqrt(ratio) * Math.PI) / 2;
  let lo = 0.0;
  let hi = 0.99;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (complete(mid)[0] < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The engine's `Posture`. */
export interface Posture {
  ratio: number;
  bowed: boolean;
  modulus: number;
  end_angle_deg: number;
  sideways_m: number;
  drop_m: number;
  top_m: [number, number];
  points: Array<[number, number]>;
}

type Wave = [number, number, number, number, boolean];

/** The elastica under `loadN`, bowed to `side` (+1 right, −1 left). */
export function posture(r: Ruler, ends: Ends, loadN: number, side: 1 | -1 = 1): Posture {
  const ratio = loadN / criticalN(r, ends);
  const k = modulusFor(ratio);
  const waves = QUARTER_WAVES[ends];
  const quarter = r.length_m / waves;
  const [bigK, bigE] = complete(k);
  const lam = bigK / quarter;
  const reach = (2 * k) / lam;
  const rise = (2 * bigE - bigK) / lam;
  const wave: Array<[number, number]> = [];
  for (let j = 0; j <= SHAPE_STEPS; j++) {
    const phi = ((Math.PI / 2) * j) / SHAPE_STEPS;
    const [f, e] = incomplete(phi, k);
    wave.push([reach * (1 - Math.cos(phi)), (2 * e - f) / lam]);
  }
  const plan: Wave[] =
    waves === 1
      ? [[0.0, 1.0, 0.0, 1.0, true]]
      : waves === 2
        ? [
            [reach, -1.0, rise, -1.0, false],
            [reach, -1.0, rise, 1.0, true],
          ]
        : [
            [0.0, 1.0, 0.0, 1.0, true],
            [2 * reach, -1.0, 2 * rise, -1.0, false],
            [2 * reach, -1.0, 2 * rise, 1.0, true],
            [0.0, 1.0, 4 * rise, -1.0, false],
          ];
  const points: Array<[number, number]> = [];
  plan.forEach(([x0, sx, y0, sy, up], n) => {
    const steps = up ? wave : [...wave].reverse();
    steps.forEach(([u, v], j) => {
      if (n > 0 && j === 0) return;
      points.push([side * (x0 + sx * u), y0 + sy * v]);
    });
  });
  return {
    ratio,
    bowed: k > 0,
    modulus: k,
    end_angle_deg: degrees(2 * Math.asin(k)),
    sideways_m: waves < 4 ? reach : 2 * reach,
    drop_m: r.length_m - waves * rise,
    top_m: points[points.length - 1],
    points,
  };
}

/** The engine's `BucklingFigures`. */
export interface BucklingFigures {
  second_moment_m4: number;
  stiffness_n_m2: number;
  critical_n: [number, number, number];
  critical_kg: [number, number, number];
}

export function figures(r: Ruler): BucklingFigures {
  const loads = ENDS.map((e) => criticalN(r, e));
  return {
    second_moment_m4: secondMomentM4(r),
    stiffness_n_m2: stiffnessNM2(r),
    critical_n: [loads[0], loads[1], loads[2]],
    critical_kg: [loads[0] / G, loads[1] / G, loads[2] / G],
  };
}
