/**
 * Cold from nothing but a current, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/peltier_cooler.py` — the heat balance of a Peltier module's cold plate and of
 * the heat sink behind it, solved in closed form, and the current at which the plate is coldest — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the picture and the curve follow the sliders. No time loop. A change to the model is made in Python first.
 */

const KELVIN = 273.15;
/** The room, °C, and the hot side on the data sheet. */
export const ROOM_C = 25;
const SHEET_V = 14.4;
/** The data sheet's current at the largest difference, its highest one, A. */
export const SHEET_A = 6.4;
const SHEET_K = 66;
/** The data sheet's highest temperature for the module, °C: that of its solder. */
export const SOLDER_C = 138;
const ALPHA = SHEET_V / (ROOM_C + KELVIN);
const OHM = (ALPHA * (ROOM_C + KELVIN - SHEET_K)) / SHEET_A;
const LEAK = (SHEET_A ** 2 * OHM) / 2 / SHEET_K;
/** The settings' ends: the current, A, the load, W, and the heat sink, K/W. */
export const MOST_A = 10;
export const MOST_LOAD_W = 40;
export const WORST_SINK = 0.5;
const BOX_K = 20;
const COMPRESSOR_SHARE = 0.4;

/** The engine's `Setup`: the current, A, the load on the cold plate, W, and the heat sink, K/W. */
export interface Setup {
  current_a: number;
  load_w: number;
  sink_k_w: number;
}

/** The engine's `PeltierFigures`. */
export interface PeltierFigures {
  cold_c: number;
  hot_c: number;
  lifted_w: number;
  heating_w: number;
  leak_w: number;
  drawn_w: number;
  given_w: number;
  cop: number | null;
  best_a: number;
  best_c: number;
}

/** The engine's `Prices`. */
export interface Prices {
  gentle_a: number;
  gentle_lifts_w: number;
  gentle_w: number;
  full_lifts_w: number;
  full_w: number;
  compressor_w: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!(setup.current_a >= 0 && setup.current_a <= MOST_A)) throw new Error(`the current is 0 to ${MOST_A} A`);
  if (!(setup.load_w >= 0 && setup.load_w <= MOST_LOAD_W)) throw new Error(`the load is 0 to ${MOST_LOAD_W} W`);
  if (!(setup.sink_k_w >= 0 && setup.sink_k_w <= WORST_SINK)) {
    throw new Error(`the heat sink has 0 to ${WORST_SINK} K/W`);
  }
}

/** `T_c = N(I)/D(I)`: the two balances with `T_h` eliminated, as polynomials in the current. */
function polynomials(setup: Setup): [number[], number[]] {
  const { sink_k_w: r, load_w: q } = setup;
  const above = [
    q * (1 + r * LEAK) + LEAK * (ROOM_C + KELVIN),
    -r * ALPHA * q,
    (OHM / 2) * (1 + 2 * r * LEAK),
    (-r * ALPHA * OHM) / 2,
  ];
  return [above, [LEAK, ALPHA, -r * ALPHA ** 2]];
}

const valueOf = (terms: number[], x: number) => terms.reduce((sum, term, n) => sum + term * x ** n, 0);
const slopeOf = (terms: number[], x: number) =>
  terms.reduce((sum, term, n) => (n === 0 ? sum : sum + n * term * x ** (n - 1)), 0);

/** The cold plate's and the hot side's temperature at this current, once all is settled, °C. */
export function plates(setup: Setup, currentA: number): [number, number] {
  const [above, below] = polynomials(setup);
  const cold = valueOf(above, currentA) / valueOf(below, currentA);
  const heat = (currentA ** 2 * OHM) / 2;
  const hot = cold + (ALPHA * currentA * cold - heat - setup.load_w) / LEAK;
  return [cold - KELVIN, hot - KELVIN];
}

/** The current at which the cold plate is coldest, A. */
function bestA(setup: Setup): number {
  const [above, below] = polynomials(setup);
  let [low, high] = [0, MOST_A];
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    const falls = slopeOf(above, middle) * valueOf(below, middle) < valueOf(above, middle) * slopeOf(below, middle);
    [low, high] = falls ? [middle, high] : [low, middle];
  }
  return (low + high) / 2;
}

export function figures(setup: Setup): PeltierFigures {
  check(setup);
  const amps = setup.current_a;
  const [cold, hot] = plates(setup, amps);
  const drawn = ALPHA * amps * (hot - cold) + amps ** 2 * OHM;
  const best = bestA(setup);
  return {
    cold_c: cold,
    hot_c: hot,
    lifted_w: ALPHA * amps * (cold + KELVIN),
    heating_w: (amps ** 2 * OHM) / 2,
    leak_w: LEAK * (hot - cold),
    drawn_w: drawn,
    given_w: setup.load_w + drawn,
    cop: drawn > 0 ? setup.load_w / drawn : null,
    best_a: best,
    best_c: plates(setup, best)[0],
  };
}

/** The heat one module takes out of the box, and the electricity for every 10 W of it, W. */
function pumped(amps: number): [number, number] {
  const cold = ROOM_C + KELVIN - BOX_K;
  const heat = ALPHA * amps * cold - (amps ** 2 * OHM) / 2 - LEAK * BOX_K;
  return [heat, (10 * (ALPHA * amps * BOX_K + amps ** 2 * OHM)) / heat];
}

/** Holding a box 20 K below a hot side at 25 °C, three ways. */
export function prices(): Prices {
  const cold = ROOM_C + KELVIN - BOX_K;
  const merit = ALPHA ** 2 / (OHM * LEAK);
  const gentle = (ALPHA * BOX_K) / (OHM * (Math.sqrt(1 + merit * (cold + BOX_K / 2)) - 1));
  const [gentle_lifts_w, gentle_w] = pumped(gentle);
  const [full_lifts_w, full_w] = pumped(SHEET_A);
  return {
    gentle_a: gentle,
    gentle_lifts_w,
    gentle_w,
    full_lifts_w,
    full_w,
    compressor_w: (10 * BOX_K) / cold / COMPRESSOR_SHARE,
  };
}
