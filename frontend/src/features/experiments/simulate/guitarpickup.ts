/**
 * The electric guitar's pickup in the browser: the engine's `guitar_pickup.py`, line for line, held to it by
 * `simulate/cases/guitarpickup.json` (`simulate.test.ts`). A plucked string moves over one or two coils, and each hears
 * how fast the piece above it moves, and the mains' hum. The equations, the sources and what is left out stand in the
 * engine's docstring. A change to the model is made in both.
 */

import { pyMod } from "./python";

/** From nut to bridge. */
export const SCALE_M = 0.6477;
/** The low E: 29 semitones under the A of 440 Hz. */
export const OPEN_HZ = 440 * 2 ** (-29 / 12);
/** How far the string is pulled aside, assumed. */
export const HEIGHT_M = 0.002;
/** Between the two coils' middles. */
export const SPACING_M = 0.018;
/** The mains'. */
export const HUM_HZ = 50;
/** The partials the page draws. */
export const PARTIALS = 12;
/** At how many moments of a swing the signal is taken for its mean. */
const LOOKS = 480;

export type Material = "steel" | "nylon";
export type Coils = "one" | "alike" | "turned";

/** Each coil's magnet and winding, +1 or −1 each. */
export const COILS: Record<Coils, readonly (readonly [number, number])[]> = {
  one: [[1, 1]],
  alike: [
    [1, 1],
    [1, 1],
  ],
  turned: [
    [1, 1],
    [-1, -1],
  ],
};

export interface Setup {
  /** x: the pickup's middle, from the bridge. */
  pickup_m: number;
  /** p: where the string is plucked, from the bridge. */
  pluck_m: number;
  fret: number;
  material: Material;
  coils: Coils;
  /** w: the length of string one coil hears; naught is a point. */
  width_m: number;
  /** The hum in one coil, as the speed of a string that would give as much, root mean square. */
  hum_m_s: number;
}

export interface GuitarpickupFigures {
  tone_hz: number;
  /** The lowest tone nothing is heard of. */
  silent_hz: number;
  /** Each partial's greatest speed where it swings widest, times the number of coils. */
  swings_m_s: number[];
  /** And what of it is in the signal. */
  levels_m_s: number[];
  /** The string's part of the signal and the hum's, root mean square. */
  string_m_s: number;
  hum_m_s: number;
}

const within = (v: number, lowest: number, highest: number) => v >= lowest && v <= highest;

function checkSetup(s: Setup): void {
  if (!within(s.pickup_m, 0.03, 0.17)) throw new Error("the pickup sits 3 to 17 cm from the bridge");
  if (!within(s.pluck_m, 0.04, 0.2)) throw new Error("the string is plucked 4 to 20 cm from the bridge");
  if (!Number.isInteger(s.fret) || !within(s.fret, 0, 12)) {
    throw new Error("the string is open or pressed down at one of the frets 1 to 12");
  }
  if (s.material !== "steel" && s.material !== "nylon") throw new Error("the string is of steel or nylon");
  if (!Object.hasOwn(COILS, s.coils)) throw new Error(`the coils are one of ${Object.keys(COILS).join(", ")}`);
  if (!within(s.width_m, 0, 0.04)) throw new Error("a coil hears naught to 4 cm of the string");
  if (!within(s.hum_m_s, 0, 0.5)) throw new Error("the hum is as strong as a string at naught to 0.5 m/s");
}

/** L: each fret leaves `2^(−1/12)` of the length. */
export const lengthM = (s: Setup): number => SCALE_M * 2 ** (-s.fret / 12);
const toneHz = (s: Setup): number => OPEN_HZ * 2 ** (s.fret / 12);

/** The coils' middles, from the bridge. */
export function places(s: Setup): number[] {
  if (s.coils === "one") return [s.pickup_m];
  return [s.pickup_m - SPACING_M / 2, s.pickup_m + SPACING_M / 2];
}

/** The share a coil hears, on the mean, of a tone's swing: 1 for a point under the swing's widest place. */
export function response(s: Setup, hz: number): number {
  const k = (Math.PI * hz) / (SCALE_M * OPEN_HZ);
  const u = (k * s.width_m) / 2;
  const wide = u === 0 ? 1 : Math.sin(u) / u;
  const at = places(s);
  return Math.abs((at.reduce((sum, x) => sum + Math.sin(k * x), 0) / at.length) * wide);
}

/** `Y/h`: the plucked string `u` lengths from the bridge, continued oddly past both ends. */
function triangle(u: number, beta: number): number {
  const turn = pyMod(u, 2);
  const side = turn <= 1 ? 1 : -1;
  const w = turn <= 1 ? turn : 2 - turn;
  return side * (w <= beta ? w / beta : (1 - w) / (1 - beta));
}

/** `Y′/h` a length: the triangle's two slopes, the same on both sides of an end. */
function slope(u: number, beta: number): number {
  const turn = pyMod(u, 2);
  return (turn <= 1 ? turn : 2 - turn) < beta ? 1 / beta : -1 / (1 - beta);
}

/** The string's part of the signal `cycles` swings after it was let go. */
function stringPart(s: Setup, cycles: number): number {
  const length = lengthM(s);
  const beta = s.pluck_m / length;
  const wide = s.width_m / length;
  const ran = 2 * pyMod(cycles, 1);
  let total = 0;
  places(s).forEach((place, i) => {
    const [magnet, winding] = COILS[s.coils][i];
    const sign = s.material === "nylon" ? 0 : magnet * winding;
    const x = place / length;
    let lift: number;
    if (wide === 0) {
      lift = slope(x + ran, beta) - slope(x - ran, beta);
    } else {
      const a = x - wide / 2;
      const b = x + wide / 2;
      const up = triangle(b + ran, beta) - triangle(a + ran, beta);
      lift = (up - triangle(b - ran, beta) + triangle(a - ran, beta)) / wide;
    }
    total += sign * lift;
  });
  return total * toneHz(s) * HEIGHT_M;
}

/** The coils' hum added up, each with its winding's sign, root mean square. */
const humMS = (s: Setup): number => s.hum_m_s * Math.abs(COILS[s.coils].reduce((sum, [, winding]) => sum + winding, 0));

/** What the coils give `time_s` after the string was let go: string and hum. */
export function signalMS(s: Setup, time_s: number): number {
  const hum = Math.sqrt(2) * humMS(s) * Math.sin(2 * Math.PI * HUM_HZ * time_s);
  return stringPart(s, time_s * toneHz(s)) + hum;
}

export function figures(s: Setup): GuitarpickupFigures {
  checkSetup(s);
  const f1 = toneHz(s);
  const beta = s.pluck_m / lengthM(s);
  const count = COILS[s.coils].length;
  const swings: number[] = [];
  const levels: number[] = [];
  for (let n = 1; n <= PARTIALS; n++) {
    const a = ((2 * HEIGHT_M) / (n * n * Math.PI ** 2 * beta * (1 - beta))) * Math.sin(n * Math.PI * beta);
    const swing = count * 2 * Math.PI * n * f1 * Math.abs(a);
    swings.push(swing);
    levels.push(s.material === "nylon" ? 0 : swing * response(s, n * f1));
  }
  let square = 0;
  for (let i = 0; i < LOOKS; i++) square += stringPart(s, (i + 0.5) / LOOKS) ** 2;
  return {
    tone_hz: f1,
    silent_hz: (OPEN_HZ * SCALE_M) / s.pickup_m,
    swings_m_s: swings,
    levels_m_s: levels,
    string_m_s: Math.sqrt(square / LOOKS),
    hum_m_s: humMS(s),
  };
}
