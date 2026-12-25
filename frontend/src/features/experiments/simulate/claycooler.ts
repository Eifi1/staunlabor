/**
 * Two clay pots with wet sand between them, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/evaporative_cooler.py` — where the wet pot settles, the
 * water it takes, and 48 hours of the pot and the food with one filling of water — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page answers its sliders at once and draws the film. There is no route; a change
 * to the physics is made in Python first. The vapour pressure is the drinking bird's (`bird.ts`),
 * the wind on a cylinder the felt temperature's (`chill.ts`), as in the engine.
 */
import { BETA_G_KG_K, mixingRatioGKg, saturationKpa } from "./bird";
import { nusselt, SIGMA } from "./chill";

const KELVIN = 273.15;

/** The pots: radius and height, m, of the hollow inside, the inner pot, the sand and the outer pot. */
export const HOLLOW_M = [0.105, 0.16] as const;
export const INNER_M = [0.12, 0.19] as const;
export const SAND_M = [0.16, 0.27] as const;
export const OUTER_M = [0.175, 0.3] as const;
/** Density times heat capacity, J/(m³·K), of the inner pot, the wet sand and the outer pot. */
const INNER_J_M3K = 2250 * 900;
const SAND_J_M3K = 2057 * 1533;
const OUTER_J_M3K = 2250 * 2423;
/** The outer pot's emissivity. */
const EMISSIVITY = 0.775;

/** The air: conductivity, heat capacity, density, viscosity, and how fast vapour spreads in it. */
const AIR_W_MK = 0.0257;
const AIR_J_KGK = 1007;
const AIR_KG_M3 = 1.2;
const AIR_PA_S = 1.82e-5;
const VAPOUR_M2_S = 2.6e-5;
/** The gas constant, J/(mol·K), and a mole of water, kg. */
const GAS_J_MOLK = 8.314462618;
const WATER_KG_MOL = 0.018015;

/** What lies inside, kg, J/(kg·K), and how it trades heat with the pot, W/(m²·K). */
const FOOD_KG = 3;
const FOOD_J_KGK = 4186;
const INSIDE_W_M2K = 8;

/** The bounds: the air, °C, its humidity, %, the wind, m/s, and the water poured in, L. */
export const AIR_C = [15, 45] as const;
export const HUMIDITY_PCT = [5, 95] as const;
export const WIND_M_S = [0.2, 5] as const;
export const WATER_L = [0.5, 4] as const;

/** The settled pot, and the wet bulb, are sought this far below the air, K, the bracket halved this often. */
const BRACKET_K = 40;
const HALVINGS = 60;
/** The film: so many hours, a step in seconds, a sample every so many steps. */
export const HOURS = 48;
const STEP_S = 60;
const STEPS_A_SAMPLE = 10;
/** Under so many degrees of cooling the air counts as too damp; within so many the food counts as cold. */
const LITTLE_K = 3;
const NEAR_K = 0.5;

const cylinderM3 = ([r, h]: readonly [number, number]) => Math.PI * r ** 2 * h;

/** The wet surface and the hollow's, m²; what warms the pots with the sand, and the food, by a degree, J/K. */
const WET_M2 = 2 * Math.PI * OUTER_M[0] * OUTER_M[1] + Math.PI * OUTER_M[0] ** 2;
const HOLLOW_M2 = 2 * Math.PI * HOLLOW_M[0] * HOLLOW_M[1] + 2 * Math.PI * HOLLOW_M[0] ** 2;
const POT_J_K =
  INNER_J_M3K * (cylinderM3(INNER_M) - cylinderM3(HOLLOW_M)) +
  SAND_J_M3K * (cylinderM3(SAND_M) - cylinderM3(INNER_M)) +
  OUTER_J_M3K * (cylinderM3(OUTER_M) - cylinderM3(SAND_M));
const FOOD_J_K = FOOD_KG * FOOD_J_KGK;
/** Prandtl's number of the air, and Lewis's. */
const PRANDTL = (AIR_PA_S * AIR_J_KGK) / AIR_W_MK;
const LEWIS = AIR_W_MK / (AIR_KG_M3 * AIR_J_KGK) / VAPOUR_M2_S;

/** The engine's `Setup`: the air, its humidity, the wind on the pot and the water poured on the sand. */
export interface Setup {
  air_c: number;
  humidity_pct: number;
  wind_m_s: number;
  water_l: number;
}

/** The engine's `ClaycoolerFigures`. */
export interface ClaycoolerFigures {
  wet_c: number;
  pot_c: number;
  drop_k: number;
  share: number;
  air_w: number;
  walls_w: number;
  litres_a_day: number;
}

/** The engine's `Sample`: a moment of the film. */
export interface Sample {
  t_h: number;
  pot_c: number;
  food_c: number;
  water_l: number;
}

/** The engine's `Track`. */
export interface Track {
  samples: Sample[];
  dry_h: number | null;
  coldest_c: number;
}

type Phase = "dry" | "damp" | "cooling" | "cold";

function check(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the air, °C,", s.air_c, AIR_C],
    ["the relative humidity, %,", s.humidity_pct, HUMIDITY_PCT],
    ["the wind, m/s,", s.wind_m_s, WIND_M_S],
    ["the water, L,", s.water_l, WATER_L],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(least <= value && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** What the wind brings to a square metre for each degree, W/(m²·K). */
function convectionWM2K(windMS: number): number {
  const across = 2 * OUTER_M[0];
  return (nusselt((windMS * across * AIR_KG_M3) / AIR_PA_S, PRANDTL) * AIR_W_MK) / across;
}

/** What a kilogram of water takes with it as it evaporates at `tC`, J (the engine's `wet_bulb.latent_j_kg`). */
const latentJKg = (tC: number): number => 1000 * (2500.8 - 2.36 * tC + 0.0016 * tC ** 2 - 0.00006 * tC ** 3);

/** The bracket below the air halved: `tooWarm` says whether the answer lies further down. */
function below(airC: number, tooWarm: (tC: number) => boolean): number {
  let lo = airC - BRACKET_K;
  let hi = airC;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (tooWarm(mid)) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** The wet bulb, °C (the engine's `wet_bulb.wet_bulb_c`). */
function wetBulbC(airC: number, vapourKpa: number): number {
  const target = mixingRatioGKg(vapourKpa);
  return below(airC, (tC) => mixingRatioGKg(saturationKpa(tC)) - BETA_G_KG_K * (airC - tC) >= target);
}

/** The vapour in a cubic metre of air at `tC` with this share of the most it can hold, kg. */
const vapourKgM3 = (tC: number, share: number): number =>
  (share * 1000 * saturationKpa(tC) * WATER_KG_MOL) / (GAS_J_MOLK * (tC + KELVIN));

/** The water that leaves the wet surface at `potC`, kg/s; never less than none. */
function evaporationKgS(potC: number, s: Setup, h: number): number {
  const through = h / (AIR_KG_M3 * AIR_J_KGK * LEWIS ** (2 / 3));
  return Math.max(0, WET_M2 * through * (vapourKgM3(potC, 1) - vapourKgM3(s.air_c, s.humidity_pct / 100)));
}

/** What walls as warm as the air radiate to the pot beyond what it radiates back, W. */
const fromWallsW = (potC: number, airC: number): number =>
  EMISSIVITY * SIGMA * WET_M2 * ((airC + KELVIN) ** 4 - (potC + KELVIN) ** 4);

/** Where the pot stays while it is wet, °C. */
const settledC = (s: Setup, h: number): number =>
  below(
    s.air_c,
    (tC) => evaporationKgS(tC, s, h) * latentJKg(tC) > WET_M2 * h * (s.air_c - tC) + fromWallsW(tC, s.air_c),
  );

/** The page's numbers for one pot in one air. */
export function figures(s: Setup): ClaycoolerFigures {
  check(s);
  const h = convectionWM2K(s.wind_m_s);
  const wet = wetBulbC(s.air_c, (s.humidity_pct / 100) * saturationKpa(s.air_c));
  const pot = settledC(s, h);
  return {
    wet_c: wet,
    pot_c: pot,
    drop_k: s.air_c - pot,
    share: (s.air_c - pot) / (s.air_c - wet),
    air_w: WET_M2 * h * (s.air_c - pot),
    walls_w: fromWallsW(pot, s.air_c),
    litres_a_day: evaporationKgS(pot, s, h) * 86_400,
  };
}

/** One step of the two bodies: the pot, the food, °C, and the water evaporated, kg, no more than is left. */
function step(pot: number, food: number, leftKg: number, s: Setup, h: number): [number, number, number] {
  // In the step in which the water runs out, the surface is wet for the share of it that the water lasts.
  const wet = Math.min(1, leftKg / Math.max(1e-12, STEP_S * evaporationKgS(pot, s, h)));
  const rates = (p: number, f: number): [number, number, number] => {
    const inward = INSIDE_W_M2K * HOLLOW_M2 * (f - p);
    const lost = wet * evaporationKgS(p, s, h);
    const gained = WET_M2 * h * (s.air_c - p) + fromWallsW(p, s.air_c) + inward;
    return [(gained - lost * latentJKg(p)) / POT_J_K, -inward / FOOD_J_K, lost];
  };
  const a = rates(pot, food);
  const b = rates(pot + (STEP_S / 2) * a[0], food + (STEP_S / 2) * a[1]);
  const c = rates(pot + (STEP_S / 2) * b[0], food + (STEP_S / 2) * b[1]);
  const d = rates(pot + STEP_S * c[0], food + STEP_S * c[1]);
  const mean = (i: 0 | 1 | 2) => (STEP_S / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
  // A step that the water does not last through takes all of it.
  return [pot + mean(0), food + mean(1), wet < 1 ? leftKg : Math.min(leftKg, mean(2))];
}

/** The pot and the food from air-warm over 48 hours with one filling of water, a sample every ten minutes. */
export function track(s: Setup): Track {
  check(s);
  const h = convectionWM2K(s.wind_m_s);
  let [pot, food, water] = [s.air_c, s.air_c, s.water_l];
  const samples: Sample[] = [{ t_h: 0, pot_c: pot, food_c: food, water_l: water }];
  let dry: number | null = null;
  let coldest = food;
  for (let k = 1; k <= Math.round((HOURS * 3600) / STEP_S); k++) {
    const next = step(pot, food, water, s, h);
    [pot, food] = next;
    water = Math.max(0, water - next[2]);
    coldest = Math.min(coldest, food);
    if (dry === null && water <= 0) dry = (k * STEP_S) / 3600;
    if (k % STEPS_A_SAMPLE === 0) samples.push({ t_h: (k * STEP_S) / 3600, pot_c: pot, food_c: food, water_l: water });
  }
  return { samples, dry_h: dry, coldest_c: coldest };
}

/** What the page says of a moment of the film. */
export function phase(f: ClaycoolerFigures, now: Sample): Phase {
  if (now.water_l <= 0) return "dry";
  if (f.drop_k < LITTLE_K) return "damp";
  return now.food_c - f.pot_c > NEAR_K ? "cooling" : "cold";
}

/** The chart of the trick: the humidity, %, five a step, the pot and the wet bulb, °C. */
export function byHumidity(s: Setup): [number, number, number][] {
  const [least, most] = HUMIDITY_PCT;
  return Array.from({ length: Math.round((most - least) / 5) + 1 }, (_, i) => {
    const f = figures({ ...s, humidity_pct: least + 5 * i });
    return [least + 5 * i, f.pot_c, f.wet_c];
  });
}
