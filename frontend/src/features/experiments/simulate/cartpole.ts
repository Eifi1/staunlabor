/**
 * The inverted pendulum on a cart, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cart_pole.py` (the links' Lagrange
 * equations under the cart's acceleration, their energy, a push and the rail's
 * end) and `cart_pole_control.py` (the zero-order hold, the discrete Riccati
 * equation by doubling, the gain planned for the latency, the closed loop's
 * largest eigenvalue), held to them by `simulate.test.ts`.
 *
 * The page steps the twin frame by frame and designs the controller for every
 * sample rate and latency the sliders give, so there is no route. A change to
 * the physics is made in Python first.
 */

import { G } from "./constants";
import {
  added,
  cos,
  dot,
  expm,
  identity,
  inverse,
  matmul,
  matvec,
  norm1,
  pySum,
  sin,
  solve,
  spectralRadius,
  transpose,
  zeros,
  type Matrix,
} from "./cartpole-matrix";
import { type Rhs } from "./numerics";
import { roundHalfEven } from "./python";

/** The engine's `Chain`: equal links with a weight at each end. */
export interface Chain {
  links: number;
  length_m: number;
  weight_kg: number;
}

/** The engine's drive: its acceleration, m/s², its speed, m/s, half the rail, m. */
export const ACCEL_MAX = 20.0;
export const SPEED_MAX = 2.0;
export const RAIL_M = 0.5;
/** The engine's Bryson bounds on an angle, rad, and a turning rate, rad/s. */
const ANGLE_RAD = 0.2;
const TURN_RAD_S = 2.0;
/** The engine's sample rates, Hz, and latencies, s (the page's start comes with the defaults). */
export const RATE_MIN_HZ = 2.0;
export const RATE_MAX_HZ = 200.0;
export const LATENCY_MAX_S = 0.2;
/** The engine's `DOUBLINGS`. */
const DOUBLINGS = 60;

/** The engine's `Controller`. */
export interface Controller {
  rate_hz: number;
  latency_s: number;
}

export const size = (chain: Chain) => 2 * (chain.links + 1);
export const period = (ctrl: Controller) => 1 / ctrl.rate_hz;
/** The latency in whole samples, Python's `round`. */
export const delay = (ctrl: Controller) => roundHalfEven(ctrl.latency_s * ctrl.rate_hz);
/** `μₖ`: the mass at and above link `k`, kg. */
const above = (chain: Chain, k: number) => (chain.links - k) * chain.weight_kg;

function massMatrix(chain: Chain, theta: readonly number[]): Matrix {
  const { links: n, length_m: l } = chain;
  return Array.from({ length: n }, (_, k) =>
    Array.from({ length: n }, (_, j) => above(chain, Math.max(k, j)) * l * l * cos(theta[k] - theta[j])),
  );
}

/** The links' angular accelerations, as the engine's `accelerations`. */
export function accelerations(
  chain: Chain,
  theta: readonly number[],
  omega: readonly number[],
  a: number,
  force: readonly [number, number] = [0, 0],
): number[] {
  const { links: n, length_m: l } = chain;
  const [fx, fy] = force;
  const rhs: number[] = [];
  for (let k = 0; k < n; k++) {
    const spin = pySum(omega.map((w, j) => above(chain, Math.max(k, j)) * l * l * sin(theta[k] - theta[j]) * w ** 2));
    const pushedBy = l * (fx * cos(theta[k]) - fy * sin(theta[k]));
    rhs.push(above(chain, k) * l * (G * sin(theta[k]) - a * cos(theta[k])) - spin + pushedBy);
  }
  return solve(massMatrix(chain, theta), rhs);
}

/** `y'` for `y = (x, θ…, v, ω…)`, as the engine's `rhs`. */
export function rhs(chain: Chain, a: number, force: readonly [number, number] = [0, 0]): Rhs {
  const n = chain.links;
  return (_t, y) => [...y.slice(n + 1), a, ...accelerations(chain, y.slice(1, n + 1), y.slice(n + 2), a, force)];
}

/** The links' energy seen from the cart, J, as the engine's `energy`. */
export function energy(chain: Chain, y: readonly number[]): number {
  const n = chain.links;
  const theta = y.slice(1, n + 1);
  const omega = y.slice(n + 2);
  const m = massMatrix(chain, theta);
  const kinetic = pySum(m.flatMap((row, k) => row.map((x, j) => x * omega[k] * omega[j])));
  const height = pySum(theta.map((t, k) => G * above(chain, k) * chain.length_m * cos(t)));
  return kinetic / 2 + height;
}

/** Where the top weight is, m: along the rail and above the cart. */
export function topWeight(chain: Chain, y: readonly number[]): [number, number] {
  const theta = y.slice(1, chain.links + 1);
  return [y[0] + pySum(theta.map((t) => chain.length_m * sin(t))), pySum(theta.map((t) => chain.length_m * cos(t)))];
}

function kicked(chain: Chain, y: readonly number[], kick: number[], cartSpeed: number): number[] {
  const n = chain.links;
  const change = solve(massMatrix(chain, y.slice(1, n + 1)), kick);
  return [...y.slice(0, n + 1), cartSpeed, ...change.map((c, k) => y[n + 2 + k] + c)];
}

/** A push along the rail on the top weight, N·s, as the engine's `pushed`. */
export function pushed(chain: Chain, y: readonly number[], impulseNs: number): number[] {
  const n = chain.links;
  return kicked(
    chain,
    y,
    y.slice(1, n + 1).map((t) => impulseNs * chain.length_m * cos(t)),
    y[n + 1],
  );
}

/** The cart stopped dead at the rail's end, as the engine's `stopped`. */
export function stopped(chain: Chain, y: readonly number[]): number[] {
  const n = chain.links;
  const v = y[n + 1];
  const kick = Array.from({ length: n }, (_, k) => above(chain, k) * chain.length_m * cos(y[1 + k]) * v);
  const x = Math.max(-RAIL_M, Math.min(RAIL_M, y[0]));
  return [x, ...kicked(chain, y, kick, 0).slice(1)];
}

/** `M₀`, the diagonal of `G₀` and `b₀`, as the engine's `upright_matrices`. */
export function uprightMatrices(chain: Chain): [Matrix, number[], number[]] {
  const { links: n, length_m: l } = chain;
  const m0 = Array.from({ length: n }, (_, k) =>
    Array.from({ length: n }, (_, j) => above(chain, Math.max(k, j)) * l * l),
  );
  const g0 = Array.from({ length: n }, (_, k) => G * above(chain, k) * l);
  const b0 = Array.from({ length: n }, (_, k) => above(chain, k) * l);
  return [m0, g0, b0];
}

/** An angle in `(−π, π]`, as the engine's `wrapped`. */
export const wrapped = (angle: number) => angle - 2 * Math.PI * Math.floor((angle + Math.PI) / (2 * Math.PI));

/** Whether a link has fallen past the horizontal. */
export const fallen = (chain: Chain, y: readonly number[]) => y.slice(1, chain.links + 1).some((t) => cos(t) < 0);

// ── the controller (cart_pole_control.py) ───────────────────────────────────

/** `A` and `B` at the top, as the engine's `continuous`. */
export function continuous(chain: Chain): [Matrix, number[]] {
  const n = chain.links;
  const [m0, g0, b0] = uprightMatrices(chain);
  const m0Inv = inverse(m0);
  const s = size(chain);
  const a = zeros(s, s);
  for (let i = 0; i <= n; i++) a[i][n + 1 + i] = 1;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) a[n + 2 + k][1 + j] = m0Inv[k][j] * g0[j];
  const b = new Array<number>(s).fill(0);
  b[n + 1] = 1;
  for (let k = 0; k < n; k++) {
    b[n + 2 + k] = -dot(m0Inv[k], b0);
  }
  return [a, b];
}

/** `Φ` and `Γ` of the zero-order hold, as the engine's `discretised`. */
export function discretised(a: Matrix, b: readonly number[], periodS: number): [Matrix, number[]] {
  const s = a.length;
  const big = a.map((row, i) => [...row.map((x) => x * periodS), b[i] * periodS]);
  big.push(new Array<number>(s + 1).fill(0));
  const e = expm(big);
  return [e.slice(0, s).map((row) => row.slice(0, s)), e.slice(0, s).map((row) => row[s])];
}

/** Bryson's `Q` (its diagonal) and `R`, as the engine's `weights`. */
export function weights(chain: Chain): [number[], number] {
  const n = chain.links;
  const q = [
    1 / RAIL_M ** 2,
    ...new Array<number>(n).fill(1 / ANGLE_RAD ** 2),
    1 / SPEED_MAX ** 2,
    ...new Array<number>(n).fill(1 / TURN_RAD_S ** 2),
  ];
  return [q, 1 / ACCEL_MAX ** 2];
}

/** `P` of the discrete algebraic Riccati equation by doubling, as the engine's `dare`. */
export function dare(phi: Matrix, gamma: readonly number[], q: readonly number[], r: number): Matrix {
  const n = phi.length;
  let ak = phi.map((row) => [...row]);
  let gk = gamma.map((gi) => gamma.map((gj) => (gi * gj) / r));
  let hk = q.map((qi, i) => q.map((_, j) => (i === j ? qi : 0)));
  for (let i = 0; i < DOUBLINGS; i++) {
    const wInv = inverse(added(identity(n), matmul(gk, hk)));
    const aW = matmul(ak, wInv);
    const at = transpose(ak);
    const nextH = added(hk, matmul(matmul(at, hk), matmul(wInv, ak)));
    gk = added(gk, matmul(matmul(aW, gk), at));
    ak = matmul(aW, ak);
    const change = norm1(added(nextH, hk, -1));
    hk = nextH;
    if (change <= 1e-13 * norm1(hk)) break;
  }
  return hk.map((row, i) => row.map((x, j) => (x + hk[j][i]) / 2));
}

/** `K = (R + ΓᵀPΓ)⁻¹·ΓᵀPΦ`, as the engine's `gain`. */
export function gain(phi: Matrix, gamma: readonly number[], p: Matrix, r: number): number[] {
  const pGamma = matvec(p, gamma);
  const scale = r + dot(gamma, pGamma);
  return matvec(transpose(phi), pGamma).map((x) => x / scale);
}

/** The engine's `Design`. */
export interface Design {
  phi: Matrix;
  gamma: number[];
  gain: number[];
  planned: number[];
  delay: number;
}

/** `K` applied to the state `d` samples on, as the engine's `planned_gain`. */
export function plannedGain(phi: Matrix, gamma: readonly number[], k: number[], d: number): number[] {
  const rows = [k];
  const phiT = transpose(phi);
  for (let i = 0; i < d; i++) rows.push(matvec(phiT, rows[rows.length - 1]));
  const onInputs = Array.from({ length: d }, (_, i) => dot(rows[d - 1 - i], gamma));
  return [...rows[d], ...onInputs];
}

export function design(chain: Chain, ctrl: Controller): Design {
  const [a, b] = continuous(chain);
  const [phi, gamma] = discretised(a, b, period(ctrl));
  const [q, r] = weights(chain);
  const k = gain(phi, gamma, dare(phi, gamma, q, r), r);
  const d = delay(ctrl);
  return { phi, gamma, gain: k, planned: plannedGain(phi, gamma, k, d), delay: d };
}

/** The state with the inputs in flight, as the engine's `augmented`. */
export function augmented(phi: Matrix, gamma: readonly number[], d: number): [Matrix, number[]] {
  const s = phi.length;
  if (d === 0) return [phi.map((row) => [...row]), [...gamma]];
  const f = zeros(s + d, s + d);
  for (let i = 0; i < s; i++) {
    for (let j = 0; j < s; j++) f[i][j] = phi[i][j];
    f[i][s] = gamma[i];
  }
  for (let i = 0; i < d - 1; i++) f[s + i][s + i + 1] = 1;
  const g = new Array<number>(s + d).fill(0);
  g[s + d - 1] = 1;
  return [f, g];
}

/** The size of the closed loop's largest eigenvalue, as the engine's `largest_eigenvalue`. */
export function largestEigenvalue(dz: Design): number {
  const [f, g] = augmented(dz.phi, dz.gamma, dz.delay);
  return spectralRadius(f.map((row, i) => row.map((x, j) => x - g[i] * dz.planned[j])));
}

/** `u = −K_planned·ξ`, cut to the drive, as the engine's `command`. */
export function command(dz: Design, z: readonly number[], inFlight: readonly number[]): number {
  const xi = [...z, ...inFlight];
  const u = -dot(dz.planned, xi);
  return Math.max(-ACCEL_MAX, Math.min(ACCEL_MAX, u));
}
