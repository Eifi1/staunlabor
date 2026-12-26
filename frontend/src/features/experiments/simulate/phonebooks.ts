/**
 * Two books that will not part, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/interleaved_books.py` — the
 * pull at which two books laid into each other slide apart, what each sheet carries of it, and where the paper tears first — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the gap grows sixty times a second while the books are pulled apart. Closed forms, no time loop. The page's start comes with
 * the defaults. A change to the model is made in Python first.
 */

const GRAVITY = 9.81;
export const OUTER_N = 0.01;
const WIDTH_M = 0.12;
const STRENGTH_N_M = (9 * 9.80665) / 0.0254;
const STRONG_MM = 0.1;
const MEASURED_ALPHA = 9;
const PERSON_KG = 75;
const CAR_KG = 1000;
const TANKS_N = 8000 * 4.4482216;

export const SHEETS: readonly [number, number] = [10, 400];
export const GAP_MM: readonly [number, number] = [10, 200];
export const THICKNESS_MM: readonly [number, number] = [0.04, 0.15];
export const FRICTION: readonly [number, number] = [0.2, 1.5];
export const CHART_SHEETS = 200;
const CHART_STEP = 2;

/** Every sheet left in, or every other one taken out of both books. */
export type Books = "whole" | "thinned";

/** The engine's `Setup`: sheets in each book, the gap from a spine to the overlap, a sheet's thickness, the friction, the books. */
export interface Setup {
  sheets: number;
  gap_mm: number;
  thickness_mm: number;
  friction: number;
  books: Books;
}

/** The engine's `BookFigures`. */
export interface BookFigures {
  alpha: number;
  measured: boolean;
  slide_n: number | null;
  weight_kg: number | null;
  inner_n: number;
  strength_n: number;
  tears: boolean;
  harder: number | null;
  tilt_deg: number;
  tear_sheets: number | null;
  marks_n: [number, number, number];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const { sheets } = setup;
  if (!(Number.isInteger(sheets) && sheets % 2 === 0 && sheets >= SHEETS[0] && sheets <= SHEETS[1])) {
    throw new Error("a book has 10 to 400 sheets, an even number");
  }
  if (setup.books !== "whole" && setup.books !== "thinned") throw new Error("the books are whole or thinned");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.gap_mm, GAP_MM, "the gap is 10 to 200 mm"],
    [setup.thickness_mm, THICKNESS_MM, "a sheet is 0.04 to 0.15 mm thick"],
    [setup.friction, FRICTION, "the friction is 0.2 to 1.5"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** Python's `math.erf` for arguments from 0 to about 3.5, by the series `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`: the browser has none. */
function erf(x: number): number {
  let term = x;
  let total = x;
  for (let n = 1; term > 1e-17 * total; n += 1) {
    term *= (2 * x * x) / (2 * n + 1);
    total += term;
  }
  return (2 / Math.sqrt(Math.PI)) * Math.exp(-x * x) * total;
}

function alphaOf(setup: Setup): number {
  if (setup.books === "thinned") return 0;
  return (2 * setup.friction * setup.thickness_mm * (setup.sheets / 2) ** 2) / setup.gap_mm;
}

const strengthN = (setup: Setup) => (STRENGTH_N_M * WIDTH_M * setup.thickness_mm) / STRONG_MM;

/** The pull at which the books slide, N; none if the middle sheets would tear before. */
function slideN(setup: Setup): number | null {
  const alpha = alphaOf(setup);
  if (alpha === 0) return (setup.sheets / 2) * OUTER_N;
  if (alpha >= Math.log(strengthN(setup) / OUTER_N)) return null;
  const gain = Math.sqrt(Math.PI / (4 * alpha)) * Math.exp(alpha) * erf(Math.sqrt(alpha));
  return setup.sheets * OUTER_N * gain;
}

/** The pull on the sheet at `place`, 0 in the middle of the book to 1 outside, as the books start to slide, N; at most what it bears. */
export function sheetN(setup: Setup, place: number): number {
  checkSetup(setup);
  if (!(place >= 0 && place <= 1)) throw new Error("a sheet's place is 0 to 1");
  const strength = strengthN(setup);
  const most = Math.log(strength / OUTER_N) + 1;
  return Math.min(strength, OUTER_N * Math.exp(Math.min(most, alphaOf(setup) * (1 - place * place))));
}

/** The page's numbers for two equal books. */
export function figures(setup: Setup): BookFigures {
  checkSetup(setup);
  const alpha = alphaOf(setup);
  const slide = slideN(setup);
  const strength = strengthN(setup);
  const whole = setup.books === "whole";
  const slant = whole ? ((setup.sheets / 2) * setup.thickness_mm) / setup.gap_mm : 0;
  const bears = Math.log(strength / OUTER_N);
  return {
    alpha,
    measured: alpha <= MEASURED_ALPHA,
    slide_n: slide,
    weight_kg: slide === null ? null : slide / GRAVITY,
    inner_n: sheetN(setup, 0),
    strength_n: strength,
    tears: slide === null,
    harder: slide === null ? null : slide / ((setup.sheets / 2) * OUTER_N),
    tilt_deg: (Math.atan(slant) * 180) / Math.PI,
    tear_sheets: whole ? 2 * Math.sqrt((bears * setup.gap_mm) / (2 * setup.friction * setup.thickness_mm)) : null,
    marks_n: [PERSON_KG * GRAVITY, CAR_KG * GRAVITY, TANKS_N],
  };
}

/**
 * For books of ever more sheets, all else as set: the sheets, the pull that slides them apart, N, none where the paper tears first, and the
 * pull with every other sheet out.
 */
export function ladder(setup: Setup): [number, number | null, number][] {
  checkSetup(setup);
  const rows: [number, number | null, number][] = [];
  for (let sheets = SHEETS[0]; sheets <= CHART_SHEETS; sheets += CHART_STEP) {
    rows.push([sheets, slideN({ ...setup, sheets, books: "whole" }), (sheets / 2) * OUTER_N]);
  }
  return rows;
}
