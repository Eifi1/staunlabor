/**
 * Three tiny bones in the ear, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/middle_ear.py`, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the chart asks for a curve's worth of ears at every step of a slider. No time loop: the swing on the page is only drawn, its
 * width the engine's. Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const AIR = 400.0;
const WATER = 1.5e6;
const INNER = 21.1e9;
/** The sliders' ends are the engine's: the eardrum's and the footplate's area, mm², and the lever. */
export const DRUM_MM2: readonly [number, number] = [20.0, 400.0];
export const PLATE_MM2: readonly [number, number] = [1.0, 10.0];
export const LEVER: readonly [number, number] = [1.0, 5.0];

export type Behind = "inner" | "water";
export type Bones = "with" | "without";

/** The engine's `Ear`: the areas of eardrum and footplate, mm², the lever, what lies behind the window, and whether the bones are there. */
export interface Ear {
  drum_mm2: number;
  plate_mm2: number;
  lever: number;
  behind: Behind;
  bones: Bones;
}

/** The engine's `EarbonesFigures`. */
export interface EarbonesFigures {
  ratio: number;
  gain: number;
  gain_db: number;
  behind: number;
  met: number;
  share: number;
  bare_share: number;
  better: number;
  plate_mm_s: number;
  match_mm2: number;
}

const within = ([low, high]: readonly [number, number], v: number) => v >= low && v <= high;

/** What the engine's `Ear` refuses. */
function check(ear: Ear): void {
  if (!within(DRUM_MM2, ear.drum_mm2)) throw new Error("the eardrum has 20 to 400 mm²");
  if (!within(PLATE_MM2, ear.plate_mm2)) throw new Error("the footplate has 1 to 10 mm²");
  if (!within(LEVER, ear.lever)) throw new Error("the lever is 1 to 5");
  if (ear.behind !== "inner" && ear.behind !== "water") throw new Error("behind the window is the inner ear or water");
  if (ear.bones !== "with" && ear.bones !== "without") throw new Error("an ear is with or without its bones");
}

/** The share of a sound's energy that goes from air into something of this impedance. */
const passes = (impedance: number) => (4 * AIR * impedance) / (AIR + impedance) ** 2;
/** The pressure where air meets this impedance, over that of the arriving wave alone. */
const pressure = (impedance: number) => (2 * impedance) / (AIR + impedance);

/** The page's numbers for this ear. */
export function figures(ear: Ear): EarbonesFigures {
  check(ear);
  const behind = ear.behind === "inner" ? INNER * ear.plate_mm2 * 1e-6 : WATER;
  const ratio = ear.drum_mm2 / ear.plate_mm2;
  const gain = ratio * ear.lever;
  const felt = behind / (gain * ear.lever);
  const withBones = gain * pressure(felt);
  const bare = pressure(behind);
  const met = ear.bones === "with" ? felt : behind;
  return {
    ratio,
    gain,
    gain_db: 20 * Math.log10(gain),
    behind,
    met,
    share: passes(met),
    bare_share: passes(behind),
    better: withBones / bare,
    plate_mm_s: (1000 * (ear.bones === "with" ? withBones : bare)) / behind,
    match_mm2: (behind * ear.plate_mm2) / (AIR * ear.lever ** 2),
  };
}
