/**
 * Why carrots are orange, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dye_colour.py` — the box, Kuhn's jump, the
 * cyanines' bare box, beta-carotene's band moved to it, the light that comes through,
 * its colour and name, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the chain grows, or the reader changes it, and molecule, glass, spectrum and
 * levels follow at once. Closed forms, no time loop. Not ported: the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

import { lamp, onScreen, seen, WAVELENGTHS_NM, type Rgb } from "./colour";

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const CHARGE_C = 1.602176634e-19;
const ELECTRON_KG = 9.1093837139e-31;

const BOND_NM = 0.139;
/** Kuhn's V₀, eV, fitted to `OPEN_CHAINS`; what a double bond in a ring counts, fitted to beta-carotene. */
export const GAP_EV = 1.9;
const RING_SHARE = 0.43;

/** The five open carotenes: double bonds in a row, the main absorption peak, nm. */
export const OPEN_CHAINS: readonly (readonly [number, number])[] = [
  [3, 286.0],
  [5, 348.0],
  [7, 403.0],
  [9, 440.0],
  [11, 472.0],
];
/** Lutein and beta-carotene: double bonds, those of them in rings, the peak, nm. */
export const RINGED: readonly (readonly [number, number, number])[] = [
  [10, 1, 445.0],
  [11, 2, 452.0],
];
/** Four thiacyanines: the pairs of carbons put between their ends, the peak, nm. */
export const CYANINES: readonly (readonly [number, number])[] = [
  [0, 423.0],
  [1, 557.0],
  [2, 650.0],
  [3, 758.0],
];

/** Beta-carotene's band in hexane, as a share of its peak, every 0.025 eV from 0.5 eV below it. */
const BAND_FROM_EV = -0.5;
const BAND_STEP_EV = 0.025;
// prettier-ignore
const BAND: readonly number[] = [
  0.0012, 0.0009, 0.0025, 0.0045, 0.0092, 0.0162, 0.0306, 0.0592, 0.1134, 0.2064,
  0.3431, 0.4999, 0.6508, 0.7575, 0.7971, 0.7832, 0.7714, 0.8011, 0.8761, 0.9505,
  0.9852, 0.9641, 0.9083, 0.8434, 0.7952, 0.7714, 0.7598, 0.74, 0.6927, 0.6289,
  0.5684, 0.5182, 0.4778, 0.4481, 0.4221, 0.3845, 0.3446, 0.3027, 0.271, 0.2452,
  0.2223, 0.2037, 0.1842, 0.1684, 0.1517, 0.1374, 0.1233, 0.1186, 0.1098, 0.1111,
  0.1041, 0.1033, 0.1024,
];
const PEAK_L_MOL_CM = 139_500.0;
const MOLE_G = 40 * 12.011 + 56 * 1.008;
const CARROT_G = 8.285e-3;
const DAYLIGHT = lamp(6500.0);

const CLEAR_BELOW = 0.2;
const RED_BELOW_DEG = 19.4;
const ORANGE_BELOW_DEG = 49.4;

/** The ends of what can be set: double bonds, rings, the amount of dye. */
export const BONDS = [3, 15] as const;
export const MOST_RINGS = 2;
export const AMOUNTS = [0.05, 3.0] as const;

/** The engine's `Setup`: double bonds in a row, those in end rings, how much dye (1 is a centimetre of carrot). */
export interface Setup {
  bonds: number;
  rings: number;
  amount: number;
}

type ColourName = "clear" | "yellow" | "orange" | "red";

/** The engine's `DyecolourFigures`. */
export interface DyecolourFigures {
  electrons: number;
  effective: number;
  length_nm: number;
  box_ev: number;
  gap_ev: number;
  jump_ev: number;
  wavelength_nm: number;
  box_nm: number;
  absorbance: number;
  colour: Rgb;
  name: ColourName;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ bonds, rings, amount }: Setup): void {
  if (!(Number.isInteger(bonds) && bonds >= BONDS[0] && bonds <= BONDS[1])) {
    throw new Error(`a chain has ${BONDS[0]} to ${BONDS[1]} double bonds`);
  }
  if (!(Number.isInteger(rings) && rings >= 0 && rings <= MOST_RINGS)) {
    throw new Error(`a chain has none to ${MOST_RINGS} rings`);
  }
  if (!(amount >= AMOUNTS[0] && amount <= AMOUNTS[1])) {
    throw new Error(`the amount of dye is ${AMOUNTS[0]} to ${AMOUNTS[1]}`);
  }
}

/** The light whose quantum has the energy `ev`, nm, and the other way round: the same rule. */
export function wavelengthNm(ev: number): number {
  return ((PLANCK_J_S * LIGHT_M_S) / (ev * CHARGE_C)) * 1e9;
}

/** The `k`-th energy in a box, eV. */
export function levelEv(k: number, lengthNm: number): number {
  return (k ** 2 * PLANCK_J_S ** 2) / (8 * ELECTRON_KG * (lengthNm * 1e-9) ** 2) / CHARGE_C;
}

function lengthOf(bonds: number): number {
  return (2 * bonds + 1) * BOND_NM;
}

/** The jump in the bare box, eV. */
export function boxEv(bonds: number): number {
  const long = lengthOf(bonds);
  return levelEv(bonds + 1, long) - levelEv(bonds, long);
}

/** Kuhn's jump, the gap included, eV. */
export function jumpEv(bonds: number): number {
  return GAP_EV * (1 - 1 / (2 * bonds)) + boxEv(bonds);
}

function effectiveBonds(bonds: number, rings: number): number {
  return bonds - rings * (1 - RING_SHARE);
}

/** What the bare box says a thiacyanine with `pairs` pairs of carbons put in swallows, nm. */
export function cyanineNm(pairs: number): number {
  const electrons = 6 + 2 * pairs;
  const long = electrons * BOND_NM;
  return wavelengthNm(levelEv(electrons / 2 + 1, long) - levelEv(electrons / 2, long));
}

function band(offEv: number): number {
  const pos = (offEv - BAND_FROM_EV) / BAND_STEP_EV;
  if (pos < 0) return 0;
  if (pos >= BAND.length - 1) return BAND[BAND.length - 1];
  const k = Math.trunc(pos);
  return BAND[k] + (pos - k) * (BAND[k + 1] - BAND[k]);
}

function absorbanceOf(amount: number): number {
  return (amount * PEAK_L_MOL_CM * CARROT_G) / MOLE_G / 0.1;
}

/** The share of the light of `nm` that comes through a dye whose jump is `ev`, `peak` its absorbance there. */
export function through(ev: number, peak: number, nm: number): number {
  return 10 ** (-peak * band(wavelengthNm(nm) - ev));
}

function colourThrough(ev: number, peak: number): Rgb {
  return onScreen(
    seen(
      DAYLIGHT,
      WAVELENGTHS_NM.map((nm) => through(ev, peak, nm)),
    ),
  );
}

/** Hue, degrees, and saturation, as Python's `colorsys.rgb_to_hsv` has them. */
function hueOf([r, g, b]: Rgb): { degrees: number; saturation: number } {
  const most = Math.max(r, g, b);
  const span = most - Math.min(r, g, b);
  if (span === 0) return { degrees: 0, saturation: 0 };
  let sixth = 4 + (r - g) / span;
  if (r === most) sixth = (g - b) / span;
  else if (g === most) sixth = 2 + (b - r) / span;
  return { degrees: ((sixth * 60) % 360) + (sixth < 0 ? 360 : 0), saturation: span / most };
}

function colourName(rgb: Rgb): ColourName {
  const { degrees, saturation } = hueOf(rgb);
  if (saturation < CLEAR_BELOW) return "clear";
  if (degrees < RED_BELOW_DEG || degrees > 180) return "red";
  return degrees < ORANGE_BELOW_DEG ? "orange" : "yellow";
}

export function figures(setup: Setup): DyecolourFigures {
  checkSetup(setup);
  const bonds = effectiveBonds(setup.bonds, setup.rings);
  const box = boxEv(bonds);
  const jump = jumpEv(bonds);
  const peak = absorbanceOf(setup.amount);
  const colour = colourThrough(jump, peak);
  return {
    electrons: 2 * setup.bonds,
    effective: bonds,
    length_nm: lengthOf(bonds),
    box_ev: box,
    gap_ev: jump - box,
    jump_ev: jump,
    wavelength_nm: wavelengthNm(jump),
    box_nm: wavelengthNm(box),
    absorbance: peak,
    colour,
    name: colourName(colour),
  };
}
