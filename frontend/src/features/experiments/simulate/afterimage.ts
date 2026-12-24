/**
 * The colour that is not there, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/colour_afterimage.py`: what a coloured
 * cross gives the three kinds of cones, how they answer plain grey after a stare,
 * the colour that makes, and the hues people matched, held to the engine by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the cross's hue with a slider and the drawings follow
 * at once. Closed forms and one bisection, no time loop. There is no route; a
 * change to the model is made in Python first.
 */

import type { AfterimageRequest } from "@/shared/types/experiments";
import { linearRgb, onScreen, type Rgb } from "./colour";

type Triple = [number, number, number];

export const TO_CONES: readonly (readonly [number, number, number])[] = [
  [0.38971, 0.68898, -0.07868],
  [-0.22981, 1.1834, 0.04641],
  [0.0, 0.0, 1.0],
];
export const WHITE: readonly [number, number, number] = [0.9505, 1.0, 1.089];
export const LIGHTNESS = 70.0;
export const CHROMA = 71.0;
export const MATCHED_CHROMA = 30.0;
export const MOST = MATCHED_CHROMA / CHROMA;
export const TAU_S = 6.0;
export const READING_M = 0.5;
export const MEASURED_STEP_DEG = 15.0;
export const MEASURED_DEG: readonly number[] = [
  179.0, 201.4, 222.4, 240.3, 247.6, 263.4, 273.8, 284.0, 296.2, 315.6, 330.2, 349.5, 3.5, 17.5, 25.9, 34.8, 48.6, 67.0,
  84.3, 107.5, 123.3, 132.8, 146.3, 155.6,
];
export const NAMES = [
  ["pink", 20.0],
  ["orange", 62.0],
  ["yellow", 105.0],
  ["green", 158.0],
  ["turquoise", 205.0],
  ["blue", 250.0],
  ["violet", 295.0],
  ["pink", 360.0],
] as const;
export const HALVINGS = 60;

/** The engine's `Stare`: the cross's hue, the time spent on it, the wall's distance. */
export type Stare = AfterimageRequest;
export type ColourName = (typeof NAMES)[number][0];

const radians = (deg: number) => (deg * Math.PI) / 180;
/** Python's `%`: never below zero. */
const turn = (deg: number) => ((deg % 360) + 360) % 360;

/** The engine's `Stare(...)`: the same stare, or the engine's refusal. */
export function makeStare(s: Stare): Stare {
  if (!(s.hue_deg >= 0 && s.hue_deg < 360)) throw new RangeError("a hue is 0 to under 360 degrees");
  if (!(s.stare_s >= 1 && s.stare_s <= 60)) throw new RangeError("a stare lasts 1 to 60 s");
  if (!(s.wall_m >= 0.5 && s.wall_m <= 10)) throw new RangeError("the wall is 0.5 to 10 m away");
  return { hue_deg: s.hue_deg, stare_s: s.stare_s, wall_m: s.wall_m };
}

function uv(xyz: readonly number[]): [number, number] {
  const d = xyz[0] + 15 * xyz[1] + 3 * xyz[2];
  return [(4 * xyz[0]) / d, (9 * xyz[1]) / d];
}

/** `X, Y, Z` of the colour at `LIGHTNESS` with this CIELUV hue and chroma. */
function colourXyz(hueDeg: number, chroma: number): Triple {
  const [un, vn] = uv(WHITE);
  const angle = radians(hueDeg);
  const u = un + (chroma * Math.cos(angle)) / (13 * LIGHTNESS);
  const v = vn + (chroma * Math.sin(angle)) / (13 * LIGHTNESS);
  const y = ((LIGHTNESS + 16) / 116) ** 3;
  return [(9 * y * u) / (4 * v), y, (y * (12 - 3 * u - 20 * v)) / (4 * v)];
}

/** A colour's CIELUV hue, 0 to 360 degrees, and chroma. */
function hueChroma(xyz: readonly number[]): [number, number] {
  const [un, vn] = uv(WHITE);
  const [u, v] = uv(xyz);
  const lightness = 116 * xyz[1] ** (1 / 3) - 16;
  const a = 13 * lightness * (u - un);
  const b = 13 * lightness * (v - vn);
  return [turn((Math.atan2(b, a) * 180) / Math.PI), Math.hypot(a, b)];
}

const onTheScreen = (hueDeg: number, chroma: number) =>
  linearRgb(colourXyz(hueDeg, chroma)).every((c) => c >= 0 && c <= 1);

/** The cross's chroma: the experiment's 71, or the most a screen shows at this hue. */
function chromaOf(hueDeg: number): number {
  if (onTheScreen(hueDeg, CHROMA)) return CHROMA;
  let low = 0.0;
  let high = CHROMA;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (onTheScreen(hueDeg, middle)) low = middle;
    else high = middle;
  }
  return low;
}

function lms(xyz: readonly number[]): Triple {
  const [long, middle, short] = TO_CONES.map((row) => row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2]);
  return [long, middle, short];
}

/** The plain field, and its excitations. */
const GREY = colourXyz(0.0, 0.0);
const GREY_LMS = lms(GREY);
/** The field as the screen shows it. */
export const FIELD_RGB: Rgb = onScreen(linearRgb(GREY));

/** How much light excites the L, M and S cones, the grey field's 1 each. */
function cones(xyz: readonly number[]): Triple {
  const own = lms(xyz);
  return [own[0] / GREY_LMS[0], own[1] / GREY_LMS[1], own[2] / GREY_LMS[2]];
}

/** `X, Y, Z` for the cones' answers relative to the grey: `cones` turned round. */
function fromCones(relative: readonly number[]): Triple {
  const [long, middle, z] = relative.map((r, k) => r * GREY_LMS[k]);
  const [[a, b, c], [d, e, f]] = TO_CONES;
  const left = long - c * z;
  const right = middle - f * z;
  const det = a * e - b * d;
  return [(e * left - b * right) / det, (a * right - d * left) / det, z];
}

/** How far the drift has got, of the furthest it goes: `(1 − e^(−t/τ))·e^(−t'/τ)`. */
export function strength(stareS: number, awayS = 0.0): number {
  if (!(stareS >= 0 && awayS >= 0)) throw new RangeError("times are naught or more");
  return (1 - Math.exp(-stareS / TAU_S)) * Math.exp(-awayS / TAU_S);
}

/** How the three cones answer the plain grey after the stare, unrested cones' answer 1. */
function answers(excited: readonly number[], share: number): Triple {
  const [long, middle, short] = excited.map((i) => 1 / (1 + MOST * share * (i - 1)));
  return [long, middle, short];
}

/** `X, Y, Z` of the grey as the eye takes it where the cross stood. */
const afterXyz = (hueDeg: number, chroma: number, share: number) =>
  fromCones(answers(cones(colourXyz(hueDeg, chroma)), share));

/** How far an afterimage's hue lies from the opposite of `hueDeg`, −180 to 180 degrees. */
export const offOpposite = (hueDeg: number, afterDeg: number) => turn(afterDeg - hueDeg) - 180;

/** The model's afterimage hue for the experiment's inducer: chroma 71, fully built up. */
export const modelledDeg = (hueDeg: number) => hueChroma(afterXyz(hueDeg, CHROMA, 1.0))[0];

/** The page's word for a hue. */
export function nameOf(hueDeg: number): ColourName {
  return (NAMES.find(([, until]) => hueDeg < until) ?? NAMES[0])[0];
}

/** A colour at the field's lightness as the screen shows it. */
export const screenOf = (hueDeg: number, chroma: number): Rgb => onScreen(linearRgb(colourXyz(hueDeg, chroma)));

/** The engine's `Agreement`. */
export interface Agreement {
  correlation: number;
  model_miss_deg: number;
  opposite_miss_deg: number;
}

/** The model against the 24 measured hues. */
export function agreement(): Agreement {
  const hues = MEASURED_DEG.map((_, k) => k * MEASURED_STEP_DEG);
  const measured = hues.map((h, k) => offOpposite(h, MEASURED_DEG[k]));
  const model = hues.map((h) => offOpposite(h, modelledDeg(h)));
  const n = hues.length;
  const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
  const meanA = sum(measured) / n;
  const meanB = sum(model) / n;
  const both = sum(measured.map((a, k) => (a - meanA) * (model[k] - meanB)));
  const spread = Math.sqrt(sum(measured.map((a) => (a - meanA) ** 2)) * sum(model.map((b) => (b - meanB) ** 2)));
  return {
    correlation: both / spread,
    model_miss_deg: Math.sqrt(sum(measured.map((a, k) => (a - model[k]) ** 2)) / n),
    opposite_miss_deg: Math.sqrt(sum(measured.map((a) => a ** 2)) / n),
  };
}

/** `D/d`: how many times the cross's width the afterimage covers on the wall. */
function wallScale(wallM: number): number {
  return wallM / READING_M;
}

/** The engine's `AfterimageFigures`. */
export interface AfterimageFigures {
  chroma: number;
  cross_rgb: Rgb;
  excited: Triple;
  built: number;
  answers: Triple;
  after_deg: number;
  after_chroma: number;
  after_rgb: Rgb;
  after_name: ColourName;
  opposite_deg: number;
  opposite_rgb: Rgb;
  off_deg: number;
  half_s: number;
  wall_scale: number;
}

/** The page's numbers for one stare. */
export function figures(stare: Stare): AfterimageFigures {
  const s = makeStare(stare);
  const chroma = chromaOf(s.hue_deg);
  const excited = cones(colourXyz(s.hue_deg, chroma));
  const built = strength(s.stare_s);
  const after = afterXyz(s.hue_deg, chroma, built);
  const [afterDeg, afterChroma] = hueChroma(after);
  const oppositeDeg = (s.hue_deg + 180) % 360;
  return {
    chroma,
    cross_rgb: screenOf(s.hue_deg, chroma),
    excited,
    built,
    answers: answers(excited, built),
    after_deg: afterDeg,
    after_chroma: afterChroma,
    after_rgb: onScreen(linearRgb(after)),
    after_name: nameOf(afterDeg),
    opposite_deg: oppositeDeg,
    opposite_rgb: screenOf(oppositeDeg, afterChroma),
    off_deg: offOpposite(s.hue_deg, afterDeg),
    half_s: TAU_S * Math.log(2),
    wall_scale: wallScale(s.wall_m),
  };
}
