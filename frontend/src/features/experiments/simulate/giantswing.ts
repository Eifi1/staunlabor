/**
 * The giant swing on the high bar, in the browser: a port of
 * `backend/staunlabor/domain/experiments/high_bar_giant.py` — a body that hangs from the bar, bends and stretches as it
 * circles, its angular momentum about the bar followed over the angle, and what a turn wins or loses — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader's own bend changes the swing at once, at 60 frames a second. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";

const MASS_KG = 65.4;
const BAR_KG_M2 = 98.5;
const CENTRE_KG_M2 = 13.8;
export const ARM_M = Math.sqrt((BAR_KG_M2 - CENTRE_KG_M2) / MASS_KG);
export const MOVE_DEG = 60;
export const MOST_TURNS = 5;
export const MOST_SHORTEN_M = 0.12;
export const MOST_LOSS_J = 250;
export const PUSH_MS: readonly [number, number] = [0.3, 3];
export const BEND_DEG: readonly [number, number] = [-60, 60];
export const STRETCH_DEG: readonly [number, number] = [-50, 50];
const STEP_DEG = 0.25;
const GAIN_STEP_DEG = 1;
const HALVINGS = 30;

/** The engine's `Move`: the angle it begins at, ° from the first handstand, and whether it bends (1) or stretches (0). */
export type Move = readonly [number, number];

/** The engine's `Giant`: the bend, m; the loss, J a turn; the push, m/s; the middles of bend and stretch, °. */
export interface Giant {
  shorten_m: number;
  loss_j: number;
  push_ms: number;
  bend_deg: number;
  stretch_deg: number;
}

/** The engine's `State`. */
export interface State {
  theta_deg: number;
  squared: number;
  t_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  bent: number;
  arm_m: number;
  speed_ms: number;
  weights: number;
  energy_j: number;
}

/** The engine's `GiantFigures`. */
export interface GiantFigures {
  gain_j: number;
  instant_gain_j: number;
  needed_m: number | null;
  end_deg: number;
  time_s: number;
  peak_weights: number;
  peak_deg: number;
  low_ms: number;
  straight_end_deg: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Giant.__post_init__`: the same bounds, the same refusals. */
function checkGiant(g: Giant): void {
  if (!within(g.shorten_m, 0, MOST_SHORTEN_M)) {
    throw new Error("the bend brings the centre of mass 0 to 12 cm nearer the bar");
  }
  if (!within(g.loss_j, 0, MOST_LOSS_J)) throw new Error("friction takes 0 to 250 J a turn");
  if (!within(g.push_ms, ...PUSH_MS)) throw new Error("the gymnast starts at 0.3 to 3 m/s");
  if (!within(g.bend_deg, ...BEND_DEG)) throw new Error("the bend is 60 degrees before to 60 past the bottom");
  if (!within(g.stretch_deg, ...STRETCH_DEG)) throw new Error("the stretch is 50 degrees before to 50 past the top");
}

interface Shape {
  bent: number;
  arm: number;
  first: number;
  second: number;
}

function shapeAt(g: Giant, moves: readonly Move[], thetaDeg: number): Shape {
  const begun = moves.filter(([from]) => from <= thetaDeg);
  if (begun.length === 0) return { bent: 0, arm: ARM_M, first: 0, second: 0 };
  const [at, to] = begun[begun.length - 1];
  const x = Math.min(1, (thetaDeg - at) / MOVE_DEG);
  const share = x ** 3 * (10 - 15 * x + 6 * x * x);
  const bent = to ? share : 1 - share;
  const width = radians(MOVE_DEG);
  const way = to ? -g.shorten_m : g.shorten_m;
  return {
    bent,
    arm: ARM_M - g.shorten_m * bent,
    first: (way * 30 * x * x * (1 - x) ** 2) / width,
    second: (way * 60 * x * (1 - x) * (1 - 2 * x)) / width ** 2,
  };
}

const inertia = (arm: number) => MASS_KG * arm * arm + CENTRE_KG_M2;
const torque = (g: Giant, arm: number, thetaDeg: number) =>
  MASS_KG * G * arm * Math.sin(radians(thetaDeg)) - g.loss_j / (2 * Math.PI);

function slope(g: Giant, moves: readonly Move[], thetaDeg: number): number {
  const { arm } = shapeAt(g, moves, thetaDeg);
  return 2 * inertia(arm) * torque(g, arm, thetaDeg);
}

function simpson(g: Giant, moves: readonly Move[], thetaDeg: number, stepDeg: number): number {
  const ends = slope(g, moves, thetaDeg) + slope(g, moves, thetaDeg + stepDeg);
  return (radians(stepDeg) / 6) * (ends + 4 * slope(g, moves, thetaDeg + stepDeg / 2));
}

export function planned(g: Giant): Move[] {
  return Array.from({ length: MOST_TURNS }, (_, turn): Move[] => [
    [360 * turn + 180 + g.bend_deg - MOVE_DEG / 2, 1],
    [360 * turn + 360 + g.stretch_deg - MOVE_DEG / 2, 0],
  ]).flat();
}

export function start(g: Giant): State {
  checkGiant(g);
  return { theta_deg: 0, squared: ((BAR_KG_M2 * g.push_ms) / ARM_M) ** 2, t_s: 0 };
}

/** A quarter of a degree on, or to where the body stops. */
export function advance(g: Giant, moves: readonly Move[], s: State): State {
  const after = s.squared + simpson(g, moves, s.theta_deg, STEP_DEG);
  const part = after > 0 ? 1 : s.squared / (s.squared - after);
  const theta = s.theta_deg + STEP_DEG * part;
  const left = Math.max(0, after);
  const before = Math.sqrt(s.squared) / inertia(shapeAt(g, moves, s.theta_deg).arm);
  const then = Math.sqrt(left) / inertia(shapeAt(g, moves, theta).arm);
  return { theta_deg: theta, squared: left, t_s: s.t_s + (2 * radians(STEP_DEG * part)) / (before + then) };
}

export function moment(g: Giant, moves: readonly Move[], s: State): Moment {
  const { bent, arm, first, second } = shapeAt(g, moves, s.theta_deg);
  const about = inertia(arm);
  const theta = radians(s.theta_deg);
  const turning = s.squared / about ** 2;
  const speeding = torque(g, arm, s.theta_deg) / about - (turning * 2 * MASS_KG * arm * first) / about;
  const outward = second * turning + first * speeding - arm * turning + G * Math.cos(theta);
  const along = arm * speeding + 2 * first * turning - G * Math.sin(theta);
  return {
    bent,
    arm_m: arm,
    speed_ms: Math.sqrt(turning * (arm * arm + first * first)),
    weights: Math.hypot(outward, along) / G,
    energy_j: 0.5 * about * turning + 0.5 * MASS_KG * first * first * turning + MASS_KG * G * arm * Math.cos(theta),
  };
}

function firstTurn(g: Giant, moves: readonly Move[]): State[] {
  const states = [start(g)];
  let s = states[0];
  while (s.theta_deg < 360 && s.squared > 0) {
    s = advance(g, moves, s);
    states.push(s);
  }
  return states;
}

/** What a turn adds to the energy at the same place, at any speed, J. */
export function gainJ(g: Giant): number {
  checkGiant(g);
  const moves = planned(g);
  let total = 0;
  for (let k = 0; k < 360 / GAIN_STEP_DEG; k += 1) total += simpson(g, moves, 90 + k * GAIN_STEP_DEG, GAIN_STEP_DEG);
  return total / (2 * BAR_KG_M2);
}

function instantGainJ(g: Giant): number {
  const arm = ARM_M - g.shorten_m;
  const share = inertia(arm) / BAR_KG_M2;
  return 2 * MASS_KG * G * (ARM_M - arm * share) - (g.loss_j * (1 + share)) / 2;
}

function neededM(g: Giant): number | null {
  if (g.loss_j === 0) return 0;
  let [low, high] = [0, MOST_SHORTEN_M];
  if (gainJ({ ...g, shorten_m: high }) < 0) return null;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (gainJ({ ...g, shorten_m: middle }) < 0) low = middle;
    else high = middle;
  }
  return high;
}

/** The page's numbers for `g`, over its first turn and any later one. */
export function figures(g: Giant): GiantFigures {
  const moves = planned(g);
  const turn = firstTurn(g, moves);
  const forces = turn.map((s) => moment(g, moves, s).weights);
  const peak = forces.reduce((best, force, i) => (force > forces[best] ? i : best), 0);
  const end = turn[turn.length - 1];
  const straight = firstTurn(g, []);
  return {
    gain_j: gainJ(g),
    instant_gain_j: instantGainJ(g),
    needed_m: neededM(g),
    end_deg: end.theta_deg,
    time_s: end.t_s,
    peak_weights: forces[peak],
    peak_deg: turn[peak].theta_deg,
    low_ms: moment(g, moves, turn[Math.round(180 / STEP_DEG)]).speed_ms,
    straight_end_deg: straight[straight.length - 1].theta_deg,
  };
}
