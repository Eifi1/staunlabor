/**
 * The ball on a fingertip in the browser: the engine's `ball_on_finger.py`, line for line, held to it by
 * `simulate/cases/fingerball.json` (`simulate.test.ts`). A ball rolls on a round tip held still; its spin wears away
 * where it rubs, and it slips off once the tip would have to push too hard sideways. The equations, the sources and
 * what is left out stand in the engine's docstring. A change to the model is made in both.
 */

import { G, HOLLOW_BALL_INERTIA, SOLID_BALL_INERTIA } from "./constants";

export type Build = "shell" | "solid";

/** What the ball is: its moment of inertia as a share of m·r². */
export const BUILDS: Record<Build, number> = { shell: HOLLOW_BALL_INERTIA, solid: SOLID_BALL_INERTIA };
/** Finger on rubber. */
export const FRICTION = 0.9;
/** The step, and the time between the samples a run returns. */
export const STEP_S = 0.002;
export const SAMPLE_S = 0.01;
/** The longest run. */
export const MOST_S = 60;
/** Below this spin, rad/s, the rubbing fades in. */
export const SOFT_RAD_S = 0.5;

export interface Setup {
  /** Turns a second at the start, about the line from the fingertip to the ball's middle. */
  spin_hz: number;
  diameter_m: number;
  build: Build;
  /** b: the fingertip's radius of curvature; naught is a point. */
  tip_m: number;
  /** a: the radius of the patch the ball rubs on; naught rubs not at all. */
  patch_m: number;
  /** How far the ball leans when it is let go. */
  lean_deg: number;
}

export interface FingerballFigures {
  least_hz: number;
  /** What a ball of the other build needs, the same size on the same finger. */
  other_hz: number;
  loss_hz_s: number;
  /** Until the spin is down to the least; naught if it starts under it, null if nothing rubs. */
  above_s: number | null;
}

export interface FingerballRun {
  times_s: number[];
  /** Where the ball's middle stands over the tip, seen from above: the level parts of the direction to it. */
  x: number[];
  y: number[];
  leans_deg: number[];
  spins_hz: number[];
  /** Turns made since the start, for the drawing. */
  turns: number[];
  /** When the ball slipped off; null if it was still there at the end. */
  fell_s: number | null;
}

type Vector = readonly [number, number, number];
/** n and ω. */
type State = readonly [number, number, number, number, number, number];

/** What a run keeps: r, k, β = r/(r + b), and α in rad/s². */
interface Terms {
  r: number;
  k: number;
  beta: number;
  alpha: number;
}

const within = (v: number, lowest: number, highest: number) => v >= lowest && v <= highest;
const degOf = (rad: number) => (rad * 180) / Math.PI;

function checkSetup(s: Setup): void {
  if (!within(s.spin_hz, 0, 30)) throw new Error("the ball starts with naught to 30 turns a second");
  if (!within(s.diameter_m, 0.05, 1)) throw new Error("the ball is 5 cm to 1 m across");
  if (!Object.hasOwn(BUILDS, s.build)) throw new Error(`the ball is one of ${Object.keys(BUILDS).join(", ")}`);
  if (!within(s.tip_m, 0, 0.5)) throw new Error("the tip's radius is naught to 50 cm");
  if (!within(s.patch_m, 0, 0.02)) throw new Error("the patch's radius is naught to 2 cm");
  if (!within(s.lean_deg, 0.01, 20)) throw new Error("the ball leans 0.01 to 20 degrees at the start");
}

/** `√(4·(1 + k)/k²·g·(r + b))/r`, in turns a second: below it a small lean grows. */
export function leastHz(diameter_m: number, build: Build, tip_m: number): number {
  const r = diameter_m / 2;
  const k = BUILDS[build];
  return Math.sqrt(((4 * (1 + k)) / (k * k)) * G * (r + tip_m)) / r / (2 * Math.PI);
}

/** `α = (2/3)·μ·g·a/(k·r²)`, in turns a second lost each second. */
function lossHzS(s: Setup): number {
  return ((2 / 3) * FRICTION * G * s.patch_m) / (BUILDS[s.build] * (s.diameter_m / 2) ** 2) / (2 * Math.PI);
}

export function figures(s: Setup): FingerballFigures {
  checkSetup(s);
  const least = leastHz(s.diameter_m, s.build, s.tip_m);
  const loss = lossHzS(s);
  const spare = Math.max(0, s.spin_hz - least);
  return {
    least_hz: least,
    other_hz: leastHz(s.diameter_m, s.build === "shell" ? "solid" : "shell", s.tip_m),
    loss_hz_s: loss,
    above_s: spare === 0 ? 0 : loss === 0 ? null : spare / loss,
  };
}

const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function rates(t: Terms, y: State): State {
  const n: Vector = [y[0], y[1], y[2]];
  const w: Vector = [y[3], y[4], y[5]];
  const spin = dot(w, n);
  const turn = cross(w, n);
  const nd: Vector = [t.beta * turn[0], t.beta * turn[1], t.beta * turn[2]];
  const pull = G / t.r;
  const inert = 1 + t.k;
  const rub = t.alpha * Math.max(-1, Math.min(1, spin / SOFT_RAD_S));
  return [
    nd[0],
    nd[1],
    nd[2],
    (spin * nd[0] - pull * n[1]) / inert - rub * n[0],
    (spin * nd[1] + pull * n[0]) / inert - rub * n[1],
    (spin * nd[2]) / inert - rub * n[2],
  ];
}

/** Whether the tip must push sideways more than μ times what it pushes along n. */
function slips(t: Terms, y: State, d: State): boolean {
  const n: Vector = [y[0], y[1], y[2]];
  const a = cross([d[3], d[4], d[5]], n);
  const b = cross([y[3], y[4], y[5]], [d[0], d[1], d[2]]);
  const push: Vector = [t.r * (a[0] + b[0]), t.r * (a[1] + b[1]), t.r * (a[2] + b[2]) + G];
  const along = dot(push, n);
  const across = Math.sqrt(Math.max(0, dot(push, push) - along * along));
  return along <= 0 || across > FRICTION * along;
}

const ahead = (y: State, d: State, h: number): State => [
  y[0] + h * d[0],
  y[1] + h * d[1],
  y[2] + h * d[2],
  y[3] + h * d[3],
  y[4] + h * d[4],
  y[5] + h * d[5],
];

function step(t: Terms, y: State, k1: State): State {
  const h = STEP_S;
  const k2 = rates(t, ahead(y, k1, h / 2));
  const k3 = rates(t, ahead(y, k2, h / 2));
  const k4 = rates(t, ahead(y, k3, h));
  return ahead(y, ahead(ahead(ahead(k1, k2, 2), k3, 2), k4, 1), h / 6);
}

export function run(s: Setup): FingerballRun {
  checkSetup(s);
  const r = s.diameter_m / 2;
  const t: Terms = { r, k: BUILDS[s.build], beta: r / (r + s.tip_m), alpha: 2 * Math.PI * lossHzS(s) };
  const lean = (s.lean_deg * Math.PI) / 180;
  const spin = 2 * Math.PI * s.spin_hz;
  let y: State = [Math.sin(lean), 0, Math.cos(lean), spin * Math.sin(lean), 0, spin * Math.cos(lean)];
  const every = Math.round(SAMPLE_S / STEP_S);
  const last = Math.round(MOST_S / STEP_S);
  const out: FingerballRun = { times_s: [], x: [], y: [], leans_deg: [], spins_hz: [], turns: [], fell_s: null };
  let turns = 0;
  for (let i = 0; i <= last; i++) {
    const now = dot([y[3], y[4], y[5]], [y[0], y[1], y[2]]) / (2 * Math.PI);
    const d = rates(t, y);
    const off = slips(t, y, d);
    if (i % every === 0 || off) {
      out.times_s.push(i * STEP_S);
      out.x.push(y[0]);
      out.y.push(y[1]);
      out.leans_deg.push(degOf(Math.atan2(Math.sqrt(y[0] * y[0] + y[1] * y[1]), y[2])));
      out.spins_hz.push(now);
      out.turns.push(turns);
    }
    if (off) {
      out.fell_s = i * STEP_S;
      break;
    }
    y = step(t, y, d);
    turns += now * STEP_S;
  }
  return out;
}
