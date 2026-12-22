/**
 * Why it is colder on the mountain, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lapse_rate.py` — the standard
 * atmosphere's pressure, Magnus's vapour, the cloud base by halving, the
 * saturated rate stepped by Runge–Kutta in steps of at most 10 m up to the
 * crest, and the dry way down the lee — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the valley's air and the mountain while the
 * parcel climbs, and every frame asks where it is and how warm; a profile is a
 * few hundred steps, well within a frame. Not ported: the page's climb, which
 * comes with the defaults. A change to the model is made in Python first.
 */

export const KELVIN = 273.15;
export const G0 = 9.80665;
export const C_PD = 1003.5;
export const L_V = 2_501_000.0;
export const R_SD = 287.0;
export const R_SW = 461.5;
export const EPSILON = 0.622;
export const MAGNUS_PA = 610.94;
export const MAGNUS_B = 17.625;
export const MAGNUS_C = 243.04;
export const SEA_PA = 101_325.0;
export const SEA_K = 288.15;
export const STANDARD_LAPSE_K_M = 0.0065;
export const MOLAR_KG_KMOL = 28.9644;
export const GAS_J_KMOL_K = 8314.32;
export const TOP_M = 11_000.0;
export const ESPY_M_K = 125.0;
export const STEP_M = 10.0;
export const HALVINGS = 60;
export const VALLEY_M = 556.0;
export const CREST_M = 2502.0;
export const TEMP_C = 9.8;
export const HUMIDITY_PCT = 76.0;
export const VALLEY_RANGE = [0.0, 2000.0] as const;
export const CREST_RANGE = [100.0, 5000.0] as const;
export const LEAST_RISE_M = 100.0;
export const TEMP_RANGE = [-20.0, 40.0] as const;
export const HUMIDITY_RANGE = [5.0, 100.0] as const;

/** The engine's `Climb`: the valley and the crest, m; the valley air's temperature, °C, and humidity, %. */
export interface Climb {
  valley_m: number;
  crest_m: number;
  temp_c: number;
  humidity_pct: number;
}

/** The engine's `Profile`: the heights from the valley to the crest, and the parcel up and down at them, °C. */
export interface Profile {
  height_m: number[];
  up_c: number[];
  dew_up_c: number[];
  down_c: number[];
  dew_down_c: number[];
}

/** The engine's `Parcel`: the parcel at one point of its way. */
export interface Parcel {
  height_m: number;
  temp_c: number;
  dew_c: number;
  humidity_pct: number;
  pressure_pa: number;
  cloudy: boolean;
  lapse_k_km: number;
  standard_c: number;
}

/** The engine's `MountainFigures`. */
export interface MountainFigures {
  valley_pa: number;
  crest_pa: number;
  pressure_drop: number;
  dew_c: number;
  spread_k: number;
  cloud_base_m: number;
  base_above_m: number;
  espy_m: number;
  cloudy: boolean;
  base_c: number;
  crest_c: number;
  lee_c: number;
  foehn_k: number;
  rain_g_kg: number;
  lee_humidity_pct: number;
  lee_dew_c: number;
  standard_crest_c: number;
  climb_lapse_k_km: number;
  dry_lapse_k_km: number;
  base_lapse_k_km: number;
  crest_lapse_k_km: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < low || value > high) throw new Error(message);
}

/** The engine's `Climb.__post_init__`: its refusals, word for word. */
export function checkClimb(c: Climb): void {
  within(c.valley_m, VALLEY_RANGE, "the valley lies from the sea to 2000 m up");
  within(c.crest_m, CREST_RANGE, "the crest is 100 to 5000 m up");
  if (!(c.crest_m >= c.valley_m + LEAST_RISE_M)) throw new Error("the crest stands at least 100 m above the valley");
  within(c.temp_c, TEMP_RANGE, "the valley's air is −20 to 40 °C");
  within(c.humidity_pct, HUMIDITY_RANGE, "the humidity is 5 to 100 %");
}

/** `p = p₀·(1 − L·z/T₀)^(g·M/(R*·L))`: the standard atmosphere's pressure `z` up, Pa. */
export function pressurePa(z: number): number {
  within(z, [0, TOP_M], "a height is from the sea to 11000 m");
  const power = (G0 * MOLAR_KG_KMOL) / (GAS_J_KMOL_K * STANDARD_LAPSE_K_M);
  return SEA_PA * (1 - (STANDARD_LAPSE_K_M * z) / SEA_K) ** power;
}

/** `e_s = a·exp(b·T/(T + c))`: the vapour's pressure in air at `tC` it saturates, Pa. */
export function saturationPa(tC: number): number {
  return MAGNUS_PA * Math.exp((MAGNUS_B * tC) / (tC + MAGNUS_C));
}

/** `r = ε·e/(p − e)`: kilograms of water vapour per kilogram of dry air. */
export function mixingRatio(ePa: number, pPa: number): number {
  return (EPSILON * ePa) / (pPa - ePa);
}

/** The vapour's pressure in air of mixing ratio `r` at `pPa`. */
export function vapourPa(r: number, pPa: number): number {
  return (r * pPa) / (EPSILON + r);
}

/** `T_d = c·γ/(b − γ)`, `γ = ln(e/a)`: where vapour at `ePa` saturates the air, °C. */
export function dewPointC(ePa: number): number {
  const gamma = Math.log(ePa / MAGNUS_PA);
  return (MAGNUS_C * gamma) / (MAGNUS_B - gamma);
}

/** `Γ_d = g/c_pd`, K/m. */
export function dryLapseKM(): number {
  return G0 / C_PD;
}

/** `Γ_w = g·(1 + L·r/(R_sd·T))/(c_pd + L²·r/(R_sw·T²))`, K/m. */
export function moistLapseKM(tC: number, pPa: number): number {
  const t = tC + KELVIN;
  const r = mixingRatio(saturationPa(tC), pPa);
  return (G0 * (1 + (L_V * r) / (R_SD * t))) / (C_PD + (L_V ** 2 * r) / (R_SW * t ** 2));
}

/** The valley air's mixing ratio, kg/kg. */
export function startRatio(c: Climb): number {
  return mixingRatio((c.humidity_pct / 100) * saturationPa(c.temp_c), pressurePa(c.valley_m));
}

/** The standard atmosphere's 6.5 K/km from the valley's temperature, °C. */
export function standardC(c: Climb, z: number): number {
  return c.temp_c - STANDARD_LAPSE_K_M * (z - c.valley_m);
}

const dryC = (c: Climb, z: number) => c.temp_c - dryLapseKM() * (z - c.valley_m);

/** Where the lifted air first saturates, m: halving between the valley and the layer's top. */
export function cloudBaseM(c: Climb): number {
  const r = startRatio(c);
  const saturated = (z: number) => mixingRatio(saturationPa(dryC(c, z)), pressurePa(z)) <= r;
  if (saturated(c.valley_m)) return c.valley_m;
  let low = c.valley_m;
  let high = TOP_M;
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

const stepsOf = (low: number, high: number) => Math.max(1, Math.ceil((high - low) / STEP_M));

/** The saturated parcel's temperature at `to`, from the cloud base up on the crest's grid, °C. */
function cloud(c: Climb, base: number, to: number): number {
  const m = stepsOf(base, c.crest_m);
  const h = (c.crest_m - base) / m;
  const whole = Math.min(m, Math.floor((to - base) / h));
  let t = dryC(c, base);
  for (let i = 0; i < whole; i++) t = rk4(base + i * h, t, h);
  const rest = to - (base + whole * h);
  return rest > 0 ? rk4(base + whole * h, t, rest) : t;
}

/** The parcel's temperature at the crest, °C. */
export function crestC(c: Climb): number {
  const base = cloudBaseM(c);
  return base < c.crest_m ? cloud(c, base, c.crest_m) : dryC(c, c.crest_m);
}

/** What the parcel holds coming down, kg/kg. */
export function leeRatio(c: Climb): number {
  if (cloudBaseM(c) < c.crest_m) return mixingRatio(saturationPa(crestC(c)), pressurePa(c.crest_m));
  return startRatio(c);
}

/** The parcel over the mountain: dry up to the cloud base, Runge–Kutta to the crest, dry down the lee. */
export function profile(c: Climb): Profile {
  checkClimb(c);
  const base = Math.min(cloudBaseM(c), c.crest_m);
  const r0 = startRatio(c);
  const heights = [c.valley_m];
  if (base > c.valley_m) {
    const n = stepsOf(c.valley_m, base);
    for (let i = 1; i <= n; i++) heights.push(c.valley_m + ((base - c.valley_m) * i) / n);
  }
  const up = heights.map((z) => dryC(c, z));
  const dew = heights.map((z) => dewPointC(vapourPa(r0, pressurePa(z))));
  if (base < c.crest_m) {
    const m = stepsOf(base, c.crest_m);
    const h = (c.crest_m - base) / m;
    let t = up[up.length - 1];
    for (let i = 0; i < m; i++) {
      t = rk4(base + i * h, t, h);
      heights.push(base + (i + 1) * h);
      up.push(t);
      dew.push(t);
    }
  }
  const top = up[up.length - 1];
  const rLee = leeRatio(c);
  return {
    height_m: heights,
    up_c: up,
    dew_up_c: dew,
    down_c: heights.map((z) => top + dryLapseKM() * (c.crest_m - z)),
    dew_down_c: heights.map((z) => dewPointC(vapourPa(rLee, pressurePa(z)))),
  };
}

/** The parcel `way` along its way: naught in the valley, one at the crest, two in the lee valley. */
export function parcelAt(c: Climb, way: number): Parcel {
  checkClimb(c);
  within(way, [0, 2], "the way runs from naught in the valley to two in the lee");
  const rise = c.crest_m - c.valley_m;
  const base = cloudBaseM(c);
  let z: number;
  let cloudy: boolean;
  let t: number;
  let e: number;
  if (way <= 1) {
    z = c.valley_m + way * rise;
    cloudy = base <= z;
    t = cloudy && z > base ? cloud(c, base, z) : dryC(c, z);
    e = cloudy ? saturationPa(t) : vapourPa(startRatio(c), pressurePa(z));
  } else {
    z = c.crest_m - (way - 1) * rise;
    cloudy = false;
    t = crestC(c) + dryLapseKM() * (c.crest_m - z);
    e = vapourPa(leeRatio(c), pressurePa(z));
  }
  const p = pressurePa(z);
  const lapse = cloudy ? moistLapseKM(t, p) : dryLapseKM();
  return {
    height_m: z,
    temp_c: t,
    dew_c: dewPointC(e),
    humidity_pct: Math.min(100.0, (100 * e) / saturationPa(t)),
    pressure_pa: p,
    cloudy,
    lapse_k_km: 1000 * lapse,
    standard_c: standardC(c, z),
  };
}

/** The page's numbers for `c`. */
export function figures(c: Climb): MountainFigures {
  checkClimb(c);
  const valley = pressurePa(c.valley_m);
  const crest = pressurePa(c.crest_m);
  const dew = dewPointC((c.humidity_pct / 100) * saturationPa(c.temp_c));
  const base = cloudBaseM(c);
  const top = crestC(c);
  const cloudy = base < c.crest_m;
  const lee = top + dryLapseKM() * (c.crest_m - c.valley_m);
  const eLee = vapourPa(leeRatio(c), valley);
  const baseC = dryC(c, base);
  return {
    valley_pa: valley,
    crest_pa: crest,
    pressure_drop: 1 - crest / valley,
    dew_c: dew,
    spread_k: c.temp_c - dew,
    cloud_base_m: base,
    base_above_m: base - c.valley_m,
    espy_m: ESPY_M_K * (c.temp_c - dew),
    cloudy,
    base_c: baseC,
    crest_c: top,
    lee_c: lee,
    foehn_k: lee - c.temp_c,
    rain_g_kg: 1000 * (startRatio(c) - leeRatio(c)),
    lee_humidity_pct: (100 * eLee) / saturationPa(lee),
    lee_dew_c: dewPointC(eLee),
    standard_crest_c: standardC(c, c.crest_m),
    climb_lapse_k_km: (1000 * (c.temp_c - top)) / (c.crest_m - c.valley_m),
    dry_lapse_k_km: 1000 * dryLapseKM(),
    base_lapse_k_km: 1000 * moistLapseKM(baseC, pressurePa(base)),
    crest_lapse_k_km: 1000 * (cloudy ? moistLapseKM(top, crest) : dryLapseKM()),
  };
}
