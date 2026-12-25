/**
 * The oldest light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cosmic_background.py` —
 * the glow stretched with space, its temperature, its photons and its age, how an eye would see it, and the black body laid
 * over FIRAS's points — held to it by `simulate.test.ts`.
 *
 * Why here: space grows at sixty frames a second. Planck's constants are the heat picture's port (`thermal.ts`), the colour
 * is the glowing body's (`glow.ts`), as in the engine. A change to the model is made in Python first.
 */

import { tristimulus, WAVELENGTHS_NM } from "./colour";
import { DRAPER_K } from "./glow";
import { PLANCK } from "./hubble";
import { C1, C2, exitanceWM2, LIGHT_C, peakM, spectralRadiance, WIEN_X } from "./thermal";

/** One over 1 km/s per Mpc, in thousand million years, and Planck's share of matter, as in `hubble.ts`. */
const HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16;
const OMEGA_M = 0.315;

const TODAY_K = 2.72548;
/** How many times all distances have grown since the light went free. */
export const TODAY = 1089;
const G = 6.6743e-11;
const ZETA_3 = 1.2020569031595942;
const NEUTRINOS = ((3.046 * 7) / 8) * (4 / 11) ** (4 / 3);
const MICROWAVE_M = 1e-3;
const STEPS = 400;
const MOST_X = 700;

/** The black body the visitor lays over the measured points, K. */
export const LEAST_GUESS = 2.3;
export const MOST_GUESS = 3.2;

/** FIRAS: waves per centimetre, brightness in MJy/sr, its uncertainty in kJy/sr. */
export const FIRAS: readonly (readonly [number, number, number])[] = [
  [2.27, 200.723, 14],
  [2.72, 249.508, 19],
  [3.18, 293.024, 25],
  [3.63, 327.77, 23],
  [4.08, 354.081, 22],
  [4.54, 372.079, 21],
  [4.99, 381.493, 18],
  [5.45, 383.478, 18],
  [5.9, 378.901, 16],
  [6.35, 368.833, 14],
  [6.81, 354.063, 13],
  [7.26, 336.278, 12],
  [7.71, 316.076, 11],
  [8.17, 293.924, 10],
  [8.62, 271.432, 11],
  [9.08, 248.239, 12],
  [9.53, 225.94, 14],
  [9.98, 204.327, 16],
  [10.44, 183.262, 18],
  [10.89, 163.83, 22],
  [11.34, 145.75, 22],
  [11.8, 128.835, 23],
  [12.25, 113.568, 23],
  [12.71, 99.451, 23],
  [13.16, 87.036, 22],
  [13.61, 75.876, 21],
  [14.07, 65.766, 20],
  [14.52, 57.008, 19],
  [14.97, 49.223, 19],
  [15.43, 42.267, 19],
  [15.88, 36.352, 21],
  [16.34, 31.062, 23],
  [16.79, 26.58, 26],
  [17.24, 22.644, 28],
  [17.7, 19.255, 30],
  [18.15, 16.391, 32],
  [18.61, 13.811, 33],
  [19.06, 11.716, 35],
  [19.51, 9.921, 41],
  [19.97, 8.364, 55],
  [20.42, 7.087, 88],
  [20.87, 5.801, 155],
  [21.33, 4.523, 282],
];

type Era = "glowing" | "infrared" | "microwave" | "today";

/** The engine's `Look`. */
export interface Look {
  stretch: number;
  guess_k: number;
}

/** The engine's `CosmicFigures`. */
export interface CosmicFigures {
  era: Era;
  temperature_k: number;
  age_yr: number;
  peak_m: number;
  photons_cm3: number;
  light: number;
  misfit_percent: number;
}

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!(look.stretch >= 1 && look.stretch <= TODAY)) {
    throw new Error(`space has grown 1 to ${TODAY} times since the light went free`);
  }
  if (!(look.guess_k >= LEAST_GUESS && look.guess_k <= MOST_GUESS)) {
    throw new Error(`the black body laid over the points has ${LEAST_GUESS} to ${MOST_GUESS} K`);
  }
}

/** The glow's temperature when all distances had grown `stretch` times, K. */
export function temperatureK(stretch: number): number {
  return (TODAY_K * TODAY) / stretch;
}

function photonsCm3(tK: number): number {
  return 16 * Math.PI * ZETA_3 * (tK / C2) ** 3 * 1e-6;
}

function radiationShare(): number {
  const h0 = PLANCK / (HUBBLE_GYR * 3.15576e16);
  const energy = (4 * exitanceWM2(TODAY_K)) / LIGHT_C;
  return (energy * (1 + NEUTRINOS)) / ((3 * (h0 * LIGHT_C) ** 2) / (8 * Math.PI * G));
}
const RADIATION = radiationShare();

function ageYr(stretch: number): number {
  const dark = 1 - OMEGA_M - RADIATION;
  const end = Math.sqrt(stretch / TODAY);
  const h = end / STEPS;
  const slope = (u: number) => (2 * u ** 3) / Math.sqrt(RADIATION + OMEGA_M * u ** 2 + dark * u ** 8);
  let total = slope(0) + slope(end);
  for (let k = 1; k < STEPS; k++) total += (k % 2 ? 4 : 2) * slope(k * h);
  return ((((total * h) / 3) * HUBBLE_GYR) / PLANCK) * 1e9;
}

/** Planck's light per wavelength, its highest value taken as 1. */
export function hill(wavelengthM: number, tK: number): number {
  const x = C2 / (wavelengthM * tK);
  if (x > MOST_X) return 0;
  return ((x / WIEN_X) ** 5 * Math.expm1(WIEN_X)) / Math.expm1(x);
}

/** Planck's light per frequency at so many waves a centimetre, MJy/sr. */
export function brightnessMjy(wavesCm: number, tK: number): number {
  const wavesM = 100 * wavesCm;
  return ((C1 * wavesM ** 3) / LIGHT_C / Math.expm1((C2 * wavesM) / tK)) * 1e20;
}

function misfitPercent(guessK: number): number {
  const squares = FIRAS.reduce((sum, [waves, mjy]) => sum + (mjy - brightnessMjy(waves, guessK)) ** 2, 0);
  return (100 * Math.sqrt(squares / FIRAS.length)) / Math.max(...FIRAS.map(([, mjy]) => mjy));
}

const tristimulusAt = (tK: number) => tristimulus(WAVELENGTHS_NM.map((nm) => spectralRadiance(nm * 1e-9, tK) * 1e-9));
const DIM = tristimulusAt(DRAPER_K)[1];
const FULL = Math.log(tristimulusAt(temperatureK(1))[1] / DIM);

function lightDrawn(tK: number): number {
  return tK <= DRAPER_K ? 0 : Math.log(tristimulusAt(tK)[1] / DIM) / FULL;
}

function eraOf(stretch: number): Era {
  if (stretch === TODAY) return "today";
  const tK = temperatureK(stretch);
  if (tK > DRAPER_K) return "glowing";
  return peakM(tK) < MICROWAVE_M ? "infrared" : "microwave";
}

/** The page's numbers. */
export function figures(look: Look): CosmicFigures {
  checkLook(look);
  const tK = temperatureK(look.stretch);
  return {
    era: eraOf(look.stretch),
    temperature_k: tK,
    age_yr: ageYr(look.stretch),
    peak_m: peakM(tK),
    photons_cm3: photonsCm3(tK),
    light: lightDrawn(tK),
    misfit_percent: misfitPercent(look.guess_k),
  };
}
