/**
 * Writing that shows when warmed, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lemon_ink.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the sheet browns while the reader watches and turns the heat up or down at any moment. No time loop: the brown after
 * any time is one formula. Not ported: the page's start, which the page takes from the defaults. A change to the model is made
 * in Python first.
 */

const GAS_J_MOLK = 8.314462618;
const KELVIN = 273.15;
const ENERGY_J_MOL = 120_000.0;
const MEASURED_C = 180.0;
/** Where the fitted curve would end, ΔE. */
export const MOST = 69.5;
const STEEPNESS = 0.75;
const HALF_H = 38.5;
/** From this ΔE on two colours are told apart. */
export const SEEN = 5.0;
/** White paper, then the same after 1, 2, 3, 7, 24, 48, 120, 240, 288 and 336 h at 180 °C: L*, a*, b*. */
const STAGES: readonly Lab[] = [
  [98.11, -0.02, 2.31],
  [94.7, 0.7, 6.2],
  [93.8, 0.8, 8.0],
  [92.9, 1.1, 9.5],
  [89.9, 1.9, 14.1],
  [80.0, 5.5, 25.2],
  [72.6, 8.5, 29.5],
  [62.8, 12.4, 33.1],
  [54.4, 15.0, 32.5],
  [51.3, 15.7, 31.4],
  [48.7, 16.0, 29.8],
];
const TEMPERATURE_C: readonly [number, number] = [90.0, 230.0];
const HEAD_START: readonly [number, number] = [1.0, 1000.0];
const SECONDS: readonly [number, number] = [0.0, 1e8];

/** A colour in CIELAB: L*, a*, b*. */
export type Lab = readonly [number, number, number];

/** The engine's `Sheet`: how warm it is kept, °C, how many times faster than bare paper the ink browns, and for how long, s. */
export interface Sheet {
  temperature_c: number;
  head_start: number;
  seconds: number;
}

/** The engine's `InvisibleinkFigures`. */
export interface InvisibleinkFigures {
  ink_delta: number;
  paper_delta: number;
  apart: number;
  ink_turns_s: number;
  paper_turns_s: number;
  ink_then: number;
  matching_c: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** What the engine's `Sheet` refuses. */
function check(sheet: Sheet): void {
  if (!within(sheet.temperature_c, TEMPERATURE_C)) throw new Error("the sheet is 90 to 230 °C warm");
  if (!within(sheet.head_start, HEAD_START)) throw new Error("the ink browns 1 to 1000 times as fast as the paper");
  if (!within(sheet.seconds, SECONDS)) throw new Error("the time is 0 to 100000000 s");
}

/** How many times faster than at `MEASURED_C` the paper browns. */
function pace(celsius: number): number {
  const inverse = 1 / (MEASURED_C + KELVIN) - 1 / (celsius + KELVIN);
  return Math.exp((ENERGY_J_MOL / GAS_J_MOLK) * inverse);
}

/** ΔE of the inked spot, or of the bare paper, from the white sheet. */
export function browning(sheet: Sheet, inked: boolean): number {
  check(sheet);
  const faster = inked ? sheet.head_start : 1;
  const grown = ((faster * pace(sheet.temperature_c) * sheet.seconds) / (3600 * HALF_H)) ** STEEPNESS;
  return (MOST * grown) / (1 + grown);
}

const distance = (one: Lab, other: Lab) =>
  Math.sqrt((one[0] - other[0]) ** 2 + (one[1] - other[1]) ** 2 + (one[2] - other[2]) ** 2);

/** The colour `delta` away from the white sheet on the paper's way to brown; the last measured one beyond it. */
export function colour(delta: number): Lab {
  if (!(delta >= 0)) throw new Error("a colour is naught or more away from white");
  let [before, reached] = [STAGES[0], 0];
  for (const stage of STAGES.slice(1)) {
    const ends = distance(stage, STAGES[0]);
    if (delta <= ends) {
      const share = (delta - reached) / (ends - reached);
      const at = (k: 0 | 1 | 2) => before[k] + share * (stage[k] - before[k]);
      return [at(0), at(1), at(2)];
    }
    [before, reached] = [stage, ends];
  }
  return before;
}

/** The page's numbers for a sheet kept warm. */
export function figures(sheet: Sheet): InvisibleinkFigures {
  const [ink, paper] = [browning(sheet, true), browning(sheet, false)];
  const kelvin = sheet.temperature_c + KELVIN;
  const turns = (3600 * HALF_H * (SEEN / (MOST - SEEN)) ** (1 / STEEPNESS)) / pace(sheet.temperature_c);
  const grown = (sheet.head_start ** STEEPNESS * SEEN) / (MOST - SEEN);
  return {
    ink_delta: ink,
    paper_delta: paper,
    apart: distance(colour(ink), colour(paper)),
    ink_turns_s: turns / sheet.head_start,
    paper_turns_s: turns,
    ink_then: (MOST * grown) / (1 + grown),
    matching_c: 1 / (1 / kelvin + (GAS_J_MOLK * Math.log(sheet.head_start)) / ENERGY_J_MOL) - KELVIN,
  };
}
