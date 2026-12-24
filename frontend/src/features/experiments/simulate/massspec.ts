/**
 * The scales for atoms, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mass_spectrometer.py` — where every
 * isotope lands after its half circle, the lines and bands on the plate, the
 * even sequence of atoms and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the sliders move every half circle, and the atoms fly sixty
 * pictures a second. Closed forms, no time steps. A change to the model is made
 * in Python first.
 */

export const E_C = 1.602176634e-19;
export const U_KG = 1.66053906892e-27;

export type Element = "neon" | "chlorine" | "krypton" | "sodium";

/** Of each element: every isotope's mass number, mass (u) and share. */
export const ELEMENTS: Readonly<Record<Element, readonly (readonly [number, number, number])[]>> = {
  neon: [
    [20, 19.9924401762, 0.9048],
    [21, 20.993846685, 0.0027],
    [22, 21.991385114, 0.0925],
  ],
  chlorine: [
    [35, 34.968852682, 0.7576],
    [37, 36.965902602, 0.2424],
  ],
  krypton: [
    [78, 77.92036494, 0.00355],
    [80, 79.91637808, 0.02286],
    [82, 81.91348273, 0.11593],
    [83, 82.91412716, 0.115],
    [84, 83.9114977282, 0.56987],
    [86, 85.9106106269, 0.17279],
  ],
  sodium: [[23, 22.989769282, 1]],
};

export const VOLTS = [500, 3000] as const;
export const TESLA = [0.1, 0.6] as const;
export const SLIT_MM = [0.1, 15] as const;
export const PLATE_M = 0.6;
export const TUBE_M = 1.5;
export const MOST_IONS = 1000;

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const ROOT = Math.sqrt(2) - 1;

/** The engine's `Look`: the element, the voltage, the magnet's field and the slit. */
export interface Look {
  element: Element;
  volts: number;
  tesla: number;
  slit_mm: number;
}

/** The engine's `Figures`. */
export interface MassspecFigures {
  state: "beyond" | "one" | "merged" | "partly" | "apart";
  lines: number;
  isotopes: number;
  weighed_u: number;
  mean_u: number;
  speed_km_s: number;
  landing_cm: number;
  half_turn_us: number;
  gap_mm: number | null;
  resolving: number;
  tube_us: number;
}

const inside = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!(look.element in ELEMENTS)) throw new Error(`the element is one of ${Object.keys(ELEMENTS).join(", ")}`);
  if (!inside(look.volts, VOLTS)) throw new Error(`the voltage is ${VOLTS[0]} to ${VOLTS[1]} V`);
  if (!inside(look.tesla, TESLA)) throw new Error(`the field is ${TESLA[0]} to ${TESLA[1]} T`);
  if (!inside(look.slit_mm, SLIT_MM)) throw new Error(`the slit is ${SLIT_MM[0]} to ${SLIT_MM[1]} mm wide`);
}

const speedMS = (massU: number, volts: number) => Math.sqrt((2 * E_C * volts) / (massU * U_KG));

const radiusM = (massU: number, volts: number, tesla: number) => Math.sqrt((2 * massU * U_KG * volts) / E_C) / tesla;

/** The mass, u, read off the place on the plate. */
function weighU(landingM: number, volts: number, tesla: number): number {
  return (E_C * (tesla * landingM) ** 2) / (8 * volts) / U_KG;
}

/** The time through a straight tube without a field, µs. */
function tubeUs(massU: number, volts: number): number {
  return (TUBE_M / speedMS(massU, volts)) * 1e6;
}

/** The mean of the atoms' masses, each by its share. */
export function meanU(element: Element): number {
  return ELEMENTS[element].reduce((sum, [, mass, share]) => sum + mass * share, 0);
}

/** Every isotope's place on the plate, mm from the slit, the lightest first. */
export function landingsMm(look: Look): number[] {
  return ELEMENTS[look.element].map(([, mass]) => 2000 * radiusM(mass, look.volts, look.tesla));
}

/** The place of the most frequent isotope in its element's list. */
export function strongest(element: Element): number {
  const shares = ELEMENTS[element].map(([, , share]) => share);
  return shares.indexOf(Math.max(...shares));
}

/** How many isotopes, from the lightest on, land on the plate with their whole line. */
export function onPlate(look: Look): number {
  return landingsMm(look).filter((d) => d + look.slit_mm / 2 <= 1000 * PLATE_M).length;
}

/** The separate lines on the plate: neighbours no more than the slit apart run into one band. */
function linesOn(look: Look): number {
  const places = landingsMm(look).slice(0, onPlate(look));
  if (places.length === 0) return 0;
  return 1 + places.slice(1).filter((d, k) => d - places[k] > look.slit_mm).length;
}

/** Atom `number` (from 0): its isotope's place in the list, and where in the slit it flies, −½ to ½. */
export function ion(element: Element, number: number): [number, number] {
  const pick = ((number + 0.5) * GOLDEN) % 1;
  const isotopes = ELEMENTS[element];
  let total = 0;
  let which = isotopes.length - 1;
  for (let k = 0; k < isotopes.length; k++) {
    total += isotopes[k][2];
    if (pick < total) {
      which = k;
      break;
    }
  }
  return [which, (((number + 0.5) * ROOT) % 1) - 0.5];
}

/** How many of the first `ions` atoms are of each isotope. */
export function counts(element: Element, ions: number): number[] {
  if (!(ions >= 0 && ions <= MOST_IONS)) throw new Error(`the page weighs naught to ${MOST_IONS} atoms`);
  const found = ELEMENTS[element].map(() => 0);
  for (let number = 0; number < ions; number++) found[ion(element, number)[0]] += 1;
  return found;
}

/** What the plate shows when `found` atoms of each isotope have landed: from, to (mm), and how many
 *  atoms' lines lie over one another there. */
export function profile(look: Look, found: readonly number[]): [number, number, number][] {
  const half = look.slit_mm / 2;
  const boxes = landingsMm(look)
    .slice(0, onPlate(look))
    .map((d, k) => [d - half, d + half, found[k]] as const);
  const edges = [...new Set(boxes.flatMap(([low, high]) => [low, high]))].sort((a, b) => a - b);
  const steps: [number, number, number][] = [];
  for (let k = 0; k + 1 < edges.length; k++) {
    const middle = (edges[k] + edges[k + 1]) / 2;
    const there = boxes.filter(([low, high]) => low < middle && middle < high);
    if (there.length > 0) steps.push([edges[k], edges[k + 1], there.reduce((sum, box) => sum + box[2], 0)]);
  }
  return steps;
}

function stateOf(look: Look, lines: number): MassspecFigures["state"] {
  const isotopes = ELEMENTS[look.element].length;
  if (onPlate(look) < isotopes) return "beyond";
  if (isotopes === 1) return "one";
  if (lines === 1) return "merged";
  return lines === isotopes ? "apart" : "partly";
}

function gapMm(look: Look): number | null {
  const shares = ELEMENTS[look.element].map(([, , share]) => share);
  if (shares.length === 1) return null;
  const places = landingsMm(look);
  const [first, second] = shares.map((_, k) => k).sort((a, b) => shares[b] - shares[a]);
  return Math.abs(places[second] - places[first]);
}

/** The page's numbers at `look`; those of one atom are the most frequent isotope's. */
export function figures(look: Look): MassspecFigures {
  checkLook(look);
  const at = strongest(look.element);
  const mass = ELEMENTS[look.element][at][1];
  const landing = landingsMm(look)[at];
  const lines = linesOn(look);
  return {
    state: stateOf(look, lines),
    lines,
    isotopes: ELEMENTS[look.element].length,
    weighed_u: weighU(landing / 1000, look.volts, look.tesla),
    mean_u: meanU(look.element),
    speed_km_s: speedMS(mass, look.volts) / 1000,
    landing_cm: landing / 10,
    half_turn_us: ((Math.PI * mass * U_KG) / (E_C * look.tesla)) * 1e6,
    gap_mm: gapMm(look),
    resolving: landing / (2 * look.slit_mm),
    tube_us: tubeUs(mass, look.volts),
  };
}
