/**
 * A ton of stone on water, in the browser: a port of `backend/staunlabor/domain/experiments/floating_granite_ball.py` — the ball's weight and
 * the pressure that carries it, the film in creeping flow and the one with the water's inertia, the push of a hand and how the turning dies
 * away — held to it by `simulate.test.ts`.
 *
 * Why here: the ball turns frame by frame while the reader pushes it, stops the pump and moves the sliders. Closed forms, no time loop. A
 * change to the model is made in Python first.
 */

import { G, SOLID_BALL_INERTIA } from "./constants";

const GRANITE_KG_M3 = 2750.0;
const WATER_PA_S = 1.0e-3;
const WATER_KG_M3 = 1000.0;
const FRICTION = 0.6;
export const RIM_RAD = (35 * Math.PI) / 180;
export const INLET_RAD = 0.05;
export const PUSH_S = 3.0;
export const WATCH_S = 1800.0;
export const MEASURED_FILM_M = [0.3e-3, 0.05e-3] as const;
export const MEASURED_TAU_S = 220.0;
export const MEASURED_FOR_S = 290.0;
export const DIAMETER_M = [0.6, 2.7] as const;
export const FLOW_L_MIN = [0.0, 200.0] as const;
export const PUSH_N = [10.0, 100.0] as const;

const COS = Math.cos(RIM_RAD);
const SIN = Math.sin(RIM_RAD);
const CAP = 2 / 3 - COS + COS ** 3 / 3;

/** About a level axis, as a wheel rolls, or an upright one, as a top spins. */
export type Axis = "level" | "upright";

/** The engine's `Fountain`: the ball's diameter, the pump (naught: off), the hand's push, the axis. */
export interface Fountain {
  diameter_m: number;
  flow_l_min: number;
  push_n: number;
  axis: Axis;
}

/** The engine's `FountainFigures`; `null` where only the pump's water gives one. */
export interface FountainFigures {
  mass_kg: number;
  weight_n: number;
  buoyancy_share: number;
  mean_pa: number;
  film_m: number | null;
  estimate_m: number | null;
  most_flow_l_min: number;
  friction_n: number;
  pushed_rad_s: number;
  hold_n: number;
  tau_s: number | null;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Fountain.__post_init__`: the same bounds, the same refusals. */
function checkFountain(ball: Fountain): void {
  if (!within(ball.diameter_m, DIAMETER_M)) throw new Error("the ball is 0.6 to 2.7 m across");
  if (!within(ball.flow_l_min, FLOW_L_MIN)) throw new Error("the pump presses 0 to 200 L/min");
  if (!within(ball.push_n, PUSH_N)) throw new Error("the hand pushes with 10 to 100 N");
  if (ball.axis !== "level" && ball.axis !== "upright")
    throw new Error("the ball turns about a level or an upright axis");
}

const massKg = (ball: Fountain) => (4 / 3) * Math.PI * (ball.diameter_m / 2) ** 3 * GRANITE_KG_M3;

/** `A`: the film's push upward is `A·Q/h³`. */
const lift = (ball: Fountain) => 6 * WATER_PA_S * (ball.diameter_m / 2) ** 2 * (1 - COS);

/** `B`: the inertia's pull downward is `B·Q²/h²`. */
function pull(): number {
  const inlet = Math.sin(INLET_RAD);
  return ((27 * WATER_KG_M3) / (140 * Math.PI)) * (2 * Math.log(SIN / inlet) - 1 + (inlet / SIN) ** 2);
}

/** The film in creeping flow and the one with the water's inertia (the engine's `film_m` and `estimate_m`); none with the pump off. */
export function films(ball: Fountain): { film_m: number | null; estimate_m: number | null } {
  checkFountain(ball);
  if (ball.flow_l_min === 0) return { film_m: null, estimate_m: null };
  const flow = ball.flow_l_min / 60_000;
  const weight = massKg(ball) * G;
  const p = (pull() * flow * flow) / weight;
  const q = (lift(ball) * flow) / weight;
  const root = Math.sqrt(p / 3);
  return { film_m: q ** (1 / 3), estimate_m: 2 * root * Math.sinh(Math.asinh(q / (2 * root ** 3)) / 3) };
}

/** The flow at which the estimated film is thickest. */
function mostFlowLMin(ball: Fountain): number {
  const [a, b] = [lift(ball), pull()];
  const thickest = ((a * a) / (4 * b * massKg(ball) * G)) ** (1 / 4);
  return (60_000 * a) / (2 * b * thickest);
}

/** The pressure above the air's at an angle from the lowest point, between the inlet's edge and the rim; naught with the pump off. */
export function pressurePa(ball: Fountain, angleRad: number): number {
  if (!within(angleRad, [INLET_RAD, RIM_RAD])) {
    throw new Error("a place in the socket is from the inlet's edge to the rim");
  }
  const film = films(ball).film_m;
  if (film === null) return 0.0;
  const ratio = ((1 - COS) * Math.sin(angleRad)) / ((1 - Math.cos(angleRad)) * SIN);
  return ((6 * WATER_PA_S * ball.flow_l_min) / 60_000 / (Math.PI * film ** 3)) * Math.log(ratio);
}

/** `I/c`. */
function tauS(ball: Fountain): number | null {
  const film = films(ball).film_m;
  if (film === null) return null;
  const shape = ball.axis === "upright" ? 2 * Math.PI * CAP : 2 * Math.PI * (1 - COS) - Math.PI * CAP;
  return (SOLID_BALL_INERTIA * massKg(ball) * film) / (WATER_PA_S * (ball.diameter_m / 2) ** 2 * shape);
}

/** How fast the ball turns, rad/s, `tS` after a push of `pushS` began at `omegaRadS`; it stands with the pump off. */
export function course(ball: Fountain, omegaRadS: number, pushS: number, tS: number): number {
  if (![omegaRadS, pushS, tS].every((v) => Number.isFinite(v) && v >= 0)) {
    throw new Error("a turning, a push and a moment are naught or more");
  }
  const tau = tauS(ball);
  if (tau === null) return 0.0;
  const towards = (ball.push_n * tau) / ((SOLID_BALL_INERTIA * massKg(ball) * ball.diameter_m) / 2);
  const pushed = Math.min(pushS, tS);
  const omega = towards + (omegaRadS - towards) * Math.exp(-pushed / tau);
  return omega * Math.exp(-(tS - pushed) / tau);
}

/** The page's numbers for `ball`. */
export function figures(ball: Fountain): FountainFigures {
  const { film_m, estimate_m } = films(ball);
  const mass = massKg(ball);
  const radius = ball.diameter_m / 2;
  const tau = tauS(ball);
  const pushed = course(ball, 0.0, PUSH_S, PUSH_S);
  return {
    mass_kg: mass,
    weight_n: mass * G,
    buoyancy_share: ((((2 + COS) * (1 - COS) ** 2) / 4) * WATER_KG_M3) / GRANITE_KG_M3,
    mean_pa: (mass * G) / (Math.PI * (radius * SIN) ** 2),
    film_m,
    estimate_m,
    most_flow_l_min: mostFlowLMin(ball),
    friction_n: FRICTION * mass * G,
    pushed_rad_s: pushed,
    hold_n: tau === null ? 0.0 : (SOLID_BALL_INERTIA * mass * radius * pushed) / tau,
    tau_s: tau,
  };
}
