/**
 * The colour comes from the size, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_dots.py` — the measured curve from
 * a grain's diameter to its wavelength, the levels of a box, the box's energy, the
 * shape of its waves, the atoms, a colour's name and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the grain grows, or the reader pulls its size, and vial, box and
 * figures follow at once. Closed forms and one halving, no time loop: how fast the
 * grain grows is the picture's. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const CHARGE_C = 1.602176634e-19;
const AVOGADRO = 6.02214076e23;
const ELECTRON_KG = 9.1093837139e-31;
const ELECTRIC_F_M = 8.8541878188e-12;

/** Cadmium selenide: the large crystal's gap, eV; what electron and hole weigh in it, in electron masses. */
export const GAP_EV = 1.74;
const ELECTRON_SHARE = 0.13;
const HOLE_SHARE = 0.45;
const SCREENING = 10.6;
const DENSITY_G_CM3 = 5.81;
const CADMIUM_G = 112.414;
const SELENIUM_G = 78.971;

/** Yu and others' fit, the highest power first, and the wavelengths between which it is turned round. */
const SIZING = [1.6122e-9, -2.6575e-6, 1.6242e-3, -0.4277, 41.57] as const;
const FROM_NM = 400.0;
const TO_NM = 680.0;

const LEAST_SIZE = 1.6;
const MOST_SIZE = 10.0;

/** Six vials of a maker's catalogue: the wavelength sent out, nm, and the grains' diameter from and to, nm. */
export const CATALOGUE: readonly (readonly [number, number, number])[] = [
  [480.0, 2.1, 2.3],
  [520.0, 2.4, 2.6],
  [560.0, 3.0, 3.5],
  [590.0, 4.0, 4.3],
  [610.0, 4.7, 5.2],
  [640.0, 6.2, 7.7],
];

/** Three samples of 2007: the diameter under the microscope, the wavelengths swallowed and sent out, nm. */
export const SAMPLES: readonly (readonly [number, number, number])[] = [
  [2.0, 468.0, 478.0],
  [2.7, 533.0, 549.0],
  [3.5, 563.0, 598.0],
];
export const SAMPLE_SPREAD = 0.2;

const COLOURS = [
  ["violet", 445.0],
  ["blue", 495.0],
  ["green", 565.0],
  ["yellow", 585.0],
  ["orange", 615.0],
  ["red", 750.0],
] as const;
type Colour = (typeof COLOURS)[number][0];

/** The engine's `Grain`: its diameter, nm. */
export interface Grain {
  size_nm: number;
}

/** The engine's `QuantumdotFigures`. */
export interface QuantumdotFigures {
  wavelength_nm: number;
  colour: Colour;
  quantum_ev: number;
  electron_ev: number;
  hole_ev: number;
  pull_ev: number;
  box_ev: number;
  box_nm: number;
  over_ev: number;
  atoms: number;
}

/** The engine's `Grain.__post_init__`: the same bounds, the same refusal. */
function checkGrain(grain: Grain): void {
  if (!(grain.size_nm >= LEAST_SIZE && grain.size_nm <= MOST_SIZE)) {
    throw new Error(`a grain is ${LEAST_SIZE} to ${MOST_SIZE} nm across`);
  }
}

/** One quantum's energy for a wavelength, eV, and the wavelength for an energy, nm: the same rule. */
export function quantumEv(wavelengthNm: number): number {
  return (PLANCK_J_S * LIGHT_M_S) / (wavelengthNm * 1e-9) / CHARGE_C;
}

function measuredSizeNm(wavelengthNm: number): number {
  let size = 0;
  for (const factor of SIZING) size = size * wavelengthNm + factor;
  return size;
}

export function measuredNm(sizeNm: number): number {
  let low = FROM_NM;
  let high = TO_NM;
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (measuredSizeNm(middle) < sizeNm) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function levelEv(massShare: number, lengthNm: number, n = 1): number {
  return (n ** 2 * PLANCK_J_S ** 2) / (8 * massShare * ELECTRON_KG * (lengthNm * 1e-9) ** 2) / CHARGE_C;
}

/** The electron's `n`-th round level in a grain, over the gap's upper edge, eV. */
export function electronEv(sizeNm: number, n: number): number {
  return levelEv(ELECTRON_SHARE, sizeNm / 2, n);
}

function pullEv(sizeNm: number): number {
  return (1.8 * CHARGE_C) / (((4 * Math.PI * ELECTRIC_F_M * SCREENING * sizeNm) / 2) * 1e-9);
}

export function boxEv(sizeNm: number): number {
  const radius = sizeNm / 2;
  return GAP_EV + levelEv(ELECTRON_SHARE, radius) + levelEv(HOLE_SHARE, radius) - pullEv(sizeNm);
}

/** The `n`-th round wave at the share `part` of the way from the middle to the wall. */
export function wave(part: number, n = 1): number {
  const turn = n * Math.PI * Math.abs(part);
  return turn === 0 ? 1 : Math.sin(turn) / turn;
}

function atomsIn(sizeNm: number): number {
  const volumeCm3 = (Math.PI / 6) * (sizeNm * 1e-7) ** 3;
  return ((2 * volumeCm3 * DENSITY_G_CM3) / (CADMIUM_G + SELENIUM_G)) * AVOGADRO;
}

function colourOf(wavelengthNm: number): Colour {
  return (COLOURS.find(([, end]) => wavelengthNm < end) ?? COLOURS[COLOURS.length - 1])[0];
}

export function figures(grain: Grain): QuantumdotFigures {
  checkGrain(grain);
  const size = grain.size_nm;
  const wavelength = measuredNm(size);
  const quantum = quantumEv(wavelength);
  const box = boxEv(size);
  return {
    wavelength_nm: wavelength,
    colour: colourOf(wavelength),
    quantum_ev: quantum,
    electron_ev: electronEv(size, 1),
    hole_ev: levelEv(HOLE_SHARE, size / 2),
    pull_ev: pullEv(size),
    box_ev: box,
    box_nm: quantumEv(box),
    over_ev: box - quantum,
    atoms: atomsIn(size),
  };
}
