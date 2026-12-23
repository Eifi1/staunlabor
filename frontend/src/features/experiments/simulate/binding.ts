/**
 * Why the sun shines, in the browser: a port of
 * `backend/staunlabor/domain/experiments/binding_energy.py`: the measured masses
 * of the lightest nuclides (`nuclide-masses.ts`), what comes free when pieces
 * become one nucleus or one falls apart, a nucleon's binding energy, and the drop's
 * five terms, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the nucleus's size and the scales follow at once. Not
 * ported: the sun's accounts, the fission with loose neutrons and the size from which
 * halves pay, which the page only states. A change to the model is made in Python first.
 */

import { LIGHTEST, SYMBOLS } from "./nuclide-masses";

export const U_MEV = 931.49410242;
export const LIGHT_M_S = 299_792_458.0;
export const NEUTRON_KEV = 8071.31806;
export const MOST = LIGHTEST.length;
export const FEWEST = 4;
export const MOST_PIECES = 4;
export const VOLUME = 15.8;
export const SURFACE = 18.3;
export const REPULSION = 0.714;
export const UNEQUAL = 23.2;
export const PAIRS = 12.0;
export const COAL_T_J = 29.3076e9;

export type Way = "join" | "split";

/** The engine's `Nuclei`: the nucleons in all, the pieces, joined or split. */
export interface Nuclei {
  nucleons: number;
  pieces: number;
  way: Way;
}

/** The engine's `BindingFigures`. */
export interface BindingFigures {
  before_u: number;
  after_u: number;
  energy_mev: number;
  share: number;
  small_mev: number;
  big_mev: number;
  coal_t: number;
}

/** The engine's `Drop`. */
export interface Drop {
  volume: number;
  surface: number;
  repulsion: number;
  unequal: number;
  pairs: number;
}

function whole(n: number, low: number, high: number, what: string): void {
  if (!Number.isInteger(n) || n < low || n > high) throw new Error(`${what} ${low} to ${high}`);
}

export function protons(a: number): number {
  whole(a, 1, MOST, "a nucleus here has");
  return LIGHTEST[a - 1][0];
}

function excessMev(a: number): number {
  whole(a, 1, MOST, "a nucleus here has");
  return LIGHTEST[a - 1][1] / 1000;
}

function massU(a: number): number {
  return a + excessMev(a) / U_MEV;
}

export function boundMev(a: number): number {
  const z = protons(a);
  return (z * excessMev(1) + ((a - z) * NEUTRON_KEV) / 1000 - excessMev(a)) / a;
}

export function drop(a: number, z: number): Drop {
  whole(a, 1, 300, "the drop has");
  whole(z, 0, a, "of its nucleons, protons are");
  const pair = a % 2 ? 0 : z % 2 === 0 ? 1 : -1;
  return {
    volume: VOLUME,
    surface: SURFACE * a ** (-1 / 3),
    repulsion: REPULSION * z * (z - 1) * a ** (-4 / 3),
    unequal: (UNEQUAL * (a - 2 * z) ** 2) / a ** 2,
    pairs: pair * PAIRS * a ** -1.5,
  };
}

/** The nucleons shared out over the pieces, the larger first. */
export function parts(nucleons: number, pieces: number): number[] {
  whole(pieces, 2, MOST_PIECES, "the pieces are");
  whole(nucleons, pieces, MOST, "a nucleus here has");
  const size = Math.floor(nucleons / pieces);
  return Array.from({ length: pieces }, (_, k) => size + (k < nucleons % pieces ? 1 : 0));
}

const sum = (values: readonly number[]) => values.reduce((all, one) => all + one, 0);

/** The page's numbers for `n`. */
export function figures(n: Nuclei): BindingFigures {
  whole(n.nucleons, FEWEST, MOST, "a nucleus here has");
  if (n.way !== "join" && n.way !== "split") throw new Error("nuclei are joined or split");
  const small = parts(n.nucleons, n.pieces);
  const piecesU = sum(small.map(massU));
  const wholeU = massU(n.nucleons);
  const q = sum(small.map(excessMev)) - excessMev(n.nucleons);
  const [before, after, energy] = n.way === "join" ? [piecesU, wholeU, q] : [wholeU, piecesU, -q];
  const share = energy / U_MEV / before;
  return {
    before_u: before,
    after_u: after,
    energy_mev: energy,
    share,
    small_mev: sum(small.map((a) => a * boundMev(a))) / n.nucleons,
    big_mev: boundMev(n.nucleons),
    coal_t: (Math.abs(share) * 1e-3 * LIGHT_M_S ** 2) / COAL_T_J,
  };
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** The nuclide's name as it is written, ⁴He: the nucleons before the element's symbol. */
export function nameOf(a: number): string {
  const digits = [...String(a)].map((digit) => SUPERSCRIPTS[Number(digit)]).join("");
  return `${digits}${SYMBOLS[protons(a) - 1]}`;
}
