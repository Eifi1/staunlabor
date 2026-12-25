/**
 * Glue needs closeness, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/glue_contact.py` — what 1 cm² of a joint holds, empty, with water or with
 * superglue in the gap, and the widest gap at which a load still hangs — held to it by `simulate.test.ts`.
 *
 * Why here: the cube hangs or falls as the sliders move. No time loop; how it falls is the picture's. A change to the
 * model is made in Python first.
 */

export const G0 = 9.80665;
export const HAMAKER_J = 6.6e-20;
export const RETARDED_J_M = 1.05e-28;
export const WATER_N_M = 0.0728;
export const AIR_PA = 101_325.0;
export const GLUE_PA = 12.0e6;
export const FACE_M2 = 1.0e-4;
export const CUBE_KG = 0.00253;
export const FILLERS = ["none", "water", "glue"] as const;
export const GAP_NM = [1.0, 200_000.0] as const;
export const LOAD_KG = [0.001, 200.0] as const;
export const HALVINGS = 60;

export type Filler = (typeof FILLERS)[number];

/** The engine's `Joint`: what is in the gap, how wide it is, nm, and the load, kg. */
export interface Joint {
  filler: Filler;
  gap_nm: number;
  load_kg: number;
}

/** The engine's `JointFigures`. */
export interface JointFigures {
  held_n: number;
  weight_n: number;
  holds: boolean;
  carries_kg: number;
  widest_nm: number | null;
  bare_nm: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Joint.__post_init__`: the same bounds, the same refusals. */
function checkJoint(joint: Joint): void {
  if (!FILLERS.includes(joint.filler)) throw new Error("in the gap is nothing, water or glue");
  if (!within(joint.gap_nm, GAP_NM)) throw new Error("the gap is 1 to 200 000 nm");
  if (!within(joint.load_kg, LOAD_KG)) throw new Error("the load is 0.001 to 200 kg");
}

function pullPa(filler: Filler, gapNm: number): number {
  const gap = gapNm * 1e-9;
  if (filler === "glue") return GLUE_PA;
  if (filler === "water") return Math.min((2 * WATER_N_M) / gap, AIR_PA);
  const bend = (6 * Math.PI * RETARDED_J_M) / HAMAKER_J;
  return HAMAKER_J / (6 * Math.PI * gap ** 3 * (1 + gap / bend));
}

/** What the whole face holds, N. */
export const heldN = (filler: Filler, gapNm: number): number => pullPa(filler, gapNm) * FACE_M2;

/** The widest gap, nm, at which `filler` still holds `forceN`; null if it does not even at the narrowest. */
export function widestNm(filler: Filler, forceN: number): number | null {
  let [low, high]: [number, number] = [GAP_NM[0], GAP_NM[1]];
  if (heldN(filler, low) < forceN) return null;
  if (heldN(filler, high) >= forceN) return high;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = Math.sqrt(low * high);
    if (heldN(filler, middle) >= forceN) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(joint: Joint): JointFigures {
  checkJoint(joint);
  const held = heldN(joint.filler, joint.gap_nm);
  const weight = (CUBE_KG + joint.load_kg) * G0;
  return {
    held_n: held,
    weight_n: weight,
    holds: held >= weight,
    carries_kg: held / G0,
    widest_nm: widestNm(joint.filler, weight),
    bare_nm: widestNm("none", weight),
  };
}
