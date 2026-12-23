/**
 * The year's warmth sinking into the ground, in the browser: a line-for-line port
 * of `backend/staunlabor/domain/experiments/ground_temperature.py` — the yearly
 * wave weaker and later with every metre, how deep it freezes, two old series of
 * buried thermometers and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pulls the thermometer through the ground while a year
 * goes by at 60 frames a second. A change to the model is made in Python first.
 */

export const DAY_S = 86_400;
export const YEAR_DAYS = 365.25;
export const YEAR_S = YEAR_DAYS * DAY_S;
export const FRENCH_FOOT_M = 1.06575 * 0.3048;
export const DRY_SAND = 1e-7;
export const JAPAN_SOIL = 2.7e-7;
export const CALTON_ROCK = 7.83e-7;
export const WET_SAND = 1e-6;
export const ROCK = 2e-6;
export const WARMEST_DAY = 198;
export const DEEPEST_M = 15;
export const LEAST_DIFFUSIVITY = 5e-8;
export const MOST_DIFFUSIVITY = 3e-6;
export const LEAST_MEAN_C = 1;
export const MOST_MEAN_C = 15;
export const LEAST_SWING_K = 2;
export const MOST_SWING_K = 15;
export const STILL_SHARE = 0.01;
/** The air's year: its mean, °C, and its swing to either side, K. */
export const BERN = [9.5, 9.4] as const;
export const DAVOS = [4, 9] as const;

/** Edinburgh, Kelvin's table V: French feet, the swing in °F, the warmest moment as an angle of the year, degrees. */
const CALTON_HILL = [
  [3, 7.1949, 223 + 54 / 60],
  [6, 4.8812, 244 + 47 / 60],
  [12, 2.4094, 284 + 19 / 60],
  [24, 0.6319, 362 + 47 / 60],
] as const;
/** Japan, Tamura's table: metres, the yearly range in K, days late. */
const JAPAN = [
  [0, 28.2, 0],
  [0.3, 22.7, 2.5],
  [0.6, 18.7, 9],
  [1.2, 14, 35],
  [3, 5.2, 93.5],
  [5, 1.3, 177.5],
  [7, 0.4, 267],
] as const;

/** The engine's `Ground`: how fast warmth spreads, the surface's year, and the thermometer's depth. */
export interface Ground {
  diffusivity_m2_s: number;
  mean_c: number;
  swing_k: number;
  depth_m: number;
}

/** One thermometer of the two old series, against the topmost of its ground. */
export interface Reading {
  ground: "edinburgh" | "japan";
  depth_m: number;
  late_days: number;
  left: number;
}

export interface GroundFigures {
  skin_m: number;
  day_skin_m: number;
  share: number;
  swing_k: number;
  warmest_c: number;
  coldest_c: number;
  warmest_day: number;
  coldest_day: number;
  lag_days: number;
  half_year_m: number;
  half_year_swing_k: number;
  still_m: number;
  frost_m: number | null;
}

const within = (v: number, lowest: number, highest: number) => Number.isFinite(v) && lowest <= v && v <= highest;

function groundOk(ground: Ground): void {
  if (!within(ground.diffusivity_m2_s, LEAST_DIFFUSIVITY, MOST_DIFFUSIVITY))
    throw new Error(`the ground's diffusivity is ${LEAST_DIFFUSIVITY} to ${MOST_DIFFUSIVITY} m²/s`);
  if (!within(ground.mean_c, LEAST_MEAN_C, MOST_MEAN_C))
    throw new Error(`the year's mean is ${LEAST_MEAN_C} to ${MOST_MEAN_C} °C`);
  if (!within(ground.swing_k, LEAST_SWING_K, MOST_SWING_K))
    throw new Error(`the year swings by ${LEAST_SWING_K} to ${MOST_SWING_K} K to either side`);
  if (!within(ground.depth_m, 0, DEEPEST_M)) throw new Error(`the thermometer hangs 0 to ${DEEPEST_M} m deep`);
}

/** `d = √(κ·P/π)`: the depth at which 1/e of a swing of period `period` is left. */
export const skinDepthM = (diffusivity: number, period = YEAR_S) => Math.sqrt((diffusivity * period) / Math.PI);

/** `e^(−2π·t/P)`: what is left of the swing where it arrives `days` late, in any ground. */
export const leftAfter = (days: number) => Math.exp((-2 * Math.PI * days) / YEAR_DAYS);

/** The temperature `depth` metres down on `day` of the year, °C. */
export function temperatureC(ground: Ground, depth: number, day: number): number {
  const down = depth / skinDepthM(ground.diffusivity_m2_s);
  const turned = (2 * Math.PI * (day - WARMEST_DAY)) / YEAR_DAYS;
  return ground.mean_c + ground.swing_k * Math.exp(-down) * Math.cos(turned - down);
}

/** How deep it ever gets as cold as 0 °C; `null` where the surface never does. */
function frostM(ground: Ground): number | null {
  if (ground.mean_c >= ground.swing_k) return null;
  return skinDepthM(ground.diffusivity_m2_s) * Math.log(ground.swing_k / ground.mean_c);
}

/** Edinburgh's four thermometers and Japan's seven, each against its ground's topmost. */
export function readings(): Reading[] {
  const [, firstF, firstDeg] = CALTON_HILL[0];
  return [
    ...CALTON_HILL.map(([feet, swing, deg]) => ({
      ground: "edinburgh" as const,
      depth_m: feet * FRENCH_FOOT_M,
      late_days: ((deg - firstDeg) / 360) * YEAR_DAYS,
      left: swing / firstF,
    })),
    ...JAPAN.map(([depth, range, late]) => ({
      ground: "japan" as const,
      depth_m: depth,
      late_days: late,
      left: range / JAPAN[0][1],
    })),
  ];
}

export function figures(ground: Ground): GroundFigures {
  groundOk(ground);
  const skin = skinDepthM(ground.diffusivity_m2_s);
  const share = Math.exp(-ground.depth_m / skin);
  const lag = (ground.depth_m / skin / (2 * Math.PI)) * YEAR_DAYS;
  const swing = ground.swing_k * share;
  const warmest = (WARMEST_DAY + lag) % YEAR_DAYS;
  return {
    skin_m: skin,
    day_skin_m: skinDepthM(ground.diffusivity_m2_s, DAY_S),
    share,
    swing_k: swing,
    warmest_c: ground.mean_c + swing,
    coldest_c: ground.mean_c - swing,
    warmest_day: warmest,
    coldest_day: (warmest + YEAR_DAYS / 2) % YEAR_DAYS,
    lag_days: lag,
    half_year_m: Math.PI * skin,
    half_year_swing_k: ground.swing_k * Math.exp(-Math.PI),
    still_m: -Math.log(STILL_SHARE) * skin,
    frost_m: frostM(ground),
  };
}
