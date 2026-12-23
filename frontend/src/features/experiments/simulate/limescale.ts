/**
 * Scale in the kettle, stone in the cave, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/carbonate_water.py` — the water between
 * limestone and air, its acidity from the balance of the charges by halving, what
 * falls out of it in the cave and in the kettle, the stalagmite's growth — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader moves the soil's, the cave's and the kettle's sliders and
 * the drawing follows the hand, and the trick's curves are some eighty of these
 * balances. A change to the model is made in Python first.
 */

type ConstantName = "kh" | "k1" | "k2" | "kc" | "k_cahco3" | "k_caco3" | "kw";
type Ion = "h" | "oh" | "hco3" | "co3" | "ca" | "cahco3";

export const LOG_K: Readonly<Record<ConstantName, readonly [number, number, number, number, number]>> = {
  kh: [108.3865, 0.01985076, -6919.53, -40.45154, 669365.0],
  k1: [-356.3094, -0.06091964, 21834.37, 126.8339, -1684915.0],
  k2: [-107.8871, -0.03252849, 5151.79, 38.92561, -563713.9],
  kc: [-171.9065, -0.077993, 2839.319, 71.595, 0.0],
  k_cahco3: [1209.12, 0.31294, -34765.05, -478.782, 0.0],
  k_caco3: [-1228.732, -0.299444, 35512.75, 485.818, 0.0],
  kw: [-283.971, -0.05069842, 13323.0, 102.24447, -1119669.0],
};
export const IONS: Readonly<Record<Ion, readonly [number, number, number]>> = {
  h: [1, 9.0, 0.0],
  oh: [1, 3.5, 0.0],
  hco3: [1, 5.4, 0.0],
  co3: [2, 5.4, 0.0],
  ca: [2, 5.0, 0.165],
  cahco3: [1, 6.0, 0.0],
};
export const PERMITTIVITY = [87.74, -0.40008, 9.398e-4, -1.41e-6] as const;
export const OUTSIDE_PERCENT = 0.042;
export const MOLAR_G = 100.087;
export const MG_L_PER_FH = 10.0;
export const CLASS_ENDS_FH = [7.0, 15.0, 25.0, 32.0, 42.0] as const;
export const ALPHA = [0.52e-5, 0.04e-5, 0.004e-5] as const;
export const CM_YEAR_PER_FLUX = 1.168e9;
export const LITRES_A_YEAR = 365.0;
export const AIR_PERCENT = [OUTSIDE_PERCENT, 10.0] as const;
export const GROUND_C = [0.0, 25.0] as const;
export const KETTLE_C = [25.0, 90.0] as const;

const KELVIN = 273.15;
const E = 1.602176634e-19;
const K_B = 1.380649e-23;
const AVOGADRO = 6.02214076e23;
const EPS_0 = 8.8541878188e-12;
const MOST_ACID = 1e-3;
const LEAST_ACID = 1e-12;
const HALVINGS = 50;
const TURNS = 14;

const ION_NAMES = Object.keys(IONS) as Ion[];

/** The engine's `Way`: the soil's carbon dioxide, %, the ground's temperature, the cave's air, the kettle's temperature. */
export interface Way {
  soil_percent: number;
  ground_c: number;
  cave_percent: number;
  kettle_c: number;
}

/** The engine's `Water`: water in balance with limestone and air. */
interface Water {
  ph: number;
  calcium_mol_l: number;
  stone_mg_l: number;
}

/** The engine's `LimescaleFigures`. */
export interface LimescaleFigures {
  rock_mg_l: number;
  rock_ph: number;
  hardness_fh: number;
  hardness_class: number;
  cave_keeps_mg_l: number;
  cave_leaves_mg_l: number;
  growth_mm_year: number;
  kettle_keeps_mg_l: number;
  kettle_leaves_mg_l: number;
  kettle_g_year: number;
}

function check(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(message);
}

/** The engine's `Way.__post_init__`: the same bounds, the same refusals. */
function checkWay(way: Way): void {
  for (const percent of [way.soil_percent, way.cave_percent]) {
    check(percent, AIR_PERCENT, "the air holds 0.042 to 10 % of carbon dioxide");
  }
  check(way.ground_c, GROUND_C, "the ground is 0 to 25 °C");
  check(way.kettle_c, KETTLE_C, "the kettle is 25 to 90 °C");
}

/** The seven equilibrium constants at a temperature. */
function constantsAt(celsius: number): Record<ConstantName, number> {
  const t = celsius + KELVIN;
  const at = ([a, b, c, d, e]: readonly [number, number, number, number, number]) =>
    10 ** (a + b * t + c / t + d * Math.log10(t) + e / t ** 2);
  return {
    kh: at(LOG_K.kh),
    k1: at(LOG_K.k1),
    k2: at(LOG_K.k2),
    kc: at(LOG_K.kc),
    k_cahco3: at(LOG_K.k_cahco3),
    k_caco3: at(LOG_K.k_caco3),
    kw: at(LOG_K.kw),
  };
}

/** Debye and Hückel's `A` and `B`. */
function screening(celsius: number): [number, number] {
  const [p0, p1, p2, p3] = PERMITTIVITY;
  const energy = EPS_0 * (p0 + p1 * celsius + p2 * celsius ** 2 + p3 * celsius ** 3) * K_B * (celsius + KELVIN);
  const kappa = Math.sqrt((2000 * AVOGADRO * E ** 2) / energy);
  return [(E ** 2 * kappa) / (8 * Math.PI * energy * Math.LN10), kappa * 1e-10];
}

/** `γ`: what of an ion counts, of one. */
function activity(ion: Ion, strength: number, a: number, b: number): number {
  const [charge, size, linear] = IONS[ion];
  const root = Math.sqrt(strength);
  return 10 ** ((-a * charge ** 2 * root) / (1 + b * size * root) + linear * strength);
}

/** Every ion, mol/L, at an acidity and so much dissolved CO₂. */
function ionsAt(
  acidity: number,
  co2: number,
  k: Record<ConstantName, number>,
  gamma: Record<Ion, number>,
): Record<Ion, number> {
  const hco3 = (k.k1 * co2) / acidity;
  const co3 = (k.k2 * hco3) / acidity;
  const ca = k.kc / co3;
  return {
    h: acidity / gamma.h,
    oh: k.kw / acidity / gamma.oh,
    hco3: hco3 / gamma.hco3,
    co3: co3 / gamma.co3,
    ca: ca / gamma.ca,
    cahco3: (k.k_cahco3 * ca * hco3) / gamma.cahco3,
  };
}

/** The water after long enough between limestone and air with so much carbon dioxide in it. */
export function saturated(co2Percent: number, celsius: number): Water {
  check(co2Percent, AIR_PERCENT, "the air holds 0.042 to 10 % of carbon dioxide");
  check(celsius, [GROUND_C[0], KETTLE_C[1]], "the water is 0 to 90 °C");
  const k = constantsAt(celsius);
  const [a, b] = screening(celsius);
  const co2 = (k.kh * co2Percent) / 100;
  let strength = 0;
  let acidity = 0;
  let calcium = 0;
  for (let turn = 0; turn < TURNS; turn++) {
    const gamma = Object.fromEntries(ION_NAMES.map((ion) => [ion, activity(ion, strength, a, b)])) as Record<
      Ion,
      number
    >;
    let low = LEAST_ACID;
    let high = MOST_ACID;
    for (let half = 0; half < HALVINGS; half++) {
      const middle = Math.sqrt(low * high);
      const i = ionsAt(middle, co2, k, gamma);
      if (2 * i.ca + i.cahco3 + i.h - i.hco3 - 2 * i.co3 - i.oh > 0) high = middle;
      else low = middle;
    }
    acidity = Math.sqrt(low * high);
    const ions = ionsAt(acidity, co2, k, gamma);
    strength = ION_NAMES.reduce((sum, ion) => sum + IONS[ion][0] ** 2 * ions[ion], 0) / 2;
    calcium = ions.ca + ions.cahco3 + k.k_caco3 * k.kc;
  }
  return { ph: -Math.log10(acidity), calcium_mol_l: calcium, stone_mg_l: calcium * MOLAR_G * 1000 };
}

/** How fast a stalagmite's tip grows under water that holds so much more calcium than the cave's air lets it keep. */
function growthMmYear(supersaturation: number, celsius: number): number {
  const [a0, a1, a2] = ALPHA;
  return ((CM_YEAR_PER_FLUX * (a0 + a1 * celsius + a2 * celsius ** 2) * supersaturation) / 1000) * 10;
}

/** Which of the six Swiss classes: 0 very soft … 5 very hard. */
function hardnessClass(fh: number): number {
  return CLASS_ENDS_FH.filter((end) => fh > end).length;
}

/** The drop in the rock, in the cave and in the kettle. */
export function figures(way: Way): LimescaleFigures {
  checkWay(way);
  const rock = saturated(way.soil_percent, way.ground_c);
  const cave = saturated(way.cave_percent, way.ground_c);
  const kettle = saturated(OUTSIDE_PERCENT, way.kettle_c);
  const inCave = Math.max(0, rock.stone_mg_l - cave.stone_mg_l);
  const inKettle = Math.max(0, rock.stone_mg_l - kettle.stone_mg_l);
  const hardness = rock.stone_mg_l / MG_L_PER_FH;
  return {
    rock_mg_l: rock.stone_mg_l,
    rock_ph: rock.ph,
    hardness_fh: hardness,
    hardness_class: hardnessClass(hardness),
    cave_keeps_mg_l: cave.stone_mg_l,
    cave_leaves_mg_l: inCave,
    growth_mm_year: growthMmYear(inCave / 1000 / MOLAR_G, way.ground_c),
    kettle_keeps_mg_l: kettle.stone_mg_l,
    kettle_leaves_mg_l: inKettle,
    kettle_g_year: (inKettle * LITRES_A_YEAR) / 1000,
  };
}
