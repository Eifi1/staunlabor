/**
 * The sounding bars, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/xylophone.py` — the bar free at both
 * ends crossed piece by piece with Krylov's functions, its modes where the far
 * end is free too (a scan and halving), the parabolic undercut in slices, the
 * modes' shapes and nodes, what a blow gives each mode and how fast each dies,
 * Newton's steps to the cuts for 1 : 3 : 6 and 1 : 4 : 9, the scale's bars and
 * the ball rolling down the run — held to it by `simulate.test.ts`.
 *
 * Why here: the reader carves the cut, moves the blow, the bar's length and
 * thickness and the slope, and the tones, shapes and strikes follow at once.
 * Closed forms and a root search, no time loop. Not ported: the page's start
 * (the rosewood bar, the blow, the slope, the tune), which the page takes from
 * the defaults; only the cut's width is here, which the trick's chart draws
 * at. A change to the model is made in Python first.
 */

import { G, SOLID_BALL_INERTIA } from "./constants";

export const START_WIDTH = 0.6;
export const MODES = 3;
export const DECREMENT = 0.008;
export const SLICES = 100;
export const DEEPEST = 0.9;
export const NARROWEST = 0.1;
export const SLENDER = 5.0;
export const SPACING_M = 0.06;
export const LEAD_M = 0.06;
export const BARS = 8;
export const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
export const MELODIES: Record<Melody, number[]> = {
  scale: [0, 1, 2, 3, 4, 5, 6, 7],
  jacques: [0, 1, 2, 0, 0, 1, 2, 0],
};
export const TARGETS: Record<Tuning, [number, number]> = { xylophone: [3.0, 6.0], marimba: [4.0, 9.0] };
const SCAN = 0.25;
const NODE_SCAN = 0.01;
const GUESSES: Record<Tuning, [number, number]> = { xylophone: [0.16, 0.55], marimba: [0.53, 0.48] };
const NEWTON_STEP = 1e-6;
const NEWTON_ROUNDS = 30;
const NEWTON_WITHIN = 1e-10;
const SAMPLE = 0.005;
const GAUSS: [number, number][] = [
  [-0.8611363115940526, 0.34785484513745385],
  [-0.33998104358485626, 0.6521451548625461],
  [0.33998104358485626, 0.6521451548625461],
  [0.8611363115940526, 0.34785484513745385],
];

export type Melody = "scale" | "jacques";
export type Tuning = "xylophone" | "marimba";

/** The engine's `Bar`: length, thickness, the cut's depth and width (shares), the wood's modulus and density. */
export interface Bar {
  length_m: number;
  thickness_m: number;
  depth: number;
  width: number;
  youngs_pa: number;
  density_kg_m3: number;
}

/** The engine's `Run`: the slope, the bars' spacing, the first bar's distance from the start. */
export interface Run {
  angle_deg: number;
  spacing_m: number;
  lead_m: number;
}

/** The engine's `XylophoneFigures`. */
export interface XylophoneFigures {
  frequencies_hz: number[];
  ratios: number[];
  nodes: number[];
  shares: number[];
  decay_s: number[];
  octave_length_m: number;
  lengths_m: number[];
  notes_hz: number[];
  arrivals_s: number[];
  speeds_m_s: number[];
}

type State = [number, number, number, number];
type Piece = [number, number, number];

export function cutOk(depth: number, width: number): void {
  if (!(Number.isFinite(depth) && depth >= 0 && depth <= DEEPEST)) {
    throw new Error(`a cut takes naught to ${DEEPEST} of the thickness`);
  }
  if (!(Number.isFinite(width) && width >= NARROWEST && width <= 1)) {
    throw new Error(`a cut spans ${NARROWEST} of the length to all of it`);
  }
}

export function barOk(bar: Bar): void {
  if (!(bar.length_m >= 0.05 && bar.length_m <= 2)) throw new Error("a bar is 5 cm to 2 m long");
  if (!(bar.thickness_m >= 0.001 && bar.thickness_m <= 0.1)) throw new Error("a bar is 1 mm to 10 cm thick");
  if (bar.length_m < SLENDER * bar.thickness_m) {
    throw new Error(`a bar is at least ${SLENDER} times as long as it is thick`);
  }
  cutOk(bar.depth, bar.width);
  if (!(bar.youngs_pa >= 1e8 && bar.youngs_pa <= 1e12)) throw new Error("the modulus is 0.1 to 1000 GPa");
  if (!(bar.density_kg_m3 >= 100 && bar.density_kg_m3 <= 25_000)) {
    throw new Error("the bar weighs 100 to 25,000 kg a cubic metre");
  }
}

export function runOk(run: Run): void {
  if (!(run.angle_deg >= 1 && run.angle_deg <= 30)) throw new Error("the slope is 1° to 30°");
  if (!(run.spacing_m >= 0.03 && run.spacing_m <= 0.2)) throw new Error("the bars lie 3 to 20 cm apart");
  if (!(run.lead_m >= 0.01 && run.lead_m <= 0.5)) throw new Error("the first bar lies 1 to 50 cm below the start");
}

function countOk(n: number): void {
  if (!Number.isInteger(n) || n < 1 || n > MODES + 1) throw new Error(`a mode is counted from 1 to ${MODES + 1}`);
}

function placeOk(xi: number): void {
  if (!(Number.isFinite(xi) && xi >= 0 && xi <= 1))
    throw new Error("a place on the bar lies from one end to the other");
}

/** `h/t` at `ξ`: 1 outside the cut, `1 − depth·(1 − u²)` across it. */
export function thicknessShare(depth: number, width: number, xi: number): number {
  cutOk(depth, width);
  placeOk(xi);
  const u = (2 * xi - 1) / width;
  return Math.abs(u) >= 1 ? 1.0 : 1 - depth * (1 - u * u);
}

/** The means of `h/t` and of its cube over `u0` to `u1`, by four-point Gauss–Legendre. */
function slice(depth: number, u0: number, u1: number): [number, number] {
  const mid = (u0 + u1) / 2;
  const half = (u1 - u0) / 2;
  const h = GAUSS.map(([g]) => 1 - depth * (1 - (mid + g * half) ** 2));
  let mean = 0;
  let cube = 0;
  GAUSS.forEach(([, w], i) => {
    mean += w * h[i];
  });
  GAUSS.forEach(([, w], i) => {
    cube += w * h[i] ** 3;
  });
  return [mean / 2, cube / 2];
}

const key = (depth: number, width: number) => `${depth}|${width}`;
const PIECES = new Map<string, Piece[]>();

/** The bar in pieces of constant section: `[length, E·I, μ]`, shares of the uncut bar's. */
export function pieces(depth: number, width: number): Piece[] {
  const kept = PIECES.get(key(depth, width));
  if (kept) return kept;
  let out: Piece[];
  if (depth === 0) {
    out = [[1.0, 1.0, 1.0]];
  } else {
    const end = (1 - width) / 2;
    const cut: Piece[] = [];
    for (let k = 0; k < SLICES; k++) {
      const [mean, cube] = slice(depth, -1 + (2 * k) / SLICES, -1 + (2 * (k + 1)) / SLICES);
      cut.push([width / SLICES, cube, mean]);
    }
    const ends: Piece[] = end > 0 ? [[end, 1.0, 1.0]] : [];
    out = [...ends, ...cut, ...ends];
  }
  PIECES.set(key(depth, width), out);
  return out;
}

/** `(w, w′, M, V)` carried `share` of the way across `piece` at `λ`: Krylov's functions. */
function cross(y: State, piece: Piece, lam: number, share = 1.0): State {
  const [length, ei, mu] = piece;
  const b = lam * (mu / ei) ** 0.25;
  const z = b * length * share;
  const ch = Math.cosh(z);
  const sh = Math.sinh(z);
  const c = Math.cos(z);
  const s = Math.sin(z);
  const s1 = (ch + c) / 2;
  const s2 = (sh + s) / 2;
  const s3 = (ch - c) / 2;
  const s4 = (sh - s) / 2;
  const [w, t, m, v] = y;
  const k = ei * b * b;
  return [
    w * s1 + (t * s2) / b + (m * s3) / k + (v * s4) / (k * b),
    w * b * s4 + t * s1 + (m * s2) / (ei * b) + (v * s3) / k,
    k * w * s3 + ei * b * t * s4 + m * s1 + (v * s2) / b,
    k * b * w * s2 + k * t * s3 + m * b * s4 + v * s1,
  ];
}

function far(depth: number, width: number, lam: number): [State, State] {
  let a: State = [1.0, 0.0, 0.0, 0.0];
  let b: State = [0.0, 1.0, 0.0, 0.0];
  for (const piece of pieces(depth, width)) {
    a = cross(a, piece, lam);
    b = cross(b, piece, lam);
  }
  return [a, b];
}

/** `M_a·V_b − M_b·V_a` at the far end: naught where the bar has a mode. */
export function determinant(depth: number, width: number, lam: number): number {
  const [a, b] = far(depth, width, lam);
  return a[2] * b[3] - b[2] * a[3];
}

function halved(depth: number, width: number, lo: number, hi: number, atLo: number): number {
  for (;;) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) return mid;
    const value = determinant(depth, width, mid);
    if (value === 0) return mid;
    if (value > 0 === atLo > 0) {
      lo = mid;
      atLo = value;
    } else {
      hi = mid;
    }
  }
}

const ROOTS = new Map<string, number[]>();

/** `λ_n = β_n·L`, the four lowest modes: a scan in quarters and halving; kept once found. */
export function roots(depth: number, width: number): number[] {
  cutOk(depth, width);
  const kept = ROOTS.get(key(depth, width));
  if (kept) return kept;
  const found: number[] = [];
  let x = SCAN;
  let before = determinant(depth, width, SCAN);
  while (found.length < MODES + 1) {
    const after = determinant(depth, width, x + SCAN);
    if (after > 0 !== before > 0) found.push(halved(depth, width, x, x + SCAN, before));
    x += SCAN;
    before = after;
  }
  ROOTS.set(key(depth, width), found);
  return found;
}

/** `f_n/f_1 = (λ_n/λ_1)²`. */
export function ratio(depth: number, width: number, n: number): number {
  countOk(n);
  const found = roots(depth, width);
  return (found[n - 1] / found[0]) ** 2;
}

/** `√(E·I/μ) = t·√(E/(12ρ))`. */
export function stiffnessM2S(bar: Bar): number {
  return bar.thickness_m * Math.sqrt(bar.youngs_pa / (12 * bar.density_kg_m3));
}

/** `f_n = λ_n²/(2π·L²)·√(E·I/μ)`. */
export function frequencyHz(bar: Bar, n: number): number {
  barOk(bar);
  countOk(n);
  return (roots(bar.depth, bar.width)[n - 1] ** 2 / (2 * Math.PI * bar.length_m ** 2)) * stiffnessM2S(bar);
}

const MODE_KEPT = new Map<string, [State[], number]>();

/** The mode's state where each piece starts, and the factor for a mass-weighted mean square of 1. */
function mode(depth: number, width: number, n: number): [State[], number] {
  const id = `${key(depth, width)}|${n}`;
  const kept = MODE_KEPT.get(id);
  if (kept) return kept;
  const lam = roots(depth, width)[n - 1];
  const [a, b] = far(depth, width, lam);
  const row = Math.abs(a[2]) + Math.abs(b[2]) >= Math.abs(a[3]) + Math.abs(b[3]) ? [a[2], b[2]] : [a[3], b[3]];
  let y: State = [row[1], -row[0], 0.0, 0.0];
  const starts: State[] = [];
  let total = 0.0;
  for (const piece of pieces(depth, width)) {
    starts.push(y);
    const steps = 2 * Math.max(1, Math.ceil(piece[0] / (2 * SAMPLE)));
    const values = [y[0] ** 2];
    for (let j = 1; j <= steps; j++) values.push(cross(y, piece, lam, j / steps)[0] ** 2);
    let inner = 0;
    for (let j = 1; j < values.length - 1; j++) inner += (j % 2 ? 4 : 2) * values[j];
    total += ((piece[2] * piece[0]) / (3 * steps)) * (values[0] + inner + values[values.length - 1]);
    y = cross(y, piece, lam);
  }
  const out: [State[], number] = [starts, Math.sign(starts[0][0]) / Math.sqrt(total)];
  MODE_KEPT.set(id, out);
  return out;
}

function nearHalf(depth: number, width: number, n: number, xi: number): number {
  const [starts, scale] = mode(depth, width, n);
  const lam = roots(depth, width)[n - 1];
  const all = pieces(depth, width);
  let at = 0.0;
  let k = 0;
  while (k < all.length - 1 && xi > at + all[k][0]) {
    at += all[k][0];
    k += 1;
  }
  return scale * cross(starts[k], all[k], lam, Math.min(1.0, (xi - at) / all[k][0]))[0];
}

/** `φ_n(ξ)`: mass-weighted mean square 1, positive at `ξ = 0`; the far half the near one mirrored. */
export function shape(depth: number, width: number, n: number, xi: number): number {
  cutOk(depth, width);
  countOk(n);
  placeOk(xi);
  if (xi > 0.5) {
    const near = nearHalf(depth, width, n, 1 - xi);
    return n % 2 ? near : -near;
  }
  if (xi === 0.5 && n % 2 === 0) return 0.0;
  return nearHalf(depth, width, n, xi);
}

/** Where the `n`-th mode stands still, shares from one end: `n + 1` of them. */
export function nodes(depth: number, width: number, n: number): number[] {
  const found: number[] = [];
  let before = shape(depth, width, n, 0.0);
  let k = 0;
  while (found.length < n + 1) {
    const after = shape(depth, width, n, Math.min(1.0, (k + 1) * NODE_SCAN));
    if (after > 0 !== before > 0) {
      let lo = k * NODE_SCAN;
      let hi = Math.min(1.0, (k + 1) * NODE_SCAN);
      let atLo = before;
      let mid = 0.5 * (lo + hi);
      while (mid > lo && mid < hi) {
        const value = shape(depth, width, n, mid);
        if (value > 0 === atLo > 0) {
          lo = mid;
          atLo = value;
        } else {
          hi = mid;
        }
        mid = 0.5 * (lo + hi);
      }
      found.push(mid);
    }
    k += 1;
    before = after;
  }
  return found;
}

/** Each kept mode's swing after an instant blow at `at`, `|φ_n(ξ₀)|`, over the largest. */
export function shares(bar: Bar, at: number): number[] {
  barOk(bar);
  const given = [1, 2, 3].map((n) => Math.abs(shape(bar.depth, bar.width, n, at)));
  const most = Math.max(...given);
  return given.map((g) => (most > 0 ? g / most : 0.0));
}

/** `τ_n = 1/(δ·f_n)`. */
export function decayS(bar: Bar, n: number): number {
  return 1 / (DECREMENT * frequencyHz(bar, n));
}

/** Each kept mode's swing `tS` after the blow, over the largest right after it. */
export function swings(bar: Bar, at: number, tS: number): number[] {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("time is counted from the blow on");
  return shares(bar, at).map((s, i) => s * Math.exp(-tS / decayS(bar, i + 1)));
}

/** `L/√2`. */
export function octaveLengthM(bar: Bar): number {
  return bar.length_m / Math.sqrt(2);
}

function step(degree: number): number {
  if (!Number.isInteger(degree) || degree < 0 || degree >= SCALE.length) {
    throw new Error(`a note is a step of the scale, 0 to ${SCALE.length - 1}`);
  }
  return SCALE[degree];
}

/** `f_1·2^(s/12)`. */
export function noteHz(bar: Bar, degree: number): number {
  return frequencyHz(bar, 1) * 2 ** (step(degree) / 12);
}

/** `L·2^(−s/24)`. */
export function noteLengthM(bar: Bar, degree: number): number {
  return bar.length_m * 2 ** (-step(degree) / 24);
}

/** `a = g·sin α/(1 + 2/5)`. */
export function accelerationMS2(run: Run): number {
  runOk(run);
  return (G * Math.sin((run.angle_deg * Math.PI) / 180)) / (1 + SOLID_BALL_INERTIA);
}

function barOnRun(k: number): void {
  if (!Number.isInteger(k) || k < 0 || k >= BARS) throw new Error(`the bars on the slope are counted 0 to ${BARS - 1}`);
}

/** How far the ball rolls from its start to the `k`-th bar's middle line. */
export function distanceM(run: Run, k: number): number {
  barOnRun(k);
  return run.lead_m + k * run.spacing_m;
}

/** `t_k = √(2·s_k/a)`. */
export function arrivalS(run: Run, k: number): number {
  return Math.sqrt((2 * distanceM(run, k)) / accelerationMS2(run));
}

/** `v = √(2·g·h/(1 + 2/5))`. */
export function speedMS(run: Run, k: number): number {
  const drop = distanceM(run, k) * Math.sin((run.angle_deg * Math.PI) / 180);
  return Math.sqrt((2 * G * drop) / (1 + SOLID_BALL_INERTIA));
}

/** `a·t²/2`. */
export function rolledM(run: Run, tS: number): number {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("time is counted from the start on");
  return (accelerationMS2(run) * tS * tS) / 2;
}

const TUNED = new Map<Tuning, [number, number]>();

/** The cut `[depth, width]` whose second and third modes stand at `TARGETS`' ratios: Newton's steps. */
export function tuned(kind: Tuning): [number, number] {
  if (!(kind in TARGETS)) throw new Error(`the tunings are ${Object.keys(TARGETS).join(", ")}`);
  const kept = TUNED.get(kind);
  if (kept) return kept;
  const goal = TARGETS[kind];
  const miss = (d: number, w: number): [number, number] => [ratio(d, w, 2) - goal[0], ratio(d, w, 3) - goal[1]];
  let [d, w] = GUESSES[kind];
  for (let round = 0; round < NEWTON_ROUNDS; round++) {
    const r = miss(d, w);
    if (Math.max(Math.abs(r[0]), Math.abs(r[1])) < NEWTON_WITHIN) {
      TUNED.set(kind, [d, w]);
      return [d, w];
    }
    const rd = miss(d + NEWTON_STEP, w);
    const rw = miss(d, w + NEWTON_STEP);
    const a = (rd[0] - r[0]) / NEWTON_STEP;
    const b = (rw[0] - r[0]) / NEWTON_STEP;
    const c = (rd[1] - r[1]) / NEWTON_STEP;
    const e = (rw[1] - r[1]) / NEWTON_STEP;
    const det = a * e - b * c;
    const stepD = (e * r[0] - b * r[1]) / det;
    const stepW = (a * r[1] - c * r[0]) / det;
    d = Math.min(DEEPEST, Math.max(0.0, d - stepD));
    w = Math.min(1.0, Math.max(NARROWEST, w - stepW));
  }
  throw new Error(`no cut found for ${kind}`);
}

/** The page's numbers for `bar` struck at `at` and the `run` it lies on. */
export function figures(bar: Bar, at: number, run: Run): XylophoneFigures {
  const modes = [1, 2, 3];
  const places = Array.from({ length: BARS }, (_, k) => k);
  const notes = Array.from({ length: SCALE.length }, (_, k) => k);
  return {
    frequencies_hz: modes.map((n) => frequencyHz(bar, n)),
    ratios: modes.map((n) => ratio(bar.depth, bar.width, n)),
    nodes: nodes(bar.depth, bar.width, 1),
    shares: shares(bar, at),
    decay_s: modes.map((n) => decayS(bar, n)),
    octave_length_m: octaveLengthM(bar),
    lengths_m: notes.map((k) => noteLengthM(bar, k)),
    notes_hz: notes.map((k) => noteHz(bar, k)),
    arrivals_s: places.map((k) => arrivalS(run, k)),
    speeds_m_s: places.map((k) => speedMS(run, k)),
  };
}
