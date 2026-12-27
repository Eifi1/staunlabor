/**
 * A pellet against a heap of coal, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/uranium_pellet.py` — a fuel pellet's uranium, the heat it gives in a reactor, the coal that
 * gives as much and its heap — held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders and the run. A change to the model is made in Python first.
 */

const CRYSTAL_G_CM3 = 10.97;
const DENSE = 0.95;
const URANIUM_G_MOL = 238.03;
const DIOXIDE_G_MOL = 270.03;
const FISSION_MEV = 202.5;
const CARBON_KJ_MOL = 393.5;
const AVOGADRO = 6.02214076e23;
const MEV_J = 1.602176634e-13;
const GWD_T_GJ_G = 0.0864;
const HOUSEHOLD_KWH = 4500.0;
const ELECTRIC = 1 / 3;
const HEAP_KG_M3 = 800.0;
const SLOPE_DEG = 30.0;
export const DIAMETER_MM = [7.4, 9.8] as const;
export const LENGTH_MM = [8.0, 14.0] as const;
export const BURNUP_GWD_T = [0.0, 80.0] as const;
export const COAL_MJ_KG = [15.0, 33.0] as const;

/** The engine's `Setup`: the pellet, how far it is burnt up, the coal beside it. */
export interface Setup {
  diameter_mm: number;
  length_mm: number;
  burnup_gwd_t: number;
  coal_mj_kg: number;
}

/** The engine's `UraniumpelletFigures`. */
export interface UraniumpelletFigures {
  pellet_g: number;
  uranium_g: number;
  heat_gj: number;
  coal_kg: number;
  split: number;
  household_pellets: number | null;
  household_coal_kg: number;
  heap_radius_m: number;
  heap_height_m: number;
  atom_times: number;
  kilogram_times: number;
  pellet_times: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!within(setup.diameter_mm, DIAMETER_MM)) throw new Error("the pellet is 7.4 to 9.8 mm across");
  if (!within(setup.length_mm, LENGTH_MM)) throw new Error("the pellet is 8 to 14 mm long");
  if (!within(setup.burnup_gwd_t, BURNUP_GWD_T)) throw new Error("the burn-up is naught to 80 GWd/t");
  if (!within(setup.coal_mj_kg, COAL_MJ_KG)) throw new Error("the coal gives 15 to 33 MJ/kg");
}

/** The heat of a gram of uranium if every one of its atoms split, GJ. */
function fullGjG(): number {
  return (FISSION_MEV * MEV_J * AVOGADRO) / URANIUM_G_MOL / 1e9;
}

/** All the page shows of a setup. */
export function figures(setup: Setup): UraniumpelletFigures {
  checkSetup(setup);
  const volumeCm3 = (Math.PI * setup.diameter_mm ** 2 * setup.length_mm) / 4000;
  const pellet = volumeCm3 * CRYSTAL_G_CM3 * DENSE;
  const uranium = (pellet * URANIUM_G_MOL) / DIOXIDE_G_MOL;
  const heat = uranium * setup.burnup_gwd_t * GWD_T_GJ_G;
  const coal = (1000 * heat) / setup.coal_mj_kg;
  const householdGj = (HOUSEHOLD_KWH * 0.0036) / ELECTRIC;
  const slope = Math.tan((SLOPE_DEG * Math.PI) / 180);
  const radius = ((3 * coal) / HEAP_KG_M3 / (Math.PI * slope)) ** (1 / 3);
  return {
    pellet_g: pellet,
    uranium_g: uranium,
    heat_gj: heat,
    coal_kg: coal,
    split: (setup.burnup_gwd_t * GWD_T_GJ_G) / fullGjG(),
    household_pellets: heat > 0 ? householdGj / heat : null,
    household_coal_kg: (1000 * householdGj) / setup.coal_mj_kg,
    heap_radius_m: radius,
    heap_height_m: radius * slope,
    atom_times: (FISSION_MEV * MEV_J * AVOGADRO) / (1000 * CARBON_KJ_MOL),
    kilogram_times: (1e6 * fullGjG()) / setup.coal_mj_kg,
    pellet_times: (1000 * coal) / pellet,
  };
}
