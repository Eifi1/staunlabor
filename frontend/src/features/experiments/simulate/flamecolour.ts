/**
 * A pinch of salt turns the flame yellow, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flame_colours.py` — the metals' lines and bands,
 * the sodium mixed in, the panes of blue glass, the colour on the screen and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the flame is recoloured while the reader moves a slider. Sums only, no time
 * loop; the observer and the step to a screen's colour are `colour.ts`, as in the engine. A
 * change to the model is made in Python first.
 */

import { linearRgb, matching, onScreen, type Rgb } from "./colour";

const BOLTZMANN_EV_K = 8.617333262e-5;

/** The atoms' lines: the wavelength in air, nm; how often a second a lifted atom falls; the
 *  weight of the upper level; its energy, eV (NIST). */
const ATOMS = {
  sodium: [
    [588.995, 6.16e7, 4.0, 2.104429],
    [589.592, 6.14e7, 2.0, 2.102297],
  ],
  lithium: [
    [610.354, 5.7138e7, 4.0, 3.878608],
    [610.364, 6.8562e7, 6.0, 3.878613],
    [610.365, 1.1427e7, 4.0, 3.878608],
    [670.776, 3.6891e7, 4.0, 1.84786],
    [670.791, 3.689e7, 2.0, 1.847818],
  ],
  potassium: [
    [404.414, 1.15e6, 4.0, 3.064907],
    [404.721, 1.07e6, 2.0, 3.062581],
    [766.49, 3.779e7, 4.0, 1.617113],
    [769.896, 3.734e7, 2.0, 1.609958],
  ],
} as const satisfies Record<string, readonly (readonly [number, number, number, number])[]>;
type Atom = keyof typeof ATOMS;
const GROUND_WEIGHT = 2.0;

/** The molecules' bands, nm from and to: CaCl, SrCl, BaCl, CuOH and CuCl. */
const BANDS = {
  calcium: [
    [591, 599],
    [603, 608],
  ],
  strontium: [
    [617, 623],
    [627, 635],
    [640, 646],
  ],
  barium: [
    [511, 515],
    [524, 528],
    [530, 533],
  ],
  copper: [[535, 555]],
  copper_chloride: [[403, 456]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

export const METALS = [
  "lithium",
  "sodium",
  "potassium",
  "calcium",
  "strontium",
  "barium",
  "copper",
  "copper_chloride",
] as const;
export type Metal = (typeof METALS)[number];

const GLASS_FROM_NM = 400.0;
const GLASS_STEP_NM = 10.0;
/** The share of the light one pane of cobalt-blue glass lets through, every 10 nm from 400. */
const GLASS: readonly number[] = [
  0.917, 0.914, 0.909, 0.902, 0.893, 0.882, 0.865, 0.835, 0.793, 0.745, 0.703, 0.652, 0.606, 0.571, 0.574, 0.615, 0.636,
  0.594, 0.513, 0.451, 0.454, 0.47, 0.479, 0.474, 0.466, 0.473, 0.506, 0.569, 0.665, 0.764, 0.84, 0.883, 0.903, 0.912,
  0.917, 0.919,
];

export const MOST_SODIUM = 0.999;
export const MOST_PANES = 16;
export const COOLEST_K = 1500.0;
export const HOTTEST_K = 2700.0;

/** A light: each wavelength, nm, with its part of the brightness. */
export type Light = readonly (readonly [number, number])[];

/** The engine's `Look`. */
export interface Look {
  metal: Metal;
  sodium: number;
  panes: number;
  kelvin: number;
}

/** The engine's `FlameFigures`. */
export interface FlameFigures {
  sodium: number;
  sodium_behind: number;
  through: number;
  excited: number;
  atoms: number | null;
  colour: Rgb;
  colour_behind: Rgb;
}

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!METALS.includes(look.metal)) throw new Error("the metal is one of the eight on the page");
  if (!(look.sodium >= 0 && look.sodium <= MOST_SODIUM)) {
    throw new Error(`sodium has 0 to ${MOST_SODIUM} of the brightness`);
  }
  if (!(Number.isInteger(look.panes) && look.panes >= 0 && look.panes <= MOST_PANES)) {
    throw new Error(`there are 0 to ${MOST_PANES} whole panes`);
  }
  if (!(look.kelvin >= COOLEST_K && look.kelvin <= HOTTEST_K)) {
    throw new Error(`the flame has ${COOLEST_K} to ${HOTTEST_K} K`);
  }
}

const isAtom = (metal: Metal): metal is Atom => metal in ATOMS;

/** Atoms on a level for each on the lowest: Boltzmann. */
function lifted(weight: number, energyEv: number, kelvin: number): number {
  return (weight / GROUND_WEIGHT) * Math.exp(-energyEv / (BOLTZMANN_EV_K * kelvin));
}

/** The sodium atoms on the two levels that give the yellow light, for each on the lowest. */
function excited(kelvin: number): number {
  return ATOMS.sodium.reduce((sum, [, , g, energy]) => sum + lifted(g, energy, kelvin), 0);
}

/** How bright each line of one atom looks, in a unit all three share. */
function glow(atom: Atom, kelvin: number): [number, number][] {
  return ATOMS[atom].map(([nm, a, g, energy]) => [nm, (lifted(g, energy, kelvin) * a * matching(nm)[1]) / nm]);
}

const total = (light: Light) => light.reduce((sum, [, part]) => sum + part, 0);

/** The metal's light without any sodium, its brightness 1. */
function ownLight(metal: Metal, kelvin: number): Light {
  const raw: Light = isAtom(metal)
    ? glow(metal, kelvin)
    : BANDS[metal].flatMap(([low, high]) =>
        Array.from({ length: high - low }, (_, k): [number, number] => [low + k + 0.5, matching(low + k + 0.5)[1]]),
      );
  const whole = total(raw);
  return raw.map(([nm, part]) => [nm, part / whole]);
}

/** The flame without a glass, its brightness 1: the metal's light and sodium's. */
export function bare(look: Look): Light {
  if (look.metal === "sodium") return ownLight("sodium", look.kelvin);
  return [
    ...ownLight(look.metal, look.kelvin).map(([nm, part]): [number, number] => [nm, part * (1 - look.sodium)]),
    ...ownLight("sodium", look.kelvin).map(([nm, part]): [number, number] => [nm, part * look.sodium]),
  ];
}

/** The share of the light at `nm` that one pane lets through. */
function transmittance(nm: number): number {
  const pos = Math.min(Math.max((nm - GLASS_FROM_NM) / GLASS_STEP_NM, 0.0), GLASS.length - 1);
  const k = Math.min(Math.trunc(pos), GLASS.length - 2);
  return GLASS[k] + (pos - k) * (GLASS[k + 1] - GLASS[k]);
}

/** `light` after `panes` panes. */
export function behind(light: Light, panes: number): Light {
  return light.map(([nm, part]) => [nm, part * transmittance(nm) ** panes]);
}

/** The light's colour on the screen, as bright as the screen has it. */
function screen(light: Light): Rgb {
  let x = 0.0;
  let y = 0.0;
  let z = 0.0;
  for (const [nm, part] of light) {
    const [mx, my, mz] = matching(nm);
    x += (part * mx) / my;
    y += part;
    z += (part * mz) / my;
  }
  const rgb = linearRgb([x, y, z]);
  const top = Math.max(...rgb);
  return onScreen(rgb.map((c) => c / top));
}

/** The page's numbers for `look`. */
export function figures(look: Look): FlameFigures {
  checkLook(look);
  const flame = bare(look);
  const seen = behind(flame, look.panes);
  const through = total(seen);
  const alone = look.metal === "sodium";
  const share = alone ? 1.0 : look.sodium;
  const yellow = total(behind(ownLight("sodium", look.kelvin), look.panes));
  let atoms: number | null = null;
  if (isAtom(look.metal) && !alone && share > 0) {
    const each = total(glow("sodium", look.kelvin)) / total(glow(look.metal, look.kelvin));
    atoms = (each * (1 - share)) / share;
  }
  return {
    sodium: share,
    sodium_behind: (share * yellow) / through,
    through,
    excited: excited(look.kelvin),
    atoms,
    colour: screen(flame),
    colour_behind: screen(seen),
  };
}
