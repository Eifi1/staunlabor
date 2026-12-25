/**
 * Why the föhn is warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/foehn_wind.py` — the air that sets out from any height before the
 * mountain, its cloud base by halving, the saturated rate stepped by Runge–Kutta to the crest, the dry way down
 * the lee, and the two shares of its warmth — held to it by `simulate.test.ts`. The rates, the pressure and the
 * vapour are the mountain's port (`./mountain`), as in the engine.
 *
 * Why here: the reader moves the height the air comes from while it is on its way. A change to the model is made in
 * Python first.
 */

import { dryLapseKM, mixingRatio, moistLapseKM, pressurePa, saturationPa, SEA_PA, vapourPa } from "./mountain";

export const STEP_M = 25.0;
export const HALVINGS = 50;
export const CREST_RANGE = [500.0, 5000.0] as const;
export const TEMP_RANGE = [-20.0, 35.0] as const;
export const LAPSE_RANGE = [0.0, 9.0] as const;
export const HUMIDITY_RANGE = [5.0, 100.0] as const;

/** The engine's `Crossing`: where the air sets out and the crest, m; the windward valley's temperature, °C; how fast
 *  the standing air cools with height, K/km; its humidity, %. */
export interface Crossing {
  source_m: number;
  crest_m: number;
  temp_c: number;
  lapse_k_km: number;
  humidity_pct: number;
}

/** The engine's `Air`: the föhn's air at one point of its way. */
export interface Air {
  height_m: number;
  temp_c: number;
  cloudy: boolean;
}

/** The engine's `FoehnFigures`. */
export interface FoehnFigures {
  source_c: number;
  cloud_base_m: number | null;
  crest_c: number;
  lee_c: number;
  warmer_k: number;
  drawdown_k: number;
  rain_k: number;
  rain_g_kg: number;
  lee_humidity_pct: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!Number.isFinite(value) || value < low || value > high) throw new Error(message);
}

/** The engine's `Crossing.__post_init__`: its refusals, word for word. */
export function checkCrossing(c: Crossing): void {
  within(c.crest_m, CREST_RANGE, "the crest is 500 to 5000 m up");
  within(c.source_m, [0, c.crest_m], "the air comes from between the valley and the crest");
  within(c.temp_c, TEMP_RANGE, "the valley's air is −20 to 35 °C");
  within(c.lapse_k_km, LAPSE_RANGE, "the standing air cools by 0 to 9 K a kilometre");
  within(c.humidity_pct, HUMIDITY_RANGE, "the humidity is 5 to 100 %");
}

const sourceC = (c: Crossing) => c.temp_c - (c.lapse_k_km / 1000) * c.source_m;

const sourceRatio = (c: Crossing) =>
  mixingRatio((c.humidity_pct / 100) * saturationPa(sourceC(c)), pressurePa(c.source_m));

const dryC = (c: Crossing, z: number) => sourceC(c) - dryLapseKM() * (z - c.source_m);

/** Where the lifted air saturates, m; null if it crosses the crest clear, or is not lifted at all. */
function cloudBaseM(c: Crossing): number | null {
  const r = sourceRatio(c);
  const saturated = (z: number) => mixingRatio(saturationPa(dryC(c, z)), pressurePa(z)) <= r;
  if (c.source_m >= c.crest_m || !saturated(c.crest_m)) return null;
  if (saturated(c.source_m)) return c.source_m;
  let low = c.source_m;
  let high = c.crest_m;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (saturated(mid)) high = mid;
    else low = mid;
  }
  return high;
}

const slope = (z: number, tC: number) => -moistLapseKM(tC, pressurePa(z));

function rk4(z: number, tC: number, h: number): number {
  const k1 = slope(z, tC);
  const k2 = slope(z + h / 2, tC + (h / 2) * k1);
  const k3 = slope(z + h / 2, tC + (h / 2) * k2);
  const k4 = slope(z + h, tC + h * k3);
  return tC + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
}

/** The lifted air's temperature `z` up, °C, with the cloud base already found. */
function liftedC(c: Crossing, z: number, base: number | null): number {
  if (base === null || z <= base) return dryC(c, z);
  const n = Math.max(1, Math.ceil((z - base) / STEP_M));
  const h = (z - base) / n;
  let t = dryC(c, base);
  for (let i = 0; i < n; i++) t = rk4(base + i * h, t, h);
  return t;
}

/** The air `way` along: naught at its source, one at the crest, two in the lee valley. */
export function airAt(c: Crossing, way: number): Air {
  checkCrossing(c);
  within(way, [0, 2], "the way runs from naught at the source to two in the lee valley");
  const base = cloudBaseM(c);
  if (way <= 1) {
    const z = c.source_m + way * (c.crest_m - c.source_m);
    return { height_m: z, temp_c: liftedC(c, z, base), cloudy: base !== null && z >= base };
  }
  const z = (2 - way) * c.crest_m;
  return { height_m: z, temp_c: liftedC(c, c.crest_m, base) + dryLapseKM() * (c.crest_m - z), cloudy: false };
}

/** The page's numbers for `c`. */
export function figures(c: Crossing): FoehnFigures {
  checkCrossing(c);
  const base = cloudBaseM(c);
  const crest = liftedC(c, c.crest_m, base);
  const lee = crest + dryLapseKM() * c.crest_m;
  const r = sourceRatio(c);
  const left = base === null ? r : mixingRatio(saturationPa(crest), pressurePa(c.crest_m));
  const drawdown = (dryLapseKM() - c.lapse_k_km / 1000) * c.source_m;
  const warmer = lee - c.temp_c;
  return {
    source_c: sourceC(c),
    cloud_base_m: base,
    crest_c: crest,
    lee_c: lee,
    warmer_k: warmer,
    drawdown_k: drawdown,
    rain_k: base === null ? 0 : warmer - drawdown,
    rain_g_kg: 1000 * (r - left),
    lee_humidity_pct: (100 * vapourPa(left, SEA_PA)) / saturationPa(lee),
  };
}
