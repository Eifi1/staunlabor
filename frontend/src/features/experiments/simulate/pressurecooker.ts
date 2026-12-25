/**
 * Two pots of potatoes, one with its lid locked, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pressure_cooking.py` (where water boils under a pressure, how fast the potato
 * softens, the heat's way into a cube, the minutes until it is done, the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and watches both cubes cook, and the drawing and the charts follow at once.
 * The air outside is the Magdeburg hemispheres' standard atmosphere, as in the engine. A change to the model is made in
 * Python first.
 */

import { outsidePa, SEA_PA } from "./magdeburg";

export const GAS = 8.314462618;
export const ICE_K = 273.15;
export const VAPORISATION_J = 40_660.0;
export const NORMAL_C = 100.0;
export const BAR_PA = 100_000.0;
export const SOFTENING_PER_MIN = 7.49e19;
export const SOFTENING_K = 17_400.0;
export const DONE = 0.9;
export const DIFFUSIVITY_CM2_MIN = 0.09;
export const PLACE = 0.55;
export const TOO_COOL_C = 85.0;
export const START_C = 20.0;
export const MOST_BAR = 1.2;
export const LEAST_EDGE_CM = 0.5;
export const MOST_EDGE_CM = 5.0;
export const MOST_HEIGHT_M = 4806.0;
export const FOURIER_STEP = 0.02;
export const FOURIER_END = 12.0;
export const TERM_FLOOR = 1e-18;

/** The engine's `Cooker`: the valve's pressure over the air outside, bar, the cubes' edge, cm, the kitchen's height, m. */
export interface Cooker {
  valve_bar: number;
  edge_cm: number;
  height_m: number;
}

/** The engine's `PotFigures`. */
export interface PotFigures {
  pressure_pa: number;
  water_c: number;
  done_min: number;
  at_once_min: number;
}

/** The engine's `CookerFigures`. */
export interface CookerFigures {
  open: PotFigures;
  locked: PotFigures;
  chemistry: number;
  sooner: number;
}

function check(cooker: Cooker): void {
  const { valve_bar, edge_cm, height_m } = cooker;
  if (!(valve_bar >= 0 && valve_bar <= MOST_BAR)) {
    throw new Error(`the valve opens at naught to ${MOST_BAR} bar over the air outside`);
  }
  if (!(edge_cm >= LEAST_EDGE_CM && edge_cm <= MOST_EDGE_CM)) {
    throw new Error(`the cubes are ${LEAST_EDGE_CM} to ${MOST_EDGE_CM} cm`);
  }
  if (!(height_m >= 0 && height_m <= MOST_HEIGHT_M)) {
    throw new Error(`the kitchen lies 0 to ${MOST_HEIGHT_M} m up`);
  }
}

export function boilsC(pressurePa: number): number {
  if (!(pressurePa > 0)) throw new Error("some pressure on the water");
  const normal = 1 / (NORMAL_C + ICE_K);
  return 1 / (normal - (GAS * Math.log(pressurePa / SEA_PA)) / VAPORISATION_J) - ICE_K;
}

export function ratePerMin(celsius: number): number {
  return SOFTENING_PER_MIN * Math.exp(-SOFTENING_K / (celsius + ICE_K));
}

function atOnceMin(celsius: number): number {
  return -Math.log(1 - DONE) / ratePerMin(celsius);
}

/** What is left of the start's difference from the water in a plate, at `place` of the way from its middle to a face. */
function slab(place: number, fourier: number): number {
  if (fourier === 0) return place < 1 ? 1 : 0;
  let total = 0;
  for (let n = 0; ; n += 1) {
    const root = (n + 0.5) * Math.PI;
    const fade = Math.exp(-root * root * fourier);
    if (fade < TERM_FLOOR) return total;
    total += ((n % 2 === 0 ? 2 : -2) * Math.cos(root * place) * fade) / root;
  }
}

/** How warm the cube is on the cut through its middle, at the shares `x` and `y` of the way to its faces, °C. */
export function insideC(edgeCm: number, waterC: number, minutes: number, x: number, y: number): number {
  if (!(minutes >= 0)) throw new Error("the time counts from the potatoes going in");
  if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) throw new Error("a place from the middle (0) to a face (1)");
  let fourier = (DIFFUSIVITY_CM2_MIN * minutes) / (edgeCm / 2) ** 2;
  if (fourier > 0 && fourier < FOURIER_STEP / 100) fourier = FOURIER_STEP / 100;
  const left = slab(x, fourier) * slab(y, fourier) * slab(0, fourier);
  return waterC + (START_C - waterC) * left;
}

/** The softening rate at the standing place summed from `begin` to `end` minutes, by Simpson's rule. */
function piece(edgeCm: number, waterC: number, begin: number, end: number): number {
  const [a, b, c] = [begin, (begin + end) / 2, end].map((t) => ratePerMin(insideC(edgeCm, waterC, t, PLACE, 0)));
  return ((end - begin) * (a + 4 * b + c)) / 6;
}

const PIECES = Math.round(FOURIER_END / FOURIER_STEP);
const stepMin = (edgeCm: number) => (FOURIER_STEP * (edgeCm / 2) ** 2) / DIFFUSIVITY_CM2_MIN;

/** The share of the softening the cube has behind it after `minutes`. */
export function softened(edgeCm: number, waterC: number, minutes: number): number {
  const step = stepMin(edgeCm);
  const settled = Math.min(minutes, step * PIECES);
  const whole = Math.floor(settled / step);
  let total = 0;
  for (let k = 0; k < whole; k += 1) total += piece(edgeCm, waterC, k * step, (k + 1) * step);
  total += piece(edgeCm, waterC, whole * step, settled) + (minutes - settled) * ratePerMin(waterC);
  return 1 - Math.exp(-total);
}

/** The minutes until the cube is properly cooked. */
function doneMin(edgeCm: number, waterC: number): number {
  const step = stepMin(edgeCm);
  const need = -Math.log(1 - DONE);
  let total = 0;
  for (let k = 0; k < PIECES; k += 1) {
    const more = piece(edgeCm, waterC, k * step, (k + 1) * step);
    if (total + more >= need) {
      let [low, high] = [k * step, (k + 1) * step];
      for (let i = 0; i < 50; i += 1) {
        const middle = (low + high) / 2;
        if (total + piece(edgeCm, waterC, k * step, middle) < need) low = middle;
        else high = middle;
      }
      return high;
    }
    total += more;
  }
  return PIECES * step + (need - total) / ratePerMin(waterC);
}

function pot(edgeCm: number, pressurePa: number): PotFigures {
  const water = boilsC(pressurePa);
  return {
    pressure_pa: pressurePa,
    water_c: water,
    done_min: doneMin(edgeCm, water),
    at_once_min: atOnceMin(water),
  };
}

/** The page's numbers for `cooker`. */
export function figures(cooker: Cooker): CookerFigures {
  check(cooker);
  const air = outsidePa(cooker.height_m);
  const open = pot(cooker.edge_cm, air);
  const locked = pot(cooker.edge_cm, air + cooker.valve_bar * BAR_PA);
  return {
    open,
    locked,
    chemistry: open.at_once_min / locked.at_once_min,
    sooner: open.done_min / locked.done_min,
  };
}
