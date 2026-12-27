/**
 * Aluminium out of its oxide by a current, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/aluminium_smelting.py` — the cell's voltage from its parts, Faraday's law for the
 * metal, the energy of a kilogram and what of it leaves as heat, the carbon and its dioxide — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the metal rises while the reader moves the carbon. A change to the model is made in Python first.
 */

const FARADAY_C_MOL = 96_485.33212331;
const ALUMINIUM_G_MOL = 26.98;
const CARBON_G_MOL = 12.011;
const DIOXIDE_G_MOL = 44.009;
const ELECTRONS = 3;
const CARBON_PER_ATOM = 0.75;
const REACTION_V = 1.2;
const BATH_V = 1.75;
export const BATH_CM = 4.5;
const REST_V = 1.65;
export const LEAST_KWH = 5.99;
export const MELT_KWH = 0.39;
const CAN_G = 14.9;
export const DAY_H = 24.0;

/** The engine's `Cell`: the current, thousands of amperes, the carbon's distance from the metal, the current's share in metal. */
export interface Cell {
  current_ka: number;
  gap_cm: number;
  yield_pct: number;
}

/** The report's modern cell, the engine's `Cell()`. */
export const MODERN: Cell = { current_ka: 300, gap_cm: BATH_CM, yield_pct: 95 };

/** The engine's `AluminiumFigures`. */
export interface AluminiumFigures {
  volts: number;
  bath_v: number;
  kwh_per_kg: number;
  needed: number;
  kg_per_h: number;
  power_kw: number;
  heat_kw: number;
  metal_kg: number;
  kwh: number;
  carbon_kg: number;
  dioxide_kg: number;
  can_wh: number;
  melts: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Cell.__post_init__`: the same bounds, the same refusals. */
function checkCell(cell: Cell): void {
  if (!within(cell.current_ka, 50, 500)) throw new Error("the current is 50 to 500 kA");
  if (!within(cell.gap_cm, 2, 6)) throw new Error("the carbon hangs 2 to 6 cm above the metal");
  if (!within(cell.yield_pct, 70, 100)) throw new Error("70 to 100 % of the current end up in metal");
}

export function figures(cell: Cell, hours: number): AluminiumFigures {
  checkCell(cell);
  if (!within(hours, 0, DAY_H)) throw new Error("the clock runs from 0 to 24 hours");
  const bath = (BATH_V * cell.gap_cm) / BATH_CM;
  const volts = REACTION_V + REST_V + bath;
  // Moles of metal the current sets free an hour, three electrons each; a share of it is lost again, its carbon is not spared.
  const freedMolH = (cell.current_ka * 1000 * 3600) / (ELECTRONS * FARADAY_C_MOL);
  const carbonMol = freedMolH * hours * CARBON_PER_ATOM;
  const kgPerH = ((cell.yield_pct / 100) * freedMolH * ALUMINIUM_G_MOL) / 1000;
  const power = volts * cell.current_ka;
  const each = power / kgPerH;
  return {
    volts,
    bath_v: bath,
    kwh_per_kg: each,
    needed: LEAST_KWH / each,
    kg_per_h: kgPerH,
    power_kw: power,
    heat_kw: power - LEAST_KWH * kgPerH,
    metal_kg: kgPerH * hours,
    kwh: power * hours,
    carbon_kg: (carbonMol * CARBON_G_MOL) / 1000,
    dioxide_kg: (carbonMol * DIOXIDE_G_MOL) / 1000,
    can_wh: each * CAN_G,
    melts: each / MELT_KWH,
  };
}
