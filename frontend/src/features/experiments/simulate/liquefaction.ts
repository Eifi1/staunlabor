/**
 * The ground that turns to soup, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/soil_liquefaction.py`: the
 * load on grains and water, an earthquake's cycles and those the sand withstands, the water's share after each, the empty shaft; held to it
 * by `simulate.test.ts`.
 *
 * Why here: the page draws the ground anew at every frame of the shaking. Closed forms, no time loop. Not ported: the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

const DRY_KN = 18.1;
const WET_KN = 19.6;
const WATER_KN = 9.81;
const ATM_KPA = 101.325;
const EVEN = 0.65;
const CYCLES_75 = 15.0;
const SLOPE = 0.34;
const BEND = 0.7;
export const SHAFT_M = 3.0;
const SHAFT_KN = 12.0;
export const DEEPEST_M = 12.0;
const STEPS_PER_M = 10;

export const ACCEL_G = [0.05, 0.6] as const;
export const MAGNITUDE = [5.5, 9.0] as const;
export const WATER_M = [0.0, 6.0] as const;
export const BLOWS = [3.0, 32.0] as const;
export const DEPTH_M = [0.5, DEEPEST_M] as const;

/** The engine's `Setup`: the jolt as a share of gravity, the magnitude, the water table, m, the blows for a foot, the depth looked at, m. */
export interface Setup {
  accel_g: number;
  magnitude: number;
  water_m: number;
  blows: number;
  depth_m: number;
}

/** The engine's `Layer`. */
export interface Layer {
  z: number;
  load_kpa: number;
  water_kpa: number;
  share: number;
}

/** The engine's `GroundFigures`. */
export interface GroundFigures {
  load_kpa: number;
  grains_kpa: number;
  water_kpa: number;
  share: number;
  shear: number;
  cycles_to: number | null;
  cycles: number;
  safety: number | null;
  soup_top_m: number | null;
  soup_foot_m: number | null;
  rise_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: readonly (readonly [string, number, readonly [number, number]])[] = [
    ["the acceleration", s.accel_g, ACCEL_G],
    ["the magnitude", s.magnitude, MAGNITUDE],
    ["the water table", s.water_m, WATER_M],
    ["the blows", s.blows, BLOWS],
    ["the depth", s.depth_m, DEPTH_M],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function ground(waterM: number, z: number): [number, number] {
  const wet = Math.max(0, z - waterM);
  return [DRY_KN * Math.min(z, waterM) + WET_KN * wet, WATER_KN * wet];
}

function give(z: number, magnitude: number): number {
  const alpha = -1.012 - 1.126 * Math.sin(z / 11.73 + 5.133);
  const beta = 0.106 + 0.118 * Math.sin(z / 11.28 + 5.142);
  return Math.exp(alpha + beta * magnitude);
}

function lengthFactor(magnitude: number): number {
  return Math.min(1.8, 6.9 * Math.exp(-magnitude / 4) - 0.058);
}

function cyclesOf(magnitude: number): number {
  return CYCLES_75 * lengthFactor(magnitude) ** (-1 / SLOPE);
}

function strength(blows: number): number {
  return Math.exp(blows / 14.1 + (blows / 126) ** 2 - (blows / 23.6) ** 3 + (blows / 25.4) ** 4 - 2.8);
}

function shear(s: Setup, z: number): number {
  const [load, water] = ground(s.water_m, z);
  return ((EVEN * s.accel_g * load) / (load - water)) * give(z, s.magnitude);
}

function underLoad(blows: number, grainsKpa: number): number {
  const c = Math.min(0.3, 1 / (18.9 - 2.55 * Math.sqrt(blows)));
  return Math.min(1.1, 1 - c * Math.log(grainsKpa / ATM_KPA));
}

function cyclesToSoup(s: Setup, z: number): number | null {
  if (z <= s.water_m) return null;
  const [load, water] = ground(s.water_m, z);
  return CYCLES_75 * ((strength(s.blows) * underLoad(s.blows, load - water)) / shear(s, z)) ** (1 / SLOPE);
}

function takenOver(cycles: number, toSoup: number | null): number {
  if (toSoup === null || cycles <= 0) return 0;
  if (cycles >= toSoup) return 1;
  return 0.5 + Math.asin(2 * (cycles / toSoup) ** (1 / BEND) - 1) / Math.PI;
}

export function profile(s: Setup, cycles: number): Layer[] {
  if (!(Number.isFinite(cycles) && cycles >= 0)) throw new Error("the cycles must be naught or more");
  return Array.from({ length: DEEPEST_M * STEPS_PER_M + 1 }, (_, i) => {
    const z = i / STEPS_PER_M;
    const [load, water] = ground(s.water_m, z);
    const share = takenOver(cycles, cyclesToSoup(s, z));
    return { z, load_kpa: load, water_kpa: water + share * (load - water), share };
  });
}

function riseM(s: Setup, soupTopM: number | null, soupFootM: number | null): number {
  if (soupTopM === null || soupFootM === null || soupTopM > SHAFT_M || soupFootM < SHAFT_M) return 0;
  const weight = SHAFT_KN * SHAFT_M;
  const crust = DRY_KN * s.water_m;
  const floats = weight < crust ? weight / DRY_KN : s.water_m + (weight - crust) / WET_KN;
  return Math.max(0, SHAFT_M - Math.max(floats, soupTopM));
}

export function figures(s: Setup, shaken: number): GroundFigures {
  checkSetup(s);
  const whole = cyclesOf(s.magnitude);
  const cycles = Math.min(shaken, whole);
  const soup = profile(s, cycles).filter((layer) => layer.share >= 1);
  const top = soup.length ? soup[0].z : null;
  const foot = soup.length ? soup[soup.length - 1].z : null;
  const [load, water] = ground(s.water_m, s.depth_m);
  const toSoup = cyclesToSoup(s, s.depth_m);
  const share = takenOver(cycles, toSoup);
  const grains = (1 - share) * (load - water);
  return {
    load_kpa: load,
    grains_kpa: grains,
    water_kpa: load - grains,
    share,
    shear: shear(s, s.depth_m),
    cycles_to: toSoup,
    cycles: whole,
    safety: toSoup === null ? null : (toSoup / whole) ** SLOPE,
    soup_top_m: top,
    soup_foot_m: foot,
    rise_m: riseM(s, top, foot),
  };
}
