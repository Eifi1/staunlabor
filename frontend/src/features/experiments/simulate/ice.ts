/**
 * When does the ice hold?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lake_ice.py` — Stefan's square-root
 * law, Neumann's exact solution by its series and halving, the lake's ice
 * with the air's and the snow's resistance on top, and the rule of thumb —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the page's clock runs the days frame by frame and the reader
 * changes the frost while it runs; every thickness is a closed form, so a
 * frame asks for the day it shows. There is no route; a change to the physics
 * is made in Python first. Not ported: the engine's refusals of a lake out of
 * bounds and of an ice of no conductivity (the page's controls keep within
 * them), and so the bound on the snow's depth.
 */

/** Ice at 0 °C: density kg/m³, conductivity W/(m·K), specific heat J/(kg·K). */
export const ICE_DENSITY_KG_M3 = 916.2;
export const ICE_CONDUCTIVITY_W_M_K = 2.22;
export const ICE_HEAT_J_KG_K = 2050.0;
/** Water's heat of fusion, J/kg. */
export const FUSION_J_KG = 333550.0;
export const FREEZING_C = 0.0;
export const DAY_S = 86400.0;

export const SNOW_DENSITY_KG_M3 = 300.0;
export const SNOW_K_FACTOR = 2.22362;
export const SNOW_K_EXPONENT = 1.885;
/** The page's snow, m. */
export const SNOW_M = 0.05;

/** The air's heat transfer at the ice, W/(m²·K): the review's range, which
 *  depends on the wind. The page's start comes with the defaults, so its
 *  constant is not ported. */
export const WIND_MIN_W_M2_K = 10.0;
export const WIND_MAX_W_M2_K = 25.0;

/** The rule of thumb's coefficients, in/(°F·day)^½. */
export const WINDY_LAKE_IN = 0.8;
export const SNOWY_LAKE_IN = 0.6;
export const INCH_M = 0.0254;
export const FAHRENHEIT_PER_K = 1.8;

/** The ice the SLRG recommends waiting for before a lake is opened to the
 *  public, m: a band across the chart, nothing computed from it. */
export const OPEN_LOW_M = 0.1;
export const OPEN_HIGH_M = 0.12;

export const AIR_MIN_C = -30.0;
export const AIR_MAX_C = -1.0;
export const DAYS_MIN = 1.0;
export const DAYS_MAX = 60.0;

const HALVINGS = 64;
const SERIES_FLOOR = 1e-17;

/** The engine's `Ice`. */
export interface Ice {
  conductivity_w_m_k: number;
  density_kg_m3: number;
  heat_j_kg_k: number;
  fusion_j_kg: number;
}

export const ICE: Ice = {
  conductivity_w_m_k: ICE_CONDUCTIVITY_W_M_K,
  density_kg_m3: ICE_DENSITY_KG_M3,
  heat_j_kg_k: ICE_HEAT_J_KG_K,
  fusion_j_kg: FUSION_J_KG,
};

/** The engine's `Lake`: the air, the frost's days, the snow, the wind's heat transfer. */
export interface Lake {
  air_c: number;
  days: number;
  snow_m: number;
  wind_w_m2_k: number;
}

/** Stefan's `a = √(2k_i/(ρ_i·L))`, m/√(K·s). */
export function stefanCoefficient(ice: Ice = ICE): number {
  return Math.sqrt((2 * ice.conductivity_w_m_k) / (ice.density_kg_m3 * ice.fusion_j_kg));
}

/** The frost's `θ = (T_F − T_A)·t`, K·s. */
export function degreesS(airC: number, tS: number): number {
  if (!(airC < FREEZING_C)) throw new Error("air colder than the water's freezing point");
  if (tS < 0) throw new Error("a time from naught on");
  return (FREEZING_C - airC) * tS;
}

/** Stefan's ice, `a·√θ`, m. */
export function stefanM(airC: number, tS: number, ice: Ice = ICE): number {
  return stefanCoefficient(ice) * Math.sqrt(degreesS(airC, tS));
}

/** `St = c_i·(T_F − T_A)/L`. */
export function stefanNumber(airC: number, ice: Ice = ICE): number {
  return (ice.heat_j_kg_k * (FREEZING_C - airC)) / ice.fusion_j_kg;
}

/** `√π·λ·e^{λ²}·erf λ` as its series of positive terms. */
export function neumannSeries(lam: number): number {
  if (lam < 0) throw new Error("λ of naught or more");
  let term = 2 * lam * lam;
  let total = 0.0;
  let n = 0;
  while (term > SERIES_FLOOR * total || n === 0) {
    total += term;
    term *= (2 * lam * lam) / (2 * n + 3);
    n += 1;
  }
  return total;
}

/** Neumann's `λ`, by halving. */
export function neumannLambda(stefan: number): number {
  if (stefan <= 0) throw new Error("a Stefan number above naught");
  let high = 1.0;
  while (neumannSeries(high) < stefan) high *= 2;
  let low = 0.0;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (neumannSeries(mid) < stefan) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** Neumann's exact ice, `2λ·√(α_i·t)`, m. */
export function neumannM(airC: number, tS: number, ice: Ice = ICE): number {
  if (tS < 0) throw new Error("a time from naught on");
  const diffusivity = ice.conductivity_w_m_k / (ice.density_kg_m3 * ice.heat_j_kg_k);
  return 2 * neumannLambda(stefanNumber(airC, ice)) * Math.sqrt(diffusivity * tS);
}

/** Yen's `k_s = 2.22362·ρ_s^1.885`, W/(m·K). */
export function snowConductivity(densityKgM3: number): number {
  if (!(densityKgM3 > 0 && densityKgM3 <= ICE_DENSITY_KG_M3)) throw new Error("snow lighter than ice");
  return SNOW_K_FACTOR * (densityKgM3 / 1000) ** SNOW_K_EXPONENT;
}

/** `R = 1/h_ia + d_s/k_s`, m²·K/W. */
export function resistance(lake: Lake): number {
  return 1 / lake.wind_w_m2_k + lake.snow_m / snowConductivity(SNOW_DENSITY_KG_M3);
}

/** `k_i·R`, m: the ice the air and the snow are worth. */
export function coverM(lake: Lake, ice: Ice = ICE): number {
  return ice.conductivity_w_m_k * resistance(lake);
}

/** The lake's ice after `tS`, m. */
export function thicknessM(lake: Lake, tS: number, ice: Ice = ICE): number {
  const grown = stefanCoefficient(ice) ** 2 * degreesS(lake.air_c, tS);
  const cover = coverM(lake, ice);
  return grown / (Math.sqrt(cover * cover + grown) + cover);
}

/** The ice's top (under the snow, if any), °C. */
export function topC(lake: Lake, hM: number, ice: Ice = ICE): number {
  if (hM < 0) throw new Error("a thickness of naught or more");
  const cover = coverM(lake, ice);
  return lake.air_c + ((FREEZING_C - lake.air_c) * cover) / (hM + cover);
}

/** The rule of thumb's `C`, m/√(K·s). */
export function ruleCoefficient(snowM: number): number {
  const inches = snowM === 0 ? WINDY_LAKE_IN : SNOWY_LAKE_IN;
  return inches * INCH_M * Math.sqrt(FAHRENHEIT_PER_K / DAY_S);
}

/** The rule of thumb's ice, `C·√θ`, m. */
export function ruleM(lake: Lake, tS: number): number {
  return ruleCoefficient(lake.snow_m) * Math.sqrt(degreesS(lake.air_c, tS));
}

/** The engine's `IceFigures`. */
export interface IceFigures {
  degree_days: number;
  thickness_m: number;
  stefan_m: number;
  neumann_m: number;
  rule_m: number;
  top_c: number;
  stefan_number: number;
  stefan_cm_day: number;
  rule_cm_day: number;
  cover_m: number;
}

export function figures(lake: Lake): IceFigures {
  const end = lake.days * DAY_S;
  const thickness = thicknessM(lake, end);
  const perDay = 100 * Math.sqrt(DAY_S);
  return {
    degree_days: degreesS(lake.air_c, end) / DAY_S,
    thickness_m: thickness,
    stefan_m: stefanM(lake.air_c, end),
    neumann_m: neumannM(lake.air_c, end),
    rule_m: ruleM(lake, end),
    top_c: topC(lake, thickness),
    stefan_number: stefanNumber(lake.air_c),
    stefan_cm_day: perDay * stefanCoefficient(),
    rule_cm_day: perDay * ruleCoefficient(lake.snow_m),
    cover_m: coverM(lake),
  };
}
