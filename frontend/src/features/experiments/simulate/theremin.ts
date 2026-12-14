/**
 * The theremin, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/theremin.py` — the two tuned
 * circuits' frequencies, the hand's capacitance as Maxwell's series for a ball
 * before a wall, the tone as their difference, a tone's nearest note and where
 * the hand plays a tone — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the hand towards the antenna, and the tone, the
 * figures and the sound follow at once. Closed forms and a series summed to
 * the last digit, no time loop: a change to the model is made in Python first.
 * Not ported: the engine's bounds check on the instrument (its `Theremin`),
 * which only the engine and the defaults use, the page's sliders keeping within
 * them; and the page's instrument and start (`COIL_H` … `START_GAP_M`), which
 * come with the defaults.
 */

export const EPSILON_0 = 8.8541878188e-12;
export const A4_HZ = 440.0;
export const SEMITONES = 12;
export const A4_NUMBER = 69;
export const NEAREST_GAP_M = 5e-3;
export const FARTHEST_GAP_M = 0.8;
export const LEAST_COIL_H = 1e-4;
export const MOST_COIL_H = 1e-2;
export const LEAST_TANK_F = 10e-12;
export const MOST_TANK_F = 2e-9;
export const LEAST_ANTENNA_F = 1e-12;
export const MOST_ANTENNA_F = 50e-12;
export const SMALLEST_HAND_M = 0.01;
export const LARGEST_HAND_M = 0.1;
export const MOST_TERMS = 100_000;
export const HALVINGS = 100;

/** The engine's `Theremin`: the coil, each circuit's own capacitor, the
 *  antenna's capacitance, the hand as a ball of this radius. */
export interface Theremin {
  coil_h: number;
  tank_f: number;
  antenna_f: number;
  hand_m: number;
}

/** The engine's `Note`: 0 for C to 11 for B, its octave, the cents above it. */
export interface Note {
  key: number;
  octave: number;
  cents: number;
}

/** The engine's `ThereminFigures`. */
export interface ThereminFigures {
  gap_m: number;
  hand_f: number;
  fixed_hz: number;
  variable_hz: number;
  tone_hz: number;
  detuning: number;
  note: Note | null;
}

/** Python's `%` on integers. */
const intMod = (a: number, b: number) => ((a % b) + b) % b;

function handOk(handM: number): void {
  if (!(handM >= SMALLEST_HAND_M && handM <= LARGEST_HAND_M)) {
    throw new Error(`the hand is a ball of ${SMALLEST_HAND_M} to ${LARGEST_HAND_M} m`);
  }
}

function gapOk(gapM: number): void {
  if (!(gapM >= NEAREST_GAP_M && gapM <= FARTHEST_GAP_M)) {
    throw new Error(`the hand is ${NEAREST_GAP_M} to ${FARTHEST_GAP_M} m from the antenna`);
  }
}

export function frequencyHz(coilH: number, capacitanceF: number): number {
  if (!(coilH > 0 && capacitanceF > 0 && Number.isFinite(coilH * capacitanceF))) {
    throw new Error("a tuned circuit has a coil and a capacitor of more than nothing");
  }
  return 1 / (2 * Math.PI * Math.sqrt(coilH * capacitanceF));
}

/** What a ball of radius `handM`, `gapM` from a wall, adds to its capacitance:
 *  Maxwell's series less its first term, `4πε₀b·Σ_{n ≥ 2} sinh u / sinh(n·u)`. */
export function handF(handM: number, gapM: number): number {
  handOk(handM);
  gapOk(gapM);
  const x = gapM / handM;
  const u = Math.log1p(x + Math.sqrt(x * (2 + x)));
  const head = Math.sinh(u);
  let total = 0.0;
  for (let n = 2; n < MOST_TERMS; n++) {
    const term = head / Math.sinh(n * u);
    if (total + term === total) return 4 * Math.PI * EPSILON_0 * handM * total;
    total += term;
  }
  throw new Error("the series did not settle");
}

export function fixedHz(theremin: Theremin): number {
  return frequencyHz(theremin.coil_h, theremin.tank_f + theremin.antenna_f);
}

export function variableHz(theremin: Theremin, addedF: number): number {
  if (!(addedF >= 0)) throw new Error("a hand adds capacitance, never takes it away");
  return frequencyHz(theremin.coil_h, theremin.tank_f + theremin.antenna_f + addedF);
}

/** `f_fixed − f_variable`, as `f₀·x/((√(1 + x) + 1)·√(1 + x))`, `x = C_h/C`. */
export function toneHz(theremin: Theremin, addedF: number): number {
  if (!(addedF >= 0)) throw new Error("a hand adds capacitance, never takes it away");
  const x = addedF / (theremin.tank_f + theremin.antenna_f);
  const root = Math.sqrt(1 + x);
  return (fixedHz(theremin) * x) / ((root + 1) * root);
}

export function note(hz: number): Note {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const number = A4_NUMBER + SEMITONES * Math.log2(hz / A4_HZ);
  const nearest = Math.floor(number + 0.5);
  return {
    key: intMod(nearest, SEMITONES),
    octave: Math.floor(nearest / SEMITONES) - 1,
    cents: 100 * (number - nearest),
  };
}

export function figures(theremin: Theremin, gapM: number): ThereminFigures {
  const added = handF(theremin.hand_m, gapM);
  const fixed = fixedHz(theremin);
  const tone = toneHz(theremin, added);
  return {
    gap_m: gapM,
    hand_f: added,
    fixed_hz: fixed,
    variable_hz: variableHz(theremin, added),
    tone_hz: tone,
    detuning: tone / fixed,
    note: tone > 0 ? note(tone) : null,
  };
}

/** Where the hand plays `hz`, halved for on a logarithmic scale; `null` for a
 *  tone the hand's reach does not play. */
export function gapForTone(theremin: Theremin, hz: number): number | null {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const played = (gap: number) => toneHz(theremin, handF(theremin.hand_m, gap));
  if (!(played(FARTHEST_GAP_M) <= hz && hz <= played(NEAREST_GAP_M))) return null;
  let near = Math.log(NEAREST_GAP_M);
  let far = Math.log(FARTHEST_GAP_M);
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (near + far) / 2;
    if (played(Math.exp(middle)) > hz) near = middle;
    else far = middle;
  }
  return Math.exp((near + far) / 2);
}
