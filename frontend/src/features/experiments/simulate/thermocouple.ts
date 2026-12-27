/**
 * Two wires measure a glow, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thermocouple.py` — the voltage of a
 * pair of wires between a hot and a cold end, by NIST's reference functions,
 * and what the table says of it with and without the cold end — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing and the chart follow a slider at once. Closed forms,
 * and the table asked backwards by halving; no time loop. A change to the
 * model is made in Python first.
 */

const K_MV = [
  -0.17600413686e-1, 0.38921204975e-1, 0.18558770032e-4, -0.99457592874e-7, 0.31840945719e-9, -0.56072844889e-12,
  0.56075059059e-15, -0.32020720003e-18, 0.97151147152e-22, -0.12104721275e-25,
];
const K_BELL = [0.1185976, -0.1183432e-3, 0.1269686e3];
const S_LOW_MV = [
  0, 0.540313308631e-2, 0.12593428974e-4, -0.232477968689e-7, 0.322028823036e-10, -0.331465196389e-13,
  0.255744251786e-16, -0.125068871393e-19, 0.271443176145e-23,
];
const S_HIGH_MV = [1.32900444085, 0.334509311344e-2, 0.654805192818e-5, -0.164856259209e-8, 0.129989605174e-13];
const S_SPLIT_C = 1064.18;
export const HOTS_C: readonly [number, number] = [50, 1300];
export const COLDS_C: readonly [number, number] = [0, 50];
export const PAIRS: readonly Pair[] = ["k", "s", "same"];
const HALVINGS = 60;

/** Nickel-chromium with nickel, platinum-rhodium with platinum, or twice the same wire. */
export type Pair = "k" | "s" | "same";

/** The engine's `Couple`: the pair, its hot end and its cold one. */
export interface Couple {
  pair: Pair;
  hot_c: number;
  cold_c: number;
}

/** The engine's `CoupleFigures`. */
export interface CoupleFigures {
  volts_mv: number;
  cold_mv: number;
  hot_mv: number;
  slope_uv: number;
  uncorrected_c: number | null;
  added_c: number | null;
  read_c: number | null;
}

function check(couple: Couple): void {
  if (!PAIRS.includes(couple.pair)) throw new RangeError(`the pair is one of ${PAIRS.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the hot end, °C,", couple.hot_c, HOTS_C],
    ["the cold end, °C,", couple.cold_c, COLDS_C],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** A polynomial and its slope, by Horner's rule. */
function series(terms: readonly number[], tC: number): [number, number] {
  let value = 0;
  let slope = 0;
  for (let i = terms.length - 1; i >= 0; i--) {
    slope = slope * tC + value;
    value = value * tC + terms[i];
  }
  return [value, slope];
}

/** The engine's `table`: the pair's reference function at `tC`, millivolts, and millivolts a degree. */
export function table(pair: Pair, tC: number): [number, number] {
  if (pair === "same") return [0, 0];
  if (pair === "s") return series(tC <= S_SPLIT_C ? S_LOW_MV : S_HIGH_MV, tC);
  const [value, slope] = series(K_MV, tC);
  const [height, width, middle] = K_BELL;
  const off = tC - middle;
  const bell = height * Math.exp(width * off * off);
  return [value + bell, slope + 2 * width * off * bell];
}

/** The engine's `_asked_backwards`: the temperature at which the table has `mv`. */
function askedBackwards(pair: Pair, mv: number): number {
  let low = 0;
  let high = HOTS_C[1];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (table(pair, middle)[0] < mv) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The engine's `figures`: everything the page shows of one pair between two temperatures. */
export function figures(couple: Couple): CoupleFigures {
  check(couple);
  const { pair, hot_c, cold_c } = couple;
  const [hot, slope] = table(pair, hot_c);
  const [cold] = table(pair, cold_c);
  const volts = hot - cold;
  const none = pair === "same";
  const alone = none ? null : askedBackwards(pair, volts);
  return {
    volts_mv: volts,
    cold_mv: cold,
    hot_mv: hot,
    slope_uv: 1000 * slope,
    uncorrected_c: alone,
    added_c: alone === null ? null : alone + cold_c,
    read_c: none ? null : askedBackwards(pair, volts + cold),
  };
}
