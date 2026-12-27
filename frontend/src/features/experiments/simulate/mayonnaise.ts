/**
 * Oil, yolk and a little water, whisked, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/emulsion.py` — the drops the yolk can cover, how smaller ones merge until it does, and
 * how stiffly the pressed drops spring back — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drops and the charts follow at once. A change to the model is made in Python
 * first.
 */

const COAT_G_M2 = 0.002;
const PROTEIN = 0.1586;
const TENSION_N_M = 0.01163;
const SPRING = 1.6;

export const JAMMED = 0.64;
export const CEILING = 0.84;
export const OIL_ML: [number, number] = [10, 1000];
export const YOLK_G: [number, number] = [0, 34];
export const WATER_ML: [number, number] = [5, 200];
export const WHISK_UM: [number, number] = [2, 100];

/** The engine's `Bowl`: oil, mL, yolk, g, water or vinegar, mL, and the drops the whisk makes, µm across. */
export interface Bowl {
  oil_ml: number;
  yolk_g: number;
  water_ml: number;
  whisk_um: number;
}

/** The engine's `Figures`: shares from 0 to 1, surfaces in m², drops in µm, the stiffness in Pa, oil in mL. */
export interface MayonnaiseFigures {
  share: number;
  surface_m2: number;
  covered_m2: number;
  coat: number;
  final_um: number | null;
  stiffness_pa: number | null;
  most_by_water_ml: number;
  most_by_coat_ml: number;
  state: "splits" | "breaks" | "stands" | "runs";
}

function checkBowl(bowl: Bowl): void {
  const bounds: [keyof Bowl, [number, number]][] = [
    ["oil_ml", OIL_ML],
    ["yolk_g", YOLK_G],
    ["water_ml", WATER_ML],
    ["whisk_um", WHISK_UM],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = bowl[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The surface this much yolk can cover, m². */
const coveredM2 = (yolkG: number) => (yolkG * PROTEIN) / COAT_G_M2;

/** The smallest drops the yolk can cover all round, µm; none without yolk. */
const smallestUm = (oilMl: number, yolkG: number) => (yolkG > 0 ? (6 * oilMl) / coveredM2(yolkG) : null);

/** How large the drops are `lives` mean lives of a bare drop after the whisk stops, µm. */
export function sizeUm(bowl: Bowl, lives: number): number {
  checkBowl(bowl);
  if (!(Number.isFinite(lives) && lives >= 0)) throw new Error("the time must be naught or more");
  const start = bowl.whisk_um;
  const end = smallestUm(bowl.oil_ml, bowl.yolk_g);
  if (end === null) return start * Math.exp(lives / 3);
  if (end <= start) return start;
  return end / (1 + (end / start - 1) * Math.exp(-lives / 3));
}

/** How stiffly the emulsion springs back, Pa; naught while the drops have room. */
export function stiffnessPa(share: number, dropUm: number): number {
  return (SPRING * share * Math.max(0, share - JAMMED) * TENSION_N_M) / ((dropUm * 1e-6) / 2);
}

/** The oil that makes 84 % with this yolk and water, mL. */
export const mostByWaterMl = (yolkG: number, waterMl: number) => (CEILING / (1 - CEILING)) * (yolkG + waterMl);

/** The oil whose drops this yolk can cover, mL. */
export const mostByCoatMl = (yolkG: number, dropUm: number) => (coveredM2(yolkG) * dropUm) / 6;

function stateOf(bowl: Bowl, share: number): MayonnaiseFigures["state"] {
  if (bowl.yolk_g === 0) return "splits";
  if (share > CEILING) return "breaks";
  return share > JAMMED ? "stands" : "runs";
}

/** Everything the page shows of this bowl. */
export function figures(bowl: Bowl): MayonnaiseFigures {
  checkBowl(bowl);
  const share = bowl.oil_ml / (bowl.oil_ml + bowl.yolk_g + bowl.water_ml);
  const surface = (6 * bowl.oil_ml) / bowl.whisk_um;
  const covered = coveredM2(bowl.yolk_g);
  const smallest = smallestUm(bowl.oil_ml, bowl.yolk_g);
  const final = smallest === null ? null : Math.max(bowl.whisk_um, smallest);
  const state = stateOf(bowl, share);
  return {
    share,
    surface_m2: surface,
    covered_m2: covered,
    coat: Math.min(1, covered / surface),
    final_um: final,
    stiffness_pa: final !== null && state !== "breaks" ? stiffnessPa(share, final) : null,
    most_by_water_ml: mostByWaterMl(bowl.yolk_g, bowl.water_ml),
    most_by_coat_ml: mostByCoatMl(bowl.yolk_g, bowl.whisk_um),
    state,
  };
}
