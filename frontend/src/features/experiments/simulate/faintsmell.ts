/**
 * One in a hundred billion, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/odour_threshold.py`: an amount spread through a room or a bottle, its part of all
 * molecules, how far it is from the threshold, and what one sniff or sip still holds, held to it by `simulate.test.ts`.
 *
 * Why here: the reader thins the substance out and the picture follows at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

const AVOGADRO = 6.02214076e23;
const GAS_J_MOL_K = 8.31446261815324;
const PRESSURE_PA = 101_325;
const TABLE_K = 298.15;
const WATER_G_L = 997.05;
const WATER_G_MOL = 18.015;
const SNIFF_L = 0.2;
const SIP_L = 0.01;
const BOTTLE_L = 0.75;
const FEWEST = 20;
export const MOST_TENTHS = 12;
export const ROOM_M3 = [10, 1000] as const;

export type SubstanceName = "propane" | "ethanol" | "limonene" | "sulphide" | "mercaptan" | "geosmin" | "cork";

interface Substance {
  molar_g: number;
  threshold: number;
  wine: boolean;
}

export const SUBSTANCES: Readonly<Record<SubstanceName, Substance>> = {
  propane: { molar_g: 44.1, threshold: 1500e-6, wine: false },
  ethanol: { molar_g: 46.07, threshold: 0.52e-6, wine: false },
  limonene: { molar_g: 136.24, threshold: 0.038e-6, wine: false },
  sulphide: { molar_g: 34.08, threshold: 0.00041e-6, wine: false },
  mercaptan: { molar_g: 62.13, threshold: 0.0000087e-6, wine: false },
  geosmin: { molar_g: 182.31, threshold: 0.0000065e-6, wine: false },
  cork: { molar_g: 211.47, threshold: 2.1e-9, wine: true },
};

/** The names in the engine's order, the easiest to lose first. */
export const NAMES = Object.keys(SUBSTANCES) as SubstanceName[];

/** The engine's `Setup`: the substance, how many times a tenth was taken of one gram, the room in m³. */
export interface Setup {
  substance: SubstanceName;
  tenths: number;
  room_m3: number;
}

/** The engine's `SmellFigures`. */
export interface SmellFigures {
  mass_g: number;
  share: number;
  times: number;
  least_g: number;
  least_tenths: number;
  sample: number;
  least_sample: number;
  cube_um: number;
  cube_count: number;
}

/** The engine's `Rung`. */
interface Rung {
  substance: SubstanceName;
  nose: number;
  last: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!Object.hasOwn(SUBSTANCES, s.substance)) throw new Error("there is no such substance here");
  if (!within(s.tenths, 0, MOST_TENTHS)) throw new Error("a gram is thinned by 0 to 12 steps of a tenth");
  if (!within(s.room_m3, ROOM_M3[0], ROOM_M3[1])) throw new Error("the room has 10 to 1000 cubic metres");
}

function molesPerLitre(wine: boolean): number {
  return wine ? WATER_G_L / WATER_G_MOL : PRESSURE_PA / (GAS_J_MOL_K * TABLE_K) / 1000;
}

function thresholdShare(what: Substance): number {
  return what.wine ? what.threshold / what.molar_g / molesPerLitre(true) : what.threshold;
}

function cubeSideUm(perLitre: number): number {
  const side = Math.cbrt((FEWEST / perLitre) * 1e15);
  const decade = 10 ** Math.floor(Math.log10(side));
  const step = [1, 2, 5, 10].find((s) => s * decade >= side) ?? 20;
  return step * decade;
}

export function figures(s: Setup): SmellFigures {
  checkSetup(s);
  const what = SUBSTANCES[s.substance];
  const litres = what.wine ? BOTTLE_L : 1000 * s.room_m3;
  const allMoles = litres * molesPerLitre(what.wine);
  const mass = 10 ** -s.tenths;
  const leastG = thresholdShare(what) * allMoles * what.molar_g;
  const part = (what.wine ? SIP_L : SNIFF_L) / litres;
  const perLitre = (AVOGADRO * mass) / what.molar_g / litres;
  const side = cubeSideUm(perLitre);
  return {
    mass_g: mass,
    share: mass / what.molar_g / allMoles,
    times: mass / leastG,
    least_g: leastG,
    least_tenths: -Math.log10(leastG),
    sample: ((AVOGADRO * mass) / what.molar_g) * part,
    least_sample: ((AVOGADRO * leastG) / what.molar_g) * part,
    cube_um: side,
    cube_count: (perLitre * side ** 3) / 1e15,
  };
}

export function rungs(): Rung[] {
  return NAMES.map((substance) => {
    const what = SUBSTANCES[substance];
    return {
      substance,
      nose: -Math.log10(thresholdShare(what)),
      last: Math.log10(AVOGADRO * molesPerLitre(what.wine) * (what.wine ? SIP_L : SNIFF_L)),
    };
  });
}
