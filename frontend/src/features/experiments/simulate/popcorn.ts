/**
 * The kernel as a boiler, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/popping_corn.py` — the steam's pressure over
 * free water and in a kernel, the temperature and the moment of the pop, the heating, and how
 * far steam, all the water and a measured flake grow — held to it by `simulate.test.ts`.
 *
 * Why here: the kernel heats in time-lapse, and a slider's thermometer, pressure and chart follow at once. Not
 * ported: how the hull's strength follows from the measured pops (its value is), and the page's start,
 * which comes with the defaults. A change to the model is made in Python first.
 */

const ZERO_C = 273.15;
export const AIR_PA = 101_325.0;
export const BAR_PA = 1e5;
const CRITICAL_K = 647.096;
const CRITICAL_PA = 22_064_000.0;
const WAGNER = [
  [-7.85951783, 1.0],
  [1.84408259, 1.5],
  [-11.7866497, 3.0],
  [22.6807411, 3.5],
  [-15.9618719, 4.0],
  [1.80122502, 7.5],
] as const;
const FIT_K = 0.138;
const FIT_N = 1.127;
const KEPT = 0.812;
/** Where kernels popped, measured: water to 100 g dry, the temperature and its scatter. */
export const POPPED = [
  [11.4, 188.8, 4.5],
  [14.8, 184.3, 7.9],
  [16.0, 181.2, 5.9],
  [18.7, 181.5, 7.0],
  [20.0, 181.6, 9.2],
] as const;
export const HULL_BAR = 8.8;
const KERNEL_MG = 140.6;
const KERNEL_ML_G = 0.752;
const ROOM_C = 25.0;
const TAU_S = 104.0 / Math.log((200.0 - ROOM_C) / (200.0 - 183.5));
const GAMMA = 1.3;
const GAS = 8.314462618;
const MOLAR_KG = 0.01801528;
const STEAM_C = 100.0;
const FLAKES = [
  [7.61, 15.9],
  [13.77, 24.69],
  [16.69, 22.4],
  [21.89, 22.43],
  [28.17, 10.51],
] as const;
export const MOISTURE_PCT = [2.0, 22.0] as const;
export const AIR_C = [120.0, 260.0] as const;
export const HOLDS_BAR = [4.0, 14.0] as const;
export const LONGEST_S = 300.0;
const HALVINGS = 60;
const HOTTEST_C = 370.0;

export type Hull = "whole" | "cracked";

/** The engine's `Kernel`: water in 100 g of kernels, the air, what the hull holds, whether it is whole, the time. */
export interface Kernel {
  moisture_pct: number;
  air_c: number;
  hull_bar: number;
  hull: Hull;
  seconds: number;
}

/** The engine's `KernelFigures`. */
export interface KernelFigures {
  temp_c: number;
  water_pa: number;
  inside_pa: number;
  load_bar: number;
  popped: boolean;
  pops_c: number;
  pops_s: number | null;
  activity: number;
  water_mg: number;
  steam_growth: number;
  water_growth: number;
  flake_growth: number;
}

/** The engine's `Kernel.__post_init__`: the same bounds, the same refusals. */
function checkKernel(k: Kernel): void {
  const within = (v: number, [low, high]: readonly [number, number]) => low <= v && v <= high;
  if (!within(k.moisture_pct, MOISTURE_PCT)) throw new Error("the kernels hold 2 to 22 % of water");
  if (!within(k.air_c, AIR_C)) throw new Error("the air has 120 to 260 °C");
  if (!within(k.hull_bar, HOLDS_BAR)) throw new Error("the hull holds 4 to 14 bar");
  if (k.hull !== "whole" && k.hull !== "cracked") throw new Error("the hull is whole or cracked");
  if (!within(k.seconds, [0, LONGEST_S])) throw new Error("the kernel is heated for 0 to 300 s");
}

export function waterPa(tC: number): number {
  const kelvin = tC + ZERO_C;
  const x = 1 - kelvin / CRITICAL_K;
  return CRITICAL_PA * Math.exp((CRITICAL_K / kelvin) * WAGNER.reduce((sum, [a, n]) => sum + a * x ** n, 0));
}

const dryBasis = (moisturePct: number) => (100 * moisturePct) / (100 - moisturePct);
const activity = (m: number) => 1 - Math.exp(-FIT_K * m ** FIT_N);
const atThePop = (moisturePct: number) => KEPT * dryBasis(moisturePct);

export function kernelPa(moisturePct: number, tC: number): number {
  return activity(atThePop(moisturePct)) * waterPa(tC);
}

export function popsC(moisturePct: number, hullBar: number): number {
  const needs = AIR_PA + hullBar * BAR_PA;
  let lo = STEAM_C;
  let hi = HOTTEST_C;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (kernelPa(moisturePct, mid) < needs) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const temperatureC = (airC: number, seconds: number) => airC - (airC - ROOM_C) * Math.exp(-seconds / TAU_S);

function popsS(k: Kernel): number | null {
  const at = popsC(k.moisture_pct, k.hull_bar);
  if (k.hull === "cracked" || at >= k.air_c) return null;
  const seconds = TAU_S * Math.log((k.air_c - ROOM_C) / (k.air_c - at));
  return seconds <= LONGEST_S ? seconds : null;
}

const steamGrowth = (hullBar: number) => ((AIR_PA + hullBar * BAR_PA) / AIR_PA) ** (1 / GAMMA);

function waterGrowth(moisturePct: number): number {
  const mlPerG = ((GAS * (STEAM_C + ZERO_C)) / (MOLAR_KG * AIR_PA)) * 1000;
  return ((atThePop(moisturePct) / 100) * mlPerG) / KERNEL_ML_G;
}

function flakeGrowth(moisturePct: number): number {
  const m = dryBasis(moisturePct);
  if (m <= FLAKES[0][0]) return FLAKES[0][1];
  for (let k = 1; k < FLAKES.length; k++) {
    const [m0, v0] = FLAKES[k - 1];
    const [m1, v1] = FLAKES[k];
    if (m <= m1) return v0 + ((v1 - v0) * (m - m0)) / (m1 - m0);
  }
  return FLAKES[FLAKES.length - 1][1];
}

export function figures(k: Kernel): KernelFigures {
  checkKernel(k);
  const when = popsS(k);
  const popped = when !== null && k.seconds >= when;
  const temp = temperatureC(k.air_c, when === null ? k.seconds : Math.min(k.seconds, when));
  const tight = k.hull === "whole" && !popped;
  const inside = tight ? Math.max(AIR_PA, kernelPa(k.moisture_pct, temp)) : AIR_PA;
  const m = atThePop(k.moisture_pct);
  return {
    temp_c: temp,
    water_pa: waterPa(temp),
    inside_pa: inside,
    load_bar: (inside - AIR_PA) / BAR_PA,
    popped,
    pops_c: popsC(k.moisture_pct, k.hull_bar),
    pops_s: when,
    activity: activity(m),
    water_mg: (KERNEL_MG * (1 - k.moisture_pct / 100) * m) / 100,
    steam_growth: steamGrowth(k.hull_bar),
    water_growth: waterGrowth(k.moisture_pct),
    flake_growth: flakeGrowth(k.moisture_pct),
  };
}
