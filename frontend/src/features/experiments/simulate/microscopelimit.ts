/**
 * What an ordinary light microscope does not see, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/abbe_limit.py` (a point's picture, two points' brightness along their line and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the picture is painted anew, pixel by pixel, as the reader moves the points, the lens or the colour. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

import { besselJ1 } from "./bucket";
import { besselJ, besselZero } from "./drum";

/** The refractive index of what fills the gap before the lens; the cover glass has the oil's. */
export const INDEX = { air: 1.0, water: 1.33, oil: 1.515 };
const GLASS = INDEX.oil;

export type Medium = keyof typeof INDEX;

/** The engine's `Setup`: the points' distance, nm, half the lens's cone, degrees, the wavelength, nm, and what fills the gap. */
export interface Setup {
  apart_nm: number;
  half_angle_deg: number;
  light_nm: number;
  medium: Medium;
}

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<"apart_nm" | "half_angle_deg" | "light_nm", [number, number]> = {
  apart_nm: [50, 1200],
  half_angle_deg: [25, 72],
  light_nm: [400, 700],
};

const SMALL = 1e-4;
const STEPS = 100;
const BEYOND = 5;
const NARROWED = 60;

/** The engine's `LimitFigures`. */
export interface LimitFigures {
  aperture: number;
  glass_deg: number;
  sparrow_nm: number;
  abbe_nm: number;
  rayleigh_nm: number;
  disc_nm: number;
  dent: number;
  peak: number;
  waves: number;
  state: "one" | "dent" | "two";
}

function checkSetup(setup: Setup): void {
  for (const [name, [low, high]] of Object.entries(BOUNDS)) {
    const value = setup[name as keyof typeof BOUNDS];
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (!(setup.medium in INDEX)) throw new Error(`before the lens is one of ${Object.keys(INDEX).join(", ")}`);
}

function airy(v: number): number {
  return v < SMALL ? 1 - (v * v) / 4 : ((2 * besselJ1(v)) / v) ** 2;
}

/** `v` where the pattern's curve changes from bulging to hollow, by halving. */
function firstDent(): number {
  let [low, high] = [1.0, 2.0];
  for (let k = 0; k < 60; k++) {
    const v = (low + high) / 2;
    const [j0, j1, j2] = [besselJ(0, v), besselJ(1, v), besselJ(2, v)];
    if (j0 * j2 + j1 * j1 > (5 * j1 * j2) / v) low = v;
    else high = v;
  }
  return low;
}

const RAYLEIGH = besselZero(1, 1) / (2 * Math.PI);
const SPARROW = firstDent() / Math.PI;

const aperture = (setup: Setup) => INDEX[setup.medium] * Math.sin((setup.half_angle_deg * Math.PI) / 180);

/** One point's brightness `rNm` from its middle, measured on the specimen; 1 in the middle. */
export function spot(setup: Setup, rNm: number): number {
  return airy((2 * Math.PI * aperture(setup) * Math.abs(rNm)) / setup.light_nm);
}

/** Both points' brightness on the line through them, `xNm` from the middle between them. */
export function along(setup: Setup, xNm: number): number {
  const half = setup.apart_nm / 2;
  return spot(setup, xNm - half) + spot(setup, xNm + half);
}

function peakOf(setup: Setup): number {
  const step = setup.apart_nm / 2 / STEPS;
  const values = Array.from({ length: STEPS + BEYOND + 1 }, (_, k) => along(setup, k * step));
  const top = Math.max(...values);
  const best = values.indexOf(top);
  let [low, high] = [Math.max(0, best - 1) * step, (best + 1) * step];
  const share = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < NARROWED; k++) {
    const [left, right] = [high - share * (high - low), low + share * (high - low)];
    if (along(setup, left) > along(setup, right)) high = right;
    else low = left;
  }
  return Math.max(top, along(setup, (low + high) / 2));
}

export function figures(setup: Setup): LimitFigures {
  checkSetup(setup);
  const na = aperture(setup);
  const unit = setup.light_nm / na;
  const peak = peakOf(setup);
  const first = SPARROW * unit;
  const two = RAYLEIGH * unit;
  return {
    aperture: na,
    glass_deg: (Math.asin(na / GLASS) * 180) / Math.PI,
    sparrow_nm: first,
    abbe_nm: unit / 2,
    rayleigh_nm: two,
    disc_nm: 2 * two,
    dent: setup.apart_nm > first ? 1 - along(setup, 0) / peak : 0,
    peak,
    waves: (2 * setup.apart_nm) / unit,
    state: setup.apart_nm <= first ? "one" : setup.apart_nm < two ? "dent" : "two",
  };
}
