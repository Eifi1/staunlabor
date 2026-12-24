/**
 * What carries a wing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thin_wing.py` — Joukowsky's profile and the
 * circulation Kutta's condition gives it, the dust carried past it, the lead of the air above,
 * the ways over and under, the lift and what the story of the longer way would make of it —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader tilts and bends the wing, and the dust and the figures follow at once.
 * Complex numbers are pairs, in the engine's order of steps. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const AIR_KG_M3 = 1.225;
export const CHORD_M = 1.0;
export const ANGLE_DEG = [-8.0, 18.0] as const;
export const CAMBER_PCT = [-8.0, 8.0] as const;
export const THICKNESS_PCT = [0.0, 18.0] as const;
export const SPEED_M_S = [10.0, 100.0] as const;
export const RELEASE = -1.5;
export const NEAR = 0.001;
export const SAMPLE = 0.02;
export const STEP = 0.02;
export const MOST_SAMPLES = 600;
export const SIDES = 720;
export const STALL_DEG = 10.0;
export const MOST_CL = 1.5;
export const MEASURED: readonly (readonly [number, number])[] = [
  [-4.04, -0.4417],
  [-2.14, -0.2385],
  [-0.05, -0.0126],
  [2.05, 0.2125],
  [4.04, 0.4316],
  [6.09, 0.6546],
  [8.3, 0.8873],
  [10.12, 1.0707],
  [11.13, 1.1685],
  [12.12, 1.2605],
  [13.08, 1.3455],
  [14.22, 1.4365],
  [15.26, 1.5129],
  [16.3, 1.5739],
  [17.13, 1.6116],
  [18.02, 0.9967],
  [19.08, 1.1358],
];

/** The engine's `Wing`: the angle in degrees, the bend and the thickness in % of the chord, the wind in m/s. */
export interface Wing {
  angle_deg: number;
  camber_pct: number;
  thickness_pct: number;
  speed_m_s: number;
}

/** The engine's `WingFigures`. */
export interface WingFigures {
  cl: number;
  circulation: number;
  carries_kg: number;
  lead_ms: number;
  lead_cm: number;
  upper: number;
  lower: number;
  story_cl: number;
  story_kg: number;
  zero_deg: number;
  down_deg: number;
  strained: boolean;
}

/** A complex number; a point of the picture, in chords. */
type Pair = [number, number];
export type Point = Pair;

/** The engine's `_Flow`. */
interface Flow {
  middle: Pair;
  radius: number;
  chord: number;
  zero: number;
  turn: Pair;
  gamma: number;
}

const times = (a: Pair, b: Pair): Pair => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const over = (a: Pair, b: Pair): Pair => {
  const size = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / size, (a[1] * b[0] - a[0] * b[1]) / size];
};
const rect = (r: number, a: number): Pair => [r * Math.cos(a), r * Math.sin(a)];
const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Wing.__post_init__`: the same bounds, the same refusals. */
function checkWing(w: Wing): void {
  const bounds = [
    ["the angle", w.angle_deg, ANGLE_DEG],
    ["the bend", w.camber_pct, CAMBER_PCT],
    ["the thickness", w.thickness_pct, THICKNESS_PCT],
    ["the wind", w.speed_m_s, SPEED_M_S],
  ] as const;
  for (const [name, value, [low, high]] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

function flowOf(w: Wing): Flow {
  checkWing(w);
  const share = w.thickness_pct / 100;
  const e = share / ((3 * Math.sqrt(3)) / 4 - share);
  const middle: Pair = [-e, (2 * w.camber_pct) / 100];
  const nose = 1 + 2 * e;
  const radius = Math.hypot(1 - middle[0], middle[1]);
  const angle = radians(w.angle_deg);
  const zero = Math.asin(middle[1] / radius);
  const gamma = 4 * Math.PI * radius * Math.sin(angle + zero);
  return { middle, radius, chord: 2 + nose + 1 / nose, zero, turn: rect(1, angle), gamma };
}

/** `dz/dζ = 1 − 1/ζ²`. */
function stretch(at: Pair): Pair {
  const back = over([1, 0], times(at, at));
  return [1 - back[0], -back[1]];
}

/** The complex conjugate speed `W̃` in the circle's plane. */
function circleSpeed(f: Flow, at: Pair): Pair {
  const d: Pair = [at[0] - f.middle[0], at[1] - f.middle[1]];
  const wind = over([1, 0], f.turn);
  const whirl = over([0, f.gamma / (2 * Math.PI)], d);
  const push = over([f.radius ** 2 * f.turn[0], f.radius ** 2 * f.turn[1]], times(d, d));
  return [wind[0] + whirl[0] - push[0], wind[1] + whirl[1] - push[1]];
}

function stream(f: Flow, at: Pair): number {
  const d: Pair = [at[0] - f.middle[0], at[1] - f.middle[1]];
  const around = over([f.radius ** 2 * f.turn[0], f.radius ** 2 * f.turn[1]], d);
  return over(d, f.turn)[1] + around[1] + (f.gamma / (2 * Math.PI)) * Math.log(Math.hypot(...d) / f.radius);
}

/** The point off the wing that `z = ζ + 1/ζ` came from. */
function outside(f: Flow, z: Pair): Pair {
  const square = times(z, z);
  const [re, im] = [square[0] - 4, square[1]];
  const size = Math.hypot(re, im);
  const root: Pair = [Math.sqrt((size + re) / 2), (im < 0 ? -1 : 1) * Math.sqrt((size - re) / 2)];
  const one: Pair = [(z[0] + root[0]) / 2, (z[1] + root[1]) / 2];
  const other: Pair = [(z[0] - root[0]) / 2, (z[1] - root[1]) / 2];
  const far = (p: Pair) => Math.hypot(p[0] - f.middle[0], p[1] - f.middle[1]);
  return far(one) >= far(other) ? one : other;
}

/** A point of the circle's plane in the picture: the wind along x, chords from the chord's middle. */
function picture(f: Flow, at: Pair): Point {
  const back = over([1, 0], at);
  const z: Pair = [at[0] + back[0] - (2 - f.chord / 2), at[1] + back[1]];
  const [x, y] = over(z, f.turn);
  return [x / f.chord, y / f.chord];
}

function plane(f: Flow, x: number, y: number): Pair {
  const [re, im] = times([x * f.chord, y * f.chord], f.turn);
  return outside(f, [re + (2 - f.chord / 2), im]);
}

/** A point of the circle itself, at an angle. */
function rim(f: Flow, angle: number): Pair {
  const [x, y] = rect(f.radius, angle);
  return [f.middle[0] + x, f.middle[1] + y];
}

export function outline(w: Wing): Point[] {
  const f = flowOf(w);
  return Array.from({ length: SIDES }, (_, k) => picture(f, rim(f, (2 * Math.PI * k) / SIDES - f.zero)));
}

function startOf(f: Flow, offset: number): Pair {
  let [low, high] = [-4, 4];
  for (let i = 0; i < 50; i++) {
    const y = (low + high) / 2;
    if (stream(f, plane(f, RELEASE, y)) < offset * f.chord) low = y;
    else high = y;
  }
  return plane(f, RELEASE, (low + high) / 2);
}

function carry(f: Flow, at: Pair): Pair {
  const rate = (_t: number, y: readonly number[]): number[] => {
    const here: Pair = [y[0], y[1]];
    const v = circleSpeed(f, here);
    const share = f.chord / Math.hypot(...stretch(here)) ** 2;
    return [v[0] * share, -v[1] * share];
  };
  let left = SAMPLE;
  let point = at;
  while (left > 0) {
    const squeezed = Math.min(1, 2 * Math.hypot(...stretch(point)));
    const h = Math.min(left, (STEP * squeezed) / Math.hypot(...rate(0, point)));
    point = rk4(rate, 0, point, h) as Pair;
    left -= h;
  }
  return point;
}

export function path(w: Wing, offset: number, until: number): Point[] {
  if (!(Math.abs(offset) >= NEAR && Math.abs(offset) <= 2)) {
    throw new Error(`a grain passes ${NEAR} to 2 chords off the dividing line`);
  }
  if (!(until >= 0.5 && until <= 4)) throw new Error("a grain is followed to 0.5 to 4 chords behind the middle");
  const f = flowOf(w);
  let at = startOf(f, offset);
  const out = [picture(f, at)];
  while (out[out.length - 1][0] < until && out.length < MOST_SAMPLES) {
    at = carry(f, at);
    out.push(picture(f, at));
  }
  return out;
}

function arrival(points: readonly Point[], x: number): number {
  const k = points.findIndex((point, i) => i > 0 && point[0] >= x);
  if (k < 0) throw new Error("the grain does not come that far");
  const [before, after] = [points[k - 1][0], points[k][0]];
  return SAMPLE * (k - 1 + (x - before) / (after - before));
}

function lead(w: Wing): number {
  const rear = Math.cos(radians(w.angle_deg)) / 2;
  return arrival(path(w, -NEAR, 0.6), rear) - arrival(path(w, NEAR, 0.6), rear);
}

export function ways(w: Wing): [number, number] {
  const f = flowOf(w);
  const rear = -f.zero;
  const parts = Math.PI + 2 * Math.atan2(f.turn[1], f.turn[0]) + f.zero;
  const way = (start: number, end: number) => {
    let sum = 0;
    let last = picture(f, rim(f, start));
    for (let k = 1; k <= SIDES; k++) {
      const next = picture(f, rim(f, start + ((end - start) * k) / SIDES));
      sum += Math.hypot(next[0] - last[0], next[1] - last[1]);
      last = next;
    }
    return sum;
  };
  return [way(rear, parts), way(parts, rear + 2 * Math.PI)];
}

export function storyCl(upper: number, lower: number): number {
  return upper >= lower ? (upper / lower) ** 2 - 1 : 1 - (lower / upper) ** 2;
}

function downDeg(f: Flow): number {
  const at = outside(f, [2 + f.turn[0] * f.chord, f.turn[1] * f.chord]);
  const w = over(circleSpeed(f, at), stretch(at));
  const v = over([w[0], -w[1]], f.turn);
  return -degrees(Math.atan2(v[1], v[0]));
}

export function liftCl(w: Wing): number {
  const f = flowOf(w);
  return (2 * f.gamma) / f.chord;
}

export function figures(w: Wing): WingFigures {
  const f = flowOf(w);
  const cl = liftCl(w);
  const kg = (AIR_KG_M3 * w.speed_m_s ** 2) / 2 / G;
  const ahead = lead(w) * CHORD_M;
  const [upper, lower] = ways(w);
  const story = storyCl(upper, lower);
  return {
    cl,
    circulation: (f.gamma / f.chord) * w.speed_m_s * CHORD_M,
    carries_kg: cl * kg,
    lead_ms: (1000 * ahead) / w.speed_m_s,
    lead_cm: 100 * ahead,
    upper,
    lower,
    story_cl: story,
    story_kg: story * kg,
    zero_deg: -degrees(f.zero),
    down_deg: downDeg(f),
    strained: Math.abs(w.angle_deg) >= STALL_DEG || Math.abs(cl) > MOST_CL,
  };
}
