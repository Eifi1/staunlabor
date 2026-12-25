/**
 * Trapped electrons, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/flash_memory.py` — one
 * cell of a flash chip, how long each electron takes through the wall under its island, how a full island is written, left
 * alone and erased — held to it by `simulate.test.ts`.
 *
 * Why here: the electrons are drawn while they pass, and every setting of the sliders is worked out as it is made. Closed
 * forms and sums, no time loop. A change to the model is made in Python first.
 */

const CHARGE = 1.602176634e-19;
const PLANCK = 6.62607015e-34;
const ELECTRON_KG = 9.1093837e-31;
const VACUUM = 8.8541878e-12;
const PERMITTIVITY = 3.9;
const BARRIER_EV = 2.9;
const MASS = 0.5;
const TOP_NM = 5.3;
/** The shift of the switching voltage a full island makes, V. */
export const WINDOW_V = 3;
export const YEAR_S = 365.25 * 86400;
/** The settings' ends: the wall, nm, the island's side, nm, the voltage, V, and the bits in a cell. */
export const WALL_NM = [3, 10] as const;
export const SIZE_NM = [20, 90] as const;
export const VOLTS = [12, 20] as const;
const BITS = [1, 4] as const;

export type Phase = "write" | "rest" | "erase";

/** The engine's `Cell`. */
export interface Cell {
  wall_nm: number;
  size_nm: number;
  volts: number;
  bits: number;
}

/** The engine's `FlashmemoryFigures`. */
export interface FlashmemoryFigures {
  electrons: number;
  step_electrons: number;
  shift_mv: number;
  write_v: number;
  rest_v: number;
  in_s: number;
  out_s: number;
  write_s: number;
  erase_s: number;
  kept: number;
  misread_s: number;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Cell.__post_init__`: the same bounds, the same refusals. */
function check(cell: Cell): void {
  if (!within(cell.wall_nm, WALL_NM)) throw new Error("the wall is 3 to 10 nm thick");
  if (!within(cell.size_nm, SIZE_NM)) throw new Error("the island is 20 to 90 nm wide");
  if (!within(cell.volts, VOLTS)) throw new Error("the voltage is 12 to 20 V");
  if (!within(cell.bits, BITS) || !Number.isInteger(cell.bits)) throw new Error("a cell holds 1 to 4 bits");
}

const farad = (cell: Cell, thickNm: number) => ((PERMITTIVITY * VACUUM * cell.size_nm ** 2) / thickNm) * 1e-9;

/** The share of the plate's voltage that falls on the wall. */
const coupling = (cell: Cell) => cell.wall_nm / (cell.wall_nm + TOP_NM);

/** How many electrons shift the switching voltage by the whole window. */
const full = (cell: Cell) => Math.round((WINDOW_V * farad(cell, TOP_NM)) / CHARGE);

/** How long it takes on average until one electron is through the wall, with so many volts on the wall, s. */
export function waitS(wallNm: number, sizeNm: number, volts: number): number {
  if (!(Number.isFinite(volts) && volts > 0)) throw new Error("the voltage on the wall is above naught");
  const field = volts / (wallNm * 1e-9);
  const left = Math.sqrt(Math.max(0, 1 - volts / BARRIER_EV));
  const joule = BARRIER_EV * CHARGE;
  const before = CHARGE ** 3 / (8 * Math.PI * PLANCK * joule * (1 - left) ** 2);
  const steep = (8 * Math.PI * Math.sqrt(2 * MASS * ELECTRON_KG * joule ** 3)) / (3 * PLANCK * CHARGE);
  const current = before * field ** 2 * Math.exp((-steep * (1 - left ** 3)) / field);
  return CHARGE / (current * (sizeNm * 1e-9) ** 2);
}

/** The voltage on the wall while `held` electrons sit on the island, in the direction they are to go, V. */
function wallV(cell: Cell, phase: Phase, held: number): number {
  const own = (held * CHARGE) / (farad(cell, TOP_NM) + farad(cell, cell.wall_nm));
  if (phase === "rest") return own;
  const put = coupling(cell) * cell.volts;
  return phase === "write" ? put - own : put + own;
}

/** When each electron is through, s from the phase's start: onto the island until it is full, or off it until it is empty. */
export function crossings(cell: Cell, phase: Phase, start: number): number[] {
  check(cell);
  const most = full(cell);
  if (!(start >= 0 && start <= most)) throw new Error(`the island holds 0 to ${most} electrons`);
  const through = phase === "write" ? most - start : start;
  let seconds = 0;
  return Array.from({ length: through }, (_, i) => {
    seconds += waitS(cell.wall_nm, cell.size_nm, wallV(cell, phase, phase === "write" ? start + i : start - i));
    return seconds;
  });
}

export function figures(cell: Cell): FlashmemoryFigures {
  check(cell);
  const most = full(cell);
  const step = most / (2 ** cell.bits - 1);
  const write = crossings(cell, "write", 0);
  const rest = crossings(cell, "rest", most);
  const erase = crossings(cell, "erase", most);
  return {
    electrons: most,
    step_electrons: step,
    shift_mv: (1000 * CHARGE) / farad(cell, TOP_NM),
    write_v: wallV(cell, "write", 0),
    rest_v: wallV(cell, "rest", most),
    in_s: write[0],
    out_s: rest[0],
    write_s: write[write.length - 1],
    erase_s: erase[erase.length - 1],
    kept: most - rest.filter((t) => t <= 10 * YEAR_S).length,
    misread_s: rest[Math.floor(step / 2)],
  };
}
