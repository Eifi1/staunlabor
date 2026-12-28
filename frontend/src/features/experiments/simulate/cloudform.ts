/**
 * Why clouds are flat below, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cloud_base.py`, held to it by
 * `simulate.test.ts`. The rates, the pressure and the vapour are the mountain's port (`./mountain`), as in the engine.
 *
 * Why here: the bubbles rise under the reader's hand. Not ported: the page's start, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

import {
  C_PD,
  dewPointC,
  dryLapseKM,
  ESPY_M_K,
  KELVIN,
  moistLapseKM,
  pressurePa,
  R_SD,
  saturationPa,
} from "./mountain";

type Ends = readonly [number, number];
export const TEMP_C: Ends = [5.0, 35.0];
export const DEW_C: Ends = [0.0, 25.0];
export const LAKE_K: Ends = [0.0, 5.0];
export const HEIGHT_M: Ends = [0.0, 5000.0];
const HALVINGS = 60;
const STEP_M = 50.0;
const COURSE_M = 250.0;

/** The engine's `Setup`: the ground air's temperature and dew point, °C; how much higher the dew point is over the lake, K; the bubbles'
 *  height, m. */
export interface Setup {
  temp_c: number;
  dew_c: number;
  lake_k: number;
  height_m: number;
}

/** The engine's `Bubble`: its cloud's base, m, and how warm it is there, °C; and the bubble at the height set. */
export interface Bubble {
  base_m: number;
  base_c: number;
  temp_c: number;
  dew_c: number;
  cloudy: boolean;
}

/** The engine's `CloudformFigures`. */
export interface CloudformFigures {
  land: Bubble;
  lake: Bubble;
  spread_k: number;
  humidity_pct: number;
  espy_m: number;
  step_m: number;
}

/** The engine's `Level`. */
export interface Level {
  height_m: number;
  temp_c: number;
  dew_c: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the air, °C,", s.temp_c, TEMP_C],
    ["the dew point, °C,", s.dew_c, DEW_C],
    ["the lake's lead, K,", s.lake_k, LAKE_K],
    ["the height, m,", s.height_m, HEIGHT_M],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (s.dew_c > s.temp_c) throw new Error("the dew point is at most the air's temperature");
}

const dryC = (tempC: number, z: number) => tempC - dryLapseKM() * z;

function clearDewC(tempC: number, dewC: number, z: number): number {
  const share = ((dryC(tempC, z) + KELVIN) / (tempC + KELVIN)) ** (C_PD / R_SD);
  return dewPointC(saturationPa(dewC) * share);
}

function baseM(tempC: number, dewC: number): number {
  if (dewC >= tempC) return 0;
  let [low, high] = HEIGHT_M;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (dryC(tempC, mid) <= clearDewC(tempC, dewC, mid)) high = mid;
    else low = mid;
  }
  return high;
}

function cloudyC(startC: number, low: number, high: number): number {
  const n = Math.max(1, Math.ceil((high - low) / STEP_M));
  const h = (high - low) / n;
  let t = startC;
  for (let i = 0; i < n; i++) {
    const z = low + i * h;
    const k1 = moistLapseKM(t, pressurePa(z));
    const k2 = moistLapseKM(t - (h / 2) * k1, pressurePa(z + h / 2));
    const k3 = moistLapseKM(t - (h / 2) * k2, pressurePa(z + h / 2));
    const k4 = moistLapseKM(t - h * k3, pressurePa(z + h));
    t -= (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return t;
}

function bubble(s: Setup, groundDewC: number): Bubble {
  const base = baseM(s.temp_c, groundDewC);
  const baseC = dryC(s.temp_c, base);
  const cloudy = s.height_m >= base;
  const temp = cloudy ? cloudyC(baseC, base, s.height_m) : dryC(s.temp_c, s.height_m);
  const dew = cloudy ? temp : clearDewC(s.temp_c, groundDewC, s.height_m);
  return { base_m: base, base_c: baseC, temp_c: temp, dew_c: dew, cloudy };
}

const lakeDewC = (s: Setup) => Math.min(s.temp_c, s.dew_c + s.lake_k);

/** The page's numbers for `s`. */
export function figures(s: Setup): CloudformFigures {
  check(s);
  const land = bubble(s, s.dew_c);
  const lake = bubble(s, lakeDewC(s));
  return {
    land,
    lake,
    spread_k: s.temp_c - s.dew_c,
    humidity_pct: (100 * saturationPa(s.dew_c)) / saturationPa(s.temp_c),
    espy_m: ESPY_M_K * (s.temp_c - s.dew_c),
    step_m: land.base_m - lake.base_m,
  };
}

/** The whole way of a bubble from the fields or the lake, up to the highest height, its base among the points. */
export function course(s: Setup, over: "land" | "lake"): Level[] {
  check(s);
  const groundDew = over === "land" ? s.dew_c : lakeDewC(s);
  const base = baseM(s.temp_c, groundDew);
  const grid = Array.from({ length: Math.round(HEIGHT_M[1] / COURSE_M) + 1 }, (_, i) => COURSE_M * i);
  const levels = grid
    .filter((z) => z < base)
    .map((z) => ({ height_m: z, temp_c: dryC(s.temp_c, z), dew_c: clearDewC(s.temp_c, groundDew, z) }));
  let at = base;
  let t = dryC(s.temp_c, base);
  levels.push({ height_m: at, temp_c: t, dew_c: t });
  for (const z of grid) {
    if (z <= base) continue;
    t = cloudyC(t, at, z);
    at = z;
    levels.push({ height_m: z, temp_c: t, dew_c: t });
  }
  return levels;
}
