/**
 * One electron after another, in the browser: a port of
 * `backend/staunlabor/domain/experiments/electron_interference.py` — the electron's
 * wavelength and speed, the stripes on the film and their contrast once the way can
 * be known, the chance of a dot in each cell of the film, where electrons land, and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the film fills by the thousand a second, and the sliders expose it anew.
 * Where electrons land is one flat list, across and up in turn, instead of the
 * engine's pairs: 70 000 of them are drawn. A change to the model is made in Python
 * first.
 */

export const H_J_S = 6.62607015e-34;
export const CHARGE_C = 1.602176634e-19;
export const ELECTRON_KG = 9.1093837139e-31;
export const LIGHT_M_S = 299_792_458;
export const SLIT_NM = 62;
export const FILM_M = 1;
export const HALF_MM = 1;
export const CELLS = 2000;
export const EXPOSURES: readonly number[] = [10, 100, 3000, 20_000, 70_000];
export const LEAST_V = 100;
export const MOST_V = 50_000;
export const LEAST_NM = 150;
export const MOST_NM = 400;

const STEP = 0x6d2b79f5;
const REST_J = ELECTRON_KG * LIGHT_M_S * LIGHT_M_S;

/** The engine's `Setup`: the voltage, the slits' distance, how well the way can be known, which slits are open. */
export interface Setup {
  volts: number;
  spacing_nm: number;
  known: number;
  slits: "both" | "one";
}

/** The engine's `ElectronFigures`. */
export interface ElectronFigures {
  wavelength_pm: number;
  speed_km_s: number;
  stripe_mm: number;
  contrast: number;
  guess: number;
  bright: number;
}

function checkSetup({ volts, spacing_nm, known }: Setup): void {
  const within = (value: number, lowest: number, highest: number) =>
    Number.isFinite(value) && value >= lowest && value <= highest;
  if (!within(volts, LEAST_V, MOST_V)) throw new Error(`the voltage is ${LEAST_V} to ${MOST_V} V`);
  if (!within(spacing_nm, LEAST_NM, MOST_NM)) throw new Error(`the slits are ${LEAST_NM} to ${MOST_NM} nm apart`);
  if (!within(known, 0, 1)) throw new Error("the way is known from 0 to 1");
}

/** `λ = h/√(2meU(1 + eU/2mc²))`, in pm. */
export function wavelengthPm(volts: number): number {
  const energy = CHARGE_C * volts;
  return (H_J_S / Math.sqrt(2 * ELECTRON_KG * energy * (1 + energy / (2 * REST_J)))) * 1e12;
}

/** How fast an electron is after `volts`. */
export function speedKmS(volts: number): number {
  const gamma = 1 + (CHARGE_C * volts) / REST_J;
  return (LIGHT_M_S / 1000) * Math.sqrt(1 - 1 / (gamma * gamma));
}

const stripeMm = (setup: Setup) => (wavelengthPm(setup.volts) * FILM_M) / setup.spacing_nm;

/** `V = √(1 − D²)`, the most `D² + V² ≤ 1` allows; none with one slit shut. */
const contrast = (setup: Setup) => (setup.slits === "both" ? Math.sqrt(1 - setup.known * setup.known) : 0);

/** The middle of the film's cell `j`. */
const cellMm = (j: number) => HALF_MM * ((2 * j + 1) / CELLS - 1);

/** The chance of a dot in each cell, for an electron that lands on the film shown. */
export function chances(setup: Setup): Float64Array {
  checkSetup(setup);
  const wide = wavelengthPm(setup.volts) * FILM_M;
  const apart = stripeMm(setup);
  const v = contrast(setup);
  const found = new Float64Array(CELLS);
  let total = 0;
  for (let j = 0; j < CELLS; j++) {
    const x = cellMm(j);
    // No cell's middle is the film's: the turn is never naught.
    const turn = (Math.PI * SLIT_NM * x) / wide;
    found[j] = (Math.sin(turn) / turn) ** 2 * (1 + v * Math.cos((2 * Math.PI * x) / apart));
    total += found[j];
  }
  return found.map((p) => p / total);
}

/** Whether a place is nearer to a bright line than to a dark one, as they lie with both slits open. */
export function isBright(setup: Setup, xMm: number): boolean {
  return Math.cos((2 * Math.PI * xMm) / stripeMm(setup)) > 0;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Where `count` electrons land, from the `first`-th on: across the film in mm from
 * the middle and up it from 0 to 1, in turn. Two chance numbers each.
 */
export function land(found: Float64Array, seed: number, first: number, count: number): Float64Array {
  if (!(seed >= 0 && seed <= 0xffffffff && first >= 0 && count >= 0))
    throw new Error("a seed of 32 bits, and naught or more electrons");
  const sums = new Float64Array(CELLS);
  let sum = 0;
  for (let j = 0; j < CELLS; j++) sums[j] = sum += found[j];
  const dots = new Float64Array(2 * count);
  for (let i = 0; i < count; i++) {
    const aim = draw(seed, 2 * (first + i)) * sum;
    let [low, high] = [0, CELLS - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle] > aim) high = middle;
      else low = middle + 1;
    }
    dots[2 * i] = cellMm(low);
    dots[2 * i + 1] = draw(seed, 2 * (first + i) + 1);
  }
  return dots;
}

export function figures(setup: Setup): ElectronFigures {
  const found = chances(setup);
  return {
    wavelength_pm: wavelengthPm(setup.volts),
    speed_km_s: speedKmS(setup.volts),
    stripe_mm: stripeMm(setup),
    contrast: contrast(setup),
    guess: setup.slits === "both" ? (1 + setup.known) / 2 : 1,
    bright: found.reduce((sum, p, j) => (isBright(setup, cellMm(j)) ? sum + p : sum), 0),
  };
}
