/**
 * One colour, two colours, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/simultaneous_colour.py` — two strips on two coloured grounds, the share of its ground the
 * eye takes away from a strip, and the mean of the visitor's own matches — held to it by `simulate.test.ts`.
 *
 * Why here: the reader tints a strip until both look alike, and the drawing follows at once. A change to the model is made in
 * Python first.
 */

import { linearRgb, onScreen } from "./colour";

type Triple = [number, number, number];
type Pair = [number, number];
type HueName = "pink" | "red" | "orange" | "yellow" | "green" | "turquoise" | "blue" | "violet";

const LIGHTNESS = 60;
const WHITE: Triple = [0.9505, 1, 1.089];
const DELTA = 6 / 29;
const CHROMA_BEYOND = 150;
const HALVINGS = 50;
export const PLAIN_SHARE = 0.027;
export const CAR_SHARE = 0.129;
export const HUE: Pair = [0, 359];
export const STRENGTH: Pair = [0.2, 1];
export const LEFT: Pair = [-0.05, 0.05];
export const RIGHT: Pair = [-0.1, 0.25];
export const SHARE: Pair = [0, 0.2];
/** Grounds nearer to each other than this leave too little way between them for a match. */
export const LEAST_APART = 20;
/** The rounds: the left strip's tint, which is kept back, and where the right one starts. */
export const ROUNDS: readonly Pair[] = [
  [0.02, 0.18],
  [-0.03, -0.09],
  [0.04, 0.24],
  [-0.01, 0.15],
  [0.03, -0.06],
  [0, 0.2],
];
const NAMES: readonly [number, HueName][] = [
  [15, "pink"],
  [45, "red"],
  [85, "orange"],
  [110, "yellow"],
  [165, "green"],
  [235, "turquoise"],
];
const NAMES_AFTER: readonly [number, HueName][] = [
  [290, "blue"],
  [325, "violet"],
  [360, "pink"],
];

/** The engine's `Setup`: the grounds' hues, degrees, and strength, the strips' tints, and the share `k`. */
export interface Setup {
  hue_left: number;
  hue_right: number;
  strength: number;
  left: number;
  right: number;
  share: number;
}

/** The engine's `Colour`: CIELAB's axes, distance and direction, the screen's numbers and their saturation. */
export interface Colour {
  a: number;
  b: number;
  chroma: number;
  hue: number;
  rgb: Triple;
  saturation: number;
}

/** The engine's `Figures`. */
export interface GreystripFigures {
  ground_left: Colour;
  ground_right: Colour;
  strip_left: Colour;
  strip_right: Colour;
  seen_left: Colour;
  seen_right: Colour;
  car_left: Colour;
  car_right: Colour;
  apart: number;
  seen_apart: number;
  asked: number;
}

/** The engine's `Mean`: of the shares several matches gave, and its standard error. */
interface Mean {
  share: number;
  error: number | null;
}

const BOUNDS: [keyof Setup, Pair][] = [
  ["hue_left", HUE],
  ["hue_right", HUE],
  ["strength", STRENGTH],
  ["left", LEFT],
  ["right", RIGHT],
  ["share", SHARE],
];

function checkSetup(s: Setup): void {
  for (const [name, [low, high]] of BOUNDS) {
    if (!(s[name] >= low && s[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const uncurved = (f: number) => (f > DELTA ? f ** 3 : 3 * DELTA ** 2 * (f - 4 / 29));

/** The screen's linear light for a colour of the page's lightness. */
function linearOf(a: number, b: number): Triple {
  const middle = (LIGHTNESS + 16) / 116;
  return linearRgb([
    WHITE[0] * uncurved(middle + a / 500),
    WHITE[1] * uncurved(middle),
    WHITE[2] * uncurved(middle - b / 200),
  ]);
}

/** The largest chroma of a hue that the screen can show at the page's lightness. */
function fullest(hue: number): number {
  const a = Math.cos(radians(hue));
  const b = Math.sin(radians(hue));
  let low = 0;
  let high = CHROMA_BEYOND;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (linearOf(middle * a, middle * b).every((light) => light >= 0 && light <= 1)) low = middle;
    else high = middle;
  }
  return low;
}

const byte = (part: number) => Math.floor(255 * part + 0.5);

function colour(a: number, b: number): Colour {
  const chroma = Math.hypot(a, b);
  const [red, green, blue] = onScreen(linearOf(a, b));
  return {
    a,
    b,
    chroma,
    hue: chroma > 1e-9 ? ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 : 0,
    rgb: [byte(red), byte(green), byte(blue)],
    saturation: 1 - Math.min(red, green, blue) / Math.max(red, green, blue),
  };
}

/** A word for a hue. */
export function nameOf(hue: number): HueName {
  const turned = hue % 360;
  return [...NAMES, ...NAMES_AFTER].find(([end]) => turned < end)?.[1] ?? "pink";
}

function groundOf(hue: number, strength: number): Pair {
  const chroma = strength * fullest(hue);
  return [chroma * Math.cos(radians(hue)), chroma * Math.sin(radians(hue))];
}

/** The strips as they are and as the model says they look: `t·(G_R − G_L) − k·G`. */
export function figures(s: Setup): GreystripFigures {
  checkSetup(s);
  const left = groundOf(s.hue_left, s.strength);
  const right = groundOf(s.hue_right, s.strength);
  const way: Pair = [right[0] - left[0], right[1] - left[1]];
  const strip = (tint: number, ground: Pair, share: number) =>
    colour(tint * way[0] - share * ground[0], tint * way[1] - share * ground[1]);
  const apart = Math.hypot(way[0], way[1]);
  return {
    ground_left: colour(left[0], left[1]),
    ground_right: colour(right[0], right[1]),
    strip_left: strip(s.left, left, 0),
    strip_right: strip(s.right, right, 0),
    seen_left: strip(s.left, left, s.share),
    seen_right: strip(s.right, right, s.share),
    car_left: strip(0, left, CAR_SHARE),
    car_right: strip(0, right, CAR_SHARE),
    apart,
    seen_apart: Math.abs(s.right - s.left - s.share) * apart,
    asked: s.left + s.share,
  };
}

/** The mean of the shares several matches gave, and its standard error `s/√n`. */
export function meanOf(shares: readonly number[]): Mean {
  const n = shares.length;
  if (n === 0) throw new Error("a mean needs at least one match");
  const mean = shares.reduce((sum, share) => sum + share, 0) / n;
  if (n === 1) return { share: mean, error: null };
  const spread = Math.sqrt(shares.reduce((sum, share) => sum + (share - mean) ** 2, 0) / (n - 1));
  return { share: mean, error: spread / Math.sqrt(n) };
}
