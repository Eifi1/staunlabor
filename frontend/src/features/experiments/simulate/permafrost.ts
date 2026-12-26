/**
 * The ground that never thaws, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/thaw_depth.py` — the
 * year's warmth and cold, the depth they thaw and freeze, what stays frozen beneath and down to where, and the ground on one day —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets climate, snow and soil and watches the year go by, frame by frame. A change to the model is made in
 * Python first.
 */

type Range = readonly [number, number];

export const YEAR_D = 365;
const WARMEST_D = 195;
const DAY_S = 86_400;
const MELT_J_KG = 334_000;
const WATER_KG_M3 = 1000;
const DEEP_W_MK = 8.06 * 0.4184;
const EARTH_W_M2 = 1.32 * 0.04184;
export const MEAN_C: Range = [-15, 5];
export const SWING_K: Range = [5, 25];
export const THROUGH: Range = [0.05, 1];

/** The engine's `Soil`: its conductivity thawed and frozen, W/(m·K), and the share of its volume that is water. */
interface Soil {
  thawed_w_mk: number;
  frozen_w_mk: number;
  water: number;
}
export type SoilName = "peat" | "silt" | "gravel";

const SOILS: Record<SoilName, Soil> = {
  peat: { thawed_w_mk: 0.79, frozen_w_mk: 1.38, water: 0.635 },
  silt: { thawed_w_mk: 1.55, frozen_w_mk: 1.87, water: 0.455 },
  gravel: { thawed_w_mk: 1.98, frozen_w_mk: 2.09, water: 0.24 },
};

/** The engine's `Setup`: the soil, the air's mean and swing, and the share of the winter's cold that the snow lets through. */
export interface Setup {
  soil: SoilName;
  mean_c: number;
  swing_c: number;
  through: number;
}

/** The engine's `PermafrostFigures`: the page's numbers for one meadow. */
export interface PermafrostFigures {
  thaw_index: number;
  freeze_index: number;
  thaw_m: number;
  freeze_m: number;
  layer_m: number;
  surface_c: number;
  top_c: number;
  for_good: boolean;
  base_m: number | null;
  least_through: number | null;
}

/** The engine's `Day`: the air, and how deep this season's front has got from the top. */
export interface Day {
  air_c: number;
  thawing: boolean;
  front_m: number;
}

const inside = (value: number, [low, high]: Range) => value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(SOILS, setup.soil)) throw new Error(`the soil is one of ${Object.keys(SOILS).join(", ")}`);
  if (!inside(setup.mean_c, MEAN_C)) throw new Error("the air's mean is -15 to 5 °C");
  if (!inside(setup.swing_c, SWING_K)) throw new Error("summer and winter lie 5 to 25 K from the mean");
  if (!inside(setup.through, THROUGH)) throw new Error("the snow lets 5 to 100 percent of the cold through");
}

function halfSummerD(setup: Setup): number {
  return (YEAR_D * Math.acos(Math.min(1, Math.max(-1, -setup.mean_c / setup.swing_c)))) / (2 * Math.PI);
}

function summed(setup: Setup, days: number): number {
  const turn = (2 * Math.PI) / YEAR_D;
  return setup.mean_c * days + (setup.swing_c * Math.sin(turn * days)) / turn;
}

function indices(setup: Setup): Range {
  const thaw = Math.max(0, 2 * summed(setup, halfSummerD(setup)));
  return [thaw, Math.max(0, thaw - setup.mean_c * YEAR_D)];
}

function depthM(conductivity: number, index: number, water: number): number {
  return Math.sqrt((2 * conductivity * index * DAY_S) / (MELT_J_KG * water * WATER_KG_M3));
}

export function figures(setup: Setup): PermafrostFigures {
  checkSetup(setup);
  const soil = SOILS[setup.soil];
  const [thaw, cold] = indices(setup);
  const freeze = setup.through * cold;
  const thaw_m = depthM(soil.thawed_w_mk, thaw, soil.water);
  const freeze_m = depthM(soil.frozen_w_mk, freeze, soil.water);
  const ratio = soil.thawed_w_mk / soil.frozen_w_mk;
  const for_good = ratio * thaw <= freeze;
  const top_c = (for_good ? ratio * thaw - freeze : thaw - freeze / ratio) / YEAR_D;
  const layer_m = Math.min(thaw_m, freeze_m);
  return {
    thaw_index: thaw,
    freeze_index: freeze,
    thaw_m,
    freeze_m,
    layer_m,
    surface_c: (thaw - freeze) / YEAR_D,
    top_c,
    for_good,
    base_m: for_good ? layer_m - (DEEP_W_MK * top_c) / EARTH_W_M2 : null,
    least_through: cold > 0 ? (ratio * thaw) / cold : null,
  };
}

export function day(setup: Setup, atD: number): Day {
  checkSetup(setup);
  if (!(atD >= 0 && atD <= YEAR_D)) throw new Error("a day of the year is 0 to 365");
  const since = atD - WARMEST_D;
  const half = halfSummerD(setup);
  const air_c = setup.mean_c + setup.swing_c * Math.cos((2 * Math.PI * since) / YEAR_D);
  const soil = SOILS[setup.soil];
  const thawing = Math.abs(since) < half;
  let reached: number;
  if (thawing) {
    const index = summed(setup, since) + summed(setup, half);
    reached = depthM(soil.thawed_w_mk, Math.max(0, index), soil.water);
  } else {
    const into = since >= half ? since : since + YEAR_D;
    const index = setup.through * (summed(setup, half) - summed(setup, into));
    reached = depthM(soil.frozen_w_mk, Math.max(0, index), soil.water);
  }
  return { air_c, thawing, front_m: Math.min(reached, figures(setup).layer_m) };
}
