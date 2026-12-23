/**
 * The honeycomb, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/honeycomb_cells.py` — the wall a
 * triangle, a square, a round cell and a cell of the bent family pays for, its
 * corners, the way its corners give way, the bottom's three rhombi and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags a corner and the comb, the bars and the figures
 * follow at once. A change to the model is made in Python first.
 */

export const CELL_MM2 = 25.0;
export const CELLS = 100;
export const KINDS = ["triangle", "square", "round", "walls"] as const;
export const WIDTH_LEAST = 3.0;
export const WIDTH_MOST = 9.0;
export const RAISE_MOST = 3.0;
export const HONEY_KG = [6.66, 8.8] as const;
export const RATE_MM_S = 4.0;
export const STEP_S = 1 / 240;
export const BEST_WIDTH_MM = Math.sqrt((2 * CELL_MM2) / Math.sqrt(3));
export const BEST_RISE_MM = BEST_WIDTH_MM / Math.sqrt(12);
export const BEST_MM = 12 ** 0.25 * Math.sqrt(CELL_MM2);
export const SIDE_MM = BEST_WIDTH_MM / Math.sqrt(3);

export type Kind = (typeof KINDS)[number];

/** The engine's `Comb`: how the plane is cut, the family's width and bend, the bottom's raised middle. */
export interface Comb {
  kind: Kind;
  width_mm: number;
  rise_mm: number;
  raise_mm: number;
}

/** The engine's `HoneycombFigures`. */
export interface HoneycombFigures {
  wall_mm: number;
  total_m: number;
  more: number;
  honey_low_kg: number;
  honey_high_kg: number;
  upright_mm: number | null;
  slants_mm: number | null;
  peak_deg: number | null;
  side_deg: number | null;
  bottom_mm2: number;
  bottom_saved: number;
  tip_deg: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Comb.__post_init__`: the same bounds, the same refusals. */
function checkComb(c: Comb): void {
  if (!KINDS.includes(c.kind)) throw new Error("the cells are triangles, squares, round or walls of the family");
  if (!within(c.width_mm, WIDTH_LEAST, WIDTH_MOST)) {
    throw new Error(`a cell is ${WIDTH_LEAST} to ${WIDTH_MOST} mm wide`);
  }
  if (!within(c.rise_mm, 0, (CELL_MM2 / c.width_mm) * (1 + 1e-9))) {
    throw new Error("the bend is from naught to where the upright walls are gone");
  }
  if (!within(c.raise_mm, 0, RAISE_MOST)) throw new Error(`the bottom is raised by naught to ${RAISE_MOST} mm`);
}

function outlineMm(corners: number): number {
  return 2 * Math.sqrt(corners * Math.tan(Math.PI / corners) * CELL_MM2);
}

export function uprightMm(width: number, rise: number): number {
  return Math.max(0, CELL_MM2 / width - rise);
}

export function slantMm(width: number, rise: number): number {
  return Math.sqrt(width ** 2 / 4 + rise ** 2);
}

function wallMm(c: Comb): number {
  if (c.kind === "triangle") return outlineMm(3) / 2;
  if (c.kind === "square") return outlineMm(4) / 2;
  if (c.kind === "round") return 2 * Math.sqrt(Math.PI * CELL_MM2);
  return uprightMm(c.width_mm, c.rise_mm) + 2 * slantMm(c.width_mm, c.rise_mm);
}

function cornersDeg(c: Comb): readonly [number, number] | null {
  if (c.kind === "round") return null;
  if (c.kind === "triangle") return [60, 60];
  if (c.kind === "square") return [90, 90];
  const peak = 2 * degrees(Math.atan2(c.width_mm / 2, c.rise_mm));
  return [peak, 180 - peak / 2];
}

export function relax(width: number, rise: number, steps: number): [number, number] {
  let w = width;
  let r = rise;
  for (let i = 0; i < steps; i++) {
    const s = slantMm(w, r);
    const across = w / (2 * s) - CELL_MM2 / w ** 2;
    const up = (2 * r) / s - 1;
    w = Math.min(WIDTH_MOST, Math.max(WIDTH_LEAST, w - RATE_MM_S * STEP_S * across));
    r = Math.min(CELL_MM2 / w, Math.max(0, r - RATE_MM_S * STEP_S * up));
  }
  return [w, r];
}

function bottomMm2(raise: number): number {
  const longer = Math.sqrt(raise ** 2 + SIDE_MM ** 2 / 4) - SIDE_MM / 2;
  return CELL_MM2 + 3 * SIDE_MM * (Math.sqrt(3) * longer - raise);
}

function tipDeg(raise: number): number {
  return 2 * degrees(Math.atan2((Math.sqrt(3) * SIDE_MM) / 2, Math.sqrt(raise ** 2 + SIDE_MM ** 2 / 4)));
}

export function figures(c: Comb): HoneycombFigures {
  checkComb(c);
  const wall = wallMm(c);
  const more = Math.max(0, wall / BEST_MM - 1);
  const family = c.kind === "walls";
  const angles = cornersDeg(c);
  const bottom = bottomMm2(c.raise_mm);
  return {
    wall_mm: wall,
    total_m: (wall * CELLS) / 1000,
    more,
    honey_low_kg: more * HONEY_KG[0],
    honey_high_kg: more * HONEY_KG[1],
    upright_mm: family ? uprightMm(c.width_mm, c.rise_mm) : null,
    slants_mm: family ? 2 * slantMm(c.width_mm, c.rise_mm) : null,
    peak_deg: angles ? angles[0] : null,
    side_deg: angles ? angles[1] : null,
    bottom_mm2: bottom,
    bottom_saved: 1 - bottom / CELL_MM2,
    tip_deg: tipDeg(c.raise_mm),
  };
}
