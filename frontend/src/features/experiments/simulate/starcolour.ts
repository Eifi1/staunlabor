/**
 * A star's colour and light, in the browser: a port of `backend/staunlabor/domain/experiments/star_colour.py` — the black body's
 * colour, Ballesteros' thermometer and its inverse, the light from size and temperature — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves temperature and size, and the star, its curve and its place on the map follow at once. Closed forms and
 * one sum over the colours, no time loop. A change to the model is made in Python first.
 */

import { linearRgb, onScreen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";
import { peakM, spectralRadiance } from "./thermal";

export const SUN_K = 5772;
export const TEMPERATURE_K = [2500, 30000] as const;
export const RADIUS_SUN = [0.005, 1000] as const;

const SCALE_K = 4600;
const SLOPE = 0.92;
const FEET = [1.7, 0.62] as const;

type Word = "deep" | "bluish" | "white" | "yellowish" | "orange" | "red";
const WORD_FROM_K: readonly (readonly [Word, number])[] = [
  ["deep", 10000],
  ["bluish", 7300],
  ["white", 6000],
  ["yellowish", 5300],
  ["orange", 3900],
  ["red", 2300],
];

/** The engine's `Real`: the surface temperature, K, radius and light in the Sun's, the measured colour index. */
interface Real {
  temperature_k: number;
  radius_sun: number;
  luminosity_sun: number;
  index: number;
}

export type RealName =
  | "bellatrix"
  | "sirius_b"
  | "rigel"
  | "sirius"
  | "procyon"
  | "sun"
  | "arcturus"
  | "aldebaran"
  | "betelgeuse"
  | "proxima";

export const REAL: Record<RealName, Real> = {
  bellatrix: { temperature_k: 22017, radius_sun: 6.2, luminosity_sun: 7410, index: -0.21 },
  sirius_b: { temperature_k: 25369, radius_sun: 0.008098, luminosity_sun: 0.02448, index: -0.03 },
  rigel: { temperature_k: 12100, radius_sun: 74.1, luminosity_sun: 120000, index: -0.03 },
  sirius: { temperature_k: 9845, radius_sun: 1.7144, luminosity_sun: 24.74, index: 0 },
  procyon: { temperature_k: 6582, radius_sun: 2.043, luminosity_sun: 7.049, index: 0.42 },
  sun: { temperature_k: SUN_K, radius_sun: 1, luminosity_sun: 1, index: 0.656 },
  arcturus: { temperature_k: 4286, radius_sun: 25.4, luminosity_sun: 170, index: 1.23 },
  aldebaran: { temperature_k: 3900, radius_sun: 45.1, luminosity_sun: 439, index: 1.44 },
  betelgeuse: { temperature_k: 3779, radius_sun: 640, luminosity_sun: 65000, index: 1.85 },
  proxima: { temperature_k: 2833, radius_sun: 0.162, luminosity_sun: 0.001567, index: 1.82 },
};
/** The stars by temperature, the hottest first. */
export const REAL_NAMES = (Object.keys(REAL) as RealName[]).sort(
  (a, b) => REAL[b].temperature_k - REAL[a].temperature_k,
);

/** The engine's `Star`: the surface temperature, K, and the radius in the Sun's. */
export interface Star {
  temperature_k: number;
  radius_sun: number;
}

/** The engine's `StarFigures`. */
export interface StarFigures {
  word: Word;
  screen: Rgb;
  index: number;
  blue_sun: number;
  peak_nm: number;
  surface_sun: number;
  luminosity_sun: number;
}

function within(value: number, [lowest, highest]: readonly [number, number], what: string): void {
  if (!(lowest <= value && value <= highest)) throw new RangeError(`the ${what} is from ${lowest} to ${highest}`);
}

/** Ballesteros: the temperature a black body of this colour index has, K. */
export function thermometerK(index: number): number {
  return SCALE_K * FEET.reduce((sum, foot) => sum + 1 / (SLOPE * index + foot), 0);
}

/** The same formula solved for the index. */
function indexOf(temperatureK: number): number {
  const u = temperatureK / SCALE_K;
  const [a, b] = FEET;
  const half = (a + b) / 2 - 1 / u;
  return (-half + Math.sqrt(half ** 2 - a * b + (a + b) / u)) / SLOPE;
}

/** The black body's colour on the screen, its strongest channel full. */
export function screen(temperatureK: number): Rgb {
  const rgb = linearRgb(tristimulus(WAVELENGTHS_NM.map((nm) => spectralRadiance(nm * 1e-9, temperatureK))));
  const top = Math.max(...rgb);
  return onScreen(rgb.map((c) => c / top));
}

/** The page's figures for a star. */
export function figures(star: Star): StarFigures {
  within(star.temperature_k, TEMPERATURE_K, "temperature");
  within(star.radius_sun, RADIUS_SUN, "radius");
  const index = indexOf(star.temperature_k);
  const surface = (star.temperature_k / SUN_K) ** 4;
  return {
    word: WORD_FROM_K.find(([, fromK]) => star.temperature_k >= fromK)?.[0] ?? "red",
    screen: screen(star.temperature_k),
    index,
    blue_sun: 10 ** (0.4 * (indexOf(SUN_K) - index)),
    peak_nm: peakM(star.temperature_k) * 1e9,
    surface_sun: surface,
    luminosity_sun: star.radius_sun ** 2 * surface,
  };
}
