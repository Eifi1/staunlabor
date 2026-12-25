/**
 * The frets that move closer, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/guitar_frets.py`, the frets' places by three rules and how far every pressed note
 * misses, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the finger, the string and the saddle, and the neck and the chart follow at once. Closed forms
 * and one bisection, no time loop. A change to the model is made in Python first.
 */

export const FRETS = 20;
export const RULES = ["root", "eighteen", "even"] as const;
export type Rule = (typeof RULES)[number];
const OCTAVE = 12;
const STEEL_PA = 200e9;
/** The six strings, the highest first: pitch in Hz, mass in g/m, the steel's thickness in mm. */
const STRINGS: readonly (readonly [number, number, number])[] = [
  [329.628, 0.5697, 0.3048],
  [246.942, 1.0127, 0.4064],
  [195.998, 2.0862, 0.3302],
  [146.832, 3.7534, 0.381],
  [110.0, 6.5579, 0.4064],
  [82.407, 10.1722, 0.4318],
];
export const SCALE_MM: readonly [number, number] = [550, 700];
export const ACTION_MM: readonly [number, number] = [0, 5];
export const SETBACK_MM: readonly [number, number] = [-6, 18];

/** The engine's `Setup`: how the frets are laid, the string's length, which string (1 the highest), its height over the
 *  twelfth fret, how much further away the saddle stands, and the fret pressed. */
export interface Setup {
  rule: Rule;
  scale_mm: number;
  string: number;
  action_mm: number;
  setback_mm: number;
  fret: number;
}

/** The engine's `Figures`: the fret's place and gap, and its note's miss in cents, by its three causes and in all. */
export interface FretsFigures {
  place_mm: number;
  gap_mm: number;
  left_mm: number;
  part: number;
  wanted_hz: number;
  by_length: number;
  by_stretch: number;
  by_stiffness: number;
  miss: number;
  needed_mm: number;
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(says);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!RULES.includes(s.rule)) throw new Error("the frets are laid by the root, by eighteen or evenly");
  within(s.scale_mm, SCALE_MM, "the string is 550 to 700 mm long");
  within(s.action_mm, ACTION_MM, "the string lies 0 to 5 mm over the twelfth fret");
  within(s.setback_mm, SETBACK_MM, "the saddle stands -6 to 18 mm further away");
  if (!Number.isInteger(s.string)) throw new Error("a guitar has the strings 1 to 6");
  within(s.string, [1, STRINGS.length], "a guitar has the strings 1 to 6");
  if (!Number.isInteger(s.fret)) throw new Error("the neck has the frets 1 to 20");
  within(s.fret, [1, FRETS], "the neck has the frets 1 to 20");
}

/** From the nut to every fret, the nut itself first. */
export function placesMm(rule: Rule, scaleMm: number): number[] {
  const frets = Array.from({ length: FRETS + 1 }, (_, n) => n);
  if (rule === "even") return frets.map((n) => (scaleMm * n) / (2 * OCTAVE));
  const q = rule === "eighteen" ? 17 / 18 : 2 ** (-1 / OCTAVE);
  return frets.map((n) => scaleMm * (1 - q ** n));
}

/** The miss at a fret in cents: by the lengths, by the stretch, by the stiffness. */
function parts(s: Setup, fret: number, setbackMm: number): [number, number, number] {
  const [hz, grams, thick] = STRINGS[s.string - 1];
  const tension = (grams / 1000) * (((2 * (s.scale_mm + setbackMm)) / 1000) * hz) ** 2;
  const pull = ((STEEL_PA * Math.PI) / 4) * (thick / 1000) ** 2;
  const dead = (Math.sqrt(pull / tension) * thick) / 4;
  const rise = 2 * s.action_mm;
  const place = placesMm(s.rule, s.scale_mm)[fret];
  const open = Math.hypot(s.scale_mm + setbackMm, rise);
  const sounding = Math.hypot(s.scale_mm - place + setbackMm, rise);
  const stretch = (place + sounding - open) / open;
  return [
    1200 * Math.log2(open / sounding) - 100 * fret,
    600 * Math.log2(1 + (pull / tension) * stretch),
    1200 * Math.log2((((open - dead) / (sounding - dead)) * sounding) / open),
  ];
}

const sum = ([a, b, c]: [number, number, number]) => a + b + c;

/** By how many cents every note from the first fret on is too high. */
export function misses(s: Setup): number[] {
  checkSetup(s);
  return Array.from({ length: FRETS }, (_, k) => sum(parts(s, k + 1, s.setback_mm)));
}

/** The saddle's shift at which the twelfth fret sounds the octave. */
function needed(s: Setup): number {
  let low = -20;
  let high = 40;
  for (let k = 0; k < 50; k++) {
    const middle = (low + high) / 2;
    if (sum(parts(s, OCTAVE, middle)) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(s: Setup): FretsFigures {
  checkSetup(s);
  const places = placesMm(s.rule, s.scale_mm);
  const [place, before] = [places[s.fret], places[s.fret - 1]];
  const [byLength, byStretch, byStiffness] = parts(s, s.fret, s.setback_mm);
  return {
    place_mm: place,
    gap_mm: place - before,
    left_mm: s.scale_mm - place,
    part: (s.scale_mm - before) / (place - before),
    wanted_hz: STRINGS[s.string - 1][0] * 2 ** (s.fret / OCTAVE),
    by_length: byLength,
    by_stretch: byStretch,
    by_stiffness: byStiffness,
    miss: byLength + byStretch + byStiffness,
    needed_mm: needed(s),
  };
}
