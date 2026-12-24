/**
 * Water taken apart into two gases, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_electrolysis.py` — Faraday's law
 * for both wires, the gases' volumes, the charge that adds up until the
 * hydrogen's tube is full, the least voltage, the work for a kilogram of
 * hydrogen and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the tubes fill while the reader changes the current. The run is
 * exact for a steady current, so a frame's length does not matter. A change to
 * the model is made in Python first.
 */

const FARADAY_C_MOL = 96_485.33212331;
const GAS_J_MOL_K = 8.31446261815324;
const ELECTRON_C = 1.602176634e-19;
const ZERO_C_K = 273.15;
const ATMOSPHERE_PA = 101_325.0;
export const HYDROGEN_ELECTRONS = 2;
export const OXYGEN_ELECTRONS = 4;
const FREE_J_MOL = 237_240.0;
const HEAT_J_MOL = 285_830.0;
export const LEAST_V = FREE_J_MOL / (HYDROGEN_ELECTRONS * FARADAY_C_MOL);
export const THERMO_V = HEAT_J_MOL / (HYDROGEN_ELECTRONS * FARADAY_C_MOL);
const HYDROGEN_G_MOL = 2.01588;
const WATER_G_MOL = 18.01528;
export const TUBE_ML = 50.0;
const MOST_S = 86_400.0;

/** The engine's `Cell`: the current through both wires, the voltage between them, the room. */
export interface Cell {
  current_a: number;
  volts: number;
  room_c: number;
}

/** The engine's `Run`: since the tubes were full of water, and what has passed each wire. */
export interface Run {
  clock_s: number;
  charge_c: number;
}

/** The engine's `ElectrolysisFigures`. */
export interface ElectrolysisFigures {
  splits: boolean;
  hydrogen_ml: number;
  oxygen_ml: number;
  electrons: number;
  water_mg: number;
  full: boolean;
  hydrogen_ml_min: number;
  fill_s: number | null;
  kwh_per_kg: number | null;
  stored: number | null;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Cell.__post_init__`: the same bounds, the same refusals. */
function checkCell(cell: Cell): void {
  if (!within(cell.current_a, 0.001, 10)) throw new Error("the current is 1 mA to 10 A");
  if (!within(cell.volts, 0, 20)) throw new Error("the voltage is naught to 20 V");
  if (!within(cell.room_c, 0, 50)) throw new Error("the room is 0 to 50 °C");
}

function molarL(roomC: number): number {
  return ((GAS_J_MOL_K * (roomC + ZERO_C_K)) / ATMOSPHERE_PA) * 1000;
}

function moles(chargeC: number, electrons: number): number {
  if (!(Number.isFinite(chargeC) && chargeC >= 0)) throw new Error("a charge is naught or more");
  return chargeC / (electrons * FARADAY_C_MOL);
}

function volumeMl(chargeC: number, electrons: number, roomC: number): number {
  return moles(chargeC, electrons) * molarL(roomC) * 1000;
}

function splits(volts: number): boolean {
  return volts > LEAST_V;
}

export function fullC(roomC: number): number {
  return (TUBE_ML / 1000 / molarL(roomC)) * HYDROGEN_ELECTRONS * FARADAY_C_MOL;
}

export function advance(cell: Cell, run: Run, seconds: number): Run {
  checkCell(cell);
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the clock runs on, not back");
  const left = Math.max(0, MOST_S - run.clock_s);
  if (!splits(cell.volts)) return { clock_s: run.clock_s + Math.min(seconds, left), charge_c: run.charge_c };
  const full = fullC(cell.room_c);
  // A colder room before: what the warmer gas no longer finds room for has bubbled out.
  if (run.charge_c >= full) return { clock_s: run.clock_s, charge_c: full };
  const needed = (full - run.charge_c) / cell.current_a;
  if (needed <= Math.min(seconds, left)) return { clock_s: run.clock_s + needed, charge_c: full };
  const step = Math.min(seconds, left);
  return { clock_s: run.clock_s + step, charge_c: run.charge_c + cell.current_a * step };
}

export function kwhPerKg(volts: number): number {
  return (HYDROGEN_ELECTRONS * FARADAY_C_MOL * volts) / (HYDROGEN_G_MOL / 1000) / 3.6e6;
}

export function figures(cell: Cell, chargeC: number): ElectrolysisFigures {
  checkCell(cell);
  const goes = splits(cell.volts);
  const full = fullC(cell.room_c);
  return {
    splits: goes,
    hydrogen_ml: volumeMl(chargeC, HYDROGEN_ELECTRONS, cell.room_c),
    oxygen_ml: volumeMl(chargeC, OXYGEN_ELECTRONS, cell.room_c),
    electrons: chargeC / ELECTRON_C,
    water_mg: moles(chargeC, HYDROGEN_ELECTRONS) * WATER_G_MOL * 1000,
    full: chargeC >= full,
    hydrogen_ml_min: goes ? volumeMl(cell.current_a * 60, HYDROGEN_ELECTRONS, cell.room_c) : 0,
    fill_s: goes ? full / cell.current_a : null,
    kwh_per_kg: goes ? kwhPerKg(cell.volts) : null,
    stored: goes ? THERMO_V / cell.volts : null,
  };
}
