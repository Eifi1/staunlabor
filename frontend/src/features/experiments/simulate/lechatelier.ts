/**
 * The reaction that runs back, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/equilibrium_shift.py` (the equilibrium
 * constant, the mixture, the gas's temperature over one run, its colour and the
 * page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the piston moves frame by frame and the gas's colour with it, and
 * the chart follows the sliders at once. A change to the model is made in
 * Python first.
 */

import { WAVELENGTHS_NM, lamp, onScreen, seen, type Rgb } from "./colour";

export const H_SINGLE = 33_100.0;
export const H_PAIR = 9_080.0;
export const S_SINGLE = 240.04;
export const S_PAIR = 304.38;
export const DELTA_H = 2 * H_SINGLE - H_PAIR;
export const DELTA_S = 2 * S_SINGLE - S_PAIR;
export const CP_SINGLE = 36.974;
export const GAS = 8.314462618;
export const AVOGADRO = 6.02214076e23;
export const ICE_K = 273.15;
export const BAR = 1e5;
export const CV_NITROGEN = 2.5 * GAS;
export const FILLED_C = 25.0;
export const FILLED_BAR = 1.0;
export const BROWN_BAR = 0.2;
export const WIDE_CM = 3.0;
export const LONG_CM = 6.0;
export const COOLING_S = 0.5;
export const JOIN_LOW = 1.4e-33;
export const JOIN_HIGH = 8.3e-13;
export const CROSS_FROM_NM = 400;
export const CROSS_SECTIONS: readonly number[] = [
  64.8, 60.2, 63.406, 64.382, 59.082, 61.583, 56.791, 56.529, 56.15, 51.184, 53.89, 49.212, 45.651, 45.677, 39.168,
  40.399, 35.118, 30.883, 32.907, 29.589, 25.038, 25.586, 25.6, 21.099, 18.183, 19.775, 18.213, 14.958, 13.171, 14.426,
  13.152, 10.47, 9.257, 9.786, 9.399, 7.716, 5.983, 5.7, 6.23, 5.623, 4.627, 3.586, 3.379, 3.618, 3.426, 2.943, 2.333,
  1.874, 1.827, 1.999, 1.889, 1.518, 1.124, 1.03, 1.125, 1.176, 1.101, 0.916, 0.704, 0.51, 0.474,
];
export const LAMP_K = 6500.0;
export const GREEN_NM = 550;
export const VOLUMES = [0.4, 0.9] as const;
export const PRESSES_S = [0.2, 10.0] as const;
export const WALLS_C = [15.0, 80.0] as const;
export const REST_S = 10.0;
const MOVING = 60;
const RESTING = 200;

/** The engine's `Setup`: the volume pressed to, the piston's time, the glass, let go or pressed, the moment. */
export interface Setup {
  volume: number;
  press_s: number;
  wall_c: number;
  release: boolean;
  seconds: number;
}

/** The engine's `Course`: the gas's temperature, K, at the end of every step of a run. */
export interface Course {
  times: number[];
  kelvins: number[];
}

/** The engine's `ShiftFigures`. */
export interface ShiftFigures {
  volume: number;
  celsius: number;
  bar: number;
  constant_bar: number;
  single: number;
  single_share: number;
  green: number;
  colour: Rgb;
  denser: number;
  extreme: number;
  settled: number;
  extreme_c: number;
  catching_up_s: number;
}

const between = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.volume, VOLUMES)) {
    throw new Error(`the gas is pressed to ${VOLUMES[0]} to ${VOLUMES[1]} of its volume`);
  }
  if (!between(s.press_s, PRESSES_S)) throw new Error(`the piston takes ${PRESSES_S[0]} to ${PRESSES_S[1]} s`);
  if (!between(s.wall_c, WALLS_C)) throw new Error(`the glass is ${WALLS_C[0]} to ${WALLS_C[1]} °C warm`);
  if (!between(s.seconds, [0, s.press_s + REST_S])) {
    throw new Error(`the gas is followed until ${REST_S} s after the piston stands`);
  }
}

function constantBar(kelvin: number): number {
  return Math.exp(-DELTA_H / (GAS * kelvin) + DELTA_S / GAS);
}

function constantMolM3(kelvin: number): number {
  return (constantBar(kelvin) * BAR) / (GAS * kelvin);
}

/** NO₂ and N₂O₄ at equilibrium, mol/m³, where `units` mol/m³ of NO₂ are there, single or in pairs. */
export function mixture(kelvin: number, units: number): [number, number] {
  const k = constantMolM3(kelvin);
  const single = (2 * units) / (1 + Math.sqrt(1 + (8 * units) / k));
  return [single, (units - single) / 2];
}

function filled(): [number, number] {
  const kelvin = FILLED_C + ICE_K;
  const k = constantBar(kelvin);
  const singleBar = (Math.sqrt(k * k + 4 * k * BROWN_BAR) - k) / 2;
  const perBar = BAR / (GAS * kelvin);
  return [(2 * BROWN_BAR - singleBar) * perBar, (FILLED_BAR - BROWN_BAR) * perBar];
}

export const [UNITS, NITROGEN] = filled();

function heatCapacity(single: number, pair: number): number {
  return NITROGEN * CV_NITROGEN + single * (CP_SINGLE - GAS) + pair * (2 * CP_SINGLE - GAS);
}

export const LOSS = heatCapacity(...mixture(FILLED_C + ICE_K, UNITS)) / COOLING_S;

function warming(kelvin: number, volume: number, speed: number, wallK: number): number {
  const units = UNITS / volume;
  const [single, pair] = mixture(kelvin, units);
  const part = DELTA_H - GAS * kelvin;
  const stiff = 2 / single + 1 / (2 * pair);
  const perKelvin = (volume * part) / (GAS * kelvin * kelvin) / stiff;
  const perVolume = single - units / (2 * pair) / stiff;
  const pressure = (NITROGEN / volume + single + pair) * GAS * kelvin;
  const capacity = heatCapacity(single * volume, pair * volume) + (perKelvin * part) / 2;
  return -(((perVolume * part) / 2 + pressure) * speed + LOSS * (kelvin - wallK)) / capacity;
}

/** The volume's share while the piston moves evenly, and after. */
export function volumeAt(setup: Setup, seconds: number): number {
  const done = Math.min(1, seconds / setup.press_s);
  const [start, end] = setup.release ? [setup.volume, 1] : [1, setup.volume];
  return start + (end - start) * done;
}

/** One pressing or letting go, from the gas settled at the glass's temperature. */
export function course(setup: Setup): Course {
  checkSetup(setup);
  const wallK = setup.wall_c + ICE_K;
  const speed = (setup.release ? 1 - setup.volume : setup.volume - 1) / setup.press_s;
  const times = [0];
  const kelvins = [wallK];
  const follow = (count: number, span: number, pace: number, base: number) => {
    const h = span / count;
    for (let i = 0; i < count; i++) {
      const t = base + i * h;
      const k = kelvins[kelvins.length - 1];
      const middle = volumeAt(setup, t + 0.5 * h);
      const a = warming(k, volumeAt(setup, t), pace, wallK);
      const b = warming(k + (h / 2) * a, middle, pace, wallK);
      const c = warming(k + (h / 2) * b, middle, pace, wallK);
      const d = warming(k + h * c, volumeAt(setup, t + h), pace, wallK);
      times.push(base + (i + 1) * h);
      kelvins.push(k + (h / 6) * (a + 2 * b + 2 * c + d));
    }
  };
  follow(MOVING, setup.press_s, speed, 0);
  follow(RESTING, REST_S, 0, setup.press_s);
  return { times, kelvins };
}

/** The temperature at any moment, straight between the steps. */
function kelvinAt(run: Course, seconds: number): number {
  let k = 1;
  while (k < run.times.length - 1 && run.times[k] < seconds) k += 1;
  const [before, after] = [run.times[k - 1], run.times[k]];
  const share = Math.min(1, Math.max(0, (seconds - before) / (after - before)));
  return run.kelvins[k - 1] + share * (run.kelvins[k] - run.kelvins[k - 1]);
}

function passes(nm: number, single: number, cm: number): number {
  const k = Math.min(CROSS_SECTIONS.length - 1, Math.max(0, Math.floor((nm - CROSS_FROM_NM) / 5)));
  return Math.exp(-CROSS_SECTIONS[k] * 1e-20 * single * AVOGADRO * 1e-6 * cm);
}

/** Daylight's colour on the screen after `cm` of gas with `single` mol/m³ of NO₂. */
export function colourThrough(single: number, cm: number): Rgb {
  const passed = WAVELENGTHS_NM.map((nm) => passes(nm, single, cm));
  return onScreen(seen(lamp(LAMP_K), passed));
}

function catchingUpS(kelvin: number, volume: number): number {
  const toCm3 = AVOGADRO * 1e-6;
  const [single, pair] = mixture(kelvin, UNITS / volume);
  const low = JOIN_LOW * (NITROGEN / volume + single + pair) * toCm3;
  const joining = (low * JOIN_HIGH) / (low + JOIN_HIGH);
  return 1 / (joining * toCm3 * (4 * single + constantMolM3(kelvin)));
}

/** The page's numbers at `setup.seconds` of `run`, the course of `setup`. */
export function figures(setup: Setup, run: Course): ShiftFigures {
  checkSetup(setup);
  const volume = volumeAt(setup, setup.seconds);
  const kelvin = kelvinAt(run, setup.seconds);
  const [single, pair] = mixture(kelvin, UNITS / volume);
  const [before] = mixture(run.kelvins[0], UNITS / volumeAt(setup, 0));
  const after = UNITS / volumeAt(setup, setup.press_s);
  const furthest = setup.release ? Math.min : Math.max;
  const singles = run.times.map((t, i) => mixture(run.kelvins[i], UNITS / volumeAt(setup, t))[0]);
  return {
    volume,
    celsius: kelvin - ICE_K,
    bar: ((NITROGEN / volume + single + pair) * GAS * kelvin) / BAR,
    constant_bar: constantBar(kelvin),
    single,
    single_share: (single * volume) / UNITS,
    green: passes(GREEN_NM, single, WIDE_CM),
    colour: colourThrough(single, WIDE_CM),
    denser: single / before,
    extreme: furthest(...singles) / before,
    settled: mixture(setup.wall_c + ICE_K, after)[0] / before,
    extreme_c: furthest(...run.kelvins) - ICE_K,
    catching_up_s: catchingUpS(kelvin, volume),
  };
}
