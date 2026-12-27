/**
 * When the front wheel rises, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/motorbike_wheelie.py` (the wheels' loads as a bike speeds up or brakes, the
 * pushes at which a wheel lifts, the tyres' grip, the turn after the lift, and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the bike and the push are the reader's, and every move of a slider is worked out anew. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

const GYRATION_M = 0.5;
const POWER_MS = 50 / 3.6;
const STEP_S = 1e-3;
const SAMPLE_STEPS = 20;
const MOST_MS2 = 20.0;
/** The speed a braking run starts from, m/s: the drawing's road needs it too. */
export const BRAKE_FROM_MS = 25.0;
/** The longest run, s. */
const RUN_S = 3.0;

/** The engine's `Machine`: the wheelbase, where the centre of mass is, the mass and the grip. */
export interface Machine {
  wheelbase_m: number;
  centre_m: number;
  height_m: number;
  mass_kg: number;
  grip: number;
}

/** The engine's `WheelieFigures`. */
export interface WheelieFigures {
  real_ms2: number;
  slips: boolean;
  liftoff_ms2: number;
  tip_ms2: number;
  grip_drive_ms2: number;
  grip_brake_ms2: number;
  lifts: "front" | "rear" | "none";
  front_n: number;
  rear_n: number;
  foot_m: number;
  balance_rad: number;
  nose_balance_rad: number;
  hold_half_ms2: number;
  power_w: number;
}

/** The engine's `Run`: `[t, θ, θ′]` every 20 ms and at the end, and why it ended. */
export interface Run {
  samples: [number, number, number][];
  ending: "balance" | "stopped" | "time";
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
function checkMachine(m: Machine): void {
  if (!within(m.wheelbase_m, 0.8, 3)) throw new RangeError("the wheels stand 0.8 to 3 m apart");
  if (!within(m.centre_m, 0.05, m.wheelbase_m - 0.05))
    throw new RangeError("the centre of mass lies between the wheels, 5 cm from either at least");
  if (!within(m.height_m, 0.2, 2)) throw new RangeError("the centre of mass is 0.2 to 2 m up");
  if (!within(m.mass_kg, 10, 2000)) throw new RangeError("bike and rider weigh 10 to 2000 kg");
  if (!within(m.grip, 0.05, 2)) throw new RangeError("the grip is 0.05 to 2");
}

/** The most one tyre's grip gives, the centre `leverM` from its foot. */
function gripMs2(m: Machine, leverM: number): number {
  if (m.grip * m.height_m >= leverM) return m.grip * G;
  return (m.grip * G * (m.wheelbase_m - leverM)) / (m.wheelbase_m - m.grip * m.height_m);
}

/** The lifting turn's lever arms: the centre's distance from the foot it turns about, its angle over the road there
 *  and the push, without its sign. */
function turnOf(m: Machine, aMs2: number): [number, number, number] {
  const lever = aMs2 >= 0 ? m.centre_m : m.wheelbase_m - m.centre_m;
  return [Math.hypot(lever, m.height_m), Math.atan2(m.height_m, lever), Math.abs(aMs2)];
}

/** `θ″`: the pitch's acceleration with the centre `angle` over the road, rad/s². */
function turning(r: number, angle: number, push: number): number {
  return (r * (push * Math.sin(angle) - G * Math.cos(angle))) / (GYRATION_M ** 2 + r * r);
}

/** `g·cot(φ + θ)`: the acceleration that holds the front wheel `pitchRad` up. */
export function holdMs2(m: Machine, pitchRad: number): number {
  if (!within(pitchRad, 0, Math.PI / 2)) throw new RangeError("the bike stands between level and upright");
  const angle = Math.atan2(m.height_m, m.centre_m) + pitchRad;
  return (G * Math.cos(angle)) / Math.sin(angle);
}

/** The page's numbers for `m` with `askedMs2` of throttle, or brake if negative. */
export function figures(m: Machine, askedMs2: number): WheelieFigures {
  checkMachine(m);
  if (!within(askedMs2, -MOST_MS2, MOST_MS2)) throw new RangeError("the push is at most 20 m/s² either way");
  const [drive, brake] = [gripMs2(m, m.centre_m), gripMs2(m, m.wheelbase_m - m.centre_m)];
  const a = Math.max(-brake, Math.min(drive, askedMs2));
  const up = (G * m.centre_m) / m.height_m;
  const over = (G * (m.wheelbase_m - m.centre_m)) / m.height_m;
  const lifts = a > up ? "front" : -a > over ? "rear" : "none";
  let front = (m.mass_kg * (G * m.centre_m - a * m.height_m)) / m.wheelbase_m;
  let rear = (m.mass_kg * (G * (m.wheelbase_m - m.centre_m) + a * m.height_m)) / m.wheelbase_m;
  if (lifts !== "none") {
    const [r, angle, push] = turnOf(m, a);
    const carries = m.mass_kg * (G + turning(r, angle, push) * r * Math.cos(angle));
    [front, rear] = lifts === "front" ? [0, carries] : [carries, 0];
  }
  const balance = Math.atan2(m.centre_m, m.height_m);
  return {
    real_ms2: a,
    slips: a !== askedMs2,
    liftoff_ms2: up,
    tip_ms2: over,
    grip_drive_ms2: drive,
    grip_brake_ms2: brake,
    lifts,
    front_n: front,
    rear_n: rear,
    foot_m: m.centre_m - (m.height_m * a) / G,
    balance_rad: balance,
    nose_balance_rad: Math.atan2(m.wheelbase_m - m.centre_m, m.height_m),
    hold_half_ms2: holdMs2(m, balance / 2),
    power_w: m.mass_kg * up * POWER_MS,
  };
}

/** The push held from level: until the balance point, until a braking bike has stopped, or for `RUN_S`. */
export function run(m: Machine, askedMs2: number): Run {
  const f = figures(m, askedMs2);
  const [r, angle0, push] = turnOf(m, f.real_ms2);
  const top = Math.PI / 2 - angle0;
  const stops = f.real_ms2 < 0 ? BRAKE_FROM_MS / push : Infinity;
  const end = Math.min(RUN_S, stops);
  const rates = (_t: number, y: readonly number[]) => [y[1], turning(r, angle0 + y[0], push)];
  let y = [0, 0];
  const samples: [number, number, number][] = [[0, 0, 0]];
  let [n, t] = [0, 0];
  while (t < end) {
    const h = Math.min(STEP_S, end - t);
    const after = f.lifts === "none" ? y : rk4(rates, t, y, h);
    if (after[0] >= top) {
      // The share of the step that ends at the balance point, halved out.
      let [low, high] = [0, h];
      for (let i = 0; i < 40; i += 1) {
        const mid = (low + high) / 2;
        if (rk4(rates, t, y, mid)[0] < top) low = mid;
        else high = mid;
      }
      y = rk4(rates, t, y, high);
      samples.push([t + high, y[0], y[1]]);
      return { samples, ending: "balance" };
    }
    y = after;
    n += 1;
    t = Math.min(end, n * STEP_S);
    if (n % SAMPLE_STEPS === 0 || t >= end) samples.push([t, y[0], y[1]]);
  }
  return { samples, ending: stops <= RUN_S ? "stopped" : "time" };
}
