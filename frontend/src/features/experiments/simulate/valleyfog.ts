/**
 * Grey below, sun above, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/temperature_inversion.py`: the heat a
 * valley's air loses by night and gets back by day, the pool of cold air that makes, and the fog in it; held to it by `simulate.test.ts`.
 *
 * Why here: the page runs through three nights and days frame by frame. `course` steps through them once per setting. A change to the model is
 * made in Python first.
 */

import {
  C_PD,
  dryLapseKM,
  HALVINGS,
  KELVIN,
  L_V,
  R_SW,
  saturationPa,
  STANDARD_LAPSE_K_M as LAPSE_K_M,
} from "./mountain";

const EVENING_C = 10;
const DEW_LAPSE_K_M = 0.0018;
const POTENTIAL_K_M = 0.025;
const AIR_KG_M3 = 1.2;
export const RIM_M = 1000;
export const HUT_M = 600;
const LOSS_W_M2 = 0.02 * AIR_KG_M3 * C_PD;
const SOLAR_MJ_M2_MIN = 0.082;
const CLEAR_SKY = 0.75 + 2e-5 * 400;
const GROUND_ALBEDO = 0.23;
const LATITUDE = 47;
const STEPS_PER_H = 10;
const SLICES = 20;

type Ends = readonly [number, number];
export const HOURS: Ends = [0, 72];
export const MONTHS: readonly number[] = [9, 10, 11, 12, 1, 2];
export const GAP_K: Ends = [1, 10];
export const ALBEDO: Ends = [0.4, 0.9];
export const FLOOR_SHARE: Ends = [0.2, 1];

const LACKS_K_M = POTENTIAL_K_M - dryLapseKM() + LAPSE_K_M;

/** The engine's `Setup`. */
export interface Setup {
  month: number;
  gap_k: number;
  albedo: number;
  floor_share: number;
  hours: number;
}

/** The engine's `Air`. */
export interface Air {
  heat_mj_m2: number;
  depth_m: number;
  fog_m: number;
  floor_c: number;
  lid_c: number;
  hut_c: number;
}

/** The engine's `ValleyFigures`. */
export interface ValleyFigures {
  night_h: number;
  day_h: number;
  sun_mj_m2: number;
  loss_mj_m2: number;
  fog_from_h: number | null;
  fog_until_h: number | null;
  dawn: Air;
  plain: Air;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!MONTHS.includes(s.month)) throw new Error("the month must be September to February");
  const bounds: [string, number, Ends][] = [
    ["the air's distance from its dew point, K,", s.gap_k, GAP_K],
    ["the share the fog throws back", s.albedo, ALBEDO],
    ["the floor's share of the width", s.floor_share, FLOOR_SHARE],
    ["the time, h,", s.hours, HOURS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** FAO-56, equations 21 and 34: the sun's heat above the air, MJ/m², and the hours of daylight. */
function sky(day: number, latitude: number): [number, number] {
  const turn = (2 * Math.PI * day) / 365;
  const north = (latitude * Math.PI) / 180;
  const sun = 0.409 * Math.sin(turn - 1.39);
  const sunset = Math.acos(-Math.tan(north) * Math.tan(sun));
  const high = sunset * Math.sin(north) * Math.sin(sun) + Math.cos(north) * Math.cos(sun) * Math.sin(sunset);
  const above = ((24 * 60) / Math.PI) * SOLAR_MJ_M2_MIN * (1 + 0.033 * Math.cos(turn)) * high;
  return [above, (24 / Math.PI) * sunset];
}

/** What share of the day's sun has come `hours` after sunset. */
function risen(hours: number, dayH: number): number {
  const way = Math.min(1, Math.max(0, (hours - (24 - dayH)) / dayH));
  return (1 - Math.cos(Math.PI * way)) / 2;
}

/** The air's temperature `z` above the floor with a cold pool `depthM` deep, °C. */
export function temperatureC(depthM: number, z: number): number {
  return EVENING_C - LAPSE_K_M * z - LACKS_K_M * Math.max(0, depthM - z);
}

/** The evening air's dew point `z` above the floor, °C. */
export function dewC(setup: Setup, z: number): number {
  return EVENING_C - setup.gap_k - DEW_LAPSE_K_M * z;
}

function fogM(setup: Setup, depth: number): number {
  const closing = LACKS_K_M - LAPSE_K_M + DEW_LAPSE_K_M;
  return Math.min(depth, Math.max(0, (LACKS_K_M * depth - setup.gap_k) / closing));
}

/** The heat a pool `depth` deep lacks, J for every square metre between the rims. */
function heatJM2(setup: Setup, depth: number): number {
  const f = setup.floor_share;
  const cooling = AIR_KG_M3 * C_PD * LACKS_K_M * ((f * depth ** 2) / 2 + ((1 - f) * depth ** 3) / (6 * RIM_M));
  const top = fogM(setup, depth);
  let water = 0;
  for (let i = 0; i <= SLICES; i += 1) {
    const z = (top * i) / SLICES;
    const t = temperatureC(depth, z);
    const condensed = Math.max(0, saturationPa(dewC(setup, z)) - saturationPa(t)) / (R_SW * (t + KELVIN));
    const between = i % 2 ? 4 : 2;
    water += (i === 0 || i === SLICES ? 1 : between) * condensed * (f + ((1 - f) * z) / RIM_M);
  }
  return cooling + (L_V * water * top) / (3 * SLICES);
}

/** How deep the pool is that lacks `heat`, J/m²: by halving between the floor and the rims. */
function depthM(setup: Setup, heat: number): number {
  if (heat <= 0) return 0;
  let low = 0;
  let high = RIM_M;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (heatJM2(setup, middle) < heat) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function monthOf(setup: Setup): [number, number] {
  const [above, dayH] = sky(Math.trunc(30.4 * setup.month - 15), LATITUDE);
  return [CLEAR_SKY * above, dayH];
}

/** The heat that must be gone before the floor is as cold as its dew point, J/m². */
const threshold = (setup: Setup) => heatJM2(setup, setup.gap_k / LACKS_K_M);

/** The heat the air lacks at every tenth of an hour from the first sunset on, J/m². */
export function course(setup: Setup): number[] {
  checkSetup(setup);
  const [sun, dayH] = monthOf(setup);
  const foggy = threshold(setup);
  let heat = 0;
  const lacks = [0];
  for (let i = 0; i < HOURS[1] * STEPS_PER_H; i += 1) {
    const before = (i % (24 * STEPS_PER_H)) / STEPS_PER_H;
    const share = risen(before + 1 / STEPS_PER_H, dayH) - risen(before, dayH);
    const kept = 1 - (heat > foggy ? setup.albedo : GROUND_ALBEDO);
    heat = Math.max(0, heat + (LOSS_W_M2 * 3600) / STEPS_PER_H - kept * share * sun * 1e6);
    lacks.push(heat);
  }
  return lacks;
}

/** The valley's air with `heat` taken out of it, J/m². */
export function air(setup: Setup, heat: number): Air {
  const depth = depthM(setup, heat);
  return {
    heat_mj_m2: heat / 1e6,
    depth_m: depth,
    fog_m: fogM(setup, depth),
    floor_c: temperatureC(depth, 0),
    lid_c: temperatureC(depth, depth),
    hut_c: temperatureC(depth, HUT_M),
  };
}

/** The heat lacking `hours` after the first sunset, J/m², between two steps of `course` in proportion. */
export function heatAt(lacks: readonly number[], hours: number): number {
  const place = hours * STEPS_PER_H;
  const first = Math.min(Math.trunc(place), lacks.length - 2);
  return lacks[first] + (place - first) * (lacks[first + 1] - lacks[first]);
}

/** The sun and the ground, the first fog's time and the air at the first sunrise. */
export function figures(setup: Setup): ValleyFigures {
  const lacks = course(setup);
  const [sun, dayH] = monthOf(setup);
  const foggy = threshold(setup);
  const begins = lacks.findIndex((heat) => heat > foggy);
  const ends = begins < 0 ? -1 : lacks.findIndex((heat, i) => i >= begins && heat <= foggy);
  const dawn = heatAt(lacks, 24 - dayH);
  return {
    night_h: 24 - dayH,
    day_h: dayH,
    sun_mj_m2: sun,
    loss_mj_m2: (LOSS_W_M2 * 24 * 3600) / 1e6,
    fog_from_h: begins < 0 ? null : begins / STEPS_PER_H,
    fog_until_h: ends < 0 ? null : ends / STEPS_PER_H,
    dawn: air(setup, dawn),
    plain: air({ ...setup, floor_share: 1 }, dawn),
  };
}
