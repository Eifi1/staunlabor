/**
 * The channel that carries the whale's song, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sofar_channel.py` — the sound's speed in the
 * sea, the depth where it is slowest, the rays bent back towards it, their swing and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: fifteen rays are drawn anew with every move of a slider. A change to the
 * model is made in Python first.
 */

import { rk4 } from "./numerics";

const MACKENZIE = [1448.96, 4.591, -5.304e-2, 2.374e-4, 1.34, 1.63e-2, 1.675e-7, -1.025e-2, -7.139e-13] as const;
export const DEEP_C = 2.0;
const FADE_M = 500.0;
export const BOTTOM_M = 5000.0;
export const MOST_SURFACE_C = 30.0;
export const LEAST_SOURCE_M = 10.0;
export const MOST_SOURCE_M = 4000.0;
export const MOST_LAUNCH_DEG = 15.0;
export const LEAST_RANGE_KM = 100.0;
export const MOST_RANGE_KM = 15000.0;
export const DRAWN_KM = 150.0;
const STEP_M = 100.0;
const NODES = 200;
const STRAIGHT_M = 2.0;
const HALVINGS = 60;

/** The engine's `Setup`. */
export interface Setup {
  surface_c: number;
  source_m: number;
  launch_deg: number;
  range_km: number;
}

/** The engine's `Ray`. */
export interface Ray {
  angle_deg: number;
  xs_km: number[];
  zs_m: number[];
  ts_s: number[];
  end: "through" | "surface" | "bottom";
}

/** The engine's `SofarFigures`. */
export interface SofarFigures {
  axis_m: number;
  axis_m_s: number;
  limit_deg: number;
  share: number;
  top_m: number | null;
  foot_m: number | null;
  kept: boolean;
  upper_m: number | null;
  lower_m: number | null;
  swing_km: number | null;
  lead_s: number | null;
  full_km: number | null;
  travel_min: number;
  times: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: readonly (readonly [string, number, number, number, string])[] = [
    ["the surface's warmth", s.surface_c, DEEP_C, MOST_SURFACE_C, "°C"],
    ["the source's depth", s.source_m, LEAST_SOURCE_M, MOST_SOURCE_M, "m"],
    ["the ray's angle", s.launch_deg, -MOST_LAUNCH_DEG, MOST_LAUNCH_DEG, "degrees"],
    ["the listener's distance", s.range_km, LEAST_RANGE_KM, MOST_RANGE_KM, "km"],
  ];
  for (const [name, value, low, high, unit] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) {
      throw new Error(`${name} is ${low} to ${high} ${unit}`);
    }
  }
}

function soundSpeed(t: number, z: number): number {
  const [a1, a2, a3, a4, , a6, a7, , a9] = MACKENZIE;
  return a1 + a2 * t + a3 * t * t + a4 * t * t * t + a6 * z + a7 * z * z + a9 * t * z * z * z;
}

function temperature(surfaceC: number, depthM: number): number {
  return DEEP_C + (surfaceC - DEEP_C) * Math.exp(-depthM / FADE_M);
}

export function speed(surfaceC: number, depthM: number): number {
  return soundSpeed(temperature(surfaceC, depthM), depthM);
}

function slope(surfaceC: number, z: number): number {
  const [, a2, a3, a4, , a6, a7, , a9] = MACKENZIE;
  const t = temperature(surfaceC, z);
  const fall = -(t - DEEP_C) / FADE_M;
  const byWarmth = a2 + 2 * a3 * t + 3 * a4 * t * t + a9 * z * z * z;
  return byWarmth * fall + a6 + 2 * a7 * z + 3 * a9 * t * z * z;
}

function root(rising: (z: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (rising(middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function axis(surfaceC: number): number {
  if (slope(surfaceC, 0) >= 0) return 0;
  return root((z) => slope(surfaceC, z), 0, BOTTOM_M);
}

function turns(surfaceC: number, axisM: number, turning: number): [number, number] {
  const upper = speed(surfaceC, 0) > turning ? root((z) => turning - speed(surfaceC, z), 0, axisM) : 0;
  const lower =
    speed(surfaceC, BOTTOM_M) > turning ? root((z) => speed(surfaceC, z) - turning, axisM, BOTTOM_M) : BOTTOM_M;
  return [upper, lower];
}

function swing(surfaceC: number, turning: number, upper: number, lower: number): [number, number] {
  const [middle, half] = [(upper + lower) / 2, (lower - upper) / 2];
  let [way, time] = [0, 0];
  for (let k = 0; k < NODES; k++) {
    const phase = (Math.PI * (k + 0.5)) / NODES;
    const c = speed(surfaceC, middle - half * Math.cos(phase));
    const cos = c / turning;
    const sin = Math.sqrt((turning - c) * (turning + c)) / turning;
    const dz = (half * Math.sin(phase) * Math.PI) / NODES;
    way += (dz * cos) / sin;
    time += dz / (c * sin);
  }
  return [2 * way, 2 * time];
}

export function trace(s: Setup, angleDeg: number): Ray {
  checkSetup(s);
  if (!(Number.isFinite(angleDeg) && Math.abs(angleDeg) <= MOST_LAUNCH_DEG)) {
    throw new Error(`the ray's angle is ${-MOST_LAUNCH_DEG} to ${MOST_LAUNCH_DEG} degrees`);
  }
  const along = (_: number, [, z, a]: readonly number[]): number[] => {
    const c = speed(s.surface_c, z);
    return [Math.cos(a), Math.sin(a), (-Math.cos(a) * slope(s.surface_c, z)) / c, 1 / c];
  };
  let y = [0, s.source_m, radians(angleDeg), 0];
  const points = [y];
  let end: Ray["end"] = "through";
  while (y[0] < DRAWN_KM * 1000 && end === "through") {
    const next = rk4(along, 0, y, STEP_M);
    let part = 1;
    if (next[1] < 0) {
      part = y[1] / (y[1] - next[1]);
      end = "surface";
    } else if (next[1] > BOTTOM_M) {
      part = (BOTTOM_M - y[1]) / (next[1] - y[1]);
      end = "bottom";
    }
    y = y.map((was, i) => was + part * (next[i] - was));
    points.push(y);
  }
  return {
    angle_deg: angleDeg,
    xs_km: points.map((p) => p[0] / 1000),
    zs_m: points.map((p) => p[1]),
    ts_s: points.map((p) => p[3]),
    end,
  };
}

/** The engine's `figures`, the ray's part of it: whether it stays in, its turns, its swing and its lead. */
function followed(s: Setup, axisM: number, turning: number, fastest: number) {
  const none = { upper_m: null, lower_m: null, swing_km: null, lead_s: null };
  if (turning >= fastest) return { kept: false, ...none };
  const [upper, lower] = turns(s.surface_c, axisM, turning);
  if (lower - upper < STRAIGHT_M) return { kept: true, ...none };
  const [length, time] = swing(s.surface_c, turning, upper, lower);
  const way = s.range_km * 1000;
  return {
    kept: true,
    upper_m: upper,
    lower_m: lower,
    swing_km: length / 1000,
    lead_s: way / speed(s.surface_c, axisM) - (way * time) / length,
  };
}

export function figures(s: Setup): SofarFigures {
  checkSetup(s);
  const axisM = axis(s.surface_c);
  const [slowest, here] = [speed(s.surface_c, axisM), speed(s.surface_c, s.source_m)];
  const fastest = Math.min(speed(s.surface_c, 0), speed(s.surface_c, BOTTOM_M));
  const share = here < fastest ? Math.sqrt((fastest - here) * (fastest + here)) / fastest : 0;
  const [top, foot] = share > 0 ? turns(s.surface_c, axisM, fastest) : [null, null];
  const full = top !== null && foot !== null ? (foot - top) / (2 * share) / 1000 : null;
  return {
    axis_m: axisM,
    axis_m_s: slowest,
    limit_deg: (Math.asin(share) * 180) / Math.PI,
    share,
    top_m: top,
    foot_m: foot,
    ...followed(s, axisM, here / Math.cos(radians(s.launch_deg)), fastest),
    full_km: full,
    travel_min: (s.range_km * 1000) / slowest / 60,
    times: full !== null && s.range_km >= full ? s.range_km / full : null,
  };
}
