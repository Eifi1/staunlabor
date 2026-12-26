/**
 * Glasses that darken by themselves, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/photochromic_lens.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the lens darkens and clears while the reader watches and changes the light and the warmth at any moment. No time
 * loop: the lens at any time is one formula. Not ported: the page's start, which the page takes from the defaults. A change
 * to the model is made in Python first.
 */

const KELVIN = 273.15;
const WARM_C = 21.0;
const HALF_WARM_S = 56.0;
const COLD_C = 6.0;
const HALF_COLD_S = 301.0;
const SUN_COOL_C = 10.0;
const DENSITY_COOL = 10.29 / 11;
const SUN_HOT_C = 35.0;
const DENSITY_HOT = 3.75 / 11;
const CLEAR = 0.88;
const WARMTH_K = Math.log(HALF_COLD_S / HALF_WARM_S) / (1 / (COLD_C + KELVIN) - 1 / (WARM_C + KELVIN));
/** What the page compares: a quarter of the ultraviolet. */
export const LESS_UV = 0.25;
const TEMPERATURE_C: readonly [number, number] = [-20.0, 50.0];
const UV: readonly [number, number] = [0.0, 1.0];
const SECONDS: readonly [number, number] = [0.0, 86_400.0];

/** The engine's `Lens`: its temperature, °C, the ultraviolet as a share of the simulated sun's, how long that has lasted, s, and
 *  the share of open molecules it began with. */
export interface Lens {
  temperature_c: number;
  uv: number;
  seconds: number;
  start: number;
}

/** The engine's `PhotochromFigures`. */
export interface PhotochromFigures {
  open_now: number;
  open_end: number;
  light_now: number;
  light_end: number;
  opening: number;
  closing: number;
  most_of_the_way_s: number;
  half_life_s: number;
  quarter_c: number;
}

/** The share of the open molecules that closes in a second. */
function closingRate(celsius: number): number {
  return (Math.LN2 / HALF_WARM_S) * Math.exp(WARMTH_K * (1 / (WARM_C + KELVIN) - 1 / (celsius + KELVIN)));
}

/** The share of the closed molecules the whole simulated sun opens in a second. */
function openingRate(): number {
  const ratio = DENSITY_HOT / DENSITY_COOL;
  return (ratio * closingRate(SUN_HOT_C) - closingRate(SUN_COOL_C)) / (1 - ratio);
}

const OPENING_PER_S = openingRate();
const DENSITY_ALL = DENSITY_COOL * (1 + closingRate(SUN_COOL_C) / OPENING_PER_S);

function check(name: string, value: number, [least, most]: readonly [number, number]): void {
  if (!(value >= least && value <= most)) throw new RangeError(`${name} is ${least} to ${most}`);
}

const light = (open: number) => CLEAR * 10 ** (-DENSITY_ALL * open);

/** The lens at its moment, in closed form. */
export function figures(lens: Lens): PhotochromFigures {
  check("temperature_c", lens.temperature_c, TEMPERATURE_C);
  check("uv", lens.uv, UV);
  check("seconds", lens.seconds, SECONDS);
  check("start", lens.start, [0, 1]);
  const opens = OPENING_PER_S * lens.uv;
  const closes = closingRate(lens.temperature_c);
  const end = opens / (opens + closes);
  const now = end + (lens.start - end) * Math.exp(-(opens + closes) * lens.seconds);
  const kelvin = lens.temperature_c + KELVIN;
  return {
    open_now: now,
    open_end: end,
    light_now: light(now),
    light_end: light(end),
    opening: opens * (1 - now),
    closing: closes * now,
    most_of_the_way_s: Math.LN10 / (opens + closes),
    half_life_s: Math.LN2 / closes,
    quarter_c: 1 / (1 / kelvin - Math.log(LESS_UV) / WARMTH_K) - KELVIN,
  };
}
