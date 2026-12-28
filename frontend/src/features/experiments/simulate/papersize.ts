/**
 * The sheet that keeps its shape, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/a4_ratio.py`: a sheet halved again
 * and again, its measures, its shape, and what two of its pages leave empty on one; held to it by `simulate.test.ts`.
 *
 * Why here: the drawings follow the sliders and the cuts at every frame. A change to the model is made in Python first.
 */

export type Sheet = "a" | "letter" | "own";
export const SHEETS: readonly Sheet[] = ["a", "letter", "own"];
export const RATIO: readonly [number, number] = [1, 2];
export const MOST_CUTS = 10;
const METRE_MM = 1000;
const LETTER_START_MM: readonly [number, number] = [863.6, 1117.6];

/** The engine's `Setup`. */
export interface Setup {
  sheet: Sheet;
  ratio: number;
  cuts: number;
}

/** The engine's `SheetFigures`. */
export interface SheetFigures {
  short_mm: number;
  long_mm: number;
  ratio: number;
  start_ratio: number;
  area_cm2: number;
  factor: number;
  blank: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!SHEETS.includes(s.sheet)) throw new Error(`the sheet is one of ${SHEETS.join(", ")}`);
  if (!(s.ratio >= RATIO[0] && s.ratio <= RATIO[1])) throw new Error(`the ratio must be ${RATIO[0]} to ${RATIO[1]}`);
  if (!(s.cuts >= 0 && s.cuts <= MOST_CUTS && Number.isInteger(s.cuts))) {
    throw new Error(`the sheet is halved 0 to ${MOST_CUTS} times`);
  }
}

/** The uncut sheet's short and long side, mm. */
function start(s: Setup): readonly [number, number] {
  if (s.sheet === "letter") return LETTER_START_MM;
  const root = Math.sqrt(s.sheet === "a" ? Math.sqrt(2) : s.ratio);
  return [METRE_MM / root, METRE_MM * root];
}

const nearest = (mm: number) => Math.floor(mm + 0.5);

/** The sides as they are given, whole mm: the A sheets by the standard's own rule. */
function written(s: Setup, short: number, long: number): readonly [number, number] {
  if (s.sheet !== "a") return [nearest(short), nearest(long)];
  let [a, b] = start(s).map(nearest);
  for (let i = 0; i < s.cuts; i += 1) [a, b] = [Math.floor(b / 2), a];
  return [a, b];
}

/** The sheet after its cuts. */
export function figures(s: Setup): SheetFigures {
  checkSetup(s);
  const [startShort, startLong] = start(s);
  let [short, long] = [startShort, startLong];
  for (let i = 0; i < s.cuts; i += 1) [short, long] = [Math.min(long / 2, short), Math.max(long / 2, short)];
  const [short_mm, long_mm] = written(s, short, long);
  const ratio = long / short;
  const factor = Math.min(ratio / 2, 1 / ratio);
  return {
    short_mm,
    long_mm,
    ratio,
    start_ratio: startLong / startShort,
    area_cm2: (short * long) / 100,
    factor,
    blank: Math.max(0, 1 - 2 * factor ** 2),
  };
}
