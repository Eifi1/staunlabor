/**
 * Hearing the sea floor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sea_sounding.py`: the nearest ground in an echo sounder's beam over a trough, a
 * mountain and a slope, the time until its echo by Mackenzie's speed of sound, and every call on the way across, held to it
 * by `simulate.test.ts`. The speed at 35 parts per thousand of salt is the whale's port (`./whalesong`), as in the engine.
 *
 * Why here: the map answers every slider, and the ship calls 41 times on its way. A change to the model is made in Python
 * first.
 */

import { DEEP_C, speed } from "./whalesong";

export type Ground = "trough" | "mount" | "slope";
export const GROUNDS = ["trough", "mount", "slope"] as const;

export const DEPTH_RANGE = [100.0, 5000.0] as const;
export const BEAM_RANGE = [2.0, 60.0] as const;
export const SURFACE_RANGE = [2.0, 30.0] as const;
export const SALT_RANGE = [25.0, 40.0] as const;
export const PLACE_RANGE = [-1.0, 1.0] as const;
export const TILT_RANGE = [0.0, 25.0] as const;
export const CALLS = 41;
/** Height and half width, in depths of the plain. */
const TROUGH = [0.3, 0.15] as const;
const MOUNT = [0.4, 0.4] as const;
const ROUND_MS = 1500.0;
const SIDE_ANGLES = 30;
const HALVINGS = 45;
const STRIPS = 100;
/** Mackenzie's two terms of the salt, the salt they count from, and how fast the warmth fades with depth, m. */
const SALT_TERMS = [1.34, -1.025e-2] as const;
const SALINITY = 35.0;
const FADE_M = 500.0;

/** The engine's `Sounding`: the ground; the plain's depth, m; the beam's full width, degrees; the water's warmth on top, °C;
 *  the salt, parts per thousand; the ship's place, in depths of the plain; the slope, degrees. */
export interface Sounding {
  ground: Ground;
  depth_m: number;
  beam_deg: number;
  surface_c: number;
  salt: number;
  place: number;
  tilt_deg: number;
}

/** The engine's `Echo`: one call. */
export interface Echo {
  place: number;
  under_m: number;
  echo_m: number;
  aside_m: number;
  hit_m: number;
  time_s: number;
}

/** The engine's `SoundingFigures`. */
export interface SoundingFigures {
  now: Echo;
  top_ms: number;
  mean_ms: number;
  round_m: number;
  spot_m: number;
  deepest_m: number;
  deepest_echo_m: number;
  steepest_deg: number;
  steepest_echo_deg: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!Number.isFinite(value) || value < low || value > high) throw new Error(message);
}

/** The engine's `Sounding.__post_init__`: its refusals, word for word. */
function checkSounding(s: Sounding): void {
  if (!GROUNDS.includes(s.ground)) throw new Error("the ground is a trough, a mountain or a slope");
  within(s.depth_m, DEPTH_RANGE, "the plain's depth is 100 to 5000 m");
  within(s.beam_deg, BEAM_RANGE, "the beam's width is 2 to 60 degrees");
  within(s.surface_c, SURFACE_RANGE, "the water's warmth on top is 2 to 30 °C");
  within(s.salt, SALT_RANGE, "the salt is 25 to 40 parts per thousand");
  within(s.place, PLACE_RANGE, "the ship's place is -1 to 1 depths");
  within(s.tilt_deg, TILT_RANGE, "the slope is 0 to 25 degrees");
}

/** The ground at `x`, both in depths of the plain: how deep it is, and how it falls (downwards positive). */
export function groundAt(s: Sounding, x: number): [number, number] {
  if (s.ground === "slope") {
    const fall = Math.tan(radians(s.tilt_deg));
    return [1 + fall * x, fall];
  }
  const [height, width] = s.ground === "trough" ? TROUGH : ([-MOUNT[0], MOUNT[1]] as const);
  const bell = height * Math.exp((-x * x) / (2 * width * width));
  return [1 + bell, (-x / (width * width)) * bell];
}

/** Where `beyond` turns true between `low` and `high`; an end, if it never or always is. */
function halve(beyond: (x: number) => boolean, low: number, high: number): number {
  let [a, b] = [low, high];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (a + b) / 2;
    if (beyond(mid)) b = mid;
    else a = mid;
  }
  return (a + b) / 2;
}

/** How far the ground is from the ship along `angle` off straight down, in depths of the plain. */
function reachAt(s: Sounding, place: number, angle: number): number {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return halve((r) => r * cos > groundAt(s, place + r * sin)[0], 0, 2);
}

/** The nearest ground in the beam: how far, in depths of the plain, and at which angle off straight down. */
export function nearest(s: Sounding, place: number, beamDeg: number): [number, number] {
  const half = radians(beamDeg / 2);
  const angles = Array.from({ length: 2 * SIDE_ANGLES + 1 }, (_, i) => (half * (i - SIDE_ANGLES)) / SIDE_ANGLES);
  const reaches = angles.map((angle) => reachAt(s, place, angle));
  const best = reaches.indexOf(Math.min(...reaches));
  const receding = (angle: number) => {
    const fall = groundAt(s, place + reachAt(s, place, angle) * Math.sin(angle))[1];
    return Math.sin(angle) + Math.cos(angle) * fall > 0;
  };
  const angle = halve(receding, angles[Math.max(0, best - 1)], angles[Math.min(2 * SIDE_ANGLES, best + 1)]);
  return [reachAt(s, place, angle), angle];
}

/** Mackenzie's equation with its two terms of the salt, m/s. */
function soundMs(s: Sounding, depthM: number): number {
  const warmth = DEEP_C + (s.surface_c - DEEP_C) * Math.exp(-depthM / FADE_M);
  return speed(s.surface_c, depthM) + (SALT_TERMS[0] + SALT_TERMS[1] * warmth) * (s.salt - SALINITY);
}

/** The mean speed on the way down to a depth, `z / ∫ dz/c`, m/s, by Simpson's rule. */
function meanMs(s: Sounding, depthM: number): number {
  const step = depthM / STRIPS;
  let total = 1 / soundMs(s, 0) + 1 / soundMs(s, depthM);
  for (let k = 1; k < STRIPS; k++) total += (k % 2 ? 4 : 2) / soundMs(s, k * step);
  return (3 * STRIPS) / total;
}

/** The ship calls from `place`: the nearest ground in the beam answers first. */
function call(s: Sounding, place: number): Echo {
  const [reach, angle] = nearest(s, place, s.beam_deg);
  const echo = reach * s.depth_m;
  const hit = reach * Math.cos(angle) * s.depth_m;
  return {
    place,
    under_m: groundAt(s, place)[0] * s.depth_m,
    echo_m: echo,
    aside_m: echo * Math.sin(angle),
    hit_m: hit,
    time_s: (2 * echo) / meanMs(s, hit),
  };
}

/** Every call on the way across, from the left end to the right; where the ship is now plays no part. */
export function across(s: Sounding): Echo[] {
  checkSounding(s);
  const middle = (CALLS - 1) / 2;
  return Array.from({ length: CALLS }, (_, k) => call(s, (k - middle) / middle));
}

function steepestDeg(depths: readonly number[], apart: number): number {
  const steps = depths.slice(1).map((depth, i) => Math.abs(depth - depths[i]));
  return degrees(Math.atan(Math.max(...steps) / apart));
}

/** The page's numbers for `s` and its calls `across`. */
export function figures(s: Sounding, calls: readonly Echo[]): SoundingFigures {
  checkSounding(s);
  const now = call(s, s.place);
  const unders = calls.map((c) => c.under_m);
  const echoes = calls.map((c) => c.echo_m);
  const apart = (2 * s.depth_m) / (CALLS - 1);
  return {
    now,
    top_ms: soundMs(s, 0),
    mean_ms: meanMs(s, now.hit_m),
    round_m: (ROUND_MS * now.time_s) / 2,
    spot_m: 2 * now.under_m * Math.tan(radians(s.beam_deg / 2)),
    deepest_m: Math.max(...unders),
    deepest_echo_m: Math.max(...echoes),
    steepest_deg: steepestDeg(unders, apart),
    steepest_echo_deg: steepestDeg(echoes, apart),
  };
}
