/**
 * Water that waits, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/supercooled_water.py`
 * (the least seed of ice and the hill to it, the rate at which a tube freezes on glass or on silver iodide, ten tubes'
 * patience and the ice after the tap), held to it by `simulate.test.ts`.
 *
 * Why here: the tubes freeze frame by frame and the figures follow the sliders at once. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

import { uniforms } from "./wander";

const MELTING_K = 273.15;
const FUSION_J_KG = 333_550.0;
const ICE_KG_M3 = 916.7;
const WATER_J_KG_K = 4217.6;
const MOLECULE_KG = 18.015e-3 / 6.02214076e23;
const SURFACE_J_M2 = 0.03;
const BOLTZMANN = 1.380649e-23;
/** The mean waits with silver iodide, K below zero and s, and how much colder pure water in the glass does the same. */
const WAITS = [
  [4.8, 4100.0],
  [5.6, 770.0],
] as const;
const COLDER_K = 7.65;
export const TUBES = 10;
export const HOUR_S = 3600.0;
export const TAP_K = 3.15;
export const BELOW_K = [1.0, 16.0] as const;
export const MOST_SEED = 9999;

export type Water = "glass" | "iodide";

/** The engine's `Setup`: the water, K below zero, seconds in the bath, the draw. */
export interface Setup {
  water: Water;
  below_k: number;
  elapsed_s: number;
  seed: number;
}

/** The engine's `Figures`. */
export interface CoolFigures {
  seed_nm: number;
  seed_molecules: number;
  bare_kt: number;
  helped_kt: number;
  rate_s: number;
  chance_hour: number;
  wait_log10_s: number;
  patience: number[];
  frozen: number;
  ice_share: number;
  tap_works: boolean;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ water, below_k, elapsed_s, seed }: Setup): void {
  if (water !== "glass" && water !== "iodide") throw new Error("the water is in glass, or with silver iodide in it");
  if (!(below_k >= BELOW_K[0] && below_k <= BELOW_K[1])) throw new Error("the bath is 1 to 16 K below zero");
  if (!(elapsed_s >= 0 && elapsed_s <= HOUR_S)) throw new Error("the tubes are watched for an hour");
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the draw is a whole number from 0 to 9999");
  }
}

function seedNm(belowK: number): number {
  return ((2 * SURFACE_J_M2 * MELTING_K) / (FUSION_J_KG * ICE_KG_M3 * belowK)) * 1e9;
}

function hillKt(belowK: number): number {
  const thermal = BOLTZMANN * (MELTING_K - belowK);
  return ((4 / 3) * Math.PI * SURFACE_J_M2 * (seedNm(belowK) * 1e-9) ** 2) / thermal;
}

/** The share of the hill that is left on this water's surface, and `ln P`. */
function surface(water: Water): [number, number] {
  const colder = water === "glass" ? COLDER_K : 0;
  const [[warmK, longS], [coldK, shortS]] = WAITS;
  const warm = hillKt(warmK + colder);
  const share = Math.log(longS / shortS) / (warm - hillKt(coldK + colder));
  return [share, share * warm - Math.log(longS)];
}

export function figures(setup: Setup): CoolFigures {
  checkSetup(setup);
  const [share, logMost] = surface(setup.water);
  const seed = seedNm(setup.below_k);
  const bare = hillKt(setup.below_k);
  const logRate = logMost - share * bare;
  const rate = Math.exp(logRate);
  const patience = uniforms(setup.seed, TUBES).map((luck) => -Math.log(1 - luck));
  return {
    seed_nm: seed,
    seed_molecules: ((4 / 3) * Math.PI * (seed * 1e-9) ** 3 * ICE_KG_M3) / MOLECULE_KG,
    bare_kt: bare,
    helped_kt: share * bare,
    rate_s: rate,
    chance_hour: -Math.expm1(-rate * HOUR_S),
    wait_log10_s: -logRate / Math.LN10,
    patience,
    frozen: patience.filter((each) => rate * setup.elapsed_s >= each).length,
    ice_share: (WATER_J_KG_K * setup.below_k) / FUSION_J_KG,
    tap_works: setup.below_k >= TAP_K,
  };
}
