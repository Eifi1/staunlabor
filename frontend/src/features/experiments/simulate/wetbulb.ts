/**
 * Sweating in hot air, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wet_bulb.py` — the heat a body has to
 * lose, the most sweat the air takes, what evaporates and what runs off, and
 * the wet thermometer — held to it by `simulate.test.ts`.
 *
 * Why here: the page answers its sliders at once, and its chart asks for a line
 * over every temperature. There is no route; a change to the physics is made in
 * Python first. The vapour pressure and the mixing ratio are the drinking
 * bird's (`bird.ts`), as in the engine.
 */
import { BETA_G_KG_K, EPSILON_G_KG, mixingRatioGKg, PRESSURE_KPA, saturationKpa } from "./bird";

/** A millimetre of mercury, kPa. */
export const MMHG_KPA = 101.325 / 760;
/** Fisher et al.'s young adults: skin, m², and mass, kg. */
export const SKIN_M2 = 1.9;
export const MASS_KG = 75.0;
/** From skin to air: the insulation, m²·K/W, and the resistance to vapour, m²·kPa/W. */
export const INSULATION = 0.163;
export const VAPOUR_RESISTANCE = 0.13 * MMHG_KPA;
/** The body's heat capacity, J/(kg·K). */
export const BODY_J_KG_K = 2980.0;

/** The bounds: the air, °C, its humidity, %, the heat made, W, the skin, °C, the most sweat, L/h. */
export const AIR_C = [20.0, 55.0] as const;
export const HUMIDITY_PCT = [5.0, 100.0] as const;
export const HEAT_W = [60.0, 400.0] as const;
export const SKIN_C = [33.0, 39.0] as const;
export const SWEAT_L_H = [0.1, 1.5] as const;

/** The wet-bulb temperature Sherwood and Huber call the limit, °C. */
export const DEADLY_WET_C = 35.0;
/** The wet bulb is sought this far below the air, K, the bracket halved this often. */
export const WET_BRACKET_K = 40.0;
export const WET_HALVINGS = 60;

/** Fisher et al.'s measured limits: the air, °C, and the vapour pressure, mmHg, as a relative humidity, %. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [33.9, 31.7],
  [36.0, 29.6],
  [38.1, 29.6],
  [40.1, 27.6],
  [43.7, 19.7],
  [46.4, 16.3],
  [49.3, 12.2],
].map(([air, mmhg]) => [air, (100 * mmhg * MMHG_KPA) / saturationKpa(air)] as const);

/** The engine's `Setup`: the air, its humidity, the heat made, the skin and the most sweat. */
export interface Setup {
  air_c: number;
  humidity_pct: number;
  heat_w: number;
  skin_c: number;
  sweat_l_h: number;
}

type Kind = "none" | "enough" | "damp" | "shut" | "dry";

/** The engine's `WetbulbFigures`. */
export interface WetbulbFigures {
  wet_c: number;
  vapour_kpa: number;
  skin_kpa: number;
  gained_w: number;
  needed_w: number;
  most_w: number;
  supply_w: number;
  evaporated_w: number;
  kind: Kind;
  sweat_l_h: number;
  evaporated_l_h: number;
  runs_l_h: number;
  warming_k_h: number;
  limit_pct: number | null;
  deadly_pct: number | null;
}

function check(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the air, °C,", s.air_c, AIR_C],
    ["the relative humidity, %,", s.humidity_pct, HUMIDITY_PCT],
    ["the heat made, W,", s.heat_w, HEAT_W],
    ["the skin, °C,", s.skin_c, SKIN_C],
    ["the most sweat, L/h,", s.sweat_l_h, SWEAT_L_H],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(least <= value && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** Where `r_w − β·(T − T_w)` is the air's mixing ratio, °C, the bracket halved. */
function wetBulbC(airC: number, vapourKpa: number): number {
  const target = mixingRatioGKg(vapourKpa);
  let lo = airC - WET_BRACKET_K;
  let hi = airC;
  for (let k = 0; k < WET_HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (mixingRatioGKg(saturationKpa(mid)) - BETA_G_KG_K * (airC - mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The relative humidity, %, at which a wet thermometer shows 35 °C; null in colder air. */
function deadlyPct(airC: number): number | null {
  if (airC < DEADLY_WET_C) return null;
  const r = mixingRatioGKg(saturationKpa(DEADLY_WET_C)) - BETA_G_KG_K * (airC - DEADLY_WET_C);
  return (100 * PRESSURE_KPA * r) / (EPSILON_G_KG + r) / saturationKpa(airC);
}

/** What a kilogram of water takes with it as it evaporates at `tC`, J. */
function latentJKg(tC: number): number {
  return 1000 * (2500.8 - 2.36 * tC + 0.0016 * tC ** 2 - 0.00006 * tC ** 3);
}

/** The most humid air, %, in which the sweat still suffices at this temperature. */
function limitPct(neededW: number, sweatW: number, s: Setup): number | null {
  if (neededW > sweatW) return null;
  const vapour = saturationKpa(s.skin_c) - (Math.max(neededW, 0) * VAPOUR_RESISTANCE) / SKIN_M2;
  return vapour < 0 ? null : Math.min(100, (100 * vapour) / saturationKpa(s.air_c));
}

function kindOf(needed: number, most: number, supply: number): Kind {
  if (needed <= 0) return "none";
  if (most <= 0) return "shut";
  if (needed <= Math.min(most, supply)) return "enough";
  return most <= supply ? "damp" : "dry";
}

/** The page's numbers for one person in one air. */
export function figures(s: Setup): WetbulbFigures {
  check(s);
  const vapour = (s.humidity_pct / 100) * saturationKpa(s.air_c);
  const skin = saturationKpa(s.skin_c);
  const gained = (SKIN_M2 * (s.air_c - s.skin_c)) / INSULATION;
  const needed = s.heat_w + gained;
  const most = (SKIN_M2 * (skin - vapour)) / VAPOUR_RESISTANCE;
  const perLitre = latentJKg(s.skin_c) / 3600;
  const supply = s.sweat_l_h * perLitre;
  const kind = kindOf(needed, most, supply);
  let evaporated = Math.min(most, supply);
  let sweat = s.sweat_l_h;
  if (kind === "none") [evaporated, sweat] = [0, 0];
  else if (kind === "enough") [evaporated, sweat] = [needed, needed / perLitre];
  const taken = Math.max(0, evaporated) / perLitre;
  return {
    wet_c: wetBulbC(s.air_c, vapour),
    vapour_kpa: vapour,
    skin_kpa: skin,
    gained_w: gained,
    needed_w: needed,
    most_w: most,
    supply_w: supply,
    evaporated_w: evaporated,
    kind,
    sweat_l_h: sweat,
    evaporated_l_h: taken,
    runs_l_h: Math.max(0, sweat - taken),
    warming_k_h: kind === "none" ? 0 : ((needed - evaporated) * 3600) / (MASS_KG * BODY_J_KG_K),
    limit_pct: limitPct(needed, supply, s),
    deadly_pct: deadlyPct(s.air_c),
  };
}

/** The chart's lines, a degree a step: the air, °C, the limit and the humidity with a wet bulb of 35 °C, %. */
export function edge(s: Setup): [number, number | null, number | null][] {
  const [least, most] = AIR_C;
  return Array.from({ length: Math.floor(most - least) + 1 }, (_, i) => {
    const f = figures({ ...s, air_c: least + i });
    return [least + i, f.limit_pct, f.deadly_pct];
  });
}
