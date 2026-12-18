/**
 * The rattleback, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rattleback.py` — a stone with a
 * paraboloid bottom whose curvatures are skewed against its axes of inertia,
 * rolling without slipping or losses, its upward vertical and its angular
 * velocity in its own axes stepped by classical Runge–Kutta (Kondo &
 * Nakanishi's eqs. 10 and 11); the two rocking modes, the torque coefficients
 * and Garcia & Hubbard's spin — held to it by `simulate.test.ts`.
 *
 * Why here: the twin steps the stone sixty times a second while it spins,
 * rocks and turns back, and the trick runs it a thousand time units in both
 * senses. There is no route; a change to the model is made in Python first.
 * Not ported: Garcia & Hubbard's time for reversal and the turns until then,
 * which the page states only as formulas (`simulate.test.ts` writes them out).
 */
import { G } from "./constants";
import { roundHalfEven } from "./python";

export const ALPHA = 13.04;
export const BETA = 1.522;
export const GAMMA = 12.28;
export const ACROSS = 0.6429;
export const ALONG = 0.036;
export const SKEW_DEG = -1.72;
export const HEIGHT_M = 0.01;
export const STEP = 0.02;
export const WOBBLE = 0.01;
export const TAP = 0.1;
export const START_SPIN = 0.1;
export const MOST_SPIN = 0.2;
export const MOST_TIME = 5000.0;

export type Push = "end" | "side";
export type Vector = [number, number, number];

/** The engine's `Stone`: a, θ, φ, ξ and Bondi's α, β, γ. */
export interface Stone {
  height_m: number;
  across: number;
  along: number;
  skew_deg: number;
  alpha: number;
  beta: number;
  gamma: number;
}

/** The engine's `Stone(...)`, with its checks; the page's stone without arguments. */
export function makeStone(fields: Partial<Stone> = {}): Stone {
  const s: Stone = {
    height_m: HEIGHT_M,
    across: ACROSS,
    along: ALONG,
    skew_deg: SKEW_DEG,
    alpha: ALPHA,
    beta: BETA,
    gamma: GAMMA,
    ...fields,
  };
  if (!(s.height_m >= 0.005 && s.height_m <= 0.5))
    throw new Error("the centre of mass stands 0.5 to 50 cm above the lowest point");
  if (!(s.along >= 0.005 && s.along < s.across && s.across <= 0.95))
    throw new Error("the curvatures are 0.005 ≤ φ < θ ≤ 0.95");
  if (!(s.skew_deg >= -45 && s.skew_deg <= 45)) throw new Error("the skew is −45° to 45°");
  if (!(s.beta > 1 && s.beta < s.alpha && s.alpha <= 100 && s.gamma > 0 && s.gamma <= 100))
    throw new Error("the inertia is 1 < β < α ≤ 100 and 0 < γ ≤ 100");
  const [ix, iy, iz] = [s.alpha - 1, s.beta - 1, s.gamma];
  if (ix > iy + iz || iy > ix + iz || iz > ix + iy)
    throw new Error("no body's moments of inertia break the triangle inequality");
  if ((1 / s.along - 1) / s.alpha <= (1 / s.across - 1) / s.beta)
    throw new Error("the stone pitches faster than it rolls");
  return s;
}

interface Body {
  a: number;
  g: number;
  kx: number;
  ky: number;
  kz: number;
  m11: number;
  m12: number;
  m22: number;
}

function bodyOf(stone: Stone): Body {
  const xi = stone.skew_deg * (Math.PI / 180);
  const [c, s] = [Math.cos(xi), Math.sin(xi)];
  const a2 = stone.height_m * stone.height_m;
  return {
    a: stone.height_m,
    g: G,
    kx: (stone.alpha - 1) * a2,
    ky: (stone.beta - 1) * a2,
    kz: stone.gamma * a2,
    m11: (c * c) / stone.across + (s * s) / stone.along,
    m12: c * s * (1 / stone.across - 1 / stone.along),
    m22: (s * s) / stone.across + (c * c) / stone.along,
  };
}

/** `t̃ = √(a/g)`. */
export function timeUnitS(stone: Stone): number {
  return Math.sqrt(stone.height_m / G);
}

/** `r`: from the centre of mass to the contact point, in the stone's axes. */
export function contactM(stone: Stone, u: readonly number[]): Vector {
  return contact(bodyOf(stone), u[0], u[1], u[2]);
}

function contact(b: Body, ux: number, uy: number, uz: number): Vector {
  const rx = (b.a * (b.m11 * ux + b.m12 * uy)) / uz;
  const ry = (b.a * (b.m12 * ux + b.m22 * uy)) / uz;
  return [rx, ry, b.a - (0.5 * (ux * rx + uy * ry)) / uz];
}

function rates(b: Body, y: readonly number[]): number[] {
  const [ux, uy, uz, wx, wy, wz] = y;
  const [dux, duy, duz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
  const [rx, ry, rz] = contact(b, ux, uy, uz);
  const [px, py] = [(dux * uz - ux * duz) / (uz * uz), (duy * uz - uy * duz) / (uz * uz)];
  const [drx, dry] = [b.a * (b.m11 * px + b.m12 * py), b.a * (b.m12 * px + b.m22 * py)];
  const drz = -(ux * drx + uy * dry) / uz;
  const [lx, ly, lz] = [b.kx * wx, b.ky * wy, b.kz * wz];
  const [cx, cy, cz] = [ry * wz - rz * wy, rz * wx - rx * wz, rx * wy - ry * wx];
  const hx = dry * wz - drz * wy + wy * cz - wz * cy;
  const hy = drz * wx - drx * wz + wz * cx - wx * cz;
  const hz = drx * wy - dry * wx + wx * cy - wy * cx;
  const b1 = wz * ly - wy * lz + ry * hz - rz * hy + b.g * (ry * uz - rz * uy);
  const b2 = wx * lz - wz * lx + rz * hx - rx * hz + b.g * (rz * ux - rx * uz);
  const b3 = wy * lx - wx * ly + rx * hy - ry * hx + b.g * (rx * uy - ry * ux);
  const rr = rx * rx + ry * ry + rz * rz;
  const [a11, a22, a33] = [b.kx + rr - rx * rx, b.ky + rr - ry * ry, b.kz + rr - rz * rz];
  const [a12, a13, a23] = [-rx * ry, -rx * rz, -ry * rz];
  const [c11, c12, c13] = [a22 * a33 - a23 * a23, a13 * a23 - a12 * a33, a12 * a23 - a13 * a22];
  const [c22, c23, c33] = [a11 * a33 - a13 * a13, a12 * a13 - a11 * a23, a11 * a22 - a12 * a12];
  const det = a11 * c11 + a12 * c12 + a13 * c13;
  return [
    dux,
    duy,
    duz,
    (c11 * b1 + c12 * b2 + c13 * b3) / det,
    (c12 * b1 + c22 * b2 + c23 * b3) / det,
    (c13 * b1 + c23 * b2 + c33 * b3) / det,
    ux * wx + uy * wy + uz * wz,
  ];
}

function rk4(b: Body, y: readonly number[], h: number): number[] {
  const k1 = rates(b, y);
  const k2 = rates(
    b,
    y.map((v, i) => v + 0.5 * h * k1[i]),
  );
  const k3 = rates(
    b,
    y.map((v, i) => v + 0.5 * h * k2[i]),
  );
  const k4 = rates(
    b,
    y.map((v, i) => v + h * k3[i]),
  );
  return y.map((v, i) => v + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6);
}

/** The engine's `State`. */
export interface State {
  t_s: number;
  u: Vector;
  w: Vector;
  turned_rad: number;
  push: number;
  back_s: number | null;
  back_rad: number | null;
  peak_deg: number;
}

/** `n = u·ω`: the spin about the vertical, anticlockwise from above. */
export function spinRadS(state: State): number {
  const { u, w } = state;
  return u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
}

/** The stone's axis `z` against the vertical. */
export function tiltDeg(state: State): number {
  return Math.acos(Math.min(1.0, -state.u[2])) * (180 / Math.PI);
}

function stepped(b: Body, state: State, h: number): State {
  const y = rk4(b, [...state.u, ...state.w, state.turned_rad], h);
  let after: State = {
    ...state,
    t_s: state.t_s + h,
    u: [y[0], y[1], y[2]],
    w: [y[3], y[4], y[5]],
    turned_rad: y[6],
  };
  after = { ...after, peak_deg: Math.max(state.peak_deg, tiltDeg(after)) };
  if (state.push === 0 || state.back_s !== null) return after;
  const [before, now] = [spinRadS(state), spinRadS(after)];
  if (now * state.push >= 0) return after;
  const share = before / (before - now);
  return {
    ...after,
    back_s: state.t_s + share * h,
    back_rad: state.turned_rad + share * (after.turned_rad - state.turned_rad),
  };
}

/** The stone `dtS` later, in as many equal steps as keep each within `STEP` time units. */
export function advance(stone: Stone, state: State, dtS: number): State {
  if (!(Number.isFinite(dtS) && dtS >= 0 && dtS <= MOST_TIME * timeUnitS(stone)))
    throw new Error("a stone is advanced forwards, at most 5000 time units at once");
  if (dtS === 0) return state;
  const b = bodyOf(stone);
  const count = Math.ceil(dtS / (STEP * timeUnitS(stone)));
  const h = dtS / count;
  let s = state;
  for (let k = 0; k < count; k++) s = stepped(b, s, h);
  return s;
}

/** The engine's `Modes`. */
export interface Modes {
  pitch_rad_s: number;
  roll_rad_s: number;
  pitch_deg: number;
  roll_deg: number;
}

function hOf(stone: Stone): [number, number, number] {
  const xi = stone.skew_deg * (Math.PI / 180) + Math.PI / 2;
  const [c, s] = [Math.cos(xi), Math.sin(xi)];
  const g11 = (c * c) / stone.across + (s * s) / stone.along;
  const g12 = c * s * (1 / stone.across - 1 / stone.along);
  const g22 = (s * s) / stone.across + (c * c) / stone.along;
  return [(g11 - 1) / stone.alpha, g12 / Math.sqrt(stone.alpha * stone.beta), (g22 - 1) / stone.beta];
}

function halfTurn(deg: number): number {
  if (deg > 90) return deg - 180;
  return deg <= -90 ? deg + 180 : deg;
}

const degrees = (rad: number) => rad * (180 / Math.PI);

export function modes(stone: Stone): Modes {
  const [h11, h12, h22] = hOf(stone);
  const root = Math.sqrt((h11 - h22) ** 2 + 4 * h12 * h12);
  const [lp, lr] = [0.5 * (h11 + h22 + root), 0.5 * (h11 + h22 - root)];
  const scale = stone.height_m / G;
  const p = [(lp - h22) / Math.sqrt(stone.alpha), h12 / Math.sqrt(stone.beta)];
  const r = [h12 / Math.sqrt(stone.alpha), (lr - h11) / Math.sqrt(stone.beta)];
  return {
    pitch_rad_s: Math.sqrt(lp / scale),
    roll_rad_s: Math.sqrt(lr / scale),
    pitch_deg: halfTurn(degrees(Math.atan2(p[1], p[0]))),
    roll_deg: halfTurn(degrees(Math.atan2(r[1], r[0]))),
  };
}

/** `[K_p, K_r]`: eqs. 39 and 40. */
export function coefficients(stone: Stone): [number, number] {
  const m = modes(stone);
  const [p2, r2] = [m.pitch_rad_s ** 2, m.roll_rad_s ** 2];
  const xi = stone.skew_deg * (Math.PI / 180);
  const common = -0.5 * Math.sin(2 * xi) * (1 / stone.beta - 1 / stone.alpha) * (1 / stone.along - 1 / stone.across);
  return [(common * p2) / (p2 - r2), (common * r2) / (p2 - r2)];
}

function rocked(stone: Stone, angleDeg: number, speed: number): Vector {
  const w = speed * Math.sqrt(G / stone.height_m);
  const angle = angleDeg * (Math.PI / 180);
  return [w * Math.cos(angle), w * Math.sin(angle), 0.0];
}

/** The most a spin may be, rad/s. */
export const mostSpinRadS = (stone: Stone) => MOST_SPIN * Math.sqrt(G / stone.height_m);

/** Spun at `spin` rad/s, anticlockwise from above if positive, with the hand's wobble. */
export function spun(stone: Stone, spin: number): State {
  if (!(Number.isFinite(spin) && Math.abs(spin) > 0 && Math.abs(spin) <= mostSpinRadS(stone)))
    throw new Error(`a spin is one way or the other, at most ${MOST_SPIN}·√(g/a)`);
  const m = modes(stone);
  const [kPitch] = coefficients(stone);
  const [wx, wy] = rocked(stone, kPitch * spin > 0 ? m.pitch_deg : m.roll_deg, WOBBLE);
  return {
    t_s: 0.0,
    u: [0.0, 0.0, -1.0],
    w: [wx, wy, -spin],
    turned_rad: 0.0,
    push: Math.sign(spin),
    back_s: null,
    back_rad: null,
    peak_deg: 0.0,
  };
}

/** Tapped at rest on an end (it pitches) or a side (it rolls). */
export function tapped(stone: Stone, where: Push): State {
  if (where !== "end" && where !== "side") throw new Error("a stone is tapped on an end or a side");
  const m = modes(stone);
  const w = rocked(stone, where === "end" ? m.pitch_deg : m.roll_deg, TAP);
  return { t_s: 0.0, u: [0.0, 0.0, -1.0], w, turned_rad: 0.0, push: 0.0, back_s: null, back_rad: null, peak_deg: 0.0 };
}

/** The energy over `M·g·a`, naught at rest. */
export function energy(stone: Stone, state: State): number {
  const b = bodyOf(stone);
  const [ux, uy, uz] = state.u;
  const [wx, wy, wz] = state.w;
  const [rx, ry, rz] = contact(b, ux, uy, uz);
  const [vx, vy, vz] = [ry * wz - rz * wy, rz * wx - rx * wz, rx * wy - ry * wx];
  const moving = 0.5 * (vx * vx + vy * vy + vz * vz) + 0.5 * (b.kx * wx * wx + b.ky * wy * wy + b.kz * wz * wz);
  return (moving + b.g * (-(rx * ux + ry * uy + rz * uz) - b.a)) / (b.g * b.a);
}

function feeding(stone: Stone, spin: number): number {
  const [kPitch, kRoll] = coefficients(stone);
  return kPitch * spin > 0 ? Math.abs(kPitch) : Math.abs(kRoll);
}

function gh(stone: Stone, start: State): [number, number, number] {
  if (start.push === 0) throw new Error("Garcia & Hubbard's spin starts from a spin");
  const nI = spinRadS(start);
  const e = energy(stone, start) * G * stone.height_m;
  return [nI, Math.sqrt((2 * e) / (stone.gamma * stone.height_m ** 2)), feeding(stone, nI)];
}

/** Garcia & Hubbard's spin `tS` after the push (eqs. 55, 57). */
export function ghSpinRadS(stone: Stone, start: State, tS: number): number {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("time is counted from the push on");
  const [nI, n0, k] = gh(stone, start);
  const ni = Math.abs(nI);
  const fall = (n0 + ni) * Math.exp(-n0 * k * tS);
  return (Math.sign(nI) * n0 * (fall - (n0 - ni))) / (fall + (n0 - ni));
}

/** The engine's `Run`. */
export interface Run {
  times_s: number[];
  spins_hz: number[];
  turns: number[];
  tilts_deg: number[];
  last: State;
}

/** `start` stepped for `durationS` at full steps, sampled every whole number of steps nearest `everyS`. */
export function run(stone: Stone, start: State, durationS: number, everyS: number): Run {
  const unit = timeUnitS(stone);
  if (!(Number.isFinite(durationS) && durationS > 0 && durationS <= MOST_TIME * unit))
    throw new Error("a run lasts up to 5000 time units");
  if (!(Number.isFinite(everyS) && STEP * unit <= everyS && everyS <= durationS))
    throw new Error("a run is sampled at most every step, at least once");
  const [b, h] = [bodyOf(stone), STEP * unit];
  const stride = roundHalfEven(everyS / h);
  const steps = roundHalfEven(durationS / h);
  const out: Run = { times_s: [], spins_hz: [], turns: [], tilts_deg: [], last: start };
  let state: State = { ...start, peak_deg: tiltDeg(start) };
  for (let k = 0; k <= steps; k++) {
    if (k % stride === 0) {
      out.times_s.push(state.t_s);
      out.spins_hz.push(spinRadS(state) / (2 * Math.PI));
      out.turns.push(state.turned_rad / (2 * Math.PI));
      out.tilts_deg.push(state.peak_deg);
      state = { ...state, peak_deg: tiltDeg(state) };
    }
    if (k < steps) state = stepped(b, state, h);
  }
  return { ...out, last: state };
}

/** The engine's `RattlebackFigures`. */
export interface RattlebackFigures {
  time_unit_s: number;
  pitch_hz: number;
  roll_hz: number;
  k_pitch: number;
  k_roll: number;
  spin_hz: number;
  turns: number;
  tilt_deg: number;
  energy: number;
  rocking: number;
  back_s: number | null;
  back_turns: number | null;
}

export function figures(stone: Stone, state: State): RattlebackFigures {
  const m = modes(stone);
  const [kPitch, kRoll] = coefficients(stone);
  const [e, n] = [energy(stone, state), spinRadS(state)];
  return {
    time_unit_s: timeUnitS(stone),
    pitch_hz: m.pitch_rad_s / (2 * Math.PI),
    roll_hz: m.roll_rad_s / (2 * Math.PI),
    k_pitch: kPitch,
    k_roll: kRoll,
    spin_hz: n / (2 * Math.PI),
    turns: state.turned_rad / (2 * Math.PI),
    tilt_deg: tiltDeg(state),
    energy: e,
    rocking: e <= 0 ? 0.0 : 1 - (stone.gamma * stone.height_m * n * n) / (2 * G * e),
    back_s: state.back_s,
    back_turns: state.back_rad === null ? null : state.back_rad / (2 * Math.PI),
  };
}
