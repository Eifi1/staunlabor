/**
 * The oloid, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oloid.py` — where the floor's
 * segment meets the two circles at each step of the rolling, the strip of
 * skin it lays down, the rolling over a round by Runge–Kutta, the body's
 * pose at any progress, its arcs and segments as the drawing needs them, and
 * its figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the body over the floor, or lets it roll, and
 * it is set down sixty times a second, one Runge–Kutta step from the track's
 * node below. There is no route; a change to the model is made in Python first.
 */

import { degrees, pyMod } from "./python";

export const SHAPES = ["oloid", "two_circle"] as const;
export type Shape = (typeof SHAPES)[number];
const SPACING: Record<Shape, number> = { oloid: 1.0, two_circle: Math.sqrt(2.0) };
export const QUARTER = Math.PI;
export const ROUND = 4 * Math.PI;
const STEPS = 64;

/** The engine's `Body`: the shape and the circles' radius. */
export interface Body {
  shape: Shape;
  radius_m: number;
}

export type Vec = [number, number, number];
type State = [number, number, number, number, number];

function spacingM(b: Body): number {
  return SPACING[b.shape] * b.radius_m;
}

function reachRad(b: Body): number {
  return Math.acos(-1.0 / (1.0 + SPACING[b.shape]));
}

function partnerRad(b: Body, angle: number): number {
  const q = Math.cos(angle);
  return Math.acos(Math.max(-1.0, Math.min(1.0, -q / (1.0 + SPACING[b.shape] * q))));
}

interface Contact {
  a_rad: number;
  b_rad: number;
  a_rate: number;
  b_rate: number;
}

const contactOf = (a_rad: number, b_rad: number, a_rate: number, b_rate: number): Contact => ({
  a_rad,
  b_rad,
  a_rate,
  b_rate,
});

function contact(b: Body, progress: number): Contact {
  const d = SPACING[b.shape];
  const quarter = Math.floor(progress / QUARTER);
  const s = progress - quarter * QUARTER;
  let t: number;
  let u: number;
  let dt: number;
  let du: number;
  if (s <= QUARTER / 2) {
    u = s;
    t = partnerRad(b, u);
    const p = Math.cos(t);
    const q = Math.cos(u);
    dt = (-(1 + d * p) * Math.sin(u)) / ((1 + d * q) * Math.sin(t));
    du = 1.0;
  } else {
    t = QUARTER - s;
    u = partnerRad(b, t);
    const p = Math.cos(t);
    const q = Math.cos(u);
    dt = -1.0;
    du = ((1 + d * q) * Math.sin(t)) / ((1 + d * p) * Math.sin(u));
  }
  const k = pyMod(quarter, 4);
  if (k === 0) return contactOf(t, u, dt, du);
  if (k === 1) return contactOf(-u, t, -du, dt);
  if (k === 2) return contactOf(-t, -u, -dt, -du);
  return contactOf(u, -t, du, -dt);
}

const dot = (x: Vec, y: Vec) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
const cross = (x: Vec, y: Vec): Vec => [
  x[1] * y[2] - x[2] * y[1],
  x[2] * y[0] - x[0] * y[2],
  x[0] * y[1] - x[1] * y[0],
];

function unit(x: Vec): Vec {
  const size = Math.sqrt(dot(x, x));
  return [x[0] / size, x[1] / size, x[2] / size];
}

function normal(b: Body, aRad: number, bRad: number): Vec {
  const q = Math.cos(bRad);
  return unit([q, (1 + SPACING[b.shape] * q) * Math.sin(aRad), Math.sin(bRad)]);
}

function circles(d: number, t: number, u: number): [Vec, Vec] {
  return [
    [-Math.cos(t), Math.sin(t), 0.0],
    [d + Math.cos(u), 0.0, Math.sin(u)],
  ];
}

interface Strip {
  a: Vec;
  e: Vec;
  m: Vec;
  n: Vec;
  length: number;
  a_along: number;
  a_across: number;
  b_across: number;
}

function strip(b: Body, progress: number): Strip {
  const d = SPACING[b.shape];
  const c = contact(b, progress);
  const [a, bb] = circles(d, c.a_rad, c.b_rad);
  const va: Vec = [Math.sin(c.a_rad) * c.a_rate, Math.cos(c.a_rad) * c.a_rate, 0.0];
  const vb: Vec = [-Math.sin(c.b_rad) * c.b_rate, 0.0, Math.cos(c.b_rad) * c.b_rate];
  const n = normal(b, c.a_rad, c.b_rad);
  const joined: Vec = [bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]];
  const length = Math.sqrt(dot(joined, joined));
  const e: Vec = [joined[0] / length, joined[1] / length, joined[2] / length];
  const m = cross(e, n);
  return { a, e, m, n, length, a_along: dot(va, e), a_across: dot(va, m), b_across: dot(vb, m) };
}

function height(b: Body, s: Strip): number {
  const g = SPACING[b.shape] / 2;
  return (s.a[0] - g) * s.n[0] + s.a[1] * s.n[1] + s.a[2] * s.n[2];
}

function rates(b: Body, progress: number, state: State): State {
  const s = strip(b, progress);
  const phi = state[0];
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const area = 0.5 * s.length * (s.a_across + s.b_across);
  return [
    (s.b_across - s.a_across) / s.length,
    s.a_along * cosPhi - s.a_across * sinPhi,
    s.a_along * sinPhi + s.a_across * cosPhi,
    area,
    (height(b, s) * area) / 3,
  ];
}

const on = (state: State, rate: State, h: number): State => [
  state[0] + h * rate[0],
  state[1] + h * rate[1],
  state[2] + h * rate[2],
  state[3] + h * rate[3],
  state[4] + h * rate[4],
];

function step(b: Body, progress: number, state: State, h: number): State {
  const k1 = rates(b, progress, state);
  const k2 = rates(b, progress + h / 2, on(state, k1, h / 2));
  const k3 = rates(b, progress + h / 2, on(state, k2, h / 2));
  const k4 = rates(b, progress + h, on(state, k3, h));
  const mean: State = [
    (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
    (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6,
    (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6,
    (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) / 6,
    (k1[4] + 2 * k2[4] + 2 * k3[4] + k4[4]) / 6,
  ];
  return on(state, mean, h);
}

function start(b: Body): State {
  const s = strip(b, 0.0);
  const phi = -Math.PI / 2;
  const g: Vec = [SPACING[b.shape] / 2 - s.a[0], -s.a[1], -s.a[2]];
  const along = dot(g, s.e);
  const across = dot(g, s.m);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  return [phi, -(along * cosPhi - across * sinPhi), -(along * sinPhi + across * cosPhi), 0.0, 0.0];
}

/** The engine's `Track`: the rolling over one round, at the nodes the page steps from. */
export interface Track {
  body: Body;
  steps: number;
  states: State[];
}

export function track(b: Body, steps = STEPS): Track {
  if (!(steps >= 2 && steps <= 4096)) throw new Error("between 2 and 4096 steps per half quarter");
  const h = QUARTER / 2 / steps;
  let state = start(b);
  const states = [state];
  for (let k = 0; k < 8 * steps; k++) {
    state = step(b, k * h, state, h);
    states.push(state);
  }
  return { body: b, steps, states };
}

/** The engine's `Pose`. */
export interface Pose {
  progress: number;
  turn_rad: number;
  a_x_m: number;
  a_y_m: number;
  b_x_m: number;
  b_y_m: number;
  line_m: number;
  centre_x_m: number;
  centre_y_m: number;
  centre_m: number;
  area_m2: number;
  volume_m3: number;
  rotation: number[];
  shift_m: Vec;
}

export function pose(t: Track, progressIn: number): Pose {
  if (!(progressIn >= 0.0 && progressIn <= ROUND * (1 + 1e-12)))
    throw new Error("the progress runs over one round, from naught to 4π");
  const progress = Math.min(progressIn, ROUND);
  const b = t.body;
  const r = t.body.radius_m;
  const h = QUARTER / 2 / t.steps;
  const k = Math.min(Math.floor(progress / h), 8 * t.steps - 1);
  const [phi, ax, ay, area, volume] = step(b, k * h, t.states[k], progress - k * h);
  const s = strip(b, progress);
  const bigE: Vec = [Math.cos(phi), Math.sin(phi), 0.0];
  const bigM: Vec = [-Math.sin(phi), Math.cos(phi), 0.0];
  const rows = [0, 1, 2].map((i) =>
    [0, 1, 2].map((j) => bigE[i] * s.e[j] + bigM[i] * s.m[j] - (i === 2 ? 1.0 : 0.0) * s.n[j]),
  ) as [Vec, Vec, Vec];
  const turnedA = [0, 1, 2].map((i) => dot(rows[i], s.a));
  const shift: Vec = [(ax - turnedA[0]) * r, (ay - turnedA[1]) * r, -turnedA[2] * r];
  const g = SPACING[b.shape] / 2;
  return {
    progress,
    turn_rad: phi,
    a_x_m: ax * r,
    a_y_m: ay * r,
    b_x_m: (ax + s.length * bigE[0]) * r,
    b_y_m: (ay + s.length * bigE[1]) * r,
    line_m: s.length * r,
    centre_x_m: rows[0][0] * g * r + shift[0],
    centre_y_m: rows[1][0] * g * r + shift[1],
    centre_m: rows[2][0] * g * r + shift[2],
    area_m2: area * r * r,
    volume_m3: volume * r * r * r,
    rotation: rows.flat(),
    shift_m: shift,
  };
}

export function placed(p: Pose, points: readonly Vec[]): Vec[] {
  const m = p.rotation;
  const s = p.shift_m;
  return points.map(([x, y, z]) => [
    m[0] * x + m[1] * y + m[2] * z + s[0],
    m[3] * x + m[4] * y + m[5] * z + s[1],
    m[6] * x + m[7] * y + m[8] * z + s[2],
  ]);
}

export function segment(b: Body, progress: number): [Vec, Vec, Vec] {
  const c = contact(b, progress);
  const [a, bb] = circles(SPACING[b.shape], c.a_rad, c.b_rad);
  const r = b.radius_m;
  return [[a[0] * r, a[1] * r, a[2] * r], [bb[0] * r, bb[1] * r, bb[2] * r], normal(b, c.a_rad, c.b_rad)];
}

/** The engine's `EdgePoint`. */
export interface EdgePoint {
  point: Vec;
  normals: [Vec, Vec];
}

export function edges(b: Body, points: number): [EdgePoint[], EdgePoint[]] {
  if (points < 3) throw new Error("an arc needs at least 3 points");
  const d = SPACING[b.shape];
  const r = b.radius_m;
  const reach = reachRad(b);
  const outA: EdgePoint[] = [];
  const outB: EdgePoint[] = [];
  for (let i = 0; i < points; i++) {
    const angle = -reach + (2 * reach * i) / (points - 1);
    const other = partnerRad(b, angle);
    const [a] = circles(d, angle, 0.0);
    const [, bb] = circles(d, 0.0, angle);
    outA.push({ point: [a[0] * r, a[1] * r, 0.0], normals: [normal(b, angle, other), normal(b, angle, -other)] });
    outB.push({ point: [bb[0] * r, 0.0, bb[2] * r], normals: [normal(b, other, angle), normal(b, -other, angle)] });
  }
  return [outA, outB];
}

/** The engine's `OloidFigures`. */
export interface OloidFigures {
  radius_m: number;
  spacing_m: number;
  reach_deg: number;
  area_m2: number;
  sphere_area_m2: number;
  volume_m3: number;
  sphere_volume_m3: number;
  line_low_m: number;
  line_high_m: number;
  centre_low_m: number;
  centre_high_m: number;
  centre_bob_m: number;
  advance_m: number;
  meander_m: number;
  swing_deg: number;
}

export function figures(b: Body, tIn: Track | null = null): OloidFigures {
  const t = tIn === null ? track(b) : tIn;
  const h = QUARTER / 2 / t.steps;
  const poses = t.states.map((_, k) => pose(t, k * h));
  const r = b.radius_m;
  const heights = poses.map((p) => p.centre_m);
  const lines = poses.map((p) => p.line_m);
  const sideways = poses.map((p) => p.centre_y_m);
  const first = t.states[0][0];
  return {
    radius_m: r,
    spacing_m: spacingM(b),
    reach_deg: degrees(reachRad(b)),
    area_m2: poses[poses.length - 1].area_m2,
    sphere_area_m2: 4 * Math.PI * r * r,
    volume_m3: poses[poses.length - 1].volume_m3,
    sphere_volume_m3: (4 / 3) * Math.PI * r * r * r,
    line_low_m: Math.min(...lines),
    line_high_m: Math.max(...lines),
    centre_low_m: Math.min(...heights),
    centre_high_m: Math.max(...heights),
    centre_bob_m: Math.max(...heights) - Math.min(...heights),
    advance_m: poses[poses.length - 1].centre_x_m - poses[0].centre_x_m,
    meander_m: Math.max(...sideways) - Math.min(...sideways),
    swing_deg: degrees(Math.max(...t.states.map((state) => Math.abs(state[0] - first)))),
  };
}
