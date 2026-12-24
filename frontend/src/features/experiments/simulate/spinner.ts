/**
 * The spinner in the hand, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hand_spinner.py` — the moment of inertia, the three brakes, the speed
 * after so many seconds and the stop in closed form, the turns and the brakes' shares of the energy by Simpson's
 * rule, and the torque the turning hand feels — held to it by `simulate.test.ts`.
 *
 * Why here: the spinner runs down before the reader's eyes, and the curve follows every slider at once. Not
 * ported: the measured spinner's speed at the start, which only the engine's test needs. A change to the model is
 * made in Python first.
 */

export const G0 = 9.80665;
export const WEIGHTS = 3;
export const WEIGHT_RADIUS_M = 0.011;
export const BODY_KG = 0.015;
export const START_WEIGHT_G = 12.0;
export const START_DISTANCE_MM = 28.0;
export const SEA_KPA = 101.325;
export const THIN_KPA = 17.0;
export const SLOW_CONST = 0.28;
export const SLOW_LINEAR = 0.0128;
export const SLOW_SQUARE = 2.7e-4;
type Pair = readonly [number, number];
export const READ_AIR: readonly Pair[] = [
  [0, 110],
  [10, 76],
  [20, 55],
  [30, 40],
  [40, 31],
  [50, 23],
  [60, 17],
  [70, 9],
  [79, 2],
];
export const READ_THIN: readonly Pair[] = [
  [0, 110],
  [10, 87],
  [20, 69],
  [30, 55],
  [40, 44],
  [50, 36],
  [60, 29],
  [70, 24],
  [80, 20],
  [90, 16],
  [100, 12],
  [110, 7],
  [118, 3],
];
export const GRIP_M = 0.02;
export const WEIGHT_G: Pair = [2.0, 40.0];
export const DISTANCE_MM: Pair = [22.0, 45.0];
export const START_RPM: Pair = [100.0, 3000.0];
export const AIR_KPA: Pair = [0.0, SEA_KPA];
export const BEARING: Pair = [0.25, 3.0];
export const TURN_S: Pair = [0.2, 2.0];
export const STEPS = 400;

/** The engine's `Setup`. */
export interface Setup {
  weight_g: number;
  distance_mm: number;
  start_rpm: number;
  air_kpa: number;
  bearing: number;
  turn_s: number;
}

/** The engine's `SpinnerFigures`. */
export interface SpinnerFigures {
  inertia_kg_m2: number;
  stop_s: number;
  turns: number;
  energy_j: number;
  bearing_share: number;
  air_share: number;
  air_to_bearing: number;
  torque_n_m: number;
  torque_g: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [number, Pair, string][] = [
    [s.weight_g, WEIGHT_G, "a weight in grams"],
    [s.distance_mm, DISTANCE_MM, "the distance in millimetres"],
    [s.start_rpm, START_RPM, "the start in turns a minute"],
    [s.air_kpa, AIR_KPA, "the air in kilopascals"],
    [s.bearing, BEARING, "the bearing's braking"],
    [s.turn_s, TURN_S, "the hand's time in seconds"],
  ];
  for (const [value, [low, high], name] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const radS = (rpm: number) => (rpm * 2 * Math.PI) / 60;

function inertia(weightG: number, distanceMm: number): number {
  const m = weightG / 1000;
  const d = distanceMm / 1000;
  return WEIGHTS * ((m * WEIGHT_RADIUS_M ** 2) / 2 + m * d ** 2) + (BODY_KG * d ** 2) / 2;
}

function rates(s: Setup): [number, number, number] {
  const light = inertia(START_WEIGHT_G, START_DISTANCE_MM) / inertia(s.weight_g, s.distance_mm);
  const air = (s.air_kpa / SEA_KPA) * (s.distance_mm / START_DISTANCE_MM) ** 3;
  return [SLOW_CONST * s.bearing * light, SLOW_LINEAR * s.bearing * light, SLOW_SQUARE * air * light];
}

function stretched(d: number, t: number): number {
  if (Math.abs(d) * t * t < 1e-8) return t * (1 - (d * t * t) / 3);
  const root = Math.sqrt(Math.abs(d));
  return (d > 0 ? Math.tanh(root * t) : Math.tan(root * t)) / root;
}

function stopS(s: Setup): number {
  const [a, b, c] = rates(s);
  const w0 = radS(s.start_rpm);
  const d = (b * b) / 4 - a * c;
  const reach = w0 / (a + (b * w0) / 2);
  if (Math.abs(d) * reach * reach < 1e-8) return reach * (1 + (d * reach * reach) / 3);
  const root = Math.sqrt(Math.abs(d));
  return (d > 0 ? Math.atanh(root * reach) : Math.atan(root * reach)) / root;
}

/** The angular speed `t` seconds after the flick, rad/s, naught once the spinner stands. */
export function speed(s: Setup, t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or more");
  if (t >= stopS(s)) return 0;
  const [a, b, c] = rates(s);
  const w0 = radS(s.start_rpm);
  const q = stretched((b * b) / 4 - a * c, t);
  return Math.max(0, (w0 - (a + (b * w0) / 2) * q) / (1 + (b / 2 + c * w0) * q));
}

/** The page's figures for a setup. */
export function figures(s: Setup): SpinnerFigures {
  checkSetup(s);
  const i = inertia(s.weight_g, s.distance_mm);
  const [a, b, c] = rates(s);
  const w0 = radS(s.start_rpm);
  const stop = stopS(s);
  const step = stop / STEPS;
  let angle = 0;
  let bearing = 0;
  let air = 0;
  for (let k = 0; k <= STEPS; k += 1) {
    const w = speed(s, k * step);
    const part = ((k === 0 || k === STEPS ? 1 : k % 2 ? 4 : 2) * step) / 3;
    angle += part * w;
    bearing += part * w * (a + b * w);
    air += part * w * c * w * w;
  }
  const energy = (i * w0 * w0) / 2;
  const torque = (i * w0 * Math.PI) / s.turn_s;
  return {
    inertia_kg_m2: i,
    stop_s: stop,
    turns: angle / (2 * Math.PI),
    energy_j: energy,
    bearing_share: (i * bearing) / energy,
    air_share: (i * air) / energy,
    air_to_bearing: (c * w0 * w0) / (a + b * w0),
    torque_n_m: torque,
    torque_g: (torque / GRIP_M / G0) * 1000,
  };
}
