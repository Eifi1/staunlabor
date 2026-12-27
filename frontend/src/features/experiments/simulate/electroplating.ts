/**
 * A coat of metal laid on by a current, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electroplating.py` — the electrons through the wire, the atoms and the metal they make,
 * the layer they form and what it is called, and how unevenly a flat disc gets it — held to it by `simulate.test.ts`.
 *
 * Why here: the coat grows while the reader moves the sliders. A change to the model is made in Python first.
 */

const FARADAY_C_MOL = 96_485.33212331;
const ELECTRON_C = 1.602176634e-19;
const AVOGADRO = 6.02214076e23;

export type Metal = "silver" | "copper" | "gold1" | "gold3";
type Grade = "none" | "copper" | "thin" | "cutlery" | "thick" | "flash" | "plate" | "heavy";

/** Of each metal: the electrons its ion lacks, g/mol, g/cm³. */
export const METALS: Record<Metal, readonly [number, number, number]> = {
  silver: [1, 107.8682, 10.503],
  copper: [2, 63.546, 8.935],
  gold1: [1, 196.96657, 19.283],
  gold3: [3, 196.96657, 19.283],
};

export const MOST_MIN = 60;
export const CUTLERY_UM: readonly [number, number] = [34, 37];
export const PLATE_UM = 0.175;
export const HEAVY_UM = 2.5;
const MIDDLE = 0.1;

/** The engine's `Bath`: the metal, the current, A, and the spoon's whole surface, cm². */
export interface Bath {
  metal: Metal;
  current_a: number;
  area_cm2: number;
}

/** The engine's `ElectroplatingFigures`. */
export interface ElectroplatingFigures {
  electrons: number;
  atoms: number;
  mass_mg: number;
  mg_per_min: number;
  layer_um: number;
  min_per_um: number;
  atoms_deep: number;
  middle_um: number;
  grade: Grade;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Bath.__post_init__`: the same bounds, the same refusals. */
function checkBath(bath: Bath): void {
  if (!Object.hasOwn(METALS, bath.metal)) throw new Error("the metal is silver, copper, gold1 or gold3");
  if (!within(bath.current_a, 0.1, 2)) throw new Error("the current is 0.1 to 2 A");
  if (!within(bath.area_cm2, 20, 300)) throw new Error("the surface is 20 to 300 cm²");
}

/** How thick the layer is on a disc's ring from `inner` to `outer`, shares of its radius, over the disc's average. */
export function ringLayer(inner: number, outer: number): number {
  if (!(inner >= 0 && inner < outer && outer <= 1))
    throw new Error("a ring lies between the disc's middle and its rim");
  return (Math.sqrt(1 - inner * inner) - Math.sqrt(1 - outer * outer)) / (outer * outer - inner * inner);
}

function gradeOf(metal: Metal, layerUm: number): Grade {
  if (layerUm === 0) return "none";
  if (metal === "copper") return "copper";
  if (metal === "silver") {
    const [thinnest, thickest] = CUTLERY_UM;
    return layerUm < thinnest ? "thin" : layerUm <= thickest ? "cutlery" : "thick";
  }
  return layerUm < PLATE_UM ? "flash" : layerUm < HEAVY_UM ? "plate" : "heavy";
}

export function figures(bath: Bath, minutes: number): ElectroplatingFigures {
  checkBath(bath);
  if (!within(minutes, 0, MOST_MIN)) throw new Error("the clock runs from 0 to 60 minutes");
  const [lacks, gMol, gCm3] = METALS[bath.metal];
  const charge = bath.current_a * minutes * 60;
  const mgPerMin = ((bath.current_a * 60 * gMol) / (lacks * FARADAY_C_MOL)) * 1000;
  // 1 mg on 1 cm² of a metal of 1 g/cm³ is 10 µm thick.
  const umPerMin = (mgPerMin / (gCm3 * bath.area_cm2)) * 10;
  const layer = umPerMin * minutes;
  const atomUm = (gMol / (gCm3 * AVOGADRO)) ** (1 / 3) * 10_000;
  return {
    electrons: charge / ELECTRON_C,
    atoms: charge / ELECTRON_C / lacks,
    mass_mg: mgPerMin * minutes,
    mg_per_min: mgPerMin,
    layer_um: layer,
    min_per_um: 1 / umPerMin,
    atoms_deep: layer / atomUm,
    middle_um: layer * ringLayer(0, MIDDLE),
    grade: gradeOf(bath.metal, layer),
  };
}
