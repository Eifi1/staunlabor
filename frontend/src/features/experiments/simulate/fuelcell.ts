/**
 * Power from hydrogen without a fire, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fuel_cell.py` — the ideal voltage, the
 * three losses, the cell's voltage at a current, its most current and most power,
 * both ways from the power station to the wheel and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the lamp, the curve and the bars follow the sliders at once. Closed
 * forms and two halvings, no time loop; how fast the molecules drift is the
 * picture's. The energies are the electrolysis's (`./electrolysis`), as in Python.
 * A change to the model is made in Python first.
 */

import { HYDROGEN_ELECTRONS, kwhPerKg, LEAST_V, THERMO_V } from "./electrolysis";

const FARADAY_C_MOL = 96_485.33212331;
const GAS_J_MOL_K = 8.31446261815324;
const ZERO_C_K = 273.15;
const HYDROGEN_G_MOL = 2.01588;
const WATER_G_MOL = 18.01528;

export const AREA_CM2 = 25.0;
export const CELL_C = 60.0;
export const SLOPE_V_K = -0.8456e-3;
export const ALPHA = 0.778;
export const EXCHANGE_A = 8.834e-7 * AREA_CM2;
export const SKIN_MOHM = (0.495 / AREA_CM2) * 1000;
export const SUPPLY_A = 0.72 * AREA_CM2;
export const MEASURED: readonly (readonly [number, number])[] = [
  [0.97, 0.0],
  [0.9, 0.1],
  [0.85, 0.43],
  [0.8, 1.04],
  [0.75, 1.94],
  [0.7, 3.05],
  [0.65, 4.34],
  [0.6, 6.04],
  [0.55, 7.88],
  [0.5, 10.07],
  [0.45, 12.37],
  [0.4, 14.78],
  [0.35, 16.43],
];
export const BEST_SHARE = LEAST_V / THERMO_V;
export const LEAST_A = 0.025;
export const NEARLY_ALL = 0.999;
export const NAUGHT_V = 1e-9;
export const HALVINGS = 60;

/** A step on the way to the wheel, and the share it passes on. */
export type Step = readonly [string, number];
export const HYDROGEN_WAY: readonly Step[] = [
  ["electrolysis", 0.79],
  ["transport", 0.89],
  ["cell", 0.56],
  ["inverter", 0.95],
  ["motor", 0.95],
];
export const BATTERY_WAY: readonly Step[] = [
  ["grid", 0.95],
  ["charger", 0.95],
  ["battery", 0.96],
  ["inverter", 0.95],
  ["motor", 0.95],
];

/** The engine's `Setup`: the current, how many times the measured catalyst, the skin's resistance, the supply's
 *  most current, the cells in a row. */
export interface Setup {
  current_a: number;
  catalyst: number;
  skin_mohm: number;
  supply_a: number;
  cells: number;
}

/** The engine's `FuelcellFigures`. */
export interface FuelcellFigures {
  current_a: number;
  ideal_v: number;
  volts: number;
  reaction_v: number;
  skin_v: number;
  supply_v: number;
  stack_v: number;
  power_w: number;
  heat_w: number;
  share: number;
  kwh_per_kg: number;
  hydrogen_g_h: number;
  water_g_h: number;
  most_a: number;
  peak_a: number;
  peak_v: number;
  peak_w: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.current_a, LEAST_A, 100)) throw new Error("the current is 25 mA to 100 A");
  if (!within(s.catalyst, 0.001, 1000)) {
    throw new Error("the catalyst is a thousandth to a thousand times the measured one");
  }
  if (!within(s.skin_mohm, 1, 200)) throw new Error("the skin has 1 to 200 milliohms");
  if (!within(s.supply_a, 2, 100)) throw new Error("the supply feeds 2 to 100 A");
  if (!Number.isInteger(s.cells) || !within(s.cells, 1, 400)) throw new Error("a stack has 1 to 400 whole cells");
}

const idealV = () => LEAST_V + SLOPE_V_K * (CELL_C - 25);

const thermalV = () => (GAS_J_MOL_K * (CELL_C + ZERO_C_K)) / FARADAY_C_MOL;

function losses(s: Setup, currentA: number): [number, number, number] {
  const reaction = (thermalV() / ALPHA) * Math.log(currentA / (EXCHANGE_A * s.catalyst));
  const skin = (currentA * s.skin_mohm) / 1000;
  const supply = (-thermalV() / HYDROGEN_ELECTRONS) * Math.log(1 - currentA / s.supply_a);
  return [reaction, skin, supply];
}

export function volts(s: Setup, currentA: number): number {
  const [reaction, skin, supply] = losses(s, currentA);
  return idealV() - reaction - skin - supply;
}

function mostA(s: Setup): number {
  let low = LEAST_A;
  let high = s.supply_a * NEARLY_ALL;
  if (volts(s, high) >= 0) return high;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (volts(s, mid) > 0) low = mid;
    else high = mid;
  }
  return low;
}

function peakA(s: Setup, mostHere: number): number {
  let low = LEAST_A;
  let high = mostHere;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    let falls = thermalV() / ALPHA + (mid * s.skin_mohm) / 1000;
    falls += ((thermalV() / HYDROGEN_ELECTRONS) * mid) / (s.supply_a - mid);
    if (volts(s, mid) > falls) low = mid;
    else high = mid;
  }
  return low;
}

export function way(steps: readonly Step[]): number[] {
  const left = [1];
  for (const [, share] of steps) left.push(left[left.length - 1] * share);
  return left;
}

export function figures(s: Setup): FuelcellFigures {
  checkSetup(s);
  const most = mostA(s);
  const peak = peakA(s, most);
  const current = Math.min(s.current_a, most);
  const [reaction, skin, supply] = losses(s, current);
  const cellV = volts(s, current) < NAUGHT_V ? 0 : volts(s, current);
  const molesH = ((current * s.cells) / (HYDROGEN_ELECTRONS * FARADAY_C_MOL)) * 3600;
  const peakV = volts(s, peak);
  return {
    current_a: current,
    ideal_v: idealV(),
    volts: cellV,
    reaction_v: reaction,
    skin_v: skin,
    supply_v: supply,
    stack_v: cellV * s.cells,
    power_w: cellV * s.cells * current,
    heat_w: (THERMO_V - cellV) * s.cells * current,
    share: cellV / THERMO_V,
    kwh_per_kg: kwhPerKg(cellV),
    hydrogen_g_h: molesH * HYDROGEN_G_MOL,
    water_g_h: molesH * WATER_G_MOL,
    most_a: most,
    peak_a: peak,
    peak_v: peakV,
    peak_w: peak * peakV * s.cells,
  };
}
