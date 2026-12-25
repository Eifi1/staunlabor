/**
 * Is the crown gold?, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/crown_density.py`,
 * the room a crown takes, what it weighs under water beside as much gold, the beam's tilt and the story's way with the
 * water's edge, held to it by `simulate.test.ts`.
 *
 * Why here: the visitor changes the crown and the balance follows at once. Closed forms, no time loop. Not ported: the
 * page's crown, which comes with the defaults. A change to the model is made in Python first.
 */

export const GOLD = 19.3;
export const SILVER = 10.5;
export const COPPER = 8.935;
export const TUNGSTEN = 19.25;
export const METALS = { silver: SILVER, copper: COPPER, both: 2 / (1 / SILVER + 1 / COPPER), tungsten: TUNGSTEN };
export const WATER = 1.0;
export const ARM_M = 0.25;
export const BEAM_G = 500.0;
export const HANG_M = 0.025;
export const SEEN_MM = 1.0;
export const MASS_G = [100.0, 2000.0] as const;
export const AIR_CM3 = [0.0, 20.0] as const;
export const OPENING_CM = [10.0, 40.0] as const;

export type Metal = keyof typeof METALS;

/** The engine's `Crown`: the mass, g, the second metal and its share, the air on it, cm³, the vessel's opening, cm. */
export interface Crown {
  mass_g: number;
  metal: Metal;
  share: number;
  air_cm3: number;
  opening_cm: number;
}

/** The engine's `CrownFigures`. */
export interface CrownFigures {
  crown_cm3: number;
  gold_cm3: number;
  extra_cm3: number;
  density: number;
  crown_g: number;
  gold_g: number;
  lighter_g: number;
  tilt_rad: number;
  end_mm: number;
  crown_rise_mm: number;
  gold_rise_mm: number;
  level_mm: number;
  as_silver: number;
  least_balance: number | null;
  least_level: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Crown.__post_init__`: the same bounds, the same refusals. */
function checkCrown(crown: Crown): void {
  if (!(crown.metal in METALS)) throw new Error("the second metal is silver, copper, both or tungsten");
  if (!within(crown.mass_g, MASS_G)) throw new Error("the crown weighs 100 to 2000 g");
  if (!within(crown.share, [0, 1])) throw new Error("the second metal's share is 0 to 1");
  if (!within(crown.air_cm3, AIR_CM3)) throw new Error("the crown carries 0 to 20 cm³ of air");
  if (!within(crown.opening_cm, OPENING_CM)) throw new Error("the vessel is 10 to 40 cm across");
}

function volumeCm3(crown: Crown): number {
  return crown.mass_g * ((1 - crown.share) / GOLD + crown.share / METALS[crown.metal]) + crown.air_cm3;
}

function tiltRad(lighterG: number): number {
  return Math.atan((lighterG * ARM_M) / (BEAM_G * HANG_M));
}

function leastShare(crown: Crown, extraCm3: number): number | null {
  const share = extraCm3 / (crown.mass_g * (1 / METALS[crown.metal] - 1 / GOLD));
  return share <= 1 ? share : null;
}

export function figures(crown: Crown, dipped: number): CrownFigures {
  checkCrown(crown);
  if (!within(dipped, [0, 1])) throw new Error("the crown is let down from 0 to 1");
  const room = volumeCm3(crown);
  const gold = crown.mass_g * (1 / GOLD);
  const extra = room - gold;
  const lighter = WATER * extra * dipped;
  const tilt = tiltRad(lighter);
  const openingCm2 = (Math.PI * crown.opening_cm ** 2) / 4;
  const seenG = ((BEAM_G * HANG_M) / ARM_M) * Math.tan(Math.asin(SEEN_MM / 1000 / ARM_M));
  return {
    crown_cm3: room,
    gold_cm3: gold,
    extra_cm3: extra,
    density: crown.mass_g / room,
    crown_g: crown.mass_g - WATER * room * dipped,
    gold_g: crown.mass_g - WATER * gold * dipped,
    lighter_g: lighter,
    tilt_rad: tilt,
    end_mm: 1000 * ARM_M * Math.sin(tilt),
    crown_rise_mm: (10 * room) / openingCm2,
    gold_rise_mm: (10 * gold) / openingCm2,
    level_mm: (10 * extra) / openingCm2,
    as_silver: extra / (crown.mass_g * (1 / SILVER - 1 / GOLD)),
    least_balance: leastShare(crown, seenG / WATER),
    least_level: leastShare(crown, (SEEN_MM / 10) * openingCm2),
  };
}
