/**
 * The wave from ahead that tips the ship, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/roll_resonance.py` (the beat of the waves the ship meets, the
 * swing of its stability, the roll step by step, what two waves make of a small one and the lowest wave
 * that lets it grow), held to it by `simulate.test.ts`.
 *
 * Why here: the ship rolls frame by frame and the figures follow the sliders at once. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const SHIP_M = 262.0;
export const SAMPLE_SWING_M = 3.77;
export const SAMPLE_MEAN_M = 4.52;
export const SAMPLE_WAVE_M = 15.06;
export const VANISH_DEG = 65.0;
export const KNOT_M_S = 1852 / 3600;
export const SPEEDS_KN = [0.0, 25.0] as const;
export const HEADINGS_DEG = [0.0, 60.0] as const;
export const WAVES_S = [10.5, 17.0] as const;
export const HEIGHTS_M = [0.0, 15.0] as const;
export const ROLLS_S = [22.0, 34.0] as const;
export const DAMPINGS = [0.0, 0.15] as const;
export const NUDGE_DEG = 2.0;
export const STEP_S = 0.05;
export const STEPS_PER_WAVE = 60;
export const HALVINGS = 14;
export const GROWS = 1 + 1e-6;

const RAD = Math.PI / 180;
const TURN = 2 * Math.PI;

/** The engine's `Voyage`: the ship's speed, the waves' angle off the bow, their period and height, the
 *  ship's own roll period, its damping as a share of the critical one. */
export interface Voyage {
  speed_kn: number;
  heading_deg: number;
  wave_s: number;
  wave_m: number;
  roll_s: number;
  damping: number;
}

/** The engine's `Roll`: the time, the wave's phase amidships (0 a trough, π a crest), heel and rate in rad
 *  and rad/s, the largest heel so far, and whether the ship has turned over. */
export interface Roll {
  t: number;
  phase: number;
  heel: number;
  rate: number;
  largest: number;
  over: boolean;
}

/** The engine's `RollFigures`. */
export interface RollFigures {
  length_m: number;
  encounter_s: number;
  beats: number;
  swing: number;
  growth: number;
  needed_m: number | null;
}

/** The engine's `Voyage()`: a ship of the C11 class at 8 knots, straight into waves of 8 m. */
export const START: Voyage = { speed_kn: 8, heading_deg: 0, wave_s: 15.1, wave_m: 8, roll_s: 25.7, damping: 0.03 };

/** The engine's `Roll()`: heeled by a nudge, a wave trough amidships. */
export const FIRST: Roll = {
  t: 0,
  phase: 0,
  heel: NUDGE_DEG * RAD,
  rate: 0,
  largest: NUDGE_DEG * RAD,
  over: false,
};

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Voyage.__post_init__`: the same bounds, the same refusals. */
function checkVoyage(v: Voyage): void {
  if (!within(v.speed_kn, SPEEDS_KN)) throw new Error("the ship makes 0 to 25 knots");
  if (!within(v.heading_deg, HEADINGS_DEG)) throw new Error("the waves come from 0 to 60 degrees off the bow");
  if (!within(v.wave_s, WAVES_S)) throw new Error("the waves' period is 10.5 to 17 s");
  if (!within(v.wave_m, HEIGHTS_M)) throw new Error("the waves are 0 to 15 m high");
  if (!within(v.roll_s, ROLLS_S)) throw new Error("the ship rolls to and fro in 22 to 34 s");
  if (!within(v.damping, DAMPINGS)) throw new Error("the damping is 0 to 0.15 of the critical one");
}

function waveLengthM(wave_s: number): number {
  return (G * wave_s * wave_s) / (2 * Math.PI);
}

function encounterRate(v: Voyage): number {
  const omega = TURN / v.wave_s;
  return omega + (omega * omega * v.speed_kn * KNOT_M_S * Math.cos(v.heading_deg * RAD)) / G;
}

export function swing(wave_m: number): number {
  return ((SAMPLE_SWING_M / SAMPLE_MEAN_M) * wave_m) / SAMPLE_WAVE_M;
}

function growth(v: Voyage): number {
  const own = TURN / v.roll_s;
  const beat = encounterRate(v);
  const share = swing(v.wave_m);
  const h = TURN / beat / STEPS_PER_WAVE;
  const f = (t: number, y: readonly number[]) => [
    y[1],
    -2 * v.damping * own * y[1] - own * own * (1 + share * Math.cos(beat * t)) * y[0],
  ];
  let a = [1, 0];
  let b = [0, 1];
  for (let i = 0; i < STEPS_PER_WAVE; i += 1) {
    a = rk4(f, i * h, a, h);
    b = rk4(f, i * h, b, h);
  }
  const half = (a[0] + b[1]) / 2;
  const det = a[0] * b[1] - a[1] * b[0];
  const root = half * half - det;
  // Two complex multipliers share one size, the root of the determinant.
  return root < 0 ? det : (Math.abs(half) + Math.sqrt(root)) ** 2;
}

export function neededM(v: Voyage): number | null {
  let [low, high]: readonly [number, number] = HEIGHTS_M;
  if (growth({ ...v, wave_m: high }) <= GROWS) return null;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (growth({ ...v, wave_m: middle }) > GROWS) high = middle;
    else low = middle;
  }
  return high;
}

export function advance(v: Voyage, roll: Roll, steps: number): Roll {
  checkVoyage(v);
  const own = TURN / v.roll_s;
  const beat = encounterRate(v);
  const share = swing(v.wave_m);
  const vanish = VANISH_DEG * RAD;
  let y = [roll.phase, roll.heel, roll.rate];
  let { t, largest, over } = roll;
  const f = (_t: number, s: readonly number[]) => {
    const arm = s[1] * (1 - (s[1] / vanish) ** 2);
    return [beat, s[2], -2 * v.damping * own * s[2] - own * own * (1 + share * Math.cos(s[0])) * arm];
  };
  for (let i = 0; i < steps && !over; i += 1) {
    y = rk4(f, t, y, STEP_S);
    t += STEP_S;
    largest = Math.max(largest, Math.abs(y[1]));
    over = Math.abs(y[1]) >= vanish;
  }
  return { t, phase: y[0], heel: y[1], rate: y[2], largest, over };
}

export function figures(v: Voyage): RollFigures {
  checkVoyage(v);
  const encounter = TURN / encounterRate(v);
  return {
    length_m: waveLengthM(v.wave_s),
    encounter_s: encounter,
    beats: v.roll_s / encounter,
    swing: swing(v.wave_m),
    growth: growth(v),
    needed_m: neededM(v),
  };
}
