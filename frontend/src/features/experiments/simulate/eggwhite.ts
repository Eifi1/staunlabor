/**
 * Egg white turns to snow, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/egg_foam.py`: the air the
 * whisk brings in, the skins of its bubbles, what a drop of yolk's fat takes of them, and the stress and the lump the foam bears; held to
 * it by `simulate.test.ts`.
 *
 * Why here: the foam grows under a running whisk and answers the yolk at once. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const WHITE_G = 33;
const PROTEIN_G = 3.6;
const LIQUID_KG_M3 = 1226;
const CEILING = 0.853;
const HALF_S = 53.5;
const END_UM = 20.2;
const END_S = 1065;
const FINER = 0.19;
const PROTEIN_MG_M2 = 1.5;
const DROP_MG = 50;
const FAT_SHARE = 0.2654;
const FILM_NM = 1.63;
const OIL_G_CM3 = 0.9;
export const JAMMED = 0.64;
const FACTOR = 0.5;
const TENSION_N_M = 0.05;
/** Spencer's readings: seconds of whisking, and the stress egg white and whole egg bore, Pa. */
export const MEASURED_S = [0, 30, 60, 120, 180, 345, 705, 1065] as const;
export const WHITE_PA = [0.122, 1.059, 1.007, 4.715, 12.222, 56.497, 96.722, 94.738] as const;
export const WHOLE_PA = [0, 0.423, 1.34, 1.861, 3.837, 5.267, 5.759, 6.635] as const;

export const WHISK_S: readonly [number, number] = [0, 1065];
export const YOLK_DROPS: readonly [number, number] = [0, 4];

/** The engine's `Bowl`: how long the whisk has run, s, and how many drops of yolk fell in. */
export interface Bowl {
  whisk_s: number;
  yolk_drops: number;
}

/** The engine's `Figures`. */
export interface FoamFigures {
  air_share: number;
  volume_ml: number;
  density_g_ml: number;
  radius_um: number;
  skin_m2: number;
  fat_m2: number;
  lost: number;
  protein_mg: number;
  spent: number;
  stiff_pa: number;
  lump_cm: number;
  white_pa: number;
  whole_pa: number;
}

function checkBowl(bowl: Bowl): void {
  const bounds: [keyof Bowl, readonly [number, number]][] = [
    ["whisk_s", WHISK_S],
    ["yolk_drops", YOLK_DROPS],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(bowl[name] >= low && bowl[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The share of air and the bubbles' mean radius, µm; without air no bubble, radius naught. */
function whisked(seconds: number): [number, number] {
  if (seconds === 0) return [0, 0];
  return [(CEILING * seconds) / (seconds + HALF_S), END_UM * (seconds / END_S) ** -FINER];
}

/** The stress a foam bears before it flows, Pa; none while its bubbles have room. */
function stiffnessPa(airShare: number, radiusUm: number): number {
  if (airShare <= JAMMED) return 0;
  return ((FACTOR * TENSION_N_M) / (radiusUm * 1e-6)) * (airShare - JAMMED) ** 2;
}

/** The readings at a time between two of them, along a straight line. */
function between(seconds: number, readings: readonly number[]): number {
  let k = 1;
  while (seconds > MEASURED_S[k]) k += 1;
  const along = (seconds - MEASURED_S[k - 1]) / (MEASURED_S[k] - MEASURED_S[k - 1]);
  return readings[k - 1] + along * (readings[k] - readings[k - 1]);
}

/** Everything the page shows of one bowl. */
export function figures(bowl: Bowl): FoamFigures {
  checkBowl(bowl);
  const [share, radius] = whisked(bowl.whisk_s);
  const grams = 2 * WHITE_G;
  const liquid = grams / (LIQUID_KG_M3 / 1000);
  const air = (liquid * share) / (1 - share);
  // A millilitre of air in bubbles of a micrometre's radius has 3 m² of skin.
  const skin = radius > 0 ? (3 * air) / radius : 0;
  // A gram a cubic centimetre, a nanometre thick, is a milligram a square metre.
  const fat = (bowl.yolk_drops * DROP_MG * FAT_SHARE) / (FILM_NM * OIL_G_CM3);
  const lost = skin > 0 ? Math.min(1, fat / skin) : 0;
  const volume = liquid + air * (1 - lost);
  const held = 1 - liquid / volume;
  const density = grams / volume;
  const stiff = stiffnessPa(held, radius);
  const protein = PROTEIN_MG_M2 * skin * (1 - lost);
  return {
    air_share: held,
    volume_ml: volume,
    density_g_ml: density,
    radius_um: radius,
    skin_m2: skin,
    fat_m2: fat,
    lost,
    protein_mg: protein,
    spent: protein / (1000 * PROTEIN_G),
    stiff_pa: stiff,
    lump_cm: (100 * 2 * stiff) / (1000 * density * G0),
    white_pa: between(bowl.whisk_s, WHITE_PA),
    whole_pa: between(bowl.whisk_s, WHOLE_PA),
  };
}
