/**
 * The piano whose octaves are too wide, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stretched_octave.py` — the strings'
 * stiffness, where their partials lie, how often the common ones beat, the width
 * each pair asks for and what the octaves add up to — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing and the sound follow the slider. A change to the model
 * is made in Python first.
 */

import { erf } from "./hermann";

export const STRINGS = ["grand", "upright", "ideal"] as const;
export const RULES = ["numbers", "first", "second", "tuner"] as const;
export const KEYS = [1, 76] as const;
export const STRETCH_CENTS = [-10, 45] as const;
export const A4_KEY = 49;
export const A4_HZ = 440;
export const OCTAVE = 12;
export const MIDI = 20;
export const TREBLE = [0.0926, -13.64] as const;
export const BASS = { grand: [-0.1239, -6.486], upright: [-0.0864, -6.336] } as const;
export const TUNER = { grand: [3.47, 58.03, 15.93], upright: [3.715, 56.59, 25.15] } as const;
export const PAIRS = 5;
export const SILENT_HZ = 0.05;
export const AUDIBLE_HZ = 20000;

export type Strings = (typeof STRINGS)[number];
export type Rule = (typeof RULES)[number];

/** The engine's `Octave`: the strings, the lower key and how much wider than 2 : 1 the octave is, cents. */
export interface Octave {
  strings: Strings;
  key: number;
  stretch_cents: number;
}

/** The engine's `Pair`. */
export interface Pair {
  number: number;
  lower_hz: number;
  upper_hz: number;
  offset_cents: number;
  beats_hz: number;
  audible: boolean;
}

/** The engine's `OctaveFigures`. */
export interface OctaveFigures {
  lower_hz: number;
  upper_hz: number;
  lower_b: number;
  upper_b: number;
  pairs: Pair[];
  rules: Record<Rule, number>;
  silent: number[];
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Octave.__post_init__`: the same bounds, the same refusals. */
function checkOctave(octave: Octave): void {
  if (!STRINGS.includes(octave.strings)) throw new Error("the strings are grand, upright or ideal");
  if (!Number.isInteger(octave.key) || !within(octave.key, KEYS)) {
    throw new Error("the lower key is a whole number from 1 to 76");
  }
  if (!within(octave.stretch_cents, STRETCH_CENTS)) {
    throw new Error("the octave is -10 to 45 cents wider than 2 : 1");
  }
}

export function stiffness(strings: Strings, key: number): number {
  if (strings === "ideal") return 0;
  const m = key + MIDI;
  const [slope, start] = BASS[strings];
  return Math.exp(slope * m + start) + Math.exp(TREBLE[0] * m + TREBLE[1]);
}

export function listened(strings: Strings, key: number): number {
  if (strings === "ideal") return 1;
  const [kappa, middle, width] = TUNER[strings];
  return (kappa / 2) * (1 - erf((key + MIDI - middle) / width)) + 1;
}

export function equalHz(key: number): number {
  return A4_HZ * 2 ** ((key - A4_KEY) / OCTAVE);
}

export function partialHz(firstHz: number, b: number, n: number): number {
  return n * firstHz * Math.sqrt((1 + b * n * n) / (1 + b));
}

/** How much wider than 2 : 1, cents, the octave above `key` must be for its pair 2ρ : ρ to fall silent. */
function needed(strings: Strings, key: number, pair: number): number {
  const low = stiffness(strings, key);
  const high = stiffness(strings, key + OCTAVE);
  const squared = pair * pair;
  return 600 * Math.log2(((1 + 4 * squared * low) * (1 + high)) / ((1 + squared * high) * (1 + low)));
}

export function stretch(strings: Strings, key: number, rule: Rule): number {
  if (rule === "numbers") return 0;
  if (rule === "first") return needed(strings, key, 1);
  if (rule === "second") return needed(strings, key, 2);
  return needed(strings, key, listened(strings, key));
}

export function tuned(strings: Strings, rule: Rule): [key: number, cents: number][] {
  const off: [number, number][] = [[A4_KEY, 0]];
  for (let key = A4_KEY, cents = 0; key < KEYS[1]; key += OCTAVE) {
    cents += stretch(strings, key, rule);
    off.push([key + OCTAVE, cents]);
  }
  for (let key = A4_KEY - OCTAVE, cents = 0; key > 0; key -= OCTAVE) {
    cents -= stretch(strings, key, rule);
    off.unshift([key, cents]);
  }
  return off;
}

export function figures(octave: Octave): OctaveFigures {
  checkOctave(octave);
  const { strings, key } = octave;
  const lowerB = stiffness(strings, key);
  const upperB = stiffness(strings, key + OCTAVE);
  const lower = equalHz(key);
  const upper = 2 * lower * 2 ** (octave.stretch_cents / 1200);
  const pairs = Array.from({ length: PAIRS }, (_, i): Pair => {
    const number = i + 1;
    const below = partialHz(lower, lowerB, 2 * number);
    const above = partialHz(upper, upperB, number);
    return {
      number,
      lower_hz: below,
      upper_hz: above,
      offset_cents: 1200 * Math.log2(above / below),
      beats_hz: Math.abs(above - below),
      audible: Math.max(below, above) <= AUDIBLE_HZ,
    };
  });
  return {
    lower_hz: lower,
    upper_hz: upper,
    lower_b: lowerB,
    upper_b: upperB,
    pairs,
    rules: {
      numbers: stretch(strings, key, "numbers"),
      first: stretch(strings, key, "first"),
      second: stretch(strings, key, "second"),
      tuner: stretch(strings, key, "tuner"),
    },
    silent: pairs.filter((pair) => pair.audible && pair.beats_hz < SILENT_HZ).map((pair) => pair.number),
  };
}
