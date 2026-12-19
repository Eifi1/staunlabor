/**
 * The magnet that turns light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/faraday_rotation.py` — the samples'
 * Verdet constants, the coil's field on its axis and its sum over the sample,
 * the turn there and back, Malus's share behind the analyser, every colour's
 * share and the light seen, its brightness, the darkest setting, the two
 * circular waves' index difference, an isolator's length and the page's figures
 * — held to it by `simulate.test.ts`. The colours are `colour.ts`'s, the port
 * of `colour.py`.
 *
 * Why here: the reader turns the analyser and the current and picks the colour,
 * and the drawing, the colours and the chart follow at once. Closed forms, no
 * time loop. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, matching, seen, tristimulus, type Rgb } from "./colour";

export const MU0 = 1.25663706127e-6;
export const COIL_TURNS = 3000;
export const COIL_LENGTH_M = 0.3;
export const COIL_RADIUS_M = 0.025;
export const MOST_CURRENT_A = 100.0;
export const WATER_RAD_A = 3.98e-6;
export const WATER_NM = 643.3;
export const WATER_POWER = 2.1;
export const GLASS_RATIOS: Readonly<Record<string, number>> = { water: 1.0, flint: 2.8, heavy: 6.0 };
export const GARNET_F = 820.3;
export const GARNET_G = -6.2;
export const GARNET_NM = 239.3;
export const SAMPLES = ["water", "flint", "heavy", "garnet"] as const;
export const LIGHTS = ["white", "line"] as const;
export const LOWEST_NM = 380.0;
export const HIGHEST_NM = 780.0;
export const LAMP_K = 3000.0;
export const BLUE_NM = 450.0;
export const GREEN_NM = 550.0;
export const RED_NM = 650.0;

export type Sample = (typeof SAMPLES)[number];
export type Light = (typeof LIGHTS)[number];

/** The engine's `Setup`: the sample and its length, the current, the analyser, the light, the passes. */
export interface Setup {
  sample: Sample;
  length_m: number;
  current_a: number;
  analyser_deg: number;
  light: Light;
  nm: number;
  passes: 1 | 2;
}

/** The engine's `FaradayFigures`. */
export interface FaradayFigures {
  ampere_turns: number;
  centre_t: number;
  long_t: number;
  integral_t_m: number;
  mean_t: number;
  shown_nm: number;
  verdet: number;
  rotation_deg: number;
  blue_deg: number;
  green_deg: number;
  red_deg: number;
  brightness: number;
  dark_deg: number;
  remnant: number;
  index_difference: number;
  rgb: Rgb;
  isolator_m: number | null;
}

const finite = (x: number) => Number.isFinite(x);
/** Python's `math.radians` and `math.degrees`, to the last bit: one product each. */
const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
/** Python's `%` for a positive modulus: a negative remainder gets the modulus added. */
const modulo = (x: number, m: number) => {
  const r = x % m;
  return r < 0 ? r + m : r;
};

function wavelength(nm: number): void {
  if (!(finite(nm) && nm >= LOWEST_NM && nm <= HIGHEST_NM)) {
    throw new Error(`a wavelength is ${LOWEST_NM} to ${HIGHEST_NM} nm`);
  }
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(SAMPLES as readonly string[]).includes(s.sample)) {
    throw new Error("the coil holds water, flint glass, heavy glass or the garnet");
  }
  if (!(finite(s.length_m) && s.length_m >= 0.001 && s.length_m <= COIL_LENGTH_M)) {
    throw new Error(`the sample is 1 mm to ${COIL_LENGTH_M * 100} cm long, inside the coil`);
  }
  if (!(finite(s.current_a) && Math.abs(s.current_a) <= MOST_CURRENT_A)) {
    throw new Error(`the current is at most ${MOST_CURRENT_A} A either way`);
  }
  if (!(finite(s.analyser_deg) && Math.abs(s.analyser_deg) <= 360)) {
    throw new Error("the analyser turns by at most a whole turn either way");
  }
  if (!(LIGHTS as readonly string[]).includes(s.light)) throw new Error("the light is white or a single line");
  wavelength(s.nm);
  if (s.passes !== 1 && s.passes !== 2) throw new Error("the light passes the coil once, or there and back");
}

/** `V` of `sample` at `nm`, rad/(T·m): positive turns the light the way the current goes round it. */
export function verdetRadTM(sample: Sample, nm: number): number {
  wavelength(nm);
  if (sample === "garnet") return -((GARNET_F * GARNET_NM ** 2) / (nm ** 2 - GARNET_NM ** 2) + GARNET_G);
  if (!(sample in GLASS_RATIOS)) throw new Error("the coil holds water, flint glass, heavy glass or the garnet");
  return ((GLASS_RATIOS[sample] * WATER_RAD_A) / MU0) * (WATER_NM / nm) ** WATER_POWER;
}

/** `B(z)` on the coil's axis, `z` from its middle. */
export function axisFieldT(currentA: number, zM: number): number {
  const nI = MU0 * COIL_TURNS * currentA;
  const a = zM + COIL_LENGTH_M / 2;
  const b = zM - COIL_LENGTH_M / 2;
  const r2 = COIL_RADIUS_M ** 2;
  return (nI / 2) * (a / (COIL_LENGTH_M * Math.sqrt(r2 + a * a)) - b / (COIL_LENGTH_M * Math.sqrt(r2 + b * b)));
}

/** `F(z)`: `B`'s antiderivative over `μ₀NI/2l`. */
function antiderivative(zM: number): number {
  const r2 = COIL_RADIUS_M ** 2;
  return Math.sqrt((zM + COIL_LENGTH_M / 2) ** 2 + r2) - Math.sqrt((zM - COIL_LENGTH_M / 2) ** 2 + r2);
}

/** `∫B dz` along the axis from `fromM` to `toM`, T·m. */
export function fieldPathTM(currentA: number, fromM: number, toM: number): number {
  return ((MU0 * COIL_TURNS * currentA) / (2 * COIL_LENGTH_M)) * (antiderivative(toM) - antiderivative(fromM));
}

/** `∫B dz` over a sample of `lengthM` in the coil's middle. */
function fieldIntegralTM(currentA: number, lengthM: number): number {
  return fieldPathTM(currentA, -lengthM / 2, lengthM / 2);
}

/** The turn after there and back: Faraday's adds again, a natural turn undoes itself. */
export function roundTripRad(faradayRad: number, naturalRad: number): number {
  const there = faradayRad + naturalRad;
  const back = faradayRad - naturalRad;
  return there + back;
}

/** `β = V·∫B dz` at `nm`, twice with the mirror. */
export function rotationRad(setup: Setup, nm: number): number {
  const once = verdetRadTM(setup.sample, nm) * fieldIntegralTM(setup.current_a, setup.length_m);
  return setup.passes === 1 ? once : roundTripRad(once, 0.0);
}

/** Malus: `cos²(θ − β)`. */
export function share(analyserDeg: number, turnRad: number): number {
  return Math.cos(radians(analyserDeg) - turnRad) ** 2;
}

/** Each wavelength's share behind the analyser, at `WAVELENGTHS_NM`. */
export function spectrum(setup: Setup): number[] {
  return WAVELENGTHS_NM.map((nm) => share(setup.analyser_deg, rotationRad(setup, nm)));
}

/** A single colour's light, its brightest channel full. */
export function lineRgb(nm: number): Rgb {
  wavelength(nm);
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return [rgb[0] / top, rgb[1] / top, rgb[2] / top];
}

/** The lamp's spectrum, its white and its brightness: the same for every setup. */
const SOURCE = lamp(LAMP_K);
const SOURCE_WHITE = linearRgb(tristimulus(SOURCE));
const SOURCE_Y = tristimulus(SOURCE)[1];

/** The light behind the analyser as linear red, green and blue. */
function seenRgb(setup: Setup): Rgb {
  if (setup.light === "white") return seen(SOURCE, spectrum(setup), SOURCE_WHITE);
  const s = share(setup.analyser_deg, rotationRad(setup, setup.nm));
  const [r, g, b] = lineRgb(setup.nm);
  return [r * s, g * s, b * s];
}

/** How bright the light behind the analyser is against parallel filters with no current. */
export function brightness(setup: Setup): number {
  if (setup.light === "line") return share(setup.analyser_deg, rotationRad(setup, setup.nm));
  const factors = spectrum(setup);
  const through = tristimulus(SOURCE.map((p, k) => p * factors[k]));
  return through[1] / SOURCE_Y;
}

/** The analyser's angle, 0 to 180°, that lets the least light through. */
function darkDeg(setup: Setup): number {
  let turned: number;
  if (setup.light === "line") {
    turned = 90 + degrees(rotationRad(setup, setup.nm));
  } else {
    let c = 0.0;
    let s = 0.0;
    WAVELENGTHS_NM.forEach((nm, k) => {
      const w = SOURCE[k] * matching(nm)[1];
      const twice = 2 * rotationRad(setup, nm);
      c += w * Math.cos(twice);
      s += w * Math.sin(twice);
    });
    turned = (degrees(Math.atan2(s, c)) + 180) / 2;
  }
  return modulo(turned, 180);
}

/** `Δn = β·λ/(π·d)`, one pass. */
function indexDifference(setup: Setup, nm: number): number {
  const once = verdetRadTM(setup.sample, nm) * fieldIntegralTM(setup.current_a, setup.length_m);
  return (once * nm * 1e-9) / (Math.PI * setup.length_m);
}

/** How long a sample must be to turn the light by `turnRad` in a steady `fieldT`. */
export function lengthForM(sample: Sample, nm: number, fieldT: number, turnRad: number): number {
  if (!(finite(fieldT) && fieldT > 0 && finite(turnRad) && turnRad > 0)) {
    throw new Error("a field and a turn are more than naught");
  }
  return turnRad / (Math.abs(verdetRadTM(sample, nm)) * fieldT);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): FaradayFigures {
  checkSetup(setup);
  const nm = setup.light === "line" ? setup.nm : GREEN_NM;
  const integral = fieldIntegralTM(setup.current_a, setup.length_m);
  const centre = axisFieldT(setup.current_a, 0.0);
  const dark = darkDeg(setup);
  return {
    ampere_turns: COIL_TURNS * setup.current_a,
    centre_t: centre,
    long_t: (MU0 * COIL_TURNS * setup.current_a) / COIL_LENGTH_M,
    integral_t_m: integral,
    mean_t: integral / setup.length_m,
    shown_nm: nm,
    verdet: verdetRadTM(setup.sample, nm),
    rotation_deg: degrees(rotationRad(setup, nm)),
    blue_deg: degrees(rotationRad(setup, BLUE_NM)),
    green_deg: degrees(rotationRad(setup, GREEN_NM)),
    red_deg: degrees(rotationRad(setup, RED_NM)),
    brightness: brightness(setup),
    dark_deg: dark,
    remnant: brightness({ ...setup, analyser_deg: dark }),
    index_difference: indexDifference(setup, nm),
    rgb: seenRgb(setup),
    isolator_m: setup.current_a === 0 ? null : lengthForM(setup.sample, nm, Math.abs(centre), Math.PI / 4),
  };
}
