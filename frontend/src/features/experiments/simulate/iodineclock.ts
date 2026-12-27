/**
 * Two clear liquids that wait before they turn dark blue, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/iodine_clock.py` — a slow reaction makes iodine, a fast one takes it away until
 * its helper, thiosulfate, is used up — held to it by `simulate.test.ts`.
 *
 * Why here: the beakers are drawn while the clock runs, and the curves are asked at a hundred moments. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

const LN_A = 15.583;
const SLOPE_K = 6218.4;
const GAS_J = 8.314;
const ZERO_C = 273.15;
/** From here on starch shows iodine, mmol/l. */
export const SEEN = 0.02;
/** The report's runs with 42.1 mmol/l iodide and 21.1 mmol/l persulfate: temperature, K, and the time to the blue, s. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [283, 459],
  [294, 159.5],
  [303, 107.8],
  [313, 52],
];
/** The settings' ends: iodide and persulfate, thiosulfate, mmol/l, and the temperature, °C. */
export const LEAST = 20;
export const MOST = 60;
export const MOST_HELPER = 2.5;
export const COLDEST_C = 5;
export const WARMEST_C = 45;

/** The engine's `Setup`: a beaker right after pouring together, mmol/l and °C. */
export interface Setup {
  iodide: number;
  persulfate: number;
  thiosulfate: number;
  celsius: number;
}

/** The beaker on the left, the report's run 1. */
export const REFERENCE: Setup = { iodide: 42.1, persulfate: 42.1, thiosulfate: 1.26, celsius: 20.85 };

/** The engine's `Moment`: what is in the beaker, mmol/l; `iodine` left over, `made` all that was ever made. */
export interface Moment {
  persulfate: number;
  iodide: number;
  thiosulfate: number;
  iodine: number;
  made: number;
}

/** The engine's `IodineclockFigures`. */
export interface IodineclockFigures {
  k: number;
  energy_kj: number;
  gone_s: number;
  wait_s: number;
  turn_s: number;
  reference_s: number;
  ratio: number;
  rate: number;
  undone: number;
  used: number;
  ten_degrees: number;
}

const within = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!(within(setup.iodide, LEAST, MOST) && within(setup.persulfate, LEAST, MOST))) {
    throw new Error(`iodide and persulfate are ${LEAST} to ${MOST} mmol/l`);
  }
  if (!within(setup.thiosulfate, 0, MOST_HELPER)) throw new Error(`the thiosulfate is naught to ${MOST_HELPER} mmol/l`);
  if (!within(setup.celsius, COLDEST_C, WARMEST_C)) {
    throw new Error(`the beaker is ${COLDEST_C} to ${WARMEST_C} °C warm`);
  }
}

/** `k = A·e^(−E/RT)`, l/(mol·s). */
const kAt = (celsius: number) => Math.exp(LN_A - SLOPE_K / (celsius + ZERO_C));

/** `k` for concentrations in mmol/l: l/(mmol·s). */
const pace = (setup: Setup) => kAt(setup.celsius) / 1000;

/** When the helper is used up, s. */
function goneS(setup: Setup): number {
  const half = setup.thiosulfate / 2;
  return Math.log1p(half / (setup.persulfate - half)) / (pace(setup) * setup.iodide);
}

/** The iodine left over so long after the helper's end, mmol/l. */
function free(setup: Setup, seconds: number): number {
  const left = setup.persulfate - setup.thiosulfate / 2;
  const d = 2 * left - setup.iodide;
  const kt = pace(setup) * seconds;
  const g = d ? Math.expm1(kt * d) / d : kt;
  return (left * setup.iodide * g) / (1 + 2 * left * g);
}

/** How long after the helper's end there is iodine enough to see, s: `free` turned round. */
function seenAfter(setup: Setup): number {
  const left = setup.persulfate - setup.thiosulfate / 2;
  const d = 2 * left - setup.iodide;
  const g = SEEN / (left * (setup.iodide - 2 * SEEN));
  return (d ? Math.log1p(d * g) / d : g) / pace(setup);
}

/** From pouring together to the blue one can see, s. */
export function waitS(setup: Setup): number {
  check(setup);
  return goneS(setup) + seenAfter(setup);
}

/** The beaker so long after pouring together. */
export function moment(setup: Setup, seconds: number): Moment {
  check(setup);
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the time is naught or more");
  const gone = goneS(setup);
  if (seconds < gone) {
    const made = -setup.persulfate * Math.expm1(-pace(setup) * setup.iodide * seconds);
    return {
      persulfate: setup.persulfate - made,
      iodide: setup.iodide,
      thiosulfate: setup.thiosulfate - 2 * made,
      iodine: 0,
      made,
    };
  }
  const iodine = free(setup, seconds - gone);
  const made = setup.thiosulfate / 2 + iodine;
  return { persulfate: setup.persulfate - made, iodide: setup.iodide - 2 * iodine, thiosulfate: 0, iodine, made };
}

/** The page's numbers for one beaker, beside the left one. */
export function figures(setup: Setup): IodineclockFigures {
  const wait = waitS(setup);
  const gone = goneS(setup);
  const reference = waitS(REFERENCE);
  return {
    k: kAt(setup.celsius),
    energy_kj: (SLOPE_K * GAS_J) / 1000,
    gone_s: gone,
    wait_s: wait,
    turn_s: wait - gone,
    reference_s: reference,
    ratio: wait / reference,
    rate: 1000 * pace(setup) * setup.persulfate * setup.iodide,
    undone: (1000 * setup.thiosulfate) / 2,
    used: setup.thiosulfate / 2 / setup.persulfate,
    ten_degrees: kAt(setup.celsius + 10) / kAt(setup.celsius),
  };
}
