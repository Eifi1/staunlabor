/**
 * The memory that forgets, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dram_refresh.py` — the picture's cells and their holding times, a cell's charge
 * between the refreshes, the page's figures and the weak cells of a large memory — held to it by `simulate.test.ts`.
 *
 * Why here: the reader cuts the power and moves the sliders, and the picture fades at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

export const STANDARD_S = 0.064;
export const CHIP_ROWS = 8192;
export const ROW_S = 4 / 133e6;
export const COMMON = 0.0498;
export const WORST = 0.0625;
export const TESTED_C = 45.0;
export const SHORTEST_S = 24 * STANDARD_S;
export const CELL_F = 24e-15;
export const WIRE_F = 144e-15;
export const FULL_V = 1.2;
export const PICTURE = [
  "..##..##..",
  ".########.",
  ".########.",
  ".########.",
  "..######..",
  "...####...",
  "....##....",
  "..........",
];
export const ROWS = 8;
export const COLUMNS = 10;
export const MIDDLE_S = 10.0;
export const SPREAD = 0.3;
export const STRIDE = 43;
export const OFFSET = 7;
export const CELLS_32GB = 2 ** 38;
export const WEAK: [number, number][] = [
  [0.128, 30],
  [0.256, 1000],
];
export const INTERVAL_S: [number, number] = [0.064, 64.0];
export const TEMPERATURE_C: [number, number] = [-50.0, 85.0];
export const MOST_S = 10_000.0;

/** The engine's `Memory`: whether it has power, how often every row is refreshed, s, and its temperature, °C. */
export interface Memory {
  power: boolean;
  interval_s: number;
  temperature_c: number;
}

/** The engine's `Figures`. */
export interface DramFigures {
  weakest_s: number;
  middle_s: number;
  strongest_s: number;
  tested_s: number;
  keeps: boolean;
  full: number;
  wrong: number;
  weakest_level: number;
  nudge_mv: number;
  row_us: number;
  busy: number;
}

const inside = (value: number, [low, high]: [number, number]) => value >= low && value <= high;

/** The engine's `Memory.__post_init__`: the same bounds, the same refusals. */
function checkMemory(m: Memory): void {
  if (!inside(m.interval_s, INTERVAL_S)) throw new Error("a refresh comes every 0.064 to 64 seconds");
  if (!inside(m.temperature_c, TEMPERATURE_C)) throw new Error("the memory is at -50 to 85 degrees");
}

const rank = (cell: number) => (cell * STRIDE + OFFSET) % (ROWS * COLUMNS);

export function fullCells(): number[] {
  return Array.from({ length: ROWS * COLUMNS }, (_, k) => k)
    .filter((k) => PICTURE[Math.floor(k / COLUMNS)][k % COLUMNS] === "#")
    .sort((a, b) => rank(a) - rank(b));
}

export function holdsS(temperatureC: number, cell: number): number {
  const share = (rank(cell) + 0.5) / (ROWS * COLUMNS);
  return MIDDLE_S * (share / (1 - share)) ** SPREAD * Math.exp(-COMMON * (temperatureC - TESTED_C));
}

export function level(m: Memory, cell: number, t: number): number {
  if (!inside(t, [0, MOST_S])) throw new Error(`the time is naught to ${MOST_S} seconds`);
  const holds = holdsS(m.temperature_c, cell);
  const first = (m.interval_s * (Math.floor(cell / COLUMNS) + 1)) / ROWS;
  if (!m.power || t < first) return 2 ** (-t / holds);
  const rounds = Math.floor((t - first) / m.interval_s);
  if (first > holds || (rounds > 0 && m.interval_s > holds)) return 0;
  return 2 ** (-(t - first - rounds * m.interval_s) / holds);
}

function testedS(temperatureC: number): number {
  const rate = temperatureC > TESTED_C ? WORST : COMMON;
  return SHORTEST_S * Math.exp(-rate * (temperatureC - TESTED_C));
}

export function figures(m: Memory, t: number): DramFigures {
  checkMemory(m);
  const cells = fullCells();
  const holds = (k: number) => holdsS(m.temperature_c, cells[k]);
  const now = level(m, cells[0], t);
  return {
    weakest_s: holds(0),
    middle_s: holds(Math.floor(cells.length / 2)),
    strongest_s: holds(cells.length - 1),
    tested_s: testedS(m.temperature_c),
    keeps: m.power && m.interval_s <= holds(0),
    full: cells.length,
    wrong: cells.filter((cell) => level(m, cell, t) < 0.5).length,
    weakest_level: now,
    nudge_mv: (1000 * (now - 0.5) * FULL_V * CELL_F) / (CELL_F + WIRE_F),
    row_us: (1e6 * m.interval_s) / CHIP_ROWS,
    busy: (CHIP_ROWS * ROW_S) / m.interval_s,
  };
}

export function weakCells(): [number, number, number][] {
  return WEAK.map(([interval, count]) => [interval, count, CELLS_32GB / count]);
}
