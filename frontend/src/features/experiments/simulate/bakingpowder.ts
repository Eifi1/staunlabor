/**
 * What makes a cake rise, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/baking_powder.py` — the carbon dioxide a powder gives off cold and in the heat, the steam
 * that joins it in the bubbles, the cake's volume, and whether the crumb has set or falls — held to it by `simulate.test.ts`.
 *
 * Why here: the cake grows while the reader watches and moves the sliders. The steam's curve is the popcorn's port
 * (`popcorn.ts`), as the engine takes it from there. A change to the model is made in Python first.
 */

import { waterPa } from "./popcorn";

const GAS_J_MOL_K = 8.31446261815324;
const AIR_PA = 101_325;
const ZERO_C = 273.15;
const SODA_G_MOL = 84.006;
const CO2_G_MOL = 44.009;
const SODA_SHARE = 0.3;

export type Kind = "tartar" | "mcp" | "sapp40" | "sapp10";
type Phase = "flat" | "warming" | "releasing" | "rising" | "set" | "stands" | "sinking" | "fallen";

/** The share of the gas that comes off cold, by the acid. */
export const KINDS: Record<Kind, number> = { tartar: 1, mcp: 2 / 3, sapp40: 0.4, sapp10: 0.1 };
const SLOW_C: readonly [number, number] = [60, 80];
export const ROOM_C = 20;
export const HOTTEST_C = 96;
const BATTER_G = 677.98;
const BATTER_G_ML = 1.2;
const BATTER_ML = BATTER_G / BATTER_G_ML;

/** The engine's `Cake`: the powder, g, its acid, the air beaten in, mL, the share of the cold gas that got away, and where the
 *  crumb sets, °C. */
export interface Cake {
  powder_g: number;
  kind: Kind;
  air_ml: number;
  escaped: number;
  set_c: number;
}

/** The engine's `BakingpowderFigures`. */
export interface BakingpowderFigures {
  co2_mg: number;
  co2_mmol: number;
  steam_kpa: number;
  steam_share: number;
  co2_share: number;
  gas_ml: number;
  dry_ml: number;
  cake_ml: number;
  rise: number;
  cooled_ml: number;
  is_set: boolean;
  phase: Phase;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Cake.__post_init__`: the same bounds, the same refusals. */
function checkCake(cake: Cake): void {
  if (!Object.hasOwn(KINDS, cake.kind)) throw new Error("the acid is tartar, mcp, sapp40 or sapp10");
  if (!within(cake.powder_g, 0, 9)) throw new Error("the powder is 0 to 9 g");
  if (!within(cake.air_ml, 0, 150)) throw new Error("the air beaten in is 0 to 150 mL");
  if (!within(cake.escaped, 0, 1)) throw new Error("the share that got away is 0 to 1");
  if (!within(cake.set_c, 80, 90)) throw new Error("the crumb sets at 80 to 90 °C");
}

/** The carbon dioxide made by the time the batter has been `hottestC` hot, and what of it is in the cake, mol. */
function gasMol(cake: Cake, hottestC: number): readonly [number, number] {
  const [from, to] = SLOW_C;
  const cold = KINDS[cake.kind];
  const warm = (1 - cold) * Math.min(1, Math.max(0, (hottestC - from) / (to - from)));
  const total = (SODA_SHARE * cake.powder_g) / SODA_G_MOL;
  return [total * (cold + warm), total * (cold * (1 - cake.escaped) + warm)];
}

/** The room that `mol` of gas take at `tC` beside steam of `steamPa`, mL. */
function bubblesMl(mol: number, tC: number, steamPa: number): number {
  return ((mol * GAS_J_MOL_K * (tC + ZERO_C)) / (AIR_PA - steamPa)) * 1e6;
}

function phaseOf(cake: Cake, peakC: number, tC: number): Phase {
  if (cake.powder_g === 0 && cake.air_ml === 0) return "flat";
  if (peakC >= cake.set_c) return tC === peakC ? "set" : "stands";
  if (tC < peakC) return tC > ROOM_C ? "sinking" : "fallen";
  const [from, to] = SLOW_C;
  if (from < tC && tC < to && cake.powder_g > 0 && KINDS[cake.kind] < 1) return "releasing";
  return tC <= from ? "warming" : "rising";
}

export function figures(cake: Cake, peakC: number, tC: number): BakingpowderFigures {
  checkCake(cake);
  if (!(within(peakC, ROOM_C, HOTTEST_C) && within(tC, ROOM_C, peakC)))
    throw new Error("the cake is 20 to 96 °C hot, and no hotter than it has been");
  const isSet = peakC >= cake.set_c;
  const [made, kept] = gasMol(cake, Math.min(peakC, cake.set_c));
  const air = (cake.air_ml * 1e-6 * (AIR_PA - waterPa(ROOM_C))) / (GAS_J_MOL_K * (ROOM_C + ZERO_C));
  // A set crumb keeps the bubbles it had as it set.
  const bubbleC = isSet ? cake.set_c : tC;
  const steam = waterPa(bubbleC);
  const gas = bubblesMl(kept + air, bubbleC, steam);
  const cooled = isSet ? gas : bubblesMl(kept + air, ROOM_C, waterPa(ROOM_C));
  return {
    co2_mg: made * CO2_G_MOL * 1000,
    co2_mmol: kept * 1000,
    steam_kpa: steam / 1000,
    steam_share: steam / AIR_PA,
    co2_share: kept > 0 ? ((1 - steam / AIR_PA) * kept) / (kept + air) : 0,
    gas_ml: gas,
    dry_ml: bubblesMl(kept + air, bubbleC, 0),
    cake_ml: BATTER_ML + gas,
    rise: (BATTER_ML + gas) / BATTER_ML,
    cooled_ml: BATTER_ML + cooled,
    is_set: isSet,
    phase: phaseOf(cake, peakC, tC),
  };
}
