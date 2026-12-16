/**
 * The drinking bird, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/drinking_bird.py` — the wet bulb from
 * Stull's psychrometric equation, found by halving; dichloromethane's vapour by
 * Antoine's equation; the column a pressure difference holds; Güémez et al.'s
 * bird, whose head cools towards the wet bulb as a first-order system and tips
 * the bird when it holds half a head of liquid — held to it by `simulate.test.ts`.
 *
 * Why here: the page's clock runs the bird's dips frame by frame while the
 * reader moves the air's temperature and humidity; every number is a closed
 * form but the wet bulb's halving, so a frame asks for the moment it shows.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the engine's refusals of an air out of bounds (the page's sliders
 * keep within them), and its `moment`, which the page asks of figures it has
 * worked out once (`momentOf`).
 */
import { G } from "./constants";

/** Kelvin at 0 °C. */
export const KELVIN = 273.15;

/** Stull's air: sea level, kPa; ε, g/kg; b, 1/kPa; c; α, °C; β, (g/kg)/K. */
export const PRESSURE_KPA = 101.325;
export const EPSILON_G_KG = 622.0;
export const B_PER_KPA = 1.631;
export const C_MAGNUS = 17.67;
export const ALPHA_C = 243.5;
export const BETA_G_KG_K = 0.40224;

/** The wet bulb is sought this far below the air, K, the bracket halved this often. */
export const BRACKET_K = 40.0;
export const HALVINGS = 60;

/** Dichloromethane's vapour, Antoine's `log₁₀(p/bar) = A − B/(T/K + C)` (NIST). */
export const ANTOINE_A = 4.53691;
export const ANTOINE_B = 1327.016;
export const ANTOINE_C = -20.474;

/** Güémez et al.'s bird: the liquid, kg/m³; the neck and the head inside, m;
 *  the head's effective heat capacity, J/K; water's heat of vaporisation as
 *  they take it, J/kg. */
export const LIQUID_KG_M3 = 1336.0;
export const NECK_M = 0.0668;
export const HEAD_M = 0.0141;
export const HEAT_J_K = 4.75;
export const LATENT_J_KG = 2_257_104.0;

/** The column a rise starts from and the one that tips the bird, m. */
export const START_M = NECK_M / 2;
export const TIP_M = NECK_M + HEAD_M / 2;

/** Their measured evaporation, kg/s, at 22.5 °C and 50 %. */
export const RATE_KG_S = 0.644e-7;
export const RATE_C = 22.5;
export const RATE_PCT = 50.0;

/** How long the tipped bird lies drinking, s. */
export const DIP_S = 1.0;

/** The air the page takes, °C. Its starting air (22.5 °C, 50 %) is the
 *  server's defaults', not the port's. */
export const COOLEST_C = 10.0;
export const WARMEST_C = 35.0;

/** Their fits to the measured periods, `ln(τ/s) = a − b·ln(100 − H)`, dry and
 *  humid side of `ln(100 − H) = 3.2`, from 52 to 96 %. */
export const DRY_FIT = [9.44, 1.82] as const;
export const HUMID_FIT = [7.69, 1.24] as const;
export const FIT_TURN = 3.2;
export const MEASURED_FROM_PCT = 52.0;
export const MEASURED_TO_PCT = 96.0;

/** The engine's `Air`: the room's temperature, °C, and humidity, %. */
export interface Air {
  air_c: number;
  humidity_pct: number;
}

/** Water's saturation vapour pressure, kPa: `exp(c·T/(T + α))/b`. */
export function saturationKpa(tC: number): number {
  return Math.exp((C_MAGNUS * tC) / (tC + ALPHA_C)) / B_PER_KPA;
}

/** The mixing ratio at the vapour pressure `e`, g/kg: `ε·e/(P − e)`. */
export function mixingRatioGKg(eKpa: number): number {
  return (EPSILON_G_KG * eKpa) / (PRESSURE_KPA - eKpa);
}

/** The wet-bulb temperature, °C: `r_w − β·(T − T_w) = r`, the bracket halved. */
export function wetBulbC(air: Air): number {
  const target = mixingRatioGKg((air.humidity_pct / 100) * saturationKpa(air.air_c));
  let lo = air.air_c - BRACKET_K;
  let hi = air.air_c;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (mixingRatioGKg(saturationKpa(mid)) - BETA_G_KG_K * (air.air_c - mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Dichloromethane's vapour pressure, Pa. */
export function vapourPa(tC: number): number {
  return 1e5 * 10 ** (ANTOINE_A - ANTOINE_B / (tC + KELVIN + ANTOINE_C));
}

/** Where dichloromethane's vapour pressure is `pPa`, °C. */
export function vapourC(pPa: number): number {
  if (pPa <= 0) throw new Error("a vapour pressure above nothing");
  return ANTOINE_B / (ANTOINE_A - Math.log10(pPa / 1e5)) - ANTOINE_C - KELVIN;
}

/** The column a pressure difference holds, m: `Δp/(ρ·g)`. */
export function columnM(pressurePa: number): number {
  return pressurePa / (LIQUID_KG_M3 * G);
}

/** How cold the head must be to hold `heightM` over the body at `airC`, °C. */
export function headC(airC: number, heightM: number): number {
  return vapourC(vapourPa(airC) - LIQUID_KG_M3 * G * heightM);
}

/** Fick's drive, `(1 − φ)·e_s(T)/T`, but for constants. */
function drive(tC: number, humidityPct: number): number {
  return ((1 - humidityPct / 100) * saturationKpa(tC)) / (tC + KELVIN);
}

/** The wet felt's evaporation, kg/s. */
export function evaporationKgS(air: Air): number {
  return (RATE_KG_S * drive(air.air_c, air.humidity_pct)) / drive(RATE_C, RATE_PCT);
}

/** The head's time constant, s: `C·(T − T_w)/(L·ṁ)`; `null` in saturated air. */
export function coolingS(air: Air): number | null {
  const rate = evaporationKgS(air);
  if (rate <= 0) return null;
  return (HEAT_J_K * (air.air_c - wetBulbC(air))) / (LATENT_J_KG * rate);
}

/** Güémez et al.'s fits to their measured periods, s; `null` outside 52 to 96 %. */
export function measuredIntervalS(humidityPct: number): number | null {
  if (!(MEASURED_FROM_PCT <= humidityPct && humidityPct <= MEASURED_TO_PCT)) return null;
  const x = Math.log(100 - humidityPct);
  const [a, b] = x > FIT_TURN ? DRY_FIT : HUMID_FIT;
  return Math.exp(a - b * x);
}

/** The engine's `BirdFigures`. */
export interface BirdFigures {
  wet_c: number;
  body_pa: number;
  most_pa: number;
  most_m: number;
  start_c: number;
  tip_c: number;
  works: boolean;
  heat_j: number;
  evaporation_kg_s: number;
  cooling_s: number | null;
  rise_s: number | null;
  interval_s: number | null;
  dips_per_min: number;
  carnot: number;
  working_carnot: number;
}

function riseS(air: Air, wet: number, start: number, tip: number): number | null {
  const tau = coolingS(air);
  if (tau === null || wet >= tip) return null;
  return tau * Math.log((start - wet) / (tip - wet));
}

export function figures(air: Air): BirdFigures {
  const wet = wetBulbC(air);
  const body = vapourPa(air.air_c);
  const most = body - vapourPa(wet);
  const start = headC(air.air_c, START_M);
  const tip = headC(air.air_c, TIP_M);
  const rise = riseS(air, wet, start, tip);
  const interval = rise === null ? null : rise + DIP_S;
  const kelvin = air.air_c + KELVIN;
  return {
    wet_c: wet,
    body_pa: body,
    most_pa: most,
    most_m: columnM(most),
    start_c: start,
    tip_c: tip,
    works: rise !== null,
    heat_j: HEAT_J_K * (start - tip),
    evaporation_kg_s: evaporationKgS(air),
    cooling_s: coolingS(air),
    rise_s: rise,
    interval_s: interval,
    dips_per_min: interval === null ? 0.0 : 60 / interval,
    carnot: (air.air_c - wet) / kelvin,
    working_carnot: (air.air_c - tip) / kelvin,
  };
}

/** The engine's `Moment`: the head, °C; the pressure it holds, Pa; the column, m; tipped. */
export interface Moment {
  head_c: number;
  pressure_pa: number;
  column_m: number;
  dipping: boolean;
}

/** The bird `tS` after it last stood up, from the air's figures. */
export function momentOf(f: BirdFigures, tS: number): Moment {
  if (tS < 0) throw new Error("a time from the rise on");
  if (f.rise_s === null || f.interval_s === null || f.cooling_s === null) {
    return { head_c: f.wet_c, pressure_pa: f.most_pa, column_m: f.most_m, dipping: false };
  }
  const t = tS % f.interval_s;
  if (t >= f.rise_s) {
    return { head_c: f.tip_c, pressure_pa: LIQUID_KG_M3 * G * TIP_M, column_m: TIP_M, dipping: true };
  }
  const head = f.wet_c + (f.start_c - f.wet_c) * Math.exp(-t / f.cooling_s);
  const pressure = f.body_pa - vapourPa(head);
  return { head_c: head, pressure_pa: pressure, column_m: columnM(pressure), dipping: false };
}
