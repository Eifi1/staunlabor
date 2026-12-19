/**
 * Three balls on a string, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/whirl.py` — the pass up the string
 * from the lowest ball's circle, the bounded scan for every steady whirl at a
 * speed, the whirl followed as the motor's speed changes, the critical speeds
 * by halving on the Sturm count, their shapes, Kolodner's chain, the mode a
 * whirl is most like, the whirls over a range of speeds and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the motor and the string follows at once, frame
 * by frame. The pass up the string uses only sums, products, quotients and
 * square roots, as the engine's does, so a halving decides the same way here
 * and a whirl comes out the same to the bit. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";

export const AIR_KG_M3 = 1.2041;
export const DRAG_COEFFICIENT = 0.47;
export const J0_ZEROS = [2.404825557695773, 5.520078110286311, 8.653727912911013] as const;
export const CELLS = 600;
export const HALVINGS = 52;
export const MOST_WHIRLS = 12;
export const WINDOW = 20;
export const FOLLOW_STEP = 0.02;
export const SPEED_HALVINGS = 60;
export const MODES = 3;
export const OUT_SHARE = 0.05;
export const LINK_M = 0.8;
export const BALL_KG = 0.05;
export const BALL_M = 0.15;
export const CRANK_M = 0.02;
export const COUNT = 3;
export const LEAST_LINK_M = 0.01;
export const MOST_LINK_M = 3.0;
export const LEAST_MASS_KG = 0.001;
export const MOST_MASS_KG = 2.0;
export const MOST_DIAMETER_M = 0.5;
export const MOST_CRANK_M = 0.2;
export const MOST_COUNT = 100;
export const MOST_SPEED_RAD_S = 30.0;

/** The engine's `Balls`: each piece of string, a ball's mass and diameter (naught: no air), the crank, the balls. */
export interface Balls {
  link_m: number;
  mass_kg: number;
  diameter_m: number;
  crank_m: number;
  count: number;
}

/** The engine's `Whirl`: the top first, then the balls; along the crank, across it, below the motor. */
export interface Whirl {
  rho_m: number;
  xs: number[];
  ys: number[];
  depths: number[];
}

/** The engine's `WhirlFigures`. */
export interface WhirlFigures {
  rpm: number;
  radii_m: number[];
  largest_m: number;
  out: boolean;
  parts: number;
  tension_n: number;
  power_w: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The page's string: its light balls and its crank, `count` balls on pieces of `link_m`. */
export function pageBalls(count: number = COUNT, link_m: number = LINK_M): Balls {
  return { link_m, mass_kg: BALL_KG, diameter_m: BALL_M, crank_m: CRANK_M, count };
}

/** The engine's `Balls.__post_init__`: the same bounds, the same refusals. */
function checkBalls(b: Balls): void {
  if (!(finite(b.link_m) && b.link_m >= LEAST_LINK_M && b.link_m <= MOST_LINK_M)) {
    throw new Error("each piece of string is 1 cm to 3 m long");
  }
  if (!(finite(b.mass_kg) && b.mass_kg >= LEAST_MASS_KG && b.mass_kg <= MOST_MASS_KG)) {
    throw new Error("a ball weighs 1 g to 2 kg");
  }
  if (!(finite(b.diameter_m) && b.diameter_m >= 0 && b.diameter_m <= MOST_DIAMETER_M)) {
    throw new Error("a ball is naught to 50 cm across");
  }
  if (!(finite(b.crank_m) && b.crank_m >= 0 && b.crank_m <= MOST_CRANK_M)) {
    throw new Error("the crank is naught to 20 cm");
  }
  if (!(Number.isInteger(b.count) && b.count >= 1 && b.count <= MOST_COUNT)) {
    throw new Error(`one to ${MOST_COUNT} balls hang on the string`);
  }
}

function checkSpeed(omega: number): void {
  if (!(finite(omega) && omega >= 0 && omega <= MOST_SPEED_RAD_S))
    throw new Error("the motor turns at naught to 30 rad/s");
}

/** `L = n·ℓ`. */
export function lengthM(b: Balls): number {
  return b.count * b.link_m;
}

/** `k = ½·ρ·c_w·π·d²/4`. */
export function dragKgM(b: Balls): number {
  return (0.5 * AIR_KG_M3 * DRAG_COEFFICIENT * Math.PI * b.diameter_m * b.diameter_m) / 4;
}

/** The engine's `_shoot`: from the lowest ball at `(ρ, 0)` up, the positions (top first) and each piece's drop. */
function shoot(b: Balls, omega: number, rho: number): [number[], number[], number[]] {
  const n = b.count;
  const m = b.mass_kg;
  const k = dragKgM(b);
  const w2 = omega * omega;
  const xs = new Array<number>(n + 1).fill(0);
  const ys = new Array<number>(n + 1).fill(0);
  const hs = new Array<number>(n + 1).fill(0);
  xs[n] = rho;
  let sx = 0;
  let sy = 0;
  for (let i = n; i > 0; i--) {
    const x = xs[i];
    const y = ys[i];
    const r = Math.sqrt(x * x + y * y);
    sx += w2 * (m * x + k * r * y);
    sy += w2 * (m * y - k * r * x);
    const weight = G * m * (n - i + 1);
    const wx = -sx / weight;
    const wy = -sy / weight;
    const h = b.link_m / Math.sqrt(1 + wx * wx + wy * wy);
    xs[i - 1] = x + h * wx;
    ys[i - 1] = y + h * wy;
    hs[i] = h;
  }
  return [xs, ys, hs];
}

function miss(b: Balls, omega: number, rho: number): number {
  const [xs, ys] = shoot(b, omega, rho);
  if (b.crank_m === 0 && b.diameter_m === 0) return xs[0];
  return Math.sqrt(xs[0] * xs[0] + ys[0] * ys[0]) - b.crank_m;
}

const reach = (b: Balls) => b.crank_m + lengthM(b);

function straight(b: Balls): Whirl {
  const n = b.count;
  return {
    rho_m: 0,
    xs: new Array<number>(n + 1).fill(0),
    ys: new Array<number>(n + 1).fill(0),
    depths: Array.from({ length: n + 1 }, (_, i) => i * b.link_m),
  };
}

function whirlAt(b: Balls, omega: number, rho: number): Whirl {
  const [xs, ys, hs] = shoot(b, omega, rho);
  const top = Math.sqrt(xs[0] * xs[0] + ys[0] * ys[0]);
  const c = b.crank_m > 0 ? xs[0] / top : 1;
  const s = b.crank_m > 0 ? ys[0] / top : 0;
  const depths = new Array<number>(hs.length).fill(0);
  for (let i = 1; i < hs.length; i++) depths[i] = depths[i - 1] + hs[i];
  return {
    rho_m: rho,
    xs: xs.map((x, i) => x * c + ys[i] * s),
    ys: ys.map((y, i) => y * c - xs[i] * s),
    depths,
  };
}

function halve(b: Balls, omega: number, low: number, high: number, below: boolean): number {
  let lo = low;
  let hi = high;
  for (let h = 0; h < HALVINGS; h++) {
    const mid = 0.5 * (lo + hi);
    if (miss(b, omega, mid) < 0 === below) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function scan(b: Balls, omega: number, first: number, last: number): number[] {
  const r = reach(b);
  const at: number[] = [];
  for (let j = first; j <= last; j++) at.push(r * (j / CELLS) * (j / CELLS));
  const sign = at.map((rho) => miss(b, omega, rho) < 0);
  const roots: number[] = [];
  for (let j = 0; j < at.length - 1; j++) {
    if (sign[j] !== sign[j + 1] && roots.length < MOST_WHIRLS) roots.push(halve(b, omega, at[j], at[j + 1], sign[j]));
  }
  return roots;
}

/** Every steady whirl at `omega` rad/s; without a crank the straight string first. */
export function whirls(b: Balls, omega: number): Whirl[] {
  checkBalls(b);
  checkSpeed(omega);
  if (b.crank_m > 0) return scan(b, omega, 0, CELLS).map((r) => whirlAt(b, omega, r));
  const found = b.diameter_m === 0 ? scan(b, omega, 1, CELLS) : [];
  return [straight(b), ...found.map((r) => whirlAt(b, omega, r))];
}

function apart(one: Whirl, other: Whirl): number {
  let sum = 0;
  for (let i = 0; i < one.xs.length; i++) {
    const dx = one.xs[i] - other.xs[i];
    const dy = one.ys[i] - other.ys[i];
    sum += dx * dx + dy * dy;
  }
  return sum;
}

function step(b: Balls, whirl: Whirl, omega: number): Whirl {
  if (b.crank_m === 0 && whirl.rho_m === 0) return straight(b);
  const j = Math.min(CELLS - 1, Math.floor(CELLS * Math.sqrt(whirl.rho_m / reach(b))));
  const near = scan(b, omega, Math.max(0, j - WINDOW), Math.min(CELLS, j + WINDOW + 1));
  const found = near.length ? near.map((r) => whirlAt(b, omega, r)) : whirls(b, omega);
  let best = found[0];
  let least = apart(whirl, best);
  for (const other of found.slice(1)) {
    const d = apart(whirl, other);
    if (d < least) {
      best = other;
      least = d;
    }
  }
  return best;
}

/** The whirl at `end` rad/s, the motor turned slowly from `start` where the string was in `whirl`. */
export function follow(b: Balls, whirl: Whirl, start: number, end: number): Whirl {
  checkSpeed(start);
  checkSpeed(end);
  const steps = Math.max(1, Math.ceil(Math.abs(end - start) / FOLLOW_STEP));
  let now = whirl;
  for (let s = 1; s <= steps; s++) now = step(b, now, start + ((end - start) * s) / steps);
  return now;
}

/** The whirl at `omega` after the motor started from rest and sped up slowly. */
export function sweep(b: Balls, omega: number): Whirl {
  return follow(b, whirls(b, 0)[0], 0, omega);
}

/** The lowest (up to three) critical speeds, rad/s: halving on the Sturm count of `K/m`. */
export function criticalSpeeds(b: Balls): number[] {
  checkBalls(b);
  const n = b.count;
  const s = G / b.link_m;
  const diagonal = Array.from({ length: n }, (_, i) => s * (2 * (n - (i + 1)) + 1));
  const beside = Array.from({ length: n - 1 }, (_, i) => s * (n - (i + 1)));
  const below = (x: number) => {
    let count = 0;
    let d = diagonal[0] - x;
    for (let i = 0; i < n; i++) {
      if (i) d = diagonal[i] - x - (beside[i - 1] * beside[i - 1]) / d;
      if (d === 0) d = -1e-300;
      if (d < 0) count += 1;
    }
    return count;
  };
  const speeds: number[] = [];
  for (let k = 1; k <= Math.min(n, MODES); k++) {
    let lo = 0;
    let hi = s * (4 * n - 2);
    for (let h = 0; h < SPEED_HALVINGS; h++) {
      const mid = 0.5 * (lo + hi);
      if (below(mid) >= k) hi = mid;
      else lo = mid;
    }
    speeds.push(Math.sqrt(0.5 * (lo + hi)));
  }
  return speeds;
}

/** Each critical speed's shape, the balls top first, the lowest at 1. */
export function modes(b: Balls): number[][] {
  const n = b.count;
  return criticalSpeeds(b).map((omega) => {
    const q = new Array<number>(n + 1).fill(0);
    q[n] = 1;
    let total = 0;
    for (let i = n; i > 0; i--) {
      total += q[i];
      q[i - 1] = q[i] - (b.link_m * omega * omega * total) / (G * (n - i + 1));
    }
    return q.slice(1);
  });
}

/** Kolodner's uniform chain of the string's length: `ω_k = (σ_k/2)·√(g/L)`, rad/s. */
export function chainSpeeds(b: Balls): number[] {
  checkBalls(b);
  return J0_ZEROS.map((sigma) => (sigma / 2) * Math.sqrt(G / lengthM(b)));
}

/** The mode the whirl is most like, 1 to 3. */
export function parts(b: Balls, whirl: Whirl): number {
  let best = 1;
  let most = -1;
  modes(b).forEach((q, k) => {
    let alongX = 0;
    let alongY = 0;
    let norm = 0;
    q.forEach((qj, j) => {
      alongX += qj * whirl.xs[j + 1];
      alongY += qj * whirl.ys[j + 1];
      norm += qj * qj;
    });
    const share = (alongX * alongX + alongY * alongY) / norm;
    if (share > most) {
      best = k + 1;
      most = share;
    }
  });
  return best;
}

function radii(whirl: Whirl): number[] {
  return whirl.xs.slice(1).map((x, i) => Math.sqrt(x * x + whirl.ys[i + 1] * whirl.ys[i + 1]));
}

/** Every whirl at `samples + 1` speeds from naught to `top`: the speed, the farthest ball's circle, its mode. */
export function branches(b: Balls, top: number, samples: number): [number, number, number][] {
  checkSpeed(top);
  if (!(Number.isInteger(samples) && samples >= 1 && samples <= 1000)) throw new Error("a chart takes 1 to 1000 steps");
  const points: [number, number, number][] = [];
  for (let j = 0; j <= samples; j++) {
    const omega = (top * j) / samples;
    for (const w of whirls(b, omega)) {
      const shown = figures(b, omega, w);
      points.push([omega, shown.largest_m, shown.parts]);
    }
  }
  return points;
}

export function rpmOf(omega: number): number {
  return (omega * 60) / (2 * Math.PI);
}

/** The page's numbers for `whirl` at `omega` rad/s. */
export function figures(b: Balls, omega: number, whirl: Whirl): WhirlFigures {
  checkSpeed(omega);
  const r = radii(whirl);
  const largest = Math.max(...r);
  const k = dragKgM(b);
  return {
    rpm: rpmOf(omega),
    radii_m: r,
    largest_m: largest,
    out: largest >= OUT_SHARE * lengthM(b),
    parts: parts(b, whirl),
    tension_n: (G * b.mass_kg * b.count * b.link_m) / whirl.depths[1],
    power_w: r.reduce((sum, ri) => sum + k * omega * omega * omega * ri * ri * ri, 0),
  };
}
