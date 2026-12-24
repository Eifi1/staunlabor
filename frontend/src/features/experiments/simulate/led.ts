/**
 * Light from a crystal, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/led_light.py` — a quantum's energy from the band gap, the
 * line's width, the voltage at which a diode counts as lit, the current through diode and resistor,
 * Planck's constant by one diode and by a line through four, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the lamps, the hill and the chart follow the sliders at once. Closed forms, no time
 * loop; how fast the electrons run is the picture's. Lambert's W is the solar cells' (`./solar`),
 * frequency and quantum the photoelectric effect's (`./photoeffect`), as in Python. A change to the
 * model is made in Python first.
 */

import { frequencyThz, quantumEv } from "./photoeffect";
import { lambertWExp } from "./solar";

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const CHARGE_C = 1.602176634e-19;

export const BOLTZMANN = 1.380649e-23;
export const ROOM_K = 300.0;
export const THERMAL_EV = (BOLTZMANN * ROOM_K) / CHARGE_C;
export const WIDTH_KT = 1.7954030488977768;

/** The four diodes of Santa Barbara's board, the reddest first. */
export type BoardDiode = "infrared" | "red" | "green" | "blue";
export type Diode = BoardDiode | "own";
export type Readings = "model" | "diode" | "circuit";

/** The wavelength, nm; the voltage at which each barely glowed, V, across the diode, and with its resistor. */
export const BOARD: Readonly<Record<BoardDiode, readonly [number, number, number]>> = {
  infrared: [940.0, 1.06, 1.19],
  red: [660.0, 1.5, 1.5],
  green: [568.0, 1.78, 1.8],
  blue: [468.0, 2.36, 2.36],
};
export const FOUR: readonly BoardDiode[] = ["infrared", "red", "green", "blue"];
const ROWS = FOUR.map((name) => BOARD[name]);
const sum = (values: readonly number[]) => values.reduce((all, v) => all + v, 0);

export const MISSING_V = sum(ROWS.map(([nm, volts]) => quantumEv(nm) - volts)) / ROWS.length;
export const READINGS: readonly Readings[] = ["model", "diode", "circuit"];
export const RESISTOR_OHM = 100.0;
export const GLOW_MA = 0.01;
/** Light for each watt, lm/W: a light bulb, a fluorescent lamp, the record of a white diode in 2014. */
export const LUMEN_PER_W = { bulb: 16.0, tube: 70.0, diode: 300.0 } as const;

const MOST_V = 5.0;
const [LEAST_GAP, MOST_GAP] = [1.0, 3.5];
const [LEAST_GLOW, MOST_GLOW] = [0.001, 1.0];

/** The engine's `Setup`: the supply, V, the diode looked at, the fifth one's gap, eV, the current that counts as
 *  lit, mA, and whose voltages the line is laid through. */
export interface Setup {
  supply_v: number;
  diode: Diode;
  own_gap_ev: number;
  glow_ma: number;
  readings: Readings;
}

/** The engine's `DiodeFigures`. */
export interface DiodeFigures {
  diode: Diode;
  wavelength_nm: number;
  photon_ev: number;
  width_nm: number;
  gap_ev: number;
  start_v: number;
  start_supply_v: number;
  lit: boolean;
  current_ma: number;
  diode_v: number;
  hill_ev: number;
}

/** The engine's `LedFigures`. */
export interface LedFigures {
  diodes: DiodeFigures[];
  volts: number[];
  line_h: number;
  mean_h: number;
  foot_v: number;
  alone_h: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.supply_v >= 0 && s.supply_v <= MOST_V)) throw new Error(`the supply gives naught to ${MOST_V} V`);
  if (s.diode !== "own" && !FOUR.includes(s.diode)) throw new Error("the diode is infrared, red, green, blue or own");
  if (!(s.own_gap_ev >= LEAST_GAP && s.own_gap_ev <= MOST_GAP)) {
    throw new Error(`the band gap is ${LEAST_GAP} to ${MOST_GAP} eV`);
  }
  if (!(s.glow_ma >= LEAST_GLOW && s.glow_ma <= MOST_GLOW)) {
    throw new Error("a diode counts as lit from a microampere to a milliampere");
  }
  if (!READINGS.includes(s.readings)) throw new Error("the readings are the model's, the diodes' or the circuits'");
}

const photonEv = (gapEv: number) => gapEv + THERMAL_EV / 2;

const widthNm = (nm: number) => (nm * WIDTH_KT * THERMAL_EV) / quantumEv(nm);

const startV = (quantum: number, glowMa: number) => quantum - MISSING_V + THERMAL_EV * Math.log(glowMa / GLOW_MA);

function currentMa(quantum: number, supplyV: number): number {
  const thermalMa = (THERMAL_EV / RESISTOR_OHM) * 1000;
  const over = (supplyV - startV(quantum, GLOW_MA)) / THERMAL_EV;
  return thermalMa * lambertWExp(Math.log(GLOW_MA / thermalMa) + over);
}

const alone = (nm: number, volts: number) => ((CHARGE_C * volts * nm * 1e-9) / LIGHT_M_S) * 1e34;

/** The straight line through the four's voltages over their frequencies: Planck's constant, 10⁻³⁴ J·s, and its foot, V. */
function line(volts: readonly number[]): [number, number] {
  const thz = ROWS.map(([nm]) => frequencyThz(nm));
  const middle = sum(thz) / thz.length;
  const height = sum(volts) / volts.length;
  const rise = sum(thz.map((f, k) => (f - middle) * (volts[k] - height)));
  const slope = rise / sum(thz.map((f) => (f - middle) ** 2));
  return [slope * 1e-12 * CHARGE_C * 1e34, height - slope * middle];
}

function diodeFigures(s: Setup, name: Diode): DiodeFigures {
  const quantum = name === "own" ? photonEv(s.own_gap_ev) : quantumEv(BOARD[name][0]);
  const wavelength = ((PLANCK_J_S * LIGHT_M_S) / (quantum * CHARGE_C)) * 1e9;
  const gap = quantum - THERMAL_EV / 2;
  const start = startV(quantum, s.glow_ma);
  const startSupply = start + (s.glow_ma / 1000) * RESISTOR_OHM;
  const current = currentMa(quantum, s.supply_v);
  const across = s.supply_v - (current / 1000) * RESISTOR_OHM;
  return {
    diode: name,
    wavelength_nm: wavelength,
    photon_ev: quantum,
    width_nm: widthNm(wavelength),
    gap_ev: gap,
    start_v: start,
    start_supply_v: startSupply,
    lit: s.supply_v >= startSupply,
    current_ma: current,
    diode_v: across,
    hill_ev: gap - across,
  };
}

function voltsOf(s: Setup): number[] {
  if (s.readings === "model") return ROWS.map(([nm]) => startV(quantumEv(nm), s.glow_ma));
  return ROWS.map((row) => row[s.readings === "diode" ? 1 : 2]);
}

export function figures(s: Setup): LedFigures {
  checkSetup(s);
  const own = diodeFigures(s, "own");
  const volts = voltsOf(s);
  const singles = ROWS.map(([nm], k) => alone(nm, volts[k]));
  const [lineH, foot] = line(volts);
  let single: number | null = null;
  if (s.diode !== "own") single = singles[FOUR.indexOf(s.diode)];
  else if (s.readings === "model") single = alone(own.wavelength_nm, own.start_v);
  return {
    diodes: [...FOUR.map((name) => diodeFigures(s, name)), own],
    volts,
    line_h: lineH,
    mean_h: sum(singles) / singles.length,
    foot_v: foot,
    alone_h: single,
  };
}
