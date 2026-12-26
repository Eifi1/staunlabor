/**
 * Why cells are small, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cell_diffusion.py` — how
 * deep oxygen gets into a cell that uses it, its pressure on the way and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the cell grows at 60 frames a second, and every slider changes the drawing at once. Closed forms and one halving,
 * no time loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

export type Shape = "ball" | "thread" | "sheet";

export const OXYGEN_M2_S = 2.0e-9;
export const PROTEIN_M2_S = 8.7e-11 / 3.2;
export const USE_M3_KG_S = 7.29e-7;
export const HENRY_MMHG_KG_M3 = 3.0318e7;
export const WAYS: Record<Shape, number> = { ball: 3, thread: 2, sheet: 1 };
export const DIAMETER_UM: readonly [number, number] = [1, 220_000];
export const USE: readonly [number, number] = [0.1, 10];
export const OUTSIDE_MMHG: readonly [number, number] = [10, 760];
export const HALVINGS = 100;

/** The engine's `Cell`: its shape, how wide it is, the oxygen used against the measured use, and the pressure outside. */
export interface Cell {
  shape: Shape;
  diameter_um: number;
  use: number;
  outside_mmhg: number;
}

/** The engine's `CellFigures`. */
export interface CellFigures {
  way_s: number;
  protein_s: number;
  stock_s: number;
  widest_um: number;
  rim_um: number;
  fed: number;
  middle_mmhg: number;
  surface_per_mm: number;
}

/** The engine's `Cell.__post_init__`: the same bounds, the same refusals. */
function checkCell(cell: Cell): void {
  if (!Object.hasOwn(WAYS, cell.shape)) throw new Error("a cell is a ball, a thread or a sheet");
  const bounds: [number, readonly [number, number], string][] = [
    [cell.diameter_um, DIAMETER_UM, "a cell here is 1 µm to 22 cm across"],
    [cell.use, USE, "a cell uses a tenth to ten times the measured oxygen"],
    [cell.outside_mmhg, OUTSIDE_MMHG, "the pressure outside is 10 to 760 mmHg"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** How strongly the use bends the pressure, mmHg/m². */
const pull = (cell: Cell) => (cell.use * USE_M3_KG_S * HENRY_MMHG_KG_M3) / OXYGEN_M2_S;

/** The pressure at `r` over `pull` where a core of radius `core` has none. */
function aboveCore(ways: number, r: number, core: number): number {
  const gap = r - core;
  if (ways === 1) return (gap * gap) / 2;
  if (core === 0) return (r * r) / (2 * ways);
  if (ways === 2) return (gap * (r + core) - 2 * core * core * Math.log1p(gap / core)) / 4;
  return (gap * gap * (r + 2 * core)) / (6 * r);
}

/** How deep oxygen gets from the surface, at most to the middle. */
export function rimUm(cell: Cell): number {
  const ways = WAYS[cell.shape];
  const half = (cell.diameter_um * 1e-6) / 2;
  const given = cell.outside_mmhg / pull(cell);
  if (half * half <= 2 * ways * given) return cell.diameter_um / 2;
  let low = 0;
  let high = half;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (aboveCore(ways, half, half - mid) < given) low = mid;
    else high = mid;
  }
  return low * 1e6;
}

/** The oxygen's pressure `depthUm` under the surface; `rim` is the cell's `rimUm`. */
export function pressureMmhg(cell: Cell, depthUm: number, rim: number): number {
  const half = cell.diameter_um / 2;
  if (!(depthUm >= 0 && depthUm <= half)) throw new Error("a depth is from the surface to the middle");
  if (depthUm >= rim && rim < half) return 0;
  const ways = WAYS[cell.shape];
  if (rim < half) return pull(cell) * aboveCore(ways, (half - depthUm) * 1e-6, (half - rim) * 1e-6);
  return Math.max(0, cell.outside_mmhg - (pull(cell) * depthUm * (2 * half - depthUm) * 1e-12) / (2 * ways));
}

/** The page's numbers for one cell. */
export function figures(cell: Cell): CellFigures {
  checkCell(cell);
  const ways = WAYS[cell.shape];
  const half = (cell.diameter_um * 1e-6) / 2;
  const rim = rimUm(cell);
  const stock = cell.outside_mmhg / (cell.use * USE_M3_KG_S * HENRY_MMHG_KG_M3);
  const share = (2 * rim) / cell.diameter_um;
  return {
    way_s: (half * half) / (2 * ways * OXYGEN_M2_S),
    protein_s: (half * half) / (2 * ways * PROTEIN_M2_S),
    stock_s: stock,
    widest_um: 2e6 * Math.sqrt(2 * ways * OXYGEN_M2_S * stock),
    rim_um: rim,
    fed: 1 - (1 - share) ** ways,
    middle_mmhg: pressureMmhg(cell, cell.diameter_um / 2, rim),
    surface_per_mm: ways / (half * 1000),
  };
}
