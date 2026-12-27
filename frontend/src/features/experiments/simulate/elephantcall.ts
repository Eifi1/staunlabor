/**
 * The elephants' bass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/infrasound_elephant.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader lays the lid of warm air on and takes it off, and the call's reach follows at once. No time loop. The air's
 * own damping is `bat.ts`'s, as the engine takes the bat's. Not ported: the page's start, which the page takes from the defaults.
 * A change to the model is made in Python first.
 */

import { airDbPerM } from "./bat";

const SOUND_0C_M_S = 331.3;
export const GROUND_K = 288.15;
export const LAYER_M = 100;
const CALL_DB = 117;
export const NOON_K = -1;
export const WARMER_K: readonly [number, number] = [-3, 5];
export const NEEDS_DB: readonly [number, number] = [45, 65];
export const PITCH_HZ: readonly [number, number] = [10, 500];
const FIRST_ROOT = 1.0187929716;
const ROOTS = 80;
const SERIES_FROM = 0.2;
const FARTHEST_M = 100_000;
const HALVINGS = 60;

/** The engine's `Call`: how much warmer the layer's top is than the ground, K, the level the listener needs, dB, the pitch, Hz. */
export interface Call {
  warmer_k: number;
  needs_db: number;
  pitch_hz: number;
}

/** The engine's `ElephantcallFigures`. */
export interface ElephantcallFigures {
  range_m: number;
  area_km2: number;
  times_noon: number;
  travel_s: number;
  wave_m: number;
  limit_deg: number | null;
  held: number;
  fade_db_km: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** What the engine's `Call` refuses. */
function check({ warmer_k, needs_db, pitch_hz }: Call): void {
  const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;
  if (!within(warmer_k, WARMER_K)) throw new Error("the layer's top is -3 to 5 K warmer than the ground");
  if (!within(needs_db, NEEDS_DB)) throw new Error("the listener needs 45 to 65 dB");
  if (!within(pitch_hz, PITCH_HZ)) throw new Error("the call has 10 to 500 Hz");
}

function speed(kelvin: number): number {
  return SOUND_0C_M_S * Math.sqrt(kelvin / 273.15);
}

/** The radius a flat ray bends with, m, negative where it bends upwards; `null` in even air. */
function radiusM(warmer: number): number | null {
  const c0 = speed(GROUND_K);
  const grown = speed(GROUND_K + warmer) - c0;
  return grown !== 0 ? (c0 * LAYER_M) / grown : null;
}

/** The `n`-th root of the Airy function's derivative, without its sign. */
function root(n: number): number {
  if (n === 1) return FIRST_ROOT;
  const t = (3 * Math.PI * (4 * n - 3)) / 8;
  return t ** (2 / 3) * (1 - 7 / 48 / t ** 2 + 35 / 288 / t ** 4);
}

const SUMMED = Array.from({ length: ROOTS }, (_, k) => root(k + 1));

/** What is left of the pressure of even air, `x` into the shadow along the ground. */
function shadowShare(x: number): number {
  if (x < SERIES_FROM) return 1 - (Math.sqrt(2 * Math.PI) / 8) * x ** 1.5;
  let [re, im] = [0, 0];
  for (const z of SUMMED) {
    const size = Math.exp((-x * z * Math.sqrt(3)) / 2) / z;
    re += size * Math.cos((x * z) / 2);
    im += size * Math.sin((x * z) / 2);
  }
  return Math.sqrt(Math.PI * x) * Math.hypot(re, im);
}

/** The shadow's own measure `x` for every metre along the ground. */
function intoShadow(pitch: number, radius: number): number {
  const k = (2 * Math.PI * pitch) / speed(GROUND_K);
  return ((k * radius) / 2) ** (1 / 3) / radius;
}

/** The steepest ray from the ground that stays in the layer, degrees. */
function limitDeg(warmer: number): number | null {
  if (warmer <= 0) return null;
  return (Math.acos(speed(GROUND_K) / speed(GROUND_K + warmer)) * 180) / Math.PI;
}

/** What the shadow takes a kilometre, far out, dB. */
function fadeDbPerKm(call: Call): number | null {
  const radius = radiusM(call.warmer_k);
  if (radius === null || radius > 0) return null;
  return ((1000 * 20) / Math.LN10) * (Math.sqrt(3) / 2) * FIRST_ROOT * intoShadow(call.pitch_hz, -radius);
}

/** How many times stronger the lid makes the call so far along the ground; one where it holds nothing or not yet enough. */
function heldTimes(warmer: number, metres: number): number {
  return Math.max(1, (metres * Math.sin(radians(limitDeg(warmer) ?? 0))) / LAYER_M);
}

/** How loud the call is at the ground so far from the mouth, dB. */
export function levelDb(call: Call, metres: number): number {
  const even = CALL_DB - 20 * Math.log10(metres) - airDbPerM(call.pitch_hz / 1000) * metres;
  const radius = radiusM(call.warmer_k);
  if (radius === null) return even;
  if (radius < 0) return even + 20 * Math.log10(shadowShare(intoShadow(call.pitch_hz, -radius) * metres));
  return even + 10 * Math.log10(heldTimes(call.warmer_k, metres));
}

/** How far from the mouth the call has sunk to the level the listener needs, m. */
function rangeM(call: Call): number {
  let [near, far] = [1, FARTHEST_M];
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (near + far) / 2;
    if (levelDb(call, middle) >= call.needs_db) near = middle;
    else far = middle;
  }
  return near;
}

/** The circle's height over the ground, its middle `radius` below it, or above where that is negative. */
function onArc(radius: number, angle: number, metres: number): number {
  const half = Math.sqrt((radius / Math.cos(angle)) ** 2 - (metres - radius * Math.tan(angle)) ** 2);
  return Math.max(0, radius > 0 ? half - radius : -radius - half);
}

/** How high the ray is that left the ground at this angle, so far along. */
export function rayHeightM(warmer: number, angleDeg: number, metres: number): number {
  const angle = radians(angleDeg);
  const slope = Math.tan(angle);
  const radius = radiusM(warmer);
  if (radius === null) return metres * slope;
  if (radius > 0 && angleDeg <= (limitDeg(warmer) ?? 0))
    return onArc(radius, angle, slope > 0 ? metres % (2 * radius * slope) : 0);
  const middle = radius * slope;
  const top = Math.sqrt((radius / Math.cos(angle)) ** 2 - (radius + LAYER_M) ** 2);
  const out = radius > 0 ? middle - top : middle + top;
  if (metres <= out) return onArc(radius, angle, metres);
  return LAYER_M + ((metres - out) * top) / Math.abs(radius + LAYER_M);
}

export function figures(call: Call): ElephantcallFigures {
  check(call);
  const heard = rangeM(call);
  return {
    range_m: heard,
    area_km2: Math.PI * (heard / 1000) ** 2,
    times_noon: heard / rangeM({ ...call, warmer_k: NOON_K }),
    travel_s: heard / speed(GROUND_K),
    wave_m: speed(GROUND_K) / call.pitch_hz,
    limit_deg: limitDeg(call.warmer_k),
    held: heldTimes(call.warmer_k, heard),
    fade_db_km: fadeDbPerKm(call),
  };
}
