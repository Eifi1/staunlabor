/**
 * Sugar turns the light, in the browser: a port of
 * `backend/staunlabor/domain/experiments/optical_rotation.py` — how far each colour's plane
 * turns, the light seen from the side at every place of the tube, the light behind the
 * second filter — held to it by `simulate.test.ts`.
 *
 * Why here: the picture follows the turning filter at sixty frames a second. For that the
 * light at a place is split once into three parts (`Twist`), and only two numbers change with
 * the filter: `cos²(t + α) = ½ + ½·cos 2t·cos 2α − ½·sin 2t·sin 2α`. Not ported: the circular
 * waves' indices and the sugar from the turn, which only the engine's tests use. A change to
 * the model is made in Python first.
 */

import { lamp, linearRgb, matching, seen, tristimulus, WAVELENGTHS_NM as COLOURS_NM, type Rgb } from "./colour";

const YELLOW_NM = 589.44;
const RESONANCE_NM = 146.0;

export type Sugar = "cane" | "grape" | "fruit" | "invert";
export type Light = "white" | "red" | "yellow" | "green" | "blue";

const GRAPE = 52.7;
const FRUIT = -92.0;
/** `[α]` at sodium's yellow, 20 °C, °·ml/(g·dm). */
export const SUGARS: Readonly<Record<Sugar, number>> = {
  cane: 66.517,
  grape: GRAPE,
  fruit: FRUIT,
  invert: (GRAPE + FRUIT) / 2,
};
/** The most sugar the page puts into 100 ml, g. */
export const MOST_G: Readonly<Record<Sugar, number>> = { cane: 85, grape: 45, fruit: 85, invert: 85 };
/** The page's single colours, nm. */
export const LIGHTS: Readonly<Record<Exclude<Light, "white">, number>> = {
  red: 632.9914,
  yellow: YELLOW_NM,
  green: 546.2271,
  blue: 456.9,
};

/** The sugar makers' scale (OIML R 14): so much cane sugar in 100 ml, g, and 200 mm of it turn
 *  these wavelengths, nm, by these angles, °. */
export const NORMAL_G = 26.016;
export const SCALE: readonly (readonly [number, number])[] = [
  [546.2271, 40.777],
  [589.44, 34.626],
  [632.9914, 29.751],
];
/** Mahurin, Compton and Zare's own fit, `A/(λ² − λ₀²)`, and from where to where they measured, nm. */
export const LAB_A = 2.17e7;
export const LAB_NM = 131.0;
export const LAB_FROM_TO: readonly [number, number] = [456.9, 785.0];

const WATER_INDEX = 1.333;
const INDEX_PER_G_ML = (1.42 - WATER_INDEX) / (0.5 * 1.229567);
export const LEAST_CM = 10.0;
export const MOST_CM = 100.0;
const LAMP_K = 3000.0;

const SOURCE = lamp(LAMP_K);
const WHITE = linearRgb(tristimulus(SOURCE));
const LUMINOUS = COLOURS_NM.map((nm, k) => SOURCE[k] * matching(nm)[1]);
const LUMINOUS_SUM = LUMINOUS.reduce((a, b) => a + b, 0);

/** The engine's `Tube`: the sugar, g of it in 100 ml, the share of mirror molecules, %, the
 *  length, cm, both filters' angle to the right of upright, °, and the light. */
export interface Tube {
  sugar: Sugar;
  g_per_100ml: number;
  mirror_percent: number;
  cm: number;
  filter_deg: number;
  eyepiece_deg: number;
  light: Light;
}

export interface SugarlightFigures {
  /** The turn at the tube's end in red and in blue, or twice that of the one colour, °. */
  red_deg: number;
  blue_deg: number;
  /** From stripe to stripe in the same two, cm; none where nothing turns. */
  red_stripe_cm: number | null;
  blue_stripe_cm: number | null;
  /** The share of the light behind the second filter. */
  through: number;
}

const between = (v: number, lo: number, hi: number) => v >= lo && v <= hi;
const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function check(tube: Tube): void {
  if (!(tube.sugar in SUGARS)) throw new Error(`the sugar is one of ${Object.keys(SUGARS).join(", ")}`);
  const most = MOST_G[tube.sugar];
  if (!between(tube.g_per_100ml, 0, most)) throw new Error(`100 ml hold 0 to ${most} g of this sugar`);
  if (!between(tube.mirror_percent, 0, 100)) throw new Error("the share of mirror molecules is 0 to 100 %");
  if (!between(tube.cm, LEAST_CM, MOST_CM)) throw new Error(`the tube is ${LEAST_CM} to ${MOST_CM} cm long`);
  if (!(between(tube.filter_deg, 0, 180) && between(tube.eyepiece_deg, 0, 180))) {
    throw new Error("a filter's angle is 0 to 180°");
  }
  if (tube.light !== "white" && !(tube.light in LIGHTS)) {
    throw new Error(`the light is white or one of ${Object.keys(LIGHTS).join(", ")}`);
  }
}

/** `[α]` of `sugar` at `nm`, °·ml/(g·dm), by Drude's law. */
export function specific(sugar: Sugar, nm: number): number {
  return (SUGARS[sugar] * (YELLOW_NM ** 2 - RESONANCE_NM ** 2)) / (nm ** 2 - RESONANCE_NM ** 2);
}

const excess = (mirrorPercent: number) => 1 - (2 * mirrorPercent) / 100;

/** How far the light's plane has turned after `cm` of the tube, °, to the right positive. */
export function turnDeg(tube: Tube, nm: number, cm: number): number {
  return specific(tube.sugar, nm) * excess(tube.mirror_percent) * (cm / 10) * (tube.g_per_100ml / 100) + 0;
}

function stripeCm(tube: Tube, nm: number): number | null {
  const perCm = Math.abs(turnDeg(tube, nm, tube.cm)) / tube.cm;
  return perCm > 0 ? 180 / perCm : null;
}

/** The solution's refractive index. */
function index(gPer100ml: number): number {
  return WATER_INDEX + (INDEX_PER_G_ML * gPer100ml) / 100;
}

/** By how much a ray leaving the tube at `height` (−1 to 1) was aimed off level inside, °. */
function tiltDeg(height: number, n: number): number {
  return degrees(Math.asin(height) - Math.asin(height / n));
}

/** The light at one place of the tube: its mean, and what goes with the filter's `cos 2t` and `sin 2t`. */
interface Twist {
  mean: Rgb;
  cos: Rgb;
  sin: Rgb;
}

/** White light at `cm`, split: `lightOf` puts it together for any angle of the filter. */
export function twistAt(tube: Tube, cm: number): Twist {
  const doubled = COLOURS_NM.map((nm) => 2 * radians(turnDeg(tube, nm, cm)));
  const part = (factor: (rad: number) => number) => seen(SOURCE, doubled.map(factor), WHITE);
  return {
    mean: part(() => 0.5),
    cos: part((rad) => 0.5 * Math.cos(rad)),
    sin: part((rad) => -0.5 * Math.sin(rad)),
  };
}

/** The light of a `Twist` with the plane turned by `turnedDeg` more, linear red, green and blue. */
export function lightOf({ mean, cos, sin }: Twist, turnedDeg: number): Rgb {
  const c = Math.cos(2 * radians(turnedDeg));
  const s = Math.sin(2 * radians(turnedDeg));
  return [mean[0] + c * cos[0] + s * sin[0], mean[1] + c * cos[1] + s * sin[1], mean[2] + c * cos[2] + s * sin[2]];
}

/** How far off the filter's own angle the light at `height` is seen, °, and how much liquid it crosses there. */
export function seenAt(tube: Tube, height: number): { turnedDeg: number; deep: number } {
  const n = index(tube.g_per_100ml);
  return { turnedDeg: tube.filter_deg - tiltDeg(height, n), deep: Math.sqrt(1 - (height / n) ** 2) };
}

const cos2 = (deg: number) => Math.cos(radians(deg)) ** 2;

/** The share of one colour that is scattered to the eye at `cm`, or passes a filter `turnedDeg` off. */
export function shareAt(tube: Tube, nm: number, cm: number, turnedDeg: number): number {
  return cos2(turnedDeg + turnDeg(tube, nm, cm));
}

function through(tube: Tube): number {
  const turned = tube.filter_deg - tube.eyepiece_deg;
  if (tube.light !== "white") return shareAt(tube, LIGHTS[tube.light], tube.cm, turned);
  const passed = COLOURS_NM.reduce((sum, nm, k) => sum + LUMINOUS[k] * shareAt(tube, nm, tube.cm, turned), 0);
  return passed / LUMINOUS_SUM;
}

/** The two colours the figures speak of: red and blue in white light, else the one colour twice. */
export function pairNm(light: Light): readonly [number, number] {
  return light === "white" ? [LIGHTS.red, LIGHTS.blue] : [LIGHTS[light], LIGHTS[light]];
}

/** The page's numbers for `tube`. */
export function figures(tube: Tube): SugarlightFigures {
  check(tube);
  const [red, blue] = pairNm(tube.light);
  return {
    red_deg: turnDeg(tube, red, tube.cm),
    blue_deg: turnDeg(tube, blue, tube.cm),
    red_stripe_cm: stripeCm(tube, red),
    blue_stripe_cm: stripeCm(tube, blue),
    through: through(tube),
  };
}
