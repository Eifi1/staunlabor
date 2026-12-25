/**
 * The line that never gets straight, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/taut_line.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader pulls the line tight and the sag and the pull follow at once. No time loop: the line is at rest.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const SPAN_M: readonly [number, number] = [1.0, 50.0];
const LOAD_KG: readonly [number, number] = [0.0, 200.0];
const TIGHT_N: readonly [number, number] = [0.0, 20_000.0];
const OWN_KG_M: readonly [number, number] = [0.001, 1.0];
const STIFF_N: readonly [number, number] = [1_000.0, 1_000_000.0];
const HALVINGS = 60;

/** The engine's `Line`: the posts' distance, m, the load, kg, the pull before anything hangs, N, the pull that would double
 *  the line's length, N, and what a metre of it weighs, kg. */
export interface Line {
  span_m: number;
  load_kg: number;
  tight_n: number;
  stiff_n: number;
  own_kg_m: number;
}

export const SLACKLINE: Line = { span_m: 10.0, load_kg: 80.0, tight_n: 3_000.0, stiff_n: 100_000.0, own_kg_m: 0.05 };

/** The engine's `ClotheslineFigures`. */
export interface ClotheslineFigures {
  weight_n: number;
  sag_m: number;
  angle_deg: number;
  pull_n: number;
  times: number;
  longer_m: number;
  halve_n: number;
}

function within(value: number, [low, high]: readonly [number, number]): boolean {
  return value >= low && value <= high;
}

/** What the engine's `Line` refuses. */
function check(line: Line): void {
  if (!within(line.span_m, SPAN_M)) throw new Error("the posts stand 1 to 50 m apart");
  if (!within(line.load_kg, LOAD_KG)) throw new Error("what hangs on the line weighs 0 to 200 kg");
  if (!within(line.tight_n, TIGHT_N)) throw new Error("the line is pulled tight with 0 to 20,000 N");
  if (!within(line.stiff_n, STIFF_N)) throw new Error("the line's stiffness is 1000 to 1,000,000 N");
  if (!within(line.own_kg_m, OWN_KG_M)) throw new Error("a metre of line weighs 1 g to 1 kg");
}

/** By what share the line is longer than the way from post to post. */
function longer(spanM: number, sagM: number): number {
  const slope = ((2 * sagM) / spanM) ** 2;
  return slope / (Math.sqrt(1 + slope) + 1);
}

/** The pull that carries `weightN` in the middle at this sag. */
export function pullN(weightN: number, spanM: number, sagM: number): number {
  if (!(sagM > 0)) throw new Error("a straight line can carry nothing: the sag must be above naught");
  return (weightN * Math.hypot(spanM, 2 * sagM)) / (4 * sagM);
}

/** The pull the line has once it is stretched to this sag. */
export function givenN(spanM: number, tightN: number, stiffN: number, sagM: number): number {
  return tightN + (stiffN + tightN) * longer(spanM, sagM);
}

function restSagM(weightN: number, { span_m, tight_n, stiff_n }: Line): number {
  let low = 0;
  let high = span_m / 2;
  if (givenN(span_m, tight_n, stiff_n, high) < pullN(weightN, span_m, high))
    throw new Error("so soft a line would sag by more than half its span");
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (givenN(span_m, tight_n, stiff_n, middle) < pullN(weightN, span_m, middle)) low = middle;
    else high = middle;
  }
  return high;
}

function tightForN(line: Line, weightN: number, sagM: number): number {
  const more = longer(line.span_m, sagM);
  return (pullN(weightN, line.span_m, sagM) - line.stiff_n * more) / (1 + more);
}

export function figures(line: Line): ClotheslineFigures {
  check(line);
  const weight = G0 * (line.load_kg + (line.own_kg_m * line.span_m) / 2);
  const sag = restSagM(weight, line);
  const pull = pullN(weight, line.span_m, sag);
  return {
    weight_n: weight,
    sag_m: sag,
    angle_deg: (180 / Math.PI) * Math.atan2(2 * sag, line.span_m),
    pull_n: pull,
    times: pull / weight,
    longer_m: line.span_m * longer(line.span_m, sag),
    halve_n: tightForN(line, weight, sag / 2),
  };
}
