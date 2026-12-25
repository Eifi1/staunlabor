/**
 * The dress of two colours, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/colour_constancy.py` — the pixels' light divided by the light of the lamp assumed,
 * cone by cone (von Kries), and what the dress would then look like in white daylight — held to it by `simulate.test.ts`.
 * Which lamp the pixels themselves look like (`like_kelvin`) is the engine's alone: the texts and the check cases state it.
 *
 * Why here: the reader moves the lamp, and the drawing and the chart follow at once. A change to the model is made in
 * Python first.
 */

import { lamp as glowing, tristimulus } from "./colour";

type Triple = [number, number, number];
type PartKey = "cloth" | "lace";

export const PIXELS: Record<PartKey, Triple> = { cloth: [0.27, 0.28, 50.85], lace: [0.4, 0.42, 31.48] };
const SCREEN_WHITE = 100;
const WHITE_XY = [0.3127, 0.329] as const;
const TO_CONES: readonly Triple[] = [
  [0.4002, 0.7076, -0.0808],
  [-0.2263, 1.1653, 0.0457],
  [0, 0, 0.9182],
];
export const KELVIN: [number, number] = [2800, 20_000];
export const LEVEL: [number, number] = [0.5, 5];
const PLAIN = 15;
const WHITE_FROM = 80;
const BLACK_TO = 45;
const GOLD_FROM = 70;
const GREEN = [110, 200] as const;

type ColourName = "white" | "grey" | "black" | "blue" | "green" | "gold" | "brown";

/** The engine's `Lamp`: its temperature, K, and its light on the dress in screen whites. */
export interface Lamp {
  kelvin: number;
  level: number;
}

/** The engine's `Part`: a part of the dress in white daylight, its light (`Y` 1 the screen's white) and CIELAB. */
interface Part {
  xyz: Triple;
  lightness: number;
  a: number;
  b: number;
  chroma: number;
  name: ColourName;
}

/** The engine's `Figures`. */
export interface DressFigures {
  lamp_xyz: Triple;
  lamp_xy: [number, number];
  cloth: Part;
  lace: Part;
  least_level: number;
  possible: boolean;
}

function checkLamp(lamp: Lamp): void {
  const bounds: [keyof Lamp, [number, number]][] = [
    ["kelvin", KELVIN],
    ["level", LEVEL],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = lamp[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

const xyzOf = (x: number, y: number, bright: number): Triple => [(x / y) * bright, bright, ((1 - x - y) / y) * bright];

/** The light of a part's pixels as `X, Y, Z`, `Y` 1 the screen's white. */
export function pixelXyz(part: PartKey): Triple {
  const [x, y, light] = PIXELS[part];
  return xyzOf(x, y, light / SCREEN_WHITE);
}

function lampXyz(kelvin: number, level: number): Triple {
  const [x, y, z] = tristimulus(glowing(kelvin));
  return [(level * x) / y, level, (level * z) / y];
}

function cones(xyz: Readonly<Triple>): Triple {
  const [first, second, third] = TO_CONES.map((row) => row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2]);
  return [first, second, third];
}

/** `cones` the other way round; the S cone's row has `Z` alone, so the other two are solved for `X` and `Y`. */
function fromCones(answers: Readonly<Triple>): Triple {
  const [[lx, ly, lz], [mx, my, mz], [, , sz]] = TO_CONES;
  const z = answers[2] / sz;
  const first = answers[0] - lz * z;
  const second = answers[1] - mz * z;
  const det = lx * my - ly * mx;
  return [(first * my - ly * second) / det, (lx * second - first * mx) / det, z];
}

/** CIELAB's cube root, straight near naught. */
const curve = (t: number) => (t > 216 / 24_389 ? t ** (1 / 3) : ((24_389 / 27) * t + 16) / 116);

/** A word for a colour, by the page's own thresholds. */
function nameOf(lightness: number, a: number, b: number): ColourName {
  if (Math.hypot(a, b) < PLAIN) {
    if (lightness >= WHITE_FROM) return "white";
    return lightness <= BLACK_TO ? "black" : "grey";
  }
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (hue < GREEN[0]) return lightness >= GOLD_FROM ? "gold" : "brown";
  return hue < GREEN[1] ? "green" : "blue";
}

/** What gives back these shares of what each kind of cone gets, seen in white daylight. */
function partOf(shares: Readonly<Triple>): Part {
  const white = xyzOf(WHITE_XY[0], WHITE_XY[1], 1);
  const given = cones(white);
  const [x, y, z] = fromCones([shares[0] * given[0], shares[1] * given[1], shares[2] * given[2]]);
  const [fx, fy, fz] = [curve(x / white[0]), curve(y), curve(z / white[2])];
  const [lightness, a, b] = [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  return { xyz: [x, y, z], lightness, a, b, chroma: Math.hypot(a, b), name: nameOf(lightness, a, b) };
}

/** The dress under the lamp assumed: the pixels' light divided by the lamp's, cone by cone. */
export function figures(lamp: Lamp): DressFigures {
  checkLamp(lamp);
  const light = lampXyz(lamp.kelvin, lamp.level);
  const given = cones(light);
  const shares = (part: PartKey): Triple => {
    const [l, m, s] = cones(pixelXyz(part));
    return [l / given[0], m / given[1], s / given[2]];
  };
  const [cloth, lace] = [shares("cloth"), shares("lace")];
  const most = Math.max(...cloth, ...lace);
  const total = light[0] + light[1] + light[2];
  return {
    lamp_xyz: light,
    lamp_xy: [light[0] / total, light[1] / total],
    cloth: partOf(cloth),
    lace: partOf(lace),
    least_level: most * lamp.level,
    possible: most <= 1,
  };
}
