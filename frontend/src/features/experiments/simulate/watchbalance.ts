/**
 * The balance wheel of a watch, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/balance_wheel.py` — the spring for the beat, what a heavy spot on the rim and what
 * the temperature make of the rate, and where the wheel is — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the wheel swings. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

const { PI, cos, sin } = Math;

const INERTIA = 1.5e-9;
const G = 9.80665;
const DAY_S = 86_400.0;
const MONTH_DAYS = 30;
const STILL_DEG = 3.8317059702075125 * (180 / PI);
const STEEL_ELASTIC = -200e-6;
const STEEL_EXPANSION = 10.8e-6;
const BRASS_EXPANSION = 17e-6;
const RIGHT_C = 20.0;
const ALLOY_LINE = 4 / 32;
const ALLOY_BEND = -9 / 256;
export const BEATS = [18_000, 21_600, 28_800, 36_000] as const;
export const AMPLITUDE_DEG: readonly [number, number] = [100.0, 340.0];
export const IMBALANCE_UG_CM: readonly [number, number] = [0.0, 20.0];
export const TURN_DEG: readonly [number, number] = [0.0, 360.0];
export const TEMPERATURE_C: readonly [number, number] = [4.0, 36.0];
const POINTS = 48;

export type Posture = "upright" | "flat";
export type Spring = "alloy" | "steel";

/** The engine's `Watch`. */
export interface Watch {
  amplitude_deg: number;
  imbalance_ug_cm: number;
  turn_deg: number;
  posture: Posture;
  beats_h: number;
  temperature_c: number;
  spring: Spring;
}

/** The engine's `BalanceFigures`: rates in seconds a day, more is fast. */
export interface BalanceFigures {
  hz: number;
  stiffness_nnm: number;
  share: number;
  still_deg: number;
  spot_s: number;
  over_s: number;
  warmth_s: number;
  rate_s: number;
  month_s: number;
}

function check(watch: Watch): void {
  const bounds: [number, readonly [number, number], string][] = [
    [watch.amplitude_deg, AMPLITUDE_DEG, "the wheel swings 100 to 340 degrees to each side"],
    [watch.imbalance_ug_cm, IMBALANCE_UG_CM, "the wheel is out of balance by 0 to 20 µg·cm"],
    [watch.turn_deg, TURN_DEG, "the watch is turned by 0 to 360 degrees"],
    [watch.temperature_c, TEMPERATURE_C, "the watch is 4 to 36 °C warm"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(says);
  }
  if (watch.posture !== "upright" && watch.posture !== "flat") throw new Error("the watch is upright or flat");
  if (!BEATS.some((beats) => beats === watch.beats_h)) {
    throw new Error("the watch beats 18 000, 21 600, 28 800 or 36 000 times an hour");
  }
  if (watch.spring !== "alloy" && watch.spring !== "steel") throw new Error("the spring is of alloy or of steel");
}

/** `J₁(x) = (1/π)·∫₀^π cos(τ − x·sin τ) dτ`, the midpoint rule. */
function besselJ1(x: number): number {
  let total = 0;
  for (let j = 0; j < POINTS; j += 1) {
    const tau = (PI * (j + 0.5)) / POINTS;
    total += cos(tau - x * sin(tau));
  }
  return total / POINTS;
}

function warmthS(spring: Spring, warmer: number): number {
  if (spring === "alloy") return ALLOY_LINE * warmer + ALLOY_BEND * warmer ** 2;
  const longer = (2 * BRASS_EXPANSION - 3 * STEEL_EXPANSION - STEEL_ELASTIC) / 2;
  return -DAY_S * longer * warmer;
}

/** The page's numbers. */
export function figures(watch: Watch): BalanceFigures {
  check(watch);
  const hz = watch.beats_h / 7200;
  const stiffness = INERTIA * (2 * PI * hz) ** 2;
  const share = (watch.imbalance_ug_cm * 1e-11 * G) / stiffness;
  const swing = (watch.amplitude_deg * PI) / 180;
  const lean = watch.posture === "upright" ? cos((watch.turn_deg * PI) / 180) : 0;
  const spot_s = (DAY_S * share * lean * besselJ1(swing)) / swing;
  const warmth_s = warmthS(watch.spring, watch.temperature_c - RIGHT_C);
  const rate_s = spot_s + warmth_s;
  return {
    hz,
    stiffness_nnm: stiffness * 1e9,
    share,
    still_deg: STILL_DEG,
    spot_s,
    over_s: 0 - spot_s,
    warmth_s,
    rate_s,
    month_s: MONTH_DAYS * rate_s,
  };
}

/** Where the wheel is `t` seconds after it passed the middle, °. */
export function wheelDeg(watch: Watch, t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("time is counted from the middle of a swing");
  return watch.amplitude_deg * sin(((2 * PI * watch.beats_h) / 7200) * t);
}
