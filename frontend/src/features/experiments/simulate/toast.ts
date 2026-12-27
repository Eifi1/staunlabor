/**
 * The bread that falls on its butter, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tumbling_toast.py` — the slab held by the table's edge, sliding on it and coming
 * free, its fall to the floor, the tables for a given turn, and Bacon, Heald and James's drops — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and runs through the fall, and the drawing and the chart follow at once.
 * A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const G0 = 9.80665;
export const STEP_S = 0.001;
export const HALVINGS = 50;
export const EDGE_DEG = 10.0;
export const OVERHANG_CM: [number, number] = [0.1, 5.0];
export const PUSH_M_S: [number, number] = [0.0, 2.0];
export const HEIGHT_CM: [number, number] = [30.0, 350.0];
export const LENGTH_CM: [number, number] = [6.0, 20.0];
export const THICK_CM: [number, number] = [0.0, 3.0];
export const GRIP: [number, number] = [0.0, 1.0];

/** Bacon, Heald and James's Table II: the overhang in cm, and whether the board came to rest butter side down. */
export const SEEN: [number, boolean][] = [
  [0.1, true],
  [0.3, true],
  [0.63, true],
  [0.79, true],
  [0.81, false],
  [0.85, false],
  [1.1, false],
  [1.3, false],
  [1.6, false],
  [1.85, false],
  [2.1, false],
  [2.35, false],
  [2.8, false],
  [3.03, true],
  [3.28, true],
  [3.4, true],
  [3.7, true],
];

/** The engine's `Toast`: the middle beyond the edge and its speed, the table, the slice, the friction at the edge. */
export interface Toast {
  overhang_cm: number;
  push_m_s: number;
  height_cm: number;
  length_cm: number;
  thick_cm: number;
  grip: number;
  slide: number;
}

/** Bacon's plywood board, the engine's `Toast()`. */
const BOARD: Toast = {
  overhang_cm: 0.5,
  push_m_s: 0,
  height_cm: 76,
  length_cm: 10.2,
  thick_cm: 1.3,
  grip: 0.32,
  slide: 0.24,
};

/** The engine's `Moment`: the slab on the edge. */
export interface Moment {
  t: number;
  out_m: number;
  slide_m_s: number;
  tilt: number;
  spin: number;
}

/** The engine's `Fall`. */
export interface Fall {
  moments: Moment[];
  slip_tilt: number | null;
  slip_spin: number | null;
  fall_s: number;
  turn: number;
  butter_down: boolean;
  on_edge: boolean;
  quarter_m: number;
  three_m: number;
  five_m: number;
}

/** The engine's `Place`: the slab's middle beyond the edge and above it, m, and how far it has turned. */
export interface Place {
  x: number;
  y: number;
  angle: number;
}

type State = number[];

/** The engine's `Toast.__post_init__`: the same bounds, the same refusals. */
export function checkToast(c: Toast): void {
  const bounds: [number, [number, number], string][] = [
    [c.overhang_cm, OVERHANG_CM, "the middle lies 0.1 to 5 cm beyond the edge"],
    [c.push_m_s, PUSH_M_S, "the push is 0 to 2 m/s"],
    [c.height_cm, HEIGHT_CM, "the table is 30 to 350 cm high"],
    [c.length_cm, LENGTH_CM, "the slice is 6 to 20 cm long"],
    [c.thick_cm, THICK_CM, "the slice is 0 to 3 cm thick"],
    [c.grip, GRIP, "the static friction is 0 to 1"],
    [c.slide, [0, c.grip], "the sliding friction is 0 to the static one"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
  if (c.overhang_cm >= c.length_cm / 2) throw new Error("the middle lies less than half a slice beyond the edge");
}

/** The rates of `(δ, δ', α, α')`, and the edge's push and friction per unit of mass; `way` is 1 sliding outwards, −1
 *  inwards, 0 held. */
function forces(c: Toast, way: number, state: readonly number[]): { rates: State; push: number; rub: number } {
  const [out, speed, tilt, spin] = state;
  const a = c.length_cm / 200;
  const h = c.thick_cm / 200;
  const k2 = (a * a + h * h) / 3;
  const down = G0 * Math.cos(tilt);
  const along = G0 * Math.sin(tilt);
  if (way === 0) {
    const turn = (out * down + h * along) / (k2 + out * out + h * h);
    const push = down - h * spin * spin - out * turn;
    return { rates: [0, 0, spin, turn], push, rub: along - h * turn + out * spin * spin };
  }
  const arm = out + way * c.slide * h;
  const pressed = down - 2 * speed * spin - h * spin * spin;
  const turn = (arm * pressed) / (k2 + out * arm);
  const push = pressed - out * turn;
  const rub = way * c.slide * push;
  return { rates: [speed, along - rub - h * turn + out * spin * spin, spin, turn], push, rub };
}

/** 0 while the edge holds a slab at rest on it, else the way it begins to slide. */
function letsGo(c: Toast, state: State): number {
  const { push, rub } = forces(c, 0, state);
  if (Math.abs(rub) <= c.grip * push) return 0;
  return rub > 0 ? 1 : -1;
}

const isFree = (c: Toast, way: number, state: State) =>
  state[0] >= c.length_cm / 200 || forces(c, way, state).push <= 0;

/** Whether a step that began sliding `way` has run past a change: the edge lets go or holds again, or the slab is free. */
function ended(c: Toast, way: number, ahead: State): boolean {
  const turned = way === 0 ? letsGo(c, ahead) !== 0 : ahead[1] * way < 0;
  return turned || isFree(c, way, ahead);
}

/** The first part of a step at whose end it has ended, by halving. */
function first(step: (part: number) => State, over: (state: State) => boolean, h: number): number {
  let low = 0;
  let high = h;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (over(step(middle))) high = middle;
    else low = middle;
  }
  return high;
}

/** The slab on the edge until it comes free, and its state where the edge first let go of it. */
function tip(c: Toast): { moments: Moment[]; slipped: State | null } {
  let state: State = [c.overhang_cm / 100, c.push_m_s, 0, 0];
  let way = c.push_m_s > 0 ? 1 : 0;
  let t = 0;
  let slipped: State | null = null;
  const moments: Moment[] = [];
  for (;;) {
    if (way === 0) {
      way = letsGo(c, state);
      if (way !== 0) slipped = slipped ?? state;
    }
    moments.push({ t, out_m: state[0], slide_m_s: state[1], tilt: state[2], spin: state[3] });
    if (isFree(c, way, state)) return { moments, slipped };
    const now = state;
    const sliding = way;
    const step = (part: number) => rk4((_t, y) => forces(c, sliding, y).rates, 0, now, part);
    const over = (ahead: State) => ended(c, sliding, ahead);
    const part = over(step(STEP_S)) ? first(step, over, STEP_S) : STEP_S;
    t += part;
    state = step(part);
    if (way * state[1] < 0) {
      way = 0;
      state = [state[0], 0, state[2], state[3]];
    }
  }
}

export function place(c: Toast, last: Moment, t: number): Place {
  const h = c.thick_cm / 200;
  const sin = Math.sin(last.tilt);
  const cos = Math.cos(last.tilt);
  const along = last.slide_m_s + h * last.spin;
  const across = last.out_m * last.spin;
  return {
    x: last.out_m * cos + h * sin + (along * cos - across * sin) * t,
    y: h * cos - last.out_m * sin - (along * sin + across * cos) * t - (G0 * t * t) / 2,
    angle: last.tilt + last.spin * t,
  };
}

/** How far below the edge the slab's lowest corner is, m. */
function reach(c: Toast, last: Moment, t: number): number {
  const at = place(c, last, t);
  return (c.length_cm * Math.abs(Math.sin(at.angle)) + c.thick_cm * Math.abs(Math.cos(at.angle))) / 200 - at.y;
}

export function tableM(c: Toast, last: Moment, angle: number): number {
  if (angle <= last.tilt) return 0;
  return reach(c, last, (angle - last.tilt) / last.spin);
}

export function fall(c: Toast): Fall {
  checkToast(c);
  const { moments, slipped } = tip(c);
  const last = moments[moments.length - 1];
  const height = c.height_cm / 100;
  let low = 0;
  let high = Math.sqrt((2 * (height + c.thick_cm / 200)) / G0);
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (reach(c, last, middle) >= height) high = middle;
    else low = middle;
  }
  const turn = place(c, last, high).angle;
  return {
    moments,
    slip_tilt: slipped ? slipped[2] : null,
    slip_spin: slipped ? slipped[3] : null,
    fall_s: high,
    turn,
    butter_down: Math.cos(turn) < 0,
    on_edge: Math.abs(Math.cos(turn)) < Math.sin((EDGE_DEG * Math.PI) / 180),
    quarter_m: tableM(c, last, Math.PI / 2),
    three_m: tableM(c, last, (3 * Math.PI) / 2),
    five_m: tableM(c, last, (5 * Math.PI) / 2),
  };
}

export function trials(): [number, boolean, number][] {
  return SEEN.map(([out, seen]) => [out, seen, fall({ ...BOARD, overhang_cm: out }).turn]);
}
