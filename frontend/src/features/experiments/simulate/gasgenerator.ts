/**
 * A bag full of gas from a handful of tablets, in the browser: a port of `backend/staunlabor/domain/experiments/gas_generator.py` —
 * the gas a solid gives off, how its tablets burn away, and when the bag is full — held to it by `simulate.test.ts`.
 *
 * Why here: the bag fills while the reader changes the tablets. A change to the model is made in Python first.
 */

const GAS_J_MOL_K = 8.314462618;
const AIR_PA = 101_325;
const ZERO_K = 273.15;

export const LIT_MS = 15;
export const DRIVER_MS = 50;
export const END_MS = 100;

export const GRAMS = [10, 250] as const;
export const BAG_L = [30, 150] as const;
export const TEMP_C = [0, 300] as const;
export const TABLET_MM = [0.5, 10] as const;

export type FuelName = "azide" | "guanidine";

/** The engine's `Fuel`: a mole's mass, g, and its gas, moles; density, g/cm³; how fast it burns, mm/s; the page's grams; °C. */
interface Fuel {
  molar_g: number;
  gas_per_mol: number;
  density_g_cm3: number;
  rate_mm_s: number;
  usual_g: number;
  coolest_c: number;
}

export const FUELS: Record<FuelName, Fuel> = {
  azide: { molar_g: 65.0099, gas_per_mol: 1.5, density_g_cm3: 1.846, rate_mm_s: 45, usual_g: 80, coolest_c: 0 },
  guanidine: { molar_g: 122.084, gas_per_mol: 5, density_g_cm3: 1.44, rate_mm_s: 20, usual_g: 45, coolest_c: 100 },
};

/** The engine's `Generator`: the solid and its grams, the bag, L, the gas's temperature, °C, a tablet's size, mm. */
export interface Generator {
  fuel: FuelName;
  grams: number;
  bag_l: number;
  temp_c: number;
  tablet_mm: number;
}

/** The engine's `Moment`: the share of the solid gone, the bag's litres so far and the pressure in it. */
export interface Moment {
  burnt: number;
  blown_l: number;
  atm: number;
}

/** The engine's `GasGeneratorFigures`. */
export interface GasGeneratorFigures {
  gas_mol: number;
  gas_l: number;
  solid_cm3: number;
  times: number;
  needed_g: number;
  burn_ms: number;
  full_ms: number | null;
  full_at_ms: number | null;
  end_share: number;
}

const inside = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Generator.__post_init__`: the same bounds, the same refusals. */
function checkGenerator(g: Generator): void {
  if (!Object.hasOwn(FUELS, g.fuel)) throw new Error("the tablets are of azide or guanidine");
  if (!inside(g.grams, ...GRAMS)) throw new Error("the generator holds 10 to 250 g");
  if (!inside(g.bag_l, ...BAG_L)) throw new Error("the bag holds 30 to 150 litres");
  if (!inside(g.temp_c, FUELS[g.fuel].coolest_c, TEMP_C[1])) {
    throw new Error("the gas is at 0 to 300 °C, with steam in it at 100 or more");
  }
  if (!inside(g.tablet_mm, ...TABLET_MM)) throw new Error("a tablet is 0.5 to 10 mm across");
}

function gasMol(g: Generator): number {
  const fuel = FUELS[g.fuel];
  return (fuel.gas_per_mol * g.grams) / fuel.molar_g;
}

function gasL(g: Generator): number {
  return ((gasMol(g) * GAS_J_MOL_K * (g.temp_c + ZERO_K)) / AIR_PA) * 1000;
}

function burnMs(g: Generator): number {
  return (1000 * g.tablet_mm) / (2 * FUELS[g.fuel].rate_mm_s);
}

/** The engine's `moment`: the bag `ms` after the impact, unfolding at the air's pressure, then under a rising one. */
export function moment(g: Generator, ms: number): Moment {
  checkGenerator(g);
  if (!inside(ms, 0, END_MS)) throw new Error("the clock runs from 0 to 100 ms");
  const left = 1 - Math.max(0, ms - LIT_MS) / burnMs(g);
  const burnt = 1 - Math.max(0, left) ** 3;
  const gas = burnt * gasL(g);
  return { burnt, blown_l: Math.min(gas, g.bag_l), atm: Math.max(1, gas / g.bag_l) };
}

/** The engine's `figures`: the page's numbers for one generator and its bag. */
export function figures(g: Generator): GasGeneratorFigures {
  checkGenerator(g);
  const litres = gasL(g);
  const solid = g.grams / FUELS[g.fuel].density_g_cm3;
  const share = g.bag_l / litres;
  const full = share <= 1 ? burnMs(g) * (1 - Math.cbrt(1 - share)) : null;
  return {
    gas_mol: gasMol(g),
    gas_l: litres,
    solid_cm3: solid,
    times: (1000 * litres) / solid,
    needed_g: g.grams * share,
    burn_ms: burnMs(g),
    full_ms: full,
    full_at_ms: full === null ? null : LIT_MS + full,
    end_share: litres / g.bag_l,
  };
}
