/**
 * A sheet of paper carries a book, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/folded_paper.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader folds the sheet, loads it and widens the gap, and it sags or gives way at once. No time loop: it stands.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G = 9.80665;
/** An A4 sheet across the folds and along them, m. */
export const WIDTH_M = 0.21;
export const LENGTH_M = 0.297;
const DENSITY = 765.0;
const E_ALONG = 6.6e9;
const E_ACROSS = 2.6e9;
const POISSON = [0.378, 0.129] as const;
const CRUSH_PA = 19.7e6;
const K_BENDING = 23.9;
/** The sag at which the page calls it off, as a share of the span. */
export const SAG_SHARE = 0.1;

type Ends = readonly [number, number];
export const WALLS: Ends = [6, 80];
export const ANGLE_DEG: Ends = [0, 80];
export const SPAN_MM: Ends = [100, 280];
export const LOAD_G: Ends = [0, 2000];
export const GRAMMAGE: Ends = [60, 160];

/** The engine's `Setup`: the walls, how steeply they lean, the gap, the load in the middle, and the paper's weight a square metre, g. */
export interface Setup {
  walls: number;
  angle_deg: number;
  span_mm: number;
  load_g: number;
  grammage: number;
}

export type Limit = "sag" | "crush" | "buckle";

/** The engine's `FoldedFigures`. */
export interface FoldedFigures {
  thick_mm: number;
  wall_mm: number;
  best_wall_mm: number;
  height_mm: number;
  deck_mm: number;
  inertia_mm4: number;
  stiffer: number;
  sheet_g: number;
  own_sag_mm: number;
  load_sag_mm: number;
  buckle_mpa: number;
  stress_mpa: number | null;
  sag_g: number;
  crush_g: number;
  buckle_g: number | null;
  carries_g: number;
  limit: Limit;
  times: number;
  holds: boolean;
}

const within = (value: number, [lo, hi]: Ends) => value >= lo && value <= hi;

/** What the engine's `Setup` refuses. */
function check({ walls, angle_deg, span_mm, load_g, grammage }: Setup): void {
  if (!Number.isInteger(walls) || !within(walls, WALLS))
    throw new Error("the sheet is folded into 6 to 80 whole walls");
  if (!within(angle_deg, ANGLE_DEG)) throw new Error("the walls lean at 0 to 80 degrees");
  if (!within(span_mm, SPAN_MM)) throw new Error("the gap is 100 to 280 mm wide");
  if (!within(load_g, LOAD_G)) throw new Error("the load is 0 to 2000 g");
  if (!within(grammage, GRAMMAGE)) throw new Error("the paper weighs 60 to 160 g a square metre");
}

function bucklingPa(thickM: number, wallM: number): number {
  const stiff = Math.sqrt(E_ALONG * E_ACROSS) / (1 - POISSON[0] * POISSON[1]);
  return ((K_BENDING * Math.PI ** 2 * stiff) / 12) * (thickM / wallM) ** 2;
}

const grams = (newton: number) => (Math.max(0, newton) / G) * 1000;

export function figures(setup: Setup): FoldedFigures {
  check(setup);
  const thick = setup.grammage / 1000 / DENSITY;
  const wall = WIDTH_M / setup.walls;
  const lean = (setup.angle_deg * Math.PI) / 180;
  const height = wall * Math.sin(lean);
  const span = setup.span_mm / 1000;
  const inertia = (WIDTH_M * thick * (height ** 2 + (thick * Math.cos(lean)) ** 2)) / 12;
  const stiff = E_ALONG * inertia;
  const own = (setup.grammage / 1000) * WIDTH_M * G;
  const ownSag = (5 * own * span ** 4) / (384 * stiff);
  const perNewton = span ** 3 / (48 * stiff);
  const ownMoment = (own * span ** 2) / 8;
  const edge = (height + thick * Math.cos(lean)) / 2;
  const buckle = bucklingPa(thick, wall);
  const gramsTo = (moment: number) => grams((4 * (moment - ownMoment)) / span);

  const sagG = grams((SAG_SHARE * span - ownSag) / perNewton);
  const crushG = gramsTo((CRUSH_PA * inertia) / edge);
  const buckleG = height > 0 ? gramsTo((buckle * inertia) / (height / 2)) : null;
  let carries = sagG;
  let limit: Limit = "sag";
  if (crushG < carries) [carries, limit] = [crushG, "crush"];
  if (buckleG !== null && buckleG < carries) [carries, limit] = [buckleG, "buckle"];
  const load = (setup.load_g / 1000) * G;
  const stands = ownSag + load * perNewton <= SAG_SHARE * span;
  const sheetG = setup.grammage * WIDTH_M * LENGTH_M;
  return {
    thick_mm: 1000 * thick,
    wall_mm: 1000 * wall,
    best_wall_mm: 1000 * thick * Math.sqrt(bucklingPa(1, 1) / CRUSH_PA),
    height_mm: 1000 * height,
    deck_mm: 1000 * WIDTH_M * Math.cos(lean),
    inertia_mm4: 1e12 * inertia,
    stiffer: inertia / ((WIDTH_M * thick ** 3) / 12),
    sheet_g: sheetG,
    own_sag_mm: 1000 * ownSag,
    load_sag_mm: 1000 * load * perNewton,
    buckle_mpa: buckle / 1e6,
    stress_mpa: stands ? ((ownMoment + (load * span) / 4) * edge) / inertia / 1e6 : null,
    sag_g: sagG,
    crush_g: crushG,
    buckle_g: buckleG,
    carries_g: carries,
    limit,
    times: carries / sheetG,
    holds: stands && carries > 0 && setup.load_g <= carries,
  };
}

/** How many walls carry the most, everything else kept; the fewest of them if several do. */
export function bestWalls(setup: Setup): number {
  let best = WALLS[0];
  let most = -1;
  for (let walls = WALLS[0]; walls <= WALLS[1]; walls += 1) {
    const carries = figures({ ...setup, walls }).carries_g;
    if (carries > most) [best, most] = [walls, carries];
  }
  return best;
}
