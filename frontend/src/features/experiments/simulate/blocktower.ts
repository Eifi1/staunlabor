/**
 * The crane that stores power, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/gravity_battery.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the night runs on the page and the blocks sink with it. No time loop: every hour follows from the clock alone.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const KWH_J = 3.6e6;
const UP = 3.906 / 4.124;
const DOWN = 3.106 / 3.906;
const HOME_KW = 2190 / 8760;
export const NIGHT_H = 10.0;
const BATH_J = 130 * 4184.0 * 23;
export const CELL_WH_KG = (3.6 * 2.0) / 0.05;

type Ends = readonly [number, number];
export const BLOCKS: Ends = [1, 200];
export const BLOCK_T: Ends = [1.0, 1000.0];
export const LIFT_M: Ends = [5.0, 1000.0];
export const HOMES: Ends = [1, 300];
export const HOUR: Ends = [0.0, NIGHT_H];
const HAIR = 1e-9;

/** The engine's `Setup`: the blocks up on the tower, each one's mass, t, the height, m, the households, the hour of the night. */
export interface Setup {
  blocks: number;
  block_t: number;
  lift_m: number;
  homes: number;
  hour: number;
}

/** The engine's `BlocktowerFigures`. */
export interface BlocktowerFigures {
  held_kwh: number;
  taken_kwh: number;
  back_kwh: number;
  baths: number;
  block_h: number;
  village_kw: number;
  night_kwh: number;
  needed: number;
  lasts_h: number;
  down: number;
  sunk: number;
  lit: boolean;
  held_wh_kg: number;
  cell_km: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the blocks", s.blocks, BLOCKS],
    ["a block's mass, t,", s.block_t, BLOCK_T],
    ["the height, m,", s.lift_m, LIFT_M],
    ["the households", s.homes, HOMES],
    ["the hour", s.hour, HOUR],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (s.blocks % 1 !== 0 || s.homes % 1 !== 0) throw new Error("blocks and households are whole numbers");
}

export function figures(s: Setup): BlocktowerFigures {
  check(s);
  const held = (s.block_t * 1000 * G0 * s.lift_m) / KWH_J;
  const back = held * DOWN;
  const village = s.homes * HOME_KW;
  const night = village * NIGHT_H;
  const blockH = back / village;
  const lasts = s.blocks * blockH;
  const gone = Math.min(s.blocks, s.hour / blockH);
  const down = Math.floor(gone + HAIR);
  return {
    held_kwh: held,
    taken_kwh: held / UP,
    back_kwh: back,
    baths: (back * KWH_J) / BATH_J,
    block_h: blockH,
    village_kw: village,
    night_kwh: night,
    needed: Math.ceil(night / back - HAIR),
    lasts_h: lasts,
    down,
    sunk: Math.max(0, gone - down),
    lit: s.hour < lasts || lasts >= NIGHT_H - HAIR,
    held_wh_kg: (G0 * s.lift_m) / 3600,
    cell_km: (CELL_WH_KG * 3600) / G0 / 1000,
  };
}
