/**
 * A battery made of cells, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electric_eel.py` (the stack's voltage and resistance, the circuit through the
 * water and through what the eel touches, the best stacking, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the stack and the water are the reader's, and every move of a slider is worked out anew. A change to the
 * model is made in Python first.
 */

/** What one cell gives as it fires, V. */
export const CELL_V = 0.15;
const WATER_OHM = 400;
const WATER_US_CM = 100;
const PULSE_S = 0.002;
/** The most cells in a row, and the most rows. */
export const MOST = 10_000;

/** Where the current goes: all through the water, a leap out of it, a leap at an arm. */
export type Contact = "water" | "leap" | "arm";

/** The engine's `Eel`. */
export interface Eel {
  cells: number;
  columns: number;
  cell_ohm: number;
  water_us_cm: number;
  contact: Contact;
  return_ohm: number;
  target_ohm: number;
}

/** The engine's `EelFigures`. */
export interface EelFigures {
  open_v: number;
  inner_ohm: number;
  water_ohm: number;
  outer_ohm: number;
  current_a: number;
  eel_v: number;
  contact_v: number;
  target_a: number;
  target_w: number;
  outside_w: number;
  inside_w: number;
  pulse_j: number;
  best_cells: number;
  best_columns: number;
  best_w: number;
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;
const counted = (value: number) => Number.isInteger(value) && within(value, 1, MOST);

/** The engine's `Eel.__post_init__`: the same bounds, the same refusals. */
function checkEel(e: Eel): void {
  if (!counted(e.cells)) throw new RangeError("a row has 1 to 10 000 cells");
  if (!counted(e.columns)) throw new RangeError("there are 1 to 10 000 rows");
  if (!within(e.cell_ohm, 1, 1000)) throw new RangeError("a cell has 1 to 1000 Ω");
  if (!within(e.water_us_cm, 10, 60_000)) throw new RangeError("the water conducts 10 to 60 000 µS/cm");
  if (!["water", "leap", "arm"].includes(e.contact))
    throw new RangeError("the current goes through water, leap or arm");
  if (!within(e.return_ohm, 100, 100_000) || !within(e.target_ohm, 100, 100_000))
    throw new RangeError("the way back and the target have 100 to 100 000 Ω");
}

/** What the current meets between the head and the water. */
function beyondOhm(e: Eel): number {
  if (e.contact === "water") return 0;
  if (e.contact === "leap") return e.return_ohm;
  return (e.return_ohm * e.target_ohm) / (e.return_ohm + e.target_ohm);
}

const outerOhm = (e: Eel) => (WATER_OHM * WATER_US_CM) / e.water_us_cm + beyondOhm(e);

/** The power outside with all the fish's cells stacked anew, `cells` in a row. */
export function restackedW(e: Eel, cells: number): number {
  if (!(cells > 0 && cells <= MOST)) throw new RangeError("a row has up to 10 000 cells");
  const total = e.cells * e.columns;
  const outer = outerOhm(e);
  const current = (cells * CELL_V) / ((e.cell_ohm * cells * cells) / total + outer);
  return current * current * outer;
}

/** `√(N·Ra/r)`: the row that makes the inner resistance the outer one, within the bounds of row and rows. */
function bestCells(e: Eel): number {
  const total = e.cells * e.columns;
  const wanted = Math.sqrt((total * outerOhm(e)) / e.cell_ohm);
  const [fewest, most] = [Math.ceil(total / MOST), Math.min(MOST, total)];
  return Math.max(fewest, Math.min(most, Math.floor(wanted + 0.5)));
}

/** The page's numbers for `e` at the peak of its discharge. */
export function figures(e: Eel): EelFigures {
  checkEel(e);
  const open = e.cells * CELL_V;
  const inner = (e.cell_ohm * e.cells) / e.columns;
  const outer = outerOhm(e);
  const current = open / (inner + outer);
  const contact = current * beyondOhm(e);
  const target = e.contact === "arm" ? contact / e.target_ohm : 0;
  const row = bestCells(e);
  return {
    open_v: open,
    inner_ohm: inner,
    water_ohm: (WATER_OHM * WATER_US_CM) / e.water_us_cm,
    outer_ohm: outer,
    current_a: current,
    eel_v: current * outer,
    contact_v: contact,
    target_a: target,
    target_w: target * target * e.target_ohm,
    outside_w: current * current * outer,
    inside_w: current * current * inner,
    pulse_j: current * open * PULSE_S,
    best_cells: row,
    best_columns: Math.max(1, Math.min(MOST, Math.floor((e.cells * e.columns) / row + 0.5))),
    best_w: restackedW(e, row),
  };
}
