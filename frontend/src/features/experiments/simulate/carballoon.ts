/**
 * The balloon that leans forwards, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/balloon_in_car.py` (the balloon's and the ball's swing in a car that speeds up,
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the drive is the reader's, and every move of a slider is worked out anew. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

const AIR_KG_M3 = 1.2041;
const HELIUM_KG_M3 = (0.1786 * 273.15) / 293.15;
const SKIN_KG = 0.003;
const BALL_KG = 0.08;
export const BALL_M = 0.06;
const DRAG = 0.47;
export const CABIN_M = 2.5;
const BEND_SPEED_MS = 50 / 3.6;
export const STEP_S = 0.01;
export const AFTER_S = 6;

/** The engine's `Drive`. */
export interface Drive {
  accel_ms2: number;
  push_s: number;
  string_m: number;
  diameter_m: number;
}

/** The engine's `Track`. */
export interface Track {
  balloon_deg: number[];
  ball_deg: number[];
}

/** The engine's `CarballoonFigures`. */
export interface CarballoonFigures {
  lean_deg: number;
  slope_percent: number;
  pressure_pa: number;
  lift_g: number;
  period_s: number;
  balloon_peak_deg: number;
  ball_peak_deg: number;
  bend_m: number | null;
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Drive.__post_init__`: the same bounds, the same refusals. */
function checkDrive(drive: Drive): void {
  if (!within(drive.accel_ms2, -8, 8)) throw new RangeError("the car speeds up by -8 to 8 m/s²");
  if (!within(drive.push_s, 0.5, 20)) throw new RangeError("the push lasts 0.5 to 20 s");
  if (!within(drive.string_m, 0.3, 1)) throw new RangeError("the string is 0.3 to 1 m long");
  if (!within(drive.diameter_m, 0.24, 0.5)) throw new RangeError("the balloon is 0.24 to 0.5 m across");
}

const volumeM3 = (diameter: number) => (Math.PI * diameter ** 3) / 6;
const balloonKg = (diameter: number) => SKIN_KG + HELIUM_KG_M3 * volumeM3(diameter);

/** `k/l` and `c` of the swing's equation for one body on its string. */
function coefficients(mass: number, diameter: number, string: number): [number, number] {
  const air = AIR_KG_M3 * volumeM3(diameter);
  const moved = mass + air / 2;
  const area = (Math.PI * diameter ** 2) / 4;
  return [Math.abs(air - mass) / (moved * string), (AIR_KG_M3 * DRAG * area * string) / (2 * moved)];
}

/** The string's lean `φ`, degrees, after every step. */
function swing(drive: Drive, [pull, drag]: [number, number]): number[] {
  const pushed = Math.round(drive.push_s / STEP_S);
  const steps = pushed + Math.round(AFTER_S / STEP_S);
  const rates = (a: number) => (_t: number, y: readonly number[]) => {
    const [lean, turn] = y;
    return [turn, pull * (a * Math.cos(lean) - G * Math.sin(lean)) - drag * Math.abs(turn) * turn];
  };
  const [pushing, cruising] = [rates(drive.accel_ms2), rates(0)];
  let state = [0, 0];
  const leans = [0];
  for (let step = 0; step < steps; step += 1) {
    state = rk4(step < pushed ? pushing : cruising, step * STEP_S, state, STEP_S);
    leans.push(degrees(state[0]));
  }
  return leans;
}

/** Both strings' leans, degrees, every `STEP_S` from the start of the push. */
export function track(drive: Drive): Track {
  checkDrive(drive);
  return {
    balloon_deg: swing(drive, coefficients(balloonKg(drive.diameter_m), drive.diameter_m, drive.string_m)),
    ball_deg: swing(drive, coefficients(BALL_KG, BALL_M, drive.string_m)),
  };
}

/** The page's numbers for one drive. */
export function figures(drive: Drive): CarballoonFigures {
  const a = drive.accel_ms2;
  const swung = track(drive);
  const pushed = Math.round(drive.push_s / STEP_S) + 1;
  const furthest = (leans: number[]) =>
    leans.slice(0, pushed).reduce((most, lean) => (Math.abs(lean) > Math.abs(most) ? lean : most), 0);
  const balloon = balloonKg(drive.diameter_m);
  const [pull] = coefficients(balloon, drive.diameter_m, drive.string_m);
  return {
    lean_deg: degrees(Math.atan2(a, G)),
    slope_percent: (100 * a) / G,
    pressure_pa: AIR_KG_M3 * a * CABIN_M,
    lift_g: 1000 * (AIR_KG_M3 * volumeM3(drive.diameter_m) - balloon),
    period_s: (2 * Math.PI) / Math.sqrt(pull * Math.hypot(G, a)),
    balloon_peak_deg: furthest(swung.balloon_deg),
    ball_peak_deg: furthest(swung.ball_deg),
    bend_m: a !== 0 ? BEND_SPEED_MS ** 2 / Math.abs(a) : null,
  };
}
