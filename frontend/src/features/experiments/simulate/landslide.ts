/**
 * The slope after the rain, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/slope_stability.py` — the
 * pull and the hold on a layer of soil, the water that fills it and runs off, the day it slides — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once, and the fortnight runs at 60 frames a second. Closed forms, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export const WATER_KN_M3 = 9.8;
export const SEEP_M_S = 1e-4;
export const PORES = 0.25;
export const ABOVE_M = 50;
export const RAIN_DAYS = 7;
export const END_DAYS = 14;
export const DAY_S = 86_400;
export const ROUNDING = 1e-9;

export const SLOPE_DEG: readonly [number, number] = [10, 45];
export const SOIL_M: readonly [number, number] = [0.3, 3];
export const FRICTION_DEG: readonly [number, number] = [10, 45];
export const COHESION_KPA: readonly [number, number] = [0, 10];
export const DENSITY: readonly [number, number] = [1.5, 2.3];
export const RAIN_MM: readonly [number, number] = [0, 200];

/** The engine's `Setup`: the slope and the soil's depth, its friction, what roots add, its density over water's, and the rain. */
export interface Setup {
  slope_deg: number;
  soil_m: number;
  friction_deg: number;
  cohesion_kpa: number;
  density: number;
  rain_mm: number;
}

/** The engine's `Moment`: the water on the rock and the share of the weight it carries; pull, hold and hold over pull. */
export interface Moment {
  level_m: number;
  carried: number;
  pull_kpa: number;
  hold_kpa: number;
  factor: number;
}

/** The engine's `SlopeFigures`. */
export interface SlopeFigures {
  dry: number;
  full: number;
  critical_m: number | null;
  steady_m: number;
  fill_days: number;
  peak_m: number;
  slide_day: number | null;
  steepest_dry_deg: number | null;
  steepest_full_deg: number | null;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const bounds: [number, readonly [number, number], string][] = [
    [setup.slope_deg, SLOPE_DEG, "the slope is 10 to 45 degrees"],
    [setup.soil_m, SOIL_M, "the soil is 0.3 to 3 m deep"],
    [setup.friction_deg, FRICTION_DEG, "the angle of friction is 10 to 45 degrees"],
    [setup.cohesion_kpa, COHESION_KPA, "the roots add 0 to 10 kPa"],
    [setup.density, DENSITY, "the soil is 1.5 to 2.3 times as dense as water"],
    [setup.rain_mm, RAIN_MM, "the rain is 0 to 200 mm a day"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** sin β·cos β: the pull of a layer measured upright, and the drop that drives the water through it. */
function run(setup: Setup): number {
  const beta = radians(setup.slope_deg);
  return Math.sin(beta) * Math.cos(beta);
}

const steadyM = (setup: Setup) => ((setup.rain_mm / 1000 / DAY_S) * ABOVE_M) / (SEEP_M_S * run(setup));

const fillDays = (setup: Setup) => (PORES * ABOVE_M) / (SEEP_M_S * run(setup)) / DAY_S;

/** How high the water stands on the rock, measured upright, m. */
export function levelM(setup: Setup, day: number): number {
  checkSetup(setup);
  if (!(Number.isFinite(day) && day >= 0 && day <= END_DAYS)) throw new Error("the page looks at 0 to 14 days");
  const fill = fillDays(setup);
  const risen = Math.min(setup.soil_m, -steadyM(setup) * Math.expm1(-Math.min(day, RAIN_DAYS) / fill));
  return risen * Math.exp(-Math.max(0, day - RAIN_DAYS) / fill);
}

/** The slope with the water so high on the rock. */
export function moment(setup: Setup, level: number): Moment {
  checkSetup(setup);
  if (!(Number.isFinite(level) && level >= 0 && level <= setup.soil_m))
    throw new Error("the water stands within the soil");
  const weight = setup.density * WATER_KN_M3 * setup.soil_m;
  const water = WATER_KN_M3 * level;
  const pull = weight * run(setup);
  const friction = Math.tan(radians(setup.friction_deg));
  const hold = setup.cohesion_kpa + (weight - water) * Math.cos(radians(setup.slope_deg)) ** 2 * friction;
  return { level_m: level, carried: water / weight, pull_kpa: pull, hold_kpa: hold, factor: hold / pull };
}

function criticalM(setup: Setup): number | null {
  const dry = moment(setup, 0).factor;
  const full = moment(setup, setup.soil_m).factor;
  if (full >= 1) return null;
  // As steep as the friction allows, the two tangents differ by rounding alone: such a slope counts as one that does not hold.
  return dry > 1 + ROUNDING ? (setup.soil_m * (dry - 1)) / (dry - full) : 0;
}

function steepestDeg(setup: Setup, water: number): number | null {
  const weight = setup.density * WATER_KN_M3 * setup.soil_m;
  const friction = Math.tan(radians(setup.friction_deg));
  const rest = setup.cohesion_kpa + (weight - WATER_KN_M3 * setup.soil_m * water) * friction;
  const under = weight * weight - 4 * setup.cohesion_kpa * rest;
  return under < 0 ? null : (Math.atan((2 * rest) / (weight + Math.sqrt(under))) * 180) / Math.PI;
}

function slideDay(critical: number | null, steady: number, fill: number): number | null {
  if (critical === 0) return 0;
  if (critical === null || critical >= steady) return null;
  const day = -fill * Math.log1p(-critical / steady);
  return day <= RAIN_DAYS ? day : null;
}

/** The page's numbers for one slope and one rain. */
export function figures(setup: Setup): SlopeFigures {
  checkSetup(setup);
  const critical = criticalM(setup);
  const steady = steadyM(setup);
  const fill = fillDays(setup);
  return {
    dry: moment(setup, 0).factor,
    full: moment(setup, setup.soil_m).factor,
    critical_m: critical,
    steady_m: Math.min(setup.soil_m, steady),
    fill_days: fill,
    peak_m: levelM(setup, RAIN_DAYS),
    slide_day: slideDay(critical, steady, fill),
    steepest_dry_deg: steepestDeg(setup, 0),
    steepest_full_deg: steepestDeg(setup, 1),
  };
}
