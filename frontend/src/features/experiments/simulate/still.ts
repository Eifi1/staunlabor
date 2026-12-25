/**
 * Two liquids boiled apart, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/distillation.py` — where a mixture
 * boils (Raoult's law with van Laar's coefficients), how strong the vapour over
 * it is, the vapour caught and boiled again, and the liquid that boiling no
 * longer changes — held to it by `simulate.test.ts`.
 *
 * Why here: the staircase grows frame by frame, and the reader changes the pair
 * and the strength while it does. A change to the model is made in Python first.
 */

export type Pair = "spirit" | "alike";
type Liquid = "ethanol" | "water" | "benzene" | "toluene";

/** Antoine's three coefficients for °C, the pressure they make at one atmosphere, the molar mass in g/mol. */
export const LIQUIDS: Readonly<Record<Liquid, readonly [number, number, number, number, number]>> = {
  ethanol: [8.20417, 1642.89, 230.3, 760.0, 46.069],
  water: [8.07131, 1730.63, 233.426, 760.0, 18.015],
  benzene: [4.01814, 1203.835, 219.924, 1.01325, 78.114],
  toluene: [4.07827, 1343.943, 219.377, 1.01325, 92.141],
};
export const PAIRS: Readonly<Record<Pair, readonly [Liquid, Liquid, number, number]>> = {
  spirit: ["ethanol", "water", 1.6798, 0.9227],
  alike: ["benzene", "toluene", 0.0, 0.0],
};
/** Cornell and Montonna 1933: ethanol in the liquid and in the vapour, per cent by weight. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [0.76, 6.15],
  [1.27, 10.97],
  [2.02, 19.98],
  [2.27, 19.78],
  [3.01, 26.2],
  [3.5, 29.03],
  [4.96, 37.48],
  [6.15, 42.31],
  [6.86, 44.8],
  [8.48, 49.22],
  [10.08, 53.1],
  [13.6, 58.87],
  [15.09, 61.03],
  [17.16, 63.01],
  [18.99, 64.64],
  [19.38, 65.11],
  [20.96, 66.3],
  [22.69, 67.74],
  [25.3, 69.04],
  [26.92, 69.64],
  [29.89, 71.31],
  [32.9, 72.28],
  [33.23, 72.84],
  [36.56, 73.7],
  [38.08, 74.01],
  [41.17, 74.77],
  [45.07, 75.9],
  [48.84, 76.78],
  [52.86, 77.64],
  [56.94, 78.62],
  [61.24, 79.85],
  [65.57, 80.85],
  [68.52, 81.7],
  [70.89, 82.6],
  [74.77, 83.9],
  [77.99, 85.05],
  [81.51, 86.51],
  [83.96, 87.64],
  [85.99, 88.79],
  [87.97, 89.96],
  [90.06, 91.24],
  [92.77, 93.26],
  [94.2, 94.29],
  [95.5, 95.5],
  [96.27, 96.14],
  [98.07, 97.9],
];
export const START_PCT = [0.1, 99.9] as const;
export const MOST_TIMES = 20;

const COLDEST_C = 60.0;
const HOTTEST_C = 120.0;
const HALVINGS = 42;

/** The engine's `Still`: the pair, how strong the liquid in the pot is, how often it has been boiled. */
export interface Still {
  pair: Pair;
  start_pct: number;
  times: number;
}

/** The engine's `StillFigures`. */
export interface StillFigures {
  liquid_pct: number;
  boils_c: number;
  vapour_pct: number;
  gain: number;
  other_pct: number;
  ease: number;
  stop_pct: number | null;
  stop_c: number | null;
  steps_pct: number[];
}

/** The engine's `Still.__post_init__`: the same bounds, the same refusals. */
function checkStill(still: Still): void {
  if (!(still.pair in PAIRS)) throw new Error("the pair is spirit or alike");
  if (!(still.start_pct >= START_PCT[0] && still.start_pct <= START_PCT[1])) {
    throw new Error("the pot holds 0.1 to 99.9 per cent of the first liquid");
  }
  if (!Number.isInteger(still.times) || still.times < 0 || still.times > MOST_TIMES) {
    throw new Error("it is boiled a whole number of times, up to 20");
  }
}

/** The first liquid's share of the molecules: `x = (w/M₁)/(w/M₁ + (1 − w)/M₂)`. */
function ofMolecules(pair: Pair, pct: number): number {
  const ours = pct / LIQUIDS[PAIRS[pair][0]][4];
  const others = (100 - pct) / LIQUIDS[PAIRS[pair][1]][4];
  return ours / (ours + others);
}

/** The vapour pressure of a liquid by itself, atmospheres: `10^(A − B/(C + T))`. */
function aloneAtm(name: Liquid, celsius: number): number {
  const [a, b, c, atmosphere] = LIQUIDS[name];
  return 10 ** (a - b / (c + celsius)) / atmosphere;
}

/** The activity coefficients `γ₁` and `γ₂` after van Laar. */
export function eagerness(pair: Pair, pct: number): readonly [number, number] {
  const [, , first, second] = PAIRS[pair];
  if (first === 0) return [1.0, 1.0];
  const x = ofMolecules(pair, pct);
  const ours = first * x;
  const others = second * (1 - x);
  const both = ours + others;
  return [Math.exp(first * (others / both) ** 2), Math.exp(second * (ours / both) ** 2)];
}

/** Where `x₁γ₁p₁(T) + x₂γ₂p₂(T)` is one atmosphere, by halving. */
function boilingC(pair: Pair, pct: number): number {
  const [ofFirst, ofSecond] = eagerness(pair, pct);
  const x = ofMolecules(pair, pct);
  const [first, second] = PAIRS[pair];
  let low = COLDEST_C;
  let high = HOTTEST_C;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    const pressure = x * ofFirst * aloneAtm(first, middle) + (1 - x) * ofSecond * aloneAtm(second, middle);
    if (pressure > 1) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** How many times as easily the first liquid leaves as the second: `α = γ₁p₁/(γ₂p₂)`. */
export function ease(pair: Pair, pct: number): number {
  if (!(pct >= 0 && pct <= 100)) throw new Error("a share is 0 to 100 per cent");
  const celsius = boilingC(pair, pct);
  const [ofFirst, ofSecond] = eagerness(pair, pct);
  const [first, second] = PAIRS[pair];
  return (ofFirst * aloneAtm(first, celsius)) / (ofSecond * aloneAtm(second, celsius));
}

/** The first liquid's share of the vapour, by weight: `y/(1 − y) = α·w/(1 − w)`. */
export function vapourPct(pair: Pair, pct: number): number {
  const alpha = ease(pair, pct);
  return (100 * alpha * pct) / (alpha * pct + 100 - pct);
}

/** The liquid at which `α` falls to 1, by halving; none where it never does. */
function stopPct(pair: Pair): number | null {
  if (ease(pair, 100) >= 1) return null;
  let low = 0;
  let high = 100;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (ease(pair, middle) > 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The liquid boiled `times` times, each time the first vapour caught, and the next boiling. */
export function figures(still: Still): StillFigures {
  checkStill(still);
  const steps = [still.start_pct];
  for (let k = 0; k < still.times; k++) steps.push(vapourPct(still.pair, steps[k]));
  const liquid = steps[still.times];
  const vapour = vapourPct(still.pair, liquid);
  const stop = stopPct(still.pair);
  return {
    liquid_pct: liquid,
    boils_c: boilingC(still.pair, liquid),
    vapour_pct: vapour,
    gain: vapour - liquid,
    other_pct: 100 - liquid,
    ease: ease(still.pair, liquid),
    stop_pct: stop,
    stop_c: stop === null ? null : boilingC(still.pair, stop),
    steps_pct: steps,
  };
}
