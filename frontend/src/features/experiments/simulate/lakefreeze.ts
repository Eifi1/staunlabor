/**
 * The lake that freezes from the top, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/freezing_lake.py` — water's density, the lake cooling as
 * one body and then its stirred layer alone, the floating ice (the page `ice`'s law, from its own
 * port) and the two lakes there are not: without the four-degree peak, and with ice that sinks —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader runs the winter and moves the sliders, and the drawing, the chart and the
 * figures follow at once. Closed forms, no time loop. A change to the model is made in Python first.
 */

import { DAY_S, FUSION_J_KG, ICE_DENSITY_KG_M3, thicknessM } from "./ice";

export const WORLDS = ["real", "plain", "sinks"] as const;
export type World = (typeof WORLDS)[number];
type Stage = "mixing" | "skin" | "chilling" | "ice" | "filling" | "solid";

export const DENSEST_C = 3.983035;
const DENSEST_KG_M3 = 999.97495;
const TANAKA_A2 = 301.797;
const TANAKA_A3 = 522528.9;
const TANAKA_A4 = 69.34881;
const DENSITY_C = [0, 40] as const;
const WATER_KG_M3 = 1000;
const WATER_J_KG_K = 4184;
const LOSS_W_M2_K = 20;
const START_C = 10;
export const AIR_C = [-30, -1] as const;
export const DEPTH_M = [3, 20] as const;
export const STIR_LEAST_M = 0.5;
export const DAYS = [0, 120] as const;

/** The engine's `Lake`: the air °C, the depth and how deep the wind stirs, m, and which water it holds. */
export interface Lake {
  air_c: number;
  depth_m: number;
  stir_m: number;
  world: World;
}

/** The engine's `LakeFigures`: the lake on a day. */
export interface LakeFigures {
  peak_d: number | null;
  first_ice_d: number;
  cold_d: number | null;
  solid_d: number | null;
  stage: Stage;
  top_c: number;
  deep_c: number;
  ice_m: number;
  frozen: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Lake.__post_init__`: the same bounds, the same refusals. */
function checkLake(lake: Lake): void {
  if (!within(lake.air_c, AIR_C)) throw new Error("a frost of -30 to -1 °C");
  if (!within(lake.depth_m, DEPTH_M)) throw new Error("a lake 3 to 20 m deep");
  if (!within(lake.stir_m, [STIR_LEAST_M, lake.depth_m])) {
    throw new Error("the wind stirs half a metre, or more down to the bottom");
  }
  if (!WORLDS.includes(lake.world)) throw new Error("the water is one of real, plain, sinks");
}

/** Water's density, kg/m³, 0 to 40 °C (Tanaka and others 2001). */
export function densityKgM3(tempC: number): number {
  if (!within(tempC, DENSITY_C)) throw new Error("water of 0 to 40 °C");
  const off = tempC - DENSEST_C;
  return DENSEST_KG_M3 * (1 - (off * off * (tempC + TANAKA_A2)) / (TANAKA_A3 * (tempC + TANAKA_A4)));
}

/** The time constant of a body of water `deepM` deep, days. */
const tauD = (deepM: number) => (WATER_KG_M3 * WATER_J_KG_K * deepM) / LOSS_W_M2_K / DAY_S;

/** Days until such a body has cooled from `fromC` to `toC`. */
const coolingD = (airC: number, deepM: number, fromC: number, toC: number) =>
  tauD(deepM) * Math.log((fromC - airC) / (toC - airC));

const cooledC = (airC: number, deepM: number, fromC: number, days: number) =>
  airC + (fromC - airC) * Math.exp(-days / tauD(deepM));

/** What a square metre of open water at 0 °C loses in a day, J. */
const openLossD = (airC: number) => LOSS_W_M2_K * -airC * DAY_S;

const floatingIceM = (airC: number, days: number) =>
  thicknessM({ air_c: airC, days: 7, snow_m: 0, wind_w_m2_k: LOSS_W_M2_K }, days * DAY_S);

export function figures(lake: Lake, days: number): LakeFigures {
  checkLake(lake);
  if (!within(days, DAYS)) throw new Error("a day from 0 to 120");
  const { air_c: air, depth_m: depth, stir_m: stir, world } = lake;
  const plain = world === "plain";
  const mixedD = coolingD(air, depth, START_C, plain ? 0 : DENSEST_C);
  const firstD = mixedD + (plain ? 0 : coolingD(air, stir, DENSEST_C, 0));
  const lake0 = { peak_d: plain ? null : mixedD, first_ice_d: firstD, cold_d: null, solid_d: null };
  if (world !== "sinks" || days < firstD) {
    const turns = world === "sinks" ? sunk(lake, firstD) : {};
    if (days < mixedD) {
      const c = cooledC(air, depth, START_C, days);
      return { ...lake0, ...turns, stage: "mixing", top_c: c, deep_c: c, ice_m: 0, frozen: 0 };
    }
    if (days < firstD) {
      const c = cooledC(air, stir, DENSEST_C, days - mixedD);
      const deep = stir === depth ? c : DENSEST_C;
      return { ...lake0, ...turns, stage: "skin", top_c: c, deep_c: deep, ice_m: 0, frozen: 0 };
    }
    const ice = floatingIceM(air, days - firstD);
    const frozen = (ice * ICE_DENSITY_KG_M3) / (WATER_KG_M3 * depth);
    const deep = plain || stir === depth ? 0 : DENSEST_C;
    return { ...lake0, stage: "ice", top_c: 0, deep_c: deep, ice_m: ice, frozen };
  }
  const { cold_d, solid_d } = sunk(lake, firstD);
  if (days < cold_d) {
    const deep = (DENSEST_C * (cold_d - days)) / (cold_d - firstD);
    return { ...lake0, cold_d, solid_d, stage: "chilling", top_c: 0, deep_c: deep, ice_m: 0, frozen: 0 };
  }
  const frozen = Math.min(1, (days - cold_d) / (solid_d - cold_d));
  const ice = (frozen * depth * WATER_KG_M3) / ICE_DENSITY_KG_M3;
  const stage = frozen === 1 ? "solid" : "filling";
  return { ...lake0, cold_d, solid_d, stage, top_c: 0, deep_c: 0, ice_m: ice, frozen };
}

/** If ice sank: when all the lake's water is at 0 °C, and when it is solid, days. */
function sunk(lake: Lake, firstD: number): { cold_d: number; solid_d: number } {
  const aDay = openLossD(lake.air_c);
  const cold = firstD + (WATER_KG_M3 * WATER_J_KG_K * (lake.depth_m - lake.stir_m) * DENSEST_C) / aDay;
  return { cold_d: cold, solid_d: cold + (WATER_KG_M3 * FUSION_J_KG * lake.depth_m) / aDay };
}
