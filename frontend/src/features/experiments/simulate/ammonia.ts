/**
 * Bread from the air, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/haber_equilibrium.py` — the ammonia there
 * can be at most, the gas's way to it over the iron, the best temperature and the
 * rounds — held to it by `simulate.test.ts`.
 *
 * Why here: the picture follows the gas at sixty frames a second, and every slider
 * redraws a curve over the temperature. Not ported: the heat set free, which only
 * the text states. `MEASURED` is Larson and Dodge's table, as the engine has it, for
 * the drawing. A change to the model is made in Python first.
 */

const LOG_K = [-2.691122, -5.519265e-5, 1.848863e-7, 2001.6, 2.6899] as const;
const LOG_REAL = [0.1191849, 25_122_730.0, 38.76816, 64.49429] as const;
const A_H = 20.01 / 101.325;
const A_N = 136.23 / 101.325;
const A_Z = 242.47 / 101.325;

const KB0 = 5.89e12;
const EB = 72_189.0;
const KC0 = 3.07e-2;
const EC = -81_028.0;
const ALPHA = 0.75;

const GAS = 8.314462618;
const ICE_K = 273.15;
const FED_MOL_M3 = 101_325 / (GAS * ICE_K);

export const WANTED = 0.98;

export const LEAST_C = 300.0;
export const MOST_C = 700.0;
export const LEAST_ATM = 1.0;
export const MOST_ATM = 1000.0;
const LEAST_S = 0.01;
const MOST_S = 100.0;

const FAR = 3.75;
const PARTS = 60;

/** The measured shares of ammonia at equilibrium: per temperature the pressure, atm, and per cent. */
export const MEASURED: readonly { celsius: number; shares: readonly (readonly [number, number])[] }[] = [
  {
    celsius: 350,
    shares: [
      [10, 7.35],
      [30, 17.8],
      [50, 25.11],
    ],
  },
  {
    celsius: 400,
    shares: [
      [10, 3.85],
      [30, 10.09],
      [50, 15.11],
      [100, 24.91],
    ],
  },
  {
    celsius: 450,
    shares: [
      [10, 2.04],
      [30, 5.8],
      [50, 9.17],
      [100, 16.36],
      [300, 35.5],
      [600, 53.6],
      [1000, 69.4],
    ],
  },
  {
    celsius: 500,
    shares: [
      [10, 1.2],
      [30, 3.48],
      [50, 5.58],
      [100, 10.4],
      [300, 26.2],
      [600, 42.1],
    ],
  },
];

/** The engine's `Plant`: the iron's temperature, the gas's pressure, the time over the iron. */
export interface Plant {
  celsius: number;
  atm: number;
  contact_s: number;
}

/** The engine's `Passage`: the way of the gas to its equilibrium. */
interface Passage {
  celsius: number;
  atm: number;
  most: number;
  times: readonly number[];
}

/** The engine's `AmmoniaFigures`. */
export interface AmmoniaFigures {
  share: number;
  most_share: number;
  conversion: number;
  apart: number;
  rounds: number;
  best_c: number;
  best_share: number;
}

function checkGas(celsius: number, atm: number): void {
  if (!(celsius >= LEAST_C && celsius <= MOST_C)) throw new Error(`the iron is ${LEAST_C} to ${MOST_C} °C hot`);
  if (!(atm >= LEAST_ATM && atm <= MOST_ATM)) throw new Error(`the pressure is ${LEAST_ATM} to ${MOST_ATM} atm`);
}

/** `K` of `½ N₂ + 3/2 H₂ ⇌ NH₃`, 1/atm, at `t` kelvin in a gas with `share` of ammonia. */
function constant(t: number, atm: number, share: number): number {
  const [a, b, c, d, e] = LOG_K;
  const ideal = a * Math.log10(t) + b * t + c * t * t + d / t + e;
  const s = (1 - share) * (0.75 * Math.sqrt(A_H) + 0.25 * Math.sqrt(A_N)) + share * Math.sqrt(A_Z);
  const [f, g, h, j] = LOG_REAL;
  return 10 ** (ideal + atm * (f / t + g / t ** 4 + (h * s + j * s * s) / (t * t)));
}

/** The share of ammonia among the molecules at equilibrium, by halving. */
export function equilibriumShare(celsius: number, atm: number): number {
  checkGas(celsius, atm);
  const t = celsius + ICE_K;
  const mix = Math.sqrt(27 / 256);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 60; i++) {
    const z = (low + high) / 2;
    if (z < (1 - z) ** 2 * mix * constant(t, atm, z) * atm) low = z;
    else high = z;
  }
  return (low + high) / 2;
}

/** How fast ammonia is made and falls apart, as conversion a second: Temkin and Pyzhev's two terms. */
function speeds(t: number, atm: number, conversion: number): readonly [number, number] {
  const share = conversion / (2 - conversion);
  const nitrogen = 0.25 * (1 - share) * atm;
  const hydrogen = 0.75 * (1 - share) * atm;
  const ammonia = share * atm;
  const k = (KB0 * Math.exp(-EB / (GAS * t))) / (KC0 * Math.exp(-EC / (GAS * t))) ** (2 * ALPHA);
  const ratio = (ammonia * ammonia) / hydrogen ** 3;
  const apart = ((2 * k) / FED_MOL_M3) * ratio ** (1 - ALPHA);
  return [(apart * constant(t, atm, share) ** 2 * nitrogen) / ratio, apart];
}

const wayTo = (most: number, v: number) => -most * Math.expm1(-v * v);

/** `dτ/dv` at `v`: naught at the start, where the pure gas reacts without bound. */
function pace(t: number, atm: number, most: number, v: number): number {
  if (v === 0) return 0;
  const [made, apart] = speeds(t, atm, wayTo(most, v));
  return (2 * v * most * Math.exp(-v * v)) / (made - apart);
}

/** The contact times on the way to equilibrium, summed up by Simpson's rule. */
export function passage(celsius: number, atm: number): Passage {
  const share = equilibriumShare(celsius, atm);
  const most = (2 * share) / (1 + share);
  const t = celsius + ICE_K;
  const h = FAR / PARTS;
  const times = [0];
  let before = 0;
  for (let k = 0; k < PARTS; k++) {
    const after = pace(t, atm, most, (k + 1) * h);
    times.push(times[k] + (h / 6) * (before + 4 * pace(t, atm, most, (k + 0.5) * h) + after));
    before = after;
  }
  return { celsius, atm, most, times };
}

/** The share of nitrogen and hydrogen turned into ammonia after `contactS`. */
export function conversionAfter(p: Passage, contactS: number): number {
  if (!(contactS >= 0 && contactS <= MOST_S)) throw new Error(`the gas is over the iron for naught to ${MOST_S} s`);
  if (contactS >= p.times[PARTS]) return wayTo(p.most, FAR);
  const k = p.times.findIndex((time) => contactS < time) - 1;
  const t = p.celsius + ICE_K;
  const start = (k * FAR) / PARTS;
  const before = pace(t, p.atm, p.most, start);
  let low = 0;
  let high = FAR / PARTS;
  for (let i = 0; i < 40; i++) {
    const h = (low + high) / 2;
    const middle = pace(t, p.atm, p.most, start + h / 2);
    const after = pace(t, p.atm, p.most, start + h);
    if (p.times[k] + (h / 6) * (before + 4 * middle + after) < contactS) low = h;
    else high = h;
  }
  return wayTo(p.most, start + (low + high) / 2);
}

/** `z = X/(2 − X)`: ammonia among the molecules, of which there are fewer as it forms. */
export const shareOf = (conversion: number) => conversion / (2 - conversion);

/** How much falls apart for every molecule made: naught at the start, one at equilibrium. */
export function fallApart(p: Passage, conversion: number): number {
  if (!(conversion >= 0 && conversion <= p.most)) throw new Error("the gas goes to its equilibrium, not past it");
  if (conversion === 0) return 0;
  const [made, apart] = speeds(p.celsius + ICE_K, p.atm, conversion);
  return Math.min(1, apart / made);
}

/** The share of ammonia in the gas that leaves the iron after `contactS`. */
export const shareAfter = (celsius: number, atm: number, contactS: number) =>
  shareOf(conversionAfter(passage(celsius, atm), contactS));

/** The temperature, to a whole degree, that leaves the most ammonia after `contactS`. */
function bestCelsius(atm: number, contactS: number): number {
  let low = LEAST_C;
  let high = MOST_C;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (shareAfter(middle, atm, contactS) < shareAfter(middle + 1, atm, contactS)) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The fewest rounds after which `WANTED` of the gas is turned, every pass turning the same share. */
const roundsFor = (conversion: number) => Math.ceil(Math.log1p(-WANTED) / Math.log1p(-conversion));

export function figures(p: Plant): AmmoniaFigures {
  if (!(p.contact_s >= LEAST_S && p.contact_s <= MOST_S)) {
    throw new Error(`the contact time is ${LEAST_S} to ${MOST_S} s`);
  }
  const way = passage(p.celsius, p.atm);
  const conversion = conversionAfter(way, p.contact_s);
  const best = bestCelsius(p.atm, p.contact_s);
  return {
    share: shareOf(conversion),
    most_share: equilibriumShare(p.celsius, p.atm),
    conversion,
    apart: fallApart(way, conversion),
    rounds: roundsFor(conversion),
    best_c: best,
    best_share: shareAfter(best, p.atm, p.contact_s),
  };
}
