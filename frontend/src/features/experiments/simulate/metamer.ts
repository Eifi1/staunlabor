/**
 * Yellow without yellow, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/colour_metamers.py` — the screen's three lamps, the light to match, the cones'
 * answers, the mixture that matches and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the picture and the bars follow the reader's three sliders. Sums and one system of three equations, no time
 * loop; the observer is `colour.ts`, daylight and the things' tables `sodium.ts`, as in the engine. A change to the model
 * is made in Python first.
 */

import { matching, WAVELENGTHS_NM } from "./colour";
import { lines, reflectance, type Light } from "./sodium";

type Triple = [number, number, number];

/** The screen's red, green and blue lamp, nm. */
export const LAMPS_NM: Readonly<Triple> = [630.0, 532.0, 467.0];
/** An ordinary screen's red, green and blue in the CIE's chart (sRGB). */
export const ORDINARY_XY: readonly (readonly [number, number])[] = [
  [0.64, 0.33],
  [0.3, 0.6],
  [0.15, 0.06],
];
const TO_CONES: readonly Readonly<Triple>[] = [
  [0.4002, 0.7076, -0.0808],
  [-0.2263, 1.1653, 0.0457],
  [0.0, 0.0, 0.9182],
];
const LIT = 0.8;
/** How far a cone's two answers may lie apart and still count as equal, points of the white's 100. */
export const NEAR = 1.0;
const LEVEL_STEPS = 200;
export const FROM_NM = 440.0;
export const TO_NM = 660.0;

export const THINGS = ["yellow", "orange", "blue", "white"] as const;
export type Target = (typeof THINGS)[number] | "pure";
export type Eye = "all" | "no_l" | "no_m" | "no_s";
/** The cones each eye has: 0 is L, 1 is M, 2 is S. */
export const EYES: Record<Eye, readonly number[]> = { all: [0, 1, 2], no_l: [1, 2], no_m: [0, 2], no_s: [0, 1] };
const PAIRS: readonly (readonly [number, number])[] = [
  [1, 2],
  [0, 2],
  [0, 1],
];

/** The engine's `Setup`. */
export interface Setup {
  target: Target;
  nm: number;
  eye: Eye;
  red: number;
  green: number;
  blue: number;
}

/** The engine's `MetamerFigures`. */
export interface MetamerFigures {
  wanted_xyz: Triple;
  mixed_xyz: Triple;
  wanted: Triple;
  mixed: Triple;
  worst: number;
  apart: number;
  alike: boolean;
  apart_all: number;
  needed: Triple;
  beyond: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (setup.target !== "pure" && !THINGS.includes(setup.target)) throw new Error("no such thing to match");
  if (!(setup.eye in EYES)) throw new Error("no such eye");
  if (!(setup.nm >= FROM_NM && setup.nm <= TO_NM)) {
    throw new Error(`the single wavelength is ${FROM_NM} to ${TO_NM} nm`);
  }
  if (![setup.red, setup.green, setup.blue].every((level) => level >= 0 && level <= 1)) {
    throw new Error("a lamp's level is 0 to 1");
  }
}

/** The colour's place in the CIE's chart, `x` and `y`. */
export function chromaticity(xyz: Readonly<Triple>): [number, number] {
  const total = xyz[0] + xyz[1] + xyz[2];
  return [xyz[0] / total, xyz[1] / total];
}

/** The answers of the L, M and S cones, the screen's white 100 each. */
export function cones(xyz: Readonly<Triple>): Triple {
  const [long, middle, short] = TO_CONES.map((row) => 100 * (row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2]));
  return [long, middle, short];
}

function sumOf(light: Light): Triple {
  const sum: Triple = [0, 0, 0];
  for (const [nm, strength] of light) {
    const seen = matching(nm);
    for (let k = 0; k < 3; k += 1) sum[k] += strength * seen[k];
  }
  return sum;
}

function det(a: Readonly<Triple>, b: Readonly<Triple>, c: Readonly<Triple>): number {
  return a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]);
}

/** How much of each column adds up to `wanted` (Cramer's rule). */
function solve([a, b, c]: readonly Readonly<Triple>[], wanted: Readonly<Triple>): Triple {
  const whole = det(a, b, c);
  return [det(wanted, b, c) / whole, det(a, wanted, c) / whole, det(a, b, wanted) / whole];
}

const DAYLIGHT = lines({ lamp: "day", centre_nm: 589, width_nm: 1, thing: "white" });
const DAY = sumOf(DAYLIGHT);
const DAY_SCALE = 1 / DAY[1];

/** `X, Y, Z` of each lamp at full strength: together D65, `Y` = 1. */
export const LAMPS: readonly Triple[] = (() => {
  const lit = LAMPS_NM.map(matching);
  const strengths = solve(lit, [DAY_SCALE * DAY[0], DAY_SCALE * DAY[1], DAY_SCALE * DAY[2]]);
  return lit.map((line, k): Triple => [strengths[k] * line[0], strengths[k] * line[1], strengths[k] * line[2]]);
})();

/** `X, Y, Z` of the lamps at `levels`: lights add. */
function mixture(levels: Readonly<Triple>): Triple {
  const [r, g, b] = LAMPS;
  const at = (k: number) => levels[0] * r[k] + levels[1] * g[k] + levels[2] * b[k];
  return [at(0), at(1), at(2)];
}

const needed = (xyz: Readonly<Triple>): Triple => solve(LAMPS, xyz);

/** The light to match: each wavelength, nm, with its strength. */
export function wantedLight(setup: Setup): Light {
  checkSetup(setup);
  const { target, nm } = setup;
  if (target === "pure") return [[nm, LIT / Math.max(...needed(matching(nm)))]];
  const scale = LIT * DAY_SCALE;
  return WAVELENGTHS_NM.map((at, k) => [at, scale * DAYLIGHT[k][1] * reflectance(target, at)] as const);
}

/** Two lamps that give this eye's two cones `answers`, or null where no pair can. */
function pair(answers: Readonly<Triple>, eye: Eye): Triple | null {
  const [first, second] = EYES[eye];
  const lit = LAMPS.map(cones);
  for (const [a, b] of PAIRS) {
    const whole = lit[a][first] * lit[b][second] - lit[b][first] * lit[a][second];
    const levelA = (answers[first] * lit[b][second] - lit[b][first] * answers[second]) / whole;
    const levelB = (lit[a][first] * answers[second] - answers[first] * lit[a][second]) / whole;
    if (levelA >= 0 && levelA <= 1 && levelB >= 0 && levelB <= 1) {
      const levels: Triple = [0, 0, 0];
      levels[a] = levelA;
      levels[b] = levelB;
      return levels;
    }
  }
  return null;
}

/** The levels that match, on the sliders' steps; a lamp that would have to be below naught stays dark. */
export function settle(setup: Setup): Triple {
  const wanted = sumOf(wantedLight(setup));
  const levels = (setup.eye === "all" ? null : pair(cones(wanted), setup.eye)) ?? needed(wanted);
  const onStep = (v: number) => Math.floor(Math.min(1, Math.max(0, v)) * LEVEL_STEPS + 0.5) / LEVEL_STEPS;
  return [onStep(levels[0]), onStep(levels[1]), onStep(levels[2])];
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): MetamerFigures {
  const wantedXyz = sumOf(wantedLight(setup));
  const mixedXyz = mixture([setup.red, setup.green, setup.blue]);
  const wanted = cones(wantedXyz);
  const mixed = cones(mixedXyz);
  const gaps = wanted.map((answer, k) => Math.abs(answer - mixed[k]));
  // By more than rounding: in a perfect match all three are naught but for the last digits.
  const worst = EYES[setup.eye].reduce((most, k) => (gaps[k] > gaps[most] + 1e-9 ? k : most));
  const levels = needed(wantedXyz);
  const least = Math.min(...levels);
  return {
    wanted_xyz: wantedXyz,
    mixed_xyz: mixedXyz,
    wanted,
    mixed,
    worst,
    apart: gaps[worst],
    alike: gaps[worst] <= NEAR,
    apart_all: Math.max(...gaps),
    needed: levels,
    beyond: least < -1e-9 ? levels.indexOf(least) : -1,
  };
}
