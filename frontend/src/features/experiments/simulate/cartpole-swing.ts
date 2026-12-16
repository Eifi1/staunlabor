/**
 * The inverted pendulum's swing-ups, in the browser: a line-for-line port of
 * the parts of `backend/staunlabor/domain/experiments/cart_pole_swing.py` the
 * page runs — Åström and Furuta's energy law for one link, the stored paths'
 * acceleration and cart, the states along a path and the time-varying LQR
 * that holds the links to it — held to it by `simulate.test.ts`. The paths
 * themselves are found once by the engine and come with the defaults.
 */

import { G } from "./constants";
import {
  ACCEL_MAX,
  accelerations,
  continuous,
  dare,
  discretised,
  energy,
  gain,
  period,
  rhs,
  weights,
  type Chain,
  type Controller,
} from "./cartpole";
import { added, cos, dot, matmul, pySum, sin, transpose, type Matrix } from "./cartpole-matrix";
import { rk4 } from "./numerics";

/** The engine's energy law's gain, saturation, m/s², centring terms and catch, rad. */
const SWING_GAIN = 10.0;
const SWING_ACCEL = 8.0;
const CENTRE_X = 10.0;
const CENTRE_V = 5.0;
export const CATCH_RAD = 0.35;
/** The engine's `PATH_STEP_S` and `LINEAR_STEP`. */
const PATH_STEP_S = 1e-3;
const LINEAR_STEP = 1e-4;

/** The engine's `SwingPath`. */
export interface SwingPath {
  duration_s: number;
  harmonics: number[];
  coefficients: number[];
}

/** Åström and Furuta's acceleration with the centring term, as the engine's `energy_law`. */
export function energyLaw(chain: Chain, y: readonly number[]): number {
  const [x, theta, v, omega] = y;
  const { weight_kg: m, length_m: l } = chain;
  const short = (SWING_GAIN * (energy(chain, y) - m * G * l)) / (m * l);
  const sign = omega * cos(theta) >= 0 ? 1 : -1;
  const a = Math.max(-SWING_ACCEL, Math.min(SWING_ACCEL, short)) * sign - CENTRE_X * x - CENTRE_V * v;
  return Math.max(-ACCEL_MAX, Math.min(ACCEL_MAX, a));
}

/** The path's acceleration at `t`, m/s², as the engine's `path_accel`. */
export function pathAccel(path: SwingPath, t: number): number {
  if (!(t >= 0 && t <= path.duration_s)) return 0;
  const w = (Math.PI * t) / path.duration_s;
  return pySum(path.harmonics.map((h, i) => path.coefficients[i] * sin(h * w)));
}

/** The cart's place and speed along the path, as the engine's `path_cart`. */
export function pathCart(path: SwingPath, time: number): [number, number] {
  const t = Math.min(Math.max(time, 0), path.duration_s);
  let x = 0;
  let v = 0;
  for (let i = 0; i < path.harmonics.length; i++) {
    const p = path.coefficients[i];
    const w = (path.harmonics[i] * Math.PI) / path.duration_s;
    x += (p * (t - sin(w * t) / w)) / w;
    v += (p * (1 - cos(w * t))) / w;
  }
  return [x, v];
}

/** The links hanging at rest: `(θ, ω)`. */
export const hanging = (chain: Chain) => [
  ...new Array<number>(chain.links).fill(Math.PI),
  ...new Array<number>(chain.links).fill(0),
];

function linksFrom(chain: Chain, path: SwingPath, start: number[], t0: number, t1: number, step: number): number[] {
  const n = chain.links;
  const f = (t: number, y: readonly number[]) => [
    ...y.slice(n),
    ...accelerations(chain, y.slice(0, n), y.slice(n), pathAccel(path, t)),
  ];
  const steps = Math.max(1, Math.round((t1 - t0) / step));
  const h = (t1 - t0) / steps;
  let y = start;
  for (let i = 0; i < steps; i++) y = rk4(f, t0 + i * h, y, h);
  return y;
}

/** The full state along the path every `everyS`, as the engine's `path_states`. */
export function pathStates(chain: Chain, path: SwingPath, everyS: number): number[][] {
  const n = chain.links;
  const samples = Math.round(path.duration_s / everyS);
  let links = hanging(chain);
  const out: number[][] = [];
  for (let k = 0; k <= samples; k++) {
    const [x, v] = pathCart(path, k * everyS);
    out.push([x, ...links.slice(0, n), v, ...links.slice(n)]);
    if (k < samples) {
      const sub = Math.max(1, Math.ceil(everyS / PATH_STEP_S - 1e-9));
      links = linksFrom(chain, path, links, k * everyS, (k + 1) * everyS, everyS / sub);
    }
  }
  return out;
}

function linearised(chain: Chain, z: readonly number[], a: number): [Matrix, number[]] {
  const f = rhs(chain, a);
  const eps = LINEAR_STEP;
  const cols = z.map((_, i) => {
    const up = [...z];
    const down = [...z];
    up[i] += eps;
    down[i] -= eps;
    const fu = f(0, up);
    const fd = f(0, down);
    return fu.map((p, j) => (p - fd[j]) / (2 * eps));
  });
  const fa = rhs(chain, a + eps)(0, z);
  const fb = rhs(chain, a - eps)(0, z);
  return [transpose(cols), fa.map((p, j) => (p - fb[j]) / (2 * eps))];
}

/** The engine's `Tracking`. */
export interface Tracking {
  states: number[][];
  inputs: number[];
  phis: Matrix[];
  gammas: number[][];
  gains: number[][];
}

/** The time-varying LQR along `path`, as the engine's `tracking`. */
export function tracking(chain: Chain, path: SwingPath, ctrl: Controller): Tracking {
  const ts = period(ctrl);
  const states = pathStates(chain, path, ts);
  const inputs = states.map((_, j) => pathAccel(path, (j + 0.5) * ts));
  const [q, r] = weights(chain);
  const [aTop, bTop] = continuous(chain);
  const [phiTop, gammaTop] = discretised(aTop, bTop, ts);
  let p = dare(phiTop, gammaTop, q, r);
  const phis: Matrix[] = [];
  const gammas: number[][] = [];
  states.forEach((z, j) => {
    const [ac, bc] = linearised(chain, z, inputs[j]);
    const [phi, gamma] = discretised(ac, bc, ts);
    phis.push(phi);
    gammas.push(gamma);
  });
  const gains: number[][] = new Array<number[]>(states.length);
  for (let j = states.length - 1; j >= 0; j--) {
    const k = gain(phis[j], gammas[j], p, r);
    const pg = p.map((row) => dot(row, gammas[j]));
    const scale = r + dot(gammas[j], pg);
    const phiPPhi = matmul(matmul(transpose(phis[j]), p), phis[j]);
    p = added(
      phiPPhi,
      q.map((qi, i) => q.map((_, m) => (i === m ? qi : 0) - scale * k[i] * k[m])),
    );
    gains[j] = k;
  }
  return { states, inputs, phis, gammas, gains };
}
