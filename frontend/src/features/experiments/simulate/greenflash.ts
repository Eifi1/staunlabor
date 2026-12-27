/**
 * The green flash, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/green_flash.py` — the air and its refractivity, the ray followed back from the
 * eye, the sky over the sea's horizon in red and green, when each colour sets, the light that is left and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sea's warmth and the eye's height, and the drawing follows. A sky is some 200 rays,
 * some hundredths of a second; the last few are kept, so the other controls cost nothing. A change to the model is made
 * in Python first.
 */

import { WAVELENGTHS_NM, lamp } from "./colour";
import { SUN_K, brightness, sunLight } from "./sky";

export const LATITUDE_DEG = [0.0, 65.0] as const;
export const WARM_K = [0.0, 2.0] as const;
export const EYE_M = [2.0, 30.0] as const;
export const HAZE = [0.0, 0.1] as const;
export const RED_NM = 600.0;
export const GREEN_NM = 500.0;
const EARTH_M = 6_371_000.0;
const AIR_K = 288.15;
const LAPSE_K_M = 0.0065;
const WEIGHT_K_M = (9.80665 * 28.9644) / 8314.32;
const TROPOPAUSE_M = 11_000.0;
const TOP_M = 90_000.0;
const LAYER_M = 0.5;
const HAZE_M = 1000.0;
export const SEMI_ARCMIN = 16.0;
const TILT_DEG = 23.44;
const TURN_ARCSEC_S = 15.0;
const FINENESS = 0.35;
const DEEPEST_M = 8000.0;
const PLACES = 81;
const APART_ARCMIN = 0.1;
export const FROM_ARCMIN = 2.0;
export const TO_ARCMIN = -0.4;

export type Season = "equinox" | "solstice";

/** The engine's `Setup`. */
export interface Setup {
  latitude_deg: number;
  season: Season;
  warm_k: number;
  eye_m: number;
  haze: number;
}

/** The engine's `Sky`, in minutes of arc. */
export interface Sky {
  apparent: number[];
  red: number[];
  green: number[];
  red_last: number;
  green_last: number;
  last_at: number;
  haze_path: number;
}

/** The engine's `GreenflashFigures`. */
export interface GreenflashFigures {
  green_s: number;
  apart_arcsec: number;
  sinks_arcsec_s: number;
  strip_arcmin: number;
  width_arcmin: number;
  above_sea_arcmin: number;
  dip_arcmin: number;
  lift_arcmin: number;
  share: number;
  haze_depth: number;
  from_s: number;
  to_s: number;
}

type Four = [number, number, number, number];

const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);

function check(s: Setup): void {
  const ends: [number, readonly [number, number], string][] = [
    [s.latitude_deg, LATITUDE_DEG, "the latitude is 0 to 65 degrees"],
    [s.warm_k, WARM_K, "the sea is 0 to 2 K warmer than the air"],
    [s.eye_m, EYE_M, "the eye is 2 to 30 m above the sea"],
    [s.haze, HAZE, "the haze's depth is 0 to 0.1"],
  ];
  for (const [value, [low, high], says] of ends) {
    if (!(value >= low && value <= high)) throw new RangeError(says);
  }
  if (s.season !== "equinox" && s.season !== "solstice") throw new RangeError("the season is equinox or solstice");
}

function refractivity(nm: number): number {
  const s = (1000 / nm) ** 2;
  return 8.06051e-5 + 2.48099e-2 / (132.274 - s) + 1.74557e-4 / (39.32957 - s);
}

function rates([z, up]: Four, warm: number, n: number, low: boolean): Four {
  const kelvin = AIR_K - LAPSE_K_M * (low ? z : TROPOPAUSE_M);
  let pressure = (kelvin / AIR_K) ** (WEIGHT_K_M / LAPSE_K_M);
  if (!low) pressure *= Math.exp((-WEIGHT_K_M * (z - TROPOPAUSE_M)) / kelvin);
  const extra = low ? warm * Math.exp(-z / LAYER_M) : 0.0;
  const slope = (low ? -LAPSE_K_M : 0.0) - extra / LAYER_M;
  const density = (pressure * AIR_K) / (kelvin + extra);
  const change = (-density * (WEIGHT_K_M + slope)) / (kelvin + extra);
  const bend = (-Math.cos(up) * n * change) / (1 + n * density);
  return [Math.sin(up), Math.cos(up) / (EARTH_M + z) - bend, bend, Math.exp(-z / HAZE_M) / HAZE_M];
}

const on = (v: Four, step: number, k: Four): Four => [
  v[0] + step * k[0],
  v[1] + step * k[1],
  v[2] + step * k[2],
  v[3] + step * k[3],
];

/** The engine's `ray`: how much it is bent, minutes of arc, and the haze it crosses; null where it meets the sea. */
function ray(
  apparent: number,
  warm: number,
  eye: number,
  n: number,
): { refraction_arcmin: number; haze_path: number } | null {
  let state: Four = [eye, radians(apparent / 60), 0.0, 0.0];
  while (state[0] < TOP_M) {
    const z = state[0];
    const up = Math.sin(state[1]);
    const size = Math.min(z + LAYER_M, DEEPEST_M);
    let step = (FINENESS * size) / (Math.abs(up) + Math.sqrt((2 * size) / EARTH_M));
    const climb = 2 * (TROPOPAUSE_M - z);
    const low = climb > 2;
    if (low && up > 0) step = Math.min(step, climb / (up + Math.sqrt(up * up + climb / EARTH_M)));
    const k1 = rates(state, warm, n, low);
    const k2 = rates(on(state, step / 2, k1), warm, n, low);
    const k3 = rates(on(state, step / 2, k2), warm, n, low);
    const k4 = rates(on(state, step, k3), warm, n, low);
    state = state.map((v, i) => v + (step / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as Four;
    if (state[0] < 0) return null;
  }
  return { refraction_arcmin: degrees(state[2]) * 60, haze_path: state[3] };
}

function lowest(values: readonly number[]): [number, number] {
  const k = values.indexOf(Math.min(...values));
  if (k === 0 || k === values.length - 1) return [values[k], k];
  const left = values[k - 1] - values[k];
  const right = values[k + 1] - values[k];
  const off = (left - right) / (2 * (left + right));
  return [values[k] - ((left + right) / 2) * off * off, k + off];
}

/** The last skies worked out, by the sea's warmth and the eye's height. */
const kept = new Map<string, Sky>();
const MOST_KEPT = 64;

/** The engine's `sky_over`. */
export function skyOver(warm: number, eye: number): Sky {
  const key = `${warm} ${eye}`;
  const was = kept.get(key);
  if (was) return was;
  const redN = refractivity(RED_NM);
  const greenN = refractivity(GREEN_NM);
  let low = -60.0;
  let high = 0.0;
  for (let i = 0; i < 30; i += 1) {
    const middle = (low + high) / 2;
    if (ray(middle, warm, eye, redN) && ray(middle, warm, eye, greenN)) high = middle;
    else low = middle;
  }
  const sky: Sky = { apparent: [], red: [], green: [], red_last: 0, green_last: 0, last_at: 0, haze_path: 0 };
  const paths: number[] = [];
  for (let k = 0; k < PLACES; k += 1) {
    const a = high + k * APART_ARCMIN;
    const red = ray(a, warm, eye, redN);
    const green = ray(a, warm, eye, greenN);
    if (!red || !green) throw new RangeError("above the horizon a ray meets no sea");
    sky.apparent.push(a);
    sky.red.push(a - red.refraction_arcmin);
    sky.green.push(a - green.refraction_arcmin);
    paths.push(green.haze_path);
  }
  [sky.red_last] = lowest(sky.red);
  const [last, at] = lowest(sky.green);
  sky.green_last = last;
  sky.last_at = high + at * APART_ARCMIN;
  sky.haze_path = paths[Math.round(at)];
  if (kept.size >= MOST_KEPT) kept.clear();
  kept.set(key, sky);
  return sky;
}

/** How far the colour `nm` is from red (0) to green (1), and beyond, by how much the air bends it. */
export function between(nm: number): number {
  const redN = refractivity(RED_NM);
  return (refractivity(nm) - redN) / (refractivity(GREEN_NM) - redN);
}

/** The engine's `edge_of`. */
export function edgeOf(sky: Sky, nm: number): number {
  return between(nm) * (sky.green_last - sky.red_last);
}

function turned(s: Setup, edgeTrue: number): number {
  const tilt = radians(s.season === "solstice" ? TILT_DEG : 0.0);
  const here = radians(s.latitude_deg);
  const height = radians((edgeTrue - SEMI_ARCMIN) / 60);
  return degrees(Math.acos((Math.sin(height) - Math.sin(here) * Math.sin(tilt)) / (Math.cos(here) * Math.cos(tilt))));
}

/** The engine's `seconds`. */
export function seconds(s: Setup, sky: Sky, edge: number): number {
  return ((turned(s, sky.red_last + edge) - turned(s, sky.red_last)) * 3600) / TURN_ARCSEC_S;
}

/** Where the sun's edge is `at` seconds from the red's setting: `seconds` turned round, by halving. */
export function edgeAt(s: Setup, sky: Sky, at: number): number {
  let [low, high] = [TO_ARCMIN, FROM_ARCMIN];
  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2;
    if (seconds(s, sky, middle) > at) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function strip(sky: Sky): number {
  let total = 0.0;
  for (let k = 0; k + 1 < sky.green.length; k += 1) {
    const a = sky.red_last - sky.green[k];
    const b = sky.red_last - sky.green[k + 1];
    if (a > 0 && b > 0) total += APART_ARCMIN;
    else if (a > 0 || b > 0) total += (APART_ARCMIN * Math.max(a, b)) / Math.abs(a - b);
  }
  return total;
}

/** The engine's `left_light`. */
export function leftLight(hazeDepth: number, longestNm: number): number[] {
  const through = sunLight(0.0);
  return WAVELENGTHS_NM.map((nm, k) => (nm <= longestNm ? through[k] * Math.exp((-hazeDepth * 550) / nm) : 0.0));
}

export function figures(s: Setup): GreenflashFigures {
  check(s);
  const sky = skyOver(s.warm_k, s.eye_m);
  const apart = sky.red_last - sky.green_last;
  const depth = s.haze * sky.haze_path;
  const sun = lamp(SUN_K);
  const whole = brightness(sun, leftLight(depth, WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1]));
  const near = 0.01;
  return {
    green_s: seconds(s, sky, edgeOf(sky, GREEN_NM)),
    apart_arcsec: apart * 60,
    sinks_arcsec_s: (2 * near * 60) / (seconds(s, sky, -near) - seconds(s, sky, near)),
    strip_arcmin: strip(sky),
    width_arcmin: 2 * Math.sqrt(apart * (2 * SEMI_ARCMIN - apart)),
    above_sea_arcmin: sky.last_at - sky.apparent[0],
    dip_arcmin: -sky.apparent[0],
    lift_arcmin: sky.last_at - sky.green_last,
    share: brightness(sun, leftLight(depth, RED_NM)) / whole,
    haze_depth: depth,
    from_s: seconds(s, sky, FROM_ARCMIN),
    to_s: seconds(s, sky, TO_ARCMIN),
  };
}
