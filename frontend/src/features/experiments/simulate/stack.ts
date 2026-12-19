/**
 * The floating ring magnets, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ring_magnets.py` — a ring's mass and
 * moment, the force between two rings as the sheets of current round their
 * walls summed on graded Gauss–Legendre panels, the dipole's beside it, the
 * stack's rest by Newton's method on its energy, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader adds a ring, presses the top one, changes the rings'
 * size and strength, and the stack, the gaps and the chart follow at once. No
 * time loop: where the stack comes to rest. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";

const MU0 = 4e-7 * Math.PI;

export type Material = "ferrite" | "neodymium";
export const MATERIALS: readonly Material[] = ["ferrite", "neodymium"];
/** The materials' densities and the remanence each starts at. */
const DENSITY_KG_M3: Record<Material, number> = { ferrite: 5000.0, neodymium: 7500.0 };
export const REMANENCE_T: Record<Material, number> = { ferrite: 0.385, neodymium: 1.305 };

export const LEAST_RINGS = 2;
export const MOST_RINGS = 8;
export const MOST_PUSH_N = 20.0;

/** Twelve-point Gauss–Legendre on [−1, 1], its positive half. */
const NODES = [
  0.12523340851146894, 0.3678314989981802, 0.5873179542866175, 0.7699026741943047, 0.9041172563704748,
  0.9815606342467192,
];
const WEIGHTS = [
  0.24914704581340288, 0.23349253653835478, 0.20316742672306584, 0.16007832854334633, 0.10693932599531818,
  0.047175336386511835,
];
const SHRINK = 0.25;
const DETAIL = 16.0;
const FINEST = 24;
const HALVINGS = 80;
const DOUBLINGS = 60;
const NEWTON_STEPS = 40;
const LINE_HALVINGS = 30;
const SETTLED_M = 1e-13;
const CLOSE_M = 1e-9;
const BALANCED = 1e-12;

/** The engine's `Ring`: across, the hole, the thickness (m), the remanence (T), the material. */
export interface Ring {
  outer_m: number;
  inner_m: number;
  thickness_m: number;
  remanence_t: number;
  material: Material;
}

/** The engine's `Stack`: how many rings, and the hand's push on the top one (N). */
interface Stack {
  rings: number;
  push_n: number;
}

type Law = "exact" | "dipole";

const finite = (x: number) => Number.isFinite(x);

/** The engine's `widest_hole_m`: four fifths of the ring, a wall of 1 mm left. */
export function widestHoleM(outerM: number): number {
  return Math.min(0.8 * outerM, outerM - 0.002);
}

/** The engine's `Ring.__post_init__` and `Stack.__post_init__`: the same bounds, the same refusals. */
function check(ring: Ring, stack: Stack): void {
  if (!(finite(ring.outer_m) && ring.outer_m >= 0.003 && ring.outer_m <= 0.06)) {
    throw new Error("a ring is 3 mm to 6 cm across");
  }
  if (!(finite(ring.inner_m) && ring.inner_m >= 0 && ring.inner_m <= widestHoleM(ring.outer_m))) {
    throw new Error("the hole is naught to four fifths of the ring, a wall of 1 mm left");
  }
  if (!(finite(ring.thickness_m) && ring.thickness_m >= 0.001 && ring.thickness_m <= 0.02)) {
    throw new Error("a ring is 1 to 20 mm thick");
  }
  if (!(finite(ring.remanence_t) && ring.remanence_t >= 0.1 && ring.remanence_t <= 1.5)) {
    throw new Error("the remanence is 0.1 to 1.5 T");
  }
  if (!MATERIALS.includes(ring.material)) throw new Error("a ring is ferrite or neodymium");
  if (!(Number.isInteger(stack.rings) && stack.rings >= LEAST_RINGS && stack.rings <= MOST_RINGS)) {
    throw new Error(`the rod takes ${LEAST_RINGS} to ${MOST_RINGS} whole rings`);
  }
  if (!(finite(stack.push_n) && stack.push_n >= 0 && stack.push_n <= MOST_PUSH_N)) {
    throw new Error(`the hand pushes with naught to ${MOST_PUSH_N} N`);
  }
}

const volumeM3 = (ring: Ring) => ((Math.PI * (ring.outer_m ** 2 - ring.inner_m ** 2)) / 4) * ring.thickness_m;
const massKg = (ring: Ring) => DENSITY_KG_M3[ring.material] * volumeM3(ring);
const weightN = (ring: Ring) => massKg(ring) * G;
const magnetisationAM = (ring: Ring) => ring.remanence_t / MU0;
const momentAM2 = (ring: Ring) => magnetisationAM(ring) * volumeM3(ring);

/** The engine's `_panels`: edges from π down, shrinking fourfold, then naught. */
function panels(scale: number): number[] {
  const edges = [Math.PI];
  while (edges.length < FINEST && edges[edges.length - 1] > scale / DETAIL) {
    edges.push(edges[edges.length - 1] * SHRINK);
  }
  edges.push(0.0);
  return edges;
}

/** The engine's `_walls`: the energy's, the force's and the slope's integrals over the angle. */
function walls(a: number, b: number, gap: number, t: number): [number, number, number] {
  const s0 = gap;
  const s1 = gap + t;
  const s2 = gap + 2 * t;
  const edges = panels(Math.max(gap, Math.abs(a - b)) / Math.max(a, b));
  let energy = 0;
  let force = 0;
  let slope = 0;
  for (let k = 0; k + 1 < edges.length; k++) {
    const mid = (edges[k] + edges[k + 1]) / 2;
    const half = (edges[k] - edges[k + 1]) / 2;
    for (let n = 0; n < NODES.length; n++) {
      for (const phi of [mid - half * NODES[n], mid + half * NODES[n]]) {
        const c = (a - b) ** 2 + 4 * a * b * Math.sin(phi / 2) ** 2;
        const r0 = Math.sqrt(s0 * s0 + c);
        const r1 = Math.sqrt(s1 * s1 + c);
        const r2 = Math.sqrt(s2 * s2 + c);
        const p0 = Math.log(s0 + r0);
        const p1 = Math.log(s1 + r1);
        const p2 = Math.log(s2 + r2);
        const weight = Math.cos(phi) * WEIGHTS[n] * half;
        energy += weight * (s0 * p0 - 2 * s1 * p1 + s2 * p2 - (r0 - 2 * r1 + r2));
        force += weight * (p0 - 2 * p1 + p2);
        slope += weight * (1 / r0 - 2 / r1 + 1 / r2);
      }
    }
  }
  return [energy, force, slope];
}

/** The engine's `_exact`: two rings turned the same way, their energy, the force on the upper and its slope. */
function exact(ring: Ring, gap: number): [number, number, number] {
  const sheets: [number, number][] = [[ring.outer_m / 2, 1.0]];
  if (ring.inner_m > 0) sheets.push([ring.inner_m / 2, -1.0]);
  let energy = 0;
  let force = 0;
  let slope = 0;
  for (let i = 0; i < sheets.length; i++) {
    const [a, ea] = sheets[i];
    for (let j = i; j < sheets.length; j++) {
      const [b, eb] = sheets[j];
      const k = (a === b ? 1.0 : 2.0) * ea * eb * a * b;
      const [e, f, df] = walls(a, b, gap, ring.thickness_m);
      energy += k * e;
      force += k * f;
      slope += k * df;
    }
  }
  const k = MU0 * magnetisationAM(ring) ** 2;
  return [-k * energy, k * force, k * slope];
}

/** The engine's `_dipole`. */
function dipole(ring: Ring, gap: number): [number, number, number] {
  const x = gap + ring.thickness_m;
  const k = (3 * MU0 * momentAM2(ring) ** 2) / (2 * Math.PI);
  return [-k / (3 * x ** 3), -k / x ** 4, (4 * k) / x ** 5];
}

function checkGap(gap: number): void {
  if (!(finite(gap) && gap >= 0)) throw new Error("a gap is naught or more");
}

const pair = (ring: Ring, gap: number, law: Law) => (law === "exact" ? exact(ring, gap) : dipole(ring, gap));

/** `F(g)`: how hard two rings facing like poles, `gap` apart, push apart; with
 *  `law` "dipole" as point dipoles, `3μ₀m²/(2πx⁴)`, `x = g + t`. */
export function repulsionN(ring: Ring, gap: number, law: Law = "exact"): number {
  checkGap(gap);
  return -pair(ring, gap, law)[1];
}

/** The engine's `_nearest`: the gap where two neighbours alone carry `load`. */
function nearest(ring: Ring, load: number, law: Law): number {
  if (-pair(ring, 0.0, law)[1] <= load) return 0.0;
  let lo = 0.0;
  let hi = ring.thickness_m;
  for (let k = 0; k < DOUBLINGS; k++) {
    if (-pair(ring, hi, law)[1] < load) break;
    lo = hi;
    hi = 2 * hi;
  }
  let x = hi;
  for (let k = 0; k < HALVINGS; k++) {
    const [, f, df] = pair(ring, x, law);
    if (-f > load) lo = x;
    else hi = x;
    let next = df > 0 ? x - (load + f) / df : (lo + hi) / 2;
    if (!(lo < next && next < hi)) next = (lo + hi) / 2;
    if (Math.abs(next - x) <= SETTLED_M) return next;
    x = next;
  }
  return x;
}

/** The gap between ring `i` and ring `j` above it. */
function gapBetween(gaps: readonly number[], i: number, j: number, t: number): number {
  let sum = 0;
  for (let k = i; k < j; k++) sum += gaps[k];
  return sum + (j - i - 1) * t;
}

interface State {
  energy: number;
  across: number[];
  slopes: number[][];
}

/** The engine's `_state`: the stack's energy, the forces across every gap and their slopes. */
function state(ring: Ring, gaps: readonly number[], loads: readonly number[], law: Law): State {
  const n = gaps.length + 1;
  const t = ring.thickness_m;
  let energy = 0;
  for (let c = 0; c < gaps.length; c++) energy += loads[c] * gaps[c];
  const across = new Array<number>(n - 1).fill(0);
  const slopes = Array.from({ length: n - 1 }, () => new Array<number>(n - 1).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [w, f, df] = pair(ring, gapBetween(gaps, i, j, t), law);
      const sign = (j - i) % 2 ? -1.0 : 1.0;
      energy += sign * w;
      for (let c = i; c < j; c++) {
        across[c] += sign * f;
        for (let gap = i; gap < j; gap++) slopes[c][gap] += sign * df;
      }
    }
  }
  return { energy, across, slopes };
}

/** `a·x = b` by Gaussian elimination with partial pivoting. */
function solveLinear(a: number[][], b: number[]): number[] {
  const n = b.length;
  const rows = a.map((row, k) => [...row, b[k]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let r = k + 1; r < n; r++) if (Math.abs(rows[r][k]) > Math.abs(rows[p][k])) p = r;
    [rows[k], rows[p]] = [rows[p], rows[k]];
    for (let r = k + 1; r < n; r++) {
      const f = rows[r][k] / rows[k][k];
      for (let c = k; c <= n; c++) rows[r][c] -= f * rows[k][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let k = n - 1; k >= 0; k--) {
    let sum = 0;
    for (let c = k + 1; c < n; c++) sum += rows[k][c] * x[c];
    x[k] = (rows[k][n] - sum) / rows[k][k];
  }
  return x;
}

/** The engine's `_direction`: Newton's step for the gaps free to move. */
function direction(st: State, gaps: readonly number[], loads: readonly number[]): number[] {
  const grad = loads.map((load, c) => load - st.across[c]);
  const free = gaps.flatMap((g, c) => (g > 0 || grad[c] < 0 ? [c] : []));
  const step = new Array<number>(gaps.length).fill(0);
  if (free.length === 0) return step;
  const hess = free.map((c) => free.map((k) => -st.slopes[c][k]));
  let moves = solveLinear(
    hess,
    free.map((c) => -grad[c]),
  );
  let downhill = 0;
  free.forEach((c, i) => (downhill += grad[c] * moves[i]));
  if (downhill >= 0) moves = free.map((c, i) => -grad[c] / Math.abs(hess[i][i]));
  free.forEach((c, i) => (step[c] = moves[i]));
  return step;
}

/** The engine's `_unbalanced`: the largest share of its load a gap's forces miss. */
function unbalanced(st: State, gaps: readonly number[], loads: readonly number[]): number {
  let worst = 0;
  gaps.forEach((g, c) => {
    const miss = loads[c] - st.across[c];
    if (g > 0 || miss < 0) worst = Math.max(worst, Math.abs(miss) / loads[c]);
  });
  return worst;
}

const largestOf = (xs: readonly number[]) => xs.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

/** The engine's `balance`: where the rings come to rest, the gaps from the bottom up. */
function balance(ring: Ring, stack: Stack, law: Law): number[] {
  const n = stack.rings;
  const w = weightN(ring);
  const loads = Array.from({ length: n - 1 }, (_, c) => (n - 1 - c) * w + stack.push_n);
  let gaps = loads.map((load) => nearest(ring, load, law));
  let st = state(ring, gaps, loads, law);
  for (let k = 0; k < NEWTON_STEPS; k++) {
    if (unbalanced(st, gaps, loads) <= BALANCED) break;
    const step = direction(st, gaps, loads);
    if (largestOf(step) <= SETTLED_M) break;
    let lam = 1.0;
    let found: { trial: number[]; tried: State } | null = null;
    for (let h = 0; h < LINE_HALVINGS; h++) {
      const trial = gaps.map((g, c) => Math.max(0.0, g + lam * step[c]));
      const tried = state(ring, trial, loads, law);
      if (
        tried.energy < st.energy ||
        unbalanced(tried, trial, loads) < unbalanced(st, gaps, loads) / 2 ||
        lam * largestOf(step) <= CLOSE_M
      ) {
        found = { trial, tried };
        break;
      }
      lam /= 2;
    }
    if (!found) break;
    const moved = largestOf(found.trial.map((g, c) => g - gaps[c]));
    gaps = found.trial;
    st = found.tried;
    if (moved <= SETTLED_M) break;
  }
  return gaps;
}

/** The engine's `StackFigures`. */
export interface StackFigures {
  gaps_m: number[];
  closed: boolean[];
  heights_m: number[];
  dipole_gaps_m: number[];
  largest: number;
  smallest: number;
  ratio: number | null;
  dipole_ratio: number | null;
  mass_kg: number;
  weight_n: number;
  moment_a_m2: number;
  contact_n: number;
  scale_n: number;
  top_m: number;
}

function ratioOf(gaps: readonly number[]): number | null {
  const least = Math.min(...gaps);
  return least > 0 ? Math.max(...gaps) / least : null;
}

/** The first index of the largest (or, with `-1`, the smallest) gap, as Python's `max`/`min` pick it. */
function pick(gaps: readonly number[], sign: 1 | -1): number {
  let best = 0;
  gaps.forEach((g, c) => {
    if (sign * g > sign * gaps[best]) best = c;
  });
  return best;
}

/** The page's numbers for `stack.rings` rings of `ring`. */
export function figures(ring: Ring, stack: Stack): StackFigures {
  check(ring, stack);
  const gaps = balance(ring, stack, "exact");
  const heights = [0.0];
  for (const g of gaps) heights.push(heights[heights.length - 1] + (ring.thickness_m + g));
  const dipoleGaps = balance(ring, stack, "dipole");
  return {
    gaps_m: gaps,
    closed: gaps.map((g) => g === 0),
    heights_m: heights,
    dipole_gaps_m: dipoleGaps,
    largest: pick(gaps, 1),
    smallest: pick(gaps, -1),
    ratio: ratioOf(gaps),
    dipole_ratio: ratioOf(dipoleGaps),
    mass_kg: massKg(ring),
    weight_n: weightN(ring),
    moment_a_m2: momentAM2(ring),
    contact_n: repulsionN(ring, 0.0),
    scale_n: state(
      ring,
      gaps,
      gaps.map(() => 0),
      "exact",
    ).across[0],
    top_m: heights[heights.length - 1] + ring.thickness_m,
  };
}
