/**
 * Many notes without a valve, in the browser: a port of `backend/staunlabor/domain/experiments/natural_trumpet.py`: the trumpet's
 * bore, the wave stepped along it from the lips to the bell, the tones the tube has of its own, the one nearest to the lips' pitch,
 * and the tunes; held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the lips and the tube, and the tone, the drawing and the tune follow at once. No time loop: the tones
 * are found by halving, some 700 walks along 160 pieces. A change to the model is made in Python first.
 */

import { cents, note } from "./pipes";

export type Build = "pipe" | "bell" | "whole";
export type Tune = "call" | "low" | "high";

const SOUND_M_S = 331.3 * Math.sqrt(1 + 20 / 273.15);
const DRAG = 1.044;
const DRAG_M = 4e-8;
const END = 0.6133;

/** The bore from the lips on: the place and the radius, m. */
const BORE_M: readonly (readonly [number, number])[] = [
  [0, 0.0095],
  [0.001875, 0.008747],
  [0.00375, 0.007749],
  [0.005625, 0.006223],
  [0.0075, 0.00335],
  [0.0106, 0.0025],
  [0.02895, 0.0026232],
  [0.0473, 0.0034722],
  [0.06565, 0.0036638],
  [0.082, 0.0046],
  [0.32, 0.0055],
  [0.7, 0.0055],
  [0.8, 0.0057],
  [1.4, 0.0057],
  [1.5, 0.00575],
  [1.55, 0.0059],
  [1.7063, 0.0072],
];
/** The bell's two pieces: from, to, the radius at both, m. */
const BELL: readonly (readonly [number, number, number, number])[] = [
  [1.7063, 1.988, 0.0072, 0.0143],
  [1.988, 2.085, 0.0143, 0.06],
];
const FLARE = 0.73;
export const LONG_M = 2.085;
const INSERT_M = 1.4;
const PIPE_M = 0.0057;
/** Until where, and how long the pieces are at most, m. */
const STRETCHES: readonly (readonly [number, number])[] = [
  [0.0106, 0.001],
  [0.082, 0.005],
  [INSERT_M, 0.03],
  [1.7063, 0.03],
  [1.988, 0.01],
  [LONG_M, 0.002],
];

const SEEK_FROM_HZ = 20;
const SEEK_TO_HZ = 1220;
const SEEK_STEP_HZ = 12;
const HALVINGS = 40;
export const LOWEST_HZ = 40;
export const HIGHEST_HZ = 1050;
export const LONGEST_EXTRA_M = 0.6;
export const POINTS = 140;

export const HOME_HZ = 310;
export const CALL: readonly number[] = [-5, 0, 4, 7, 4, 7];
export const MELODY: readonly number[] = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0];

/** The engine's `Horn`: the tube, the piece of pipe put in, m, and the lips' own pitch, Hz. */
export interface Horn {
  build: Build;
  extra_m: number;
  lips_hz: number;
}

/** The engine's `TrumpetFigures`. */
export interface TrumpetFigures {
  resonances_hz: number[];
  number: number;
  tone_hz: number;
  key: number;
  octave: number;
  cents: number;
  from_hz: number | null;
  to_hz: number;
  step_hz: number;
  steps: number;
  wave: number[];
}

/** The engine's `Played`: one note of a tune. */
export interface Played {
  wanted_hz: number;
  number: number;
  tone_hz: number;
  off_cents: number;
}

/** A piece of the tube: its length and its radius in the middle, m. */
type Piece = readonly [number, number];

/** The engine's `Horn.__post_init__`: the same bounds, the same refusals. */
function checkHorn({ build, extra_m, lips_hz }: Horn): void {
  if (!["pipe", "bell", "whole"].includes(build)) {
    throw new Error("the tube is a pipe, a pipe with a bell or the whole trumpet");
  }
  if (!(extra_m >= 0 && extra_m <= LONGEST_EXTRA_M)) {
    throw new Error(`the piece put in is 0 to ${LONGEST_EXTRA_M} m long`);
  }
  if (!(lips_hz >= LOWEST_HZ && lips_hz <= HIGHEST_HZ)) {
    throw new Error(`the lips swing ${LOWEST_HZ} to ${HIGHEST_HZ} times a second`);
  }
}

function flared(x: number, [start, end, r0, r1]: readonly [number, number, number, number]): number {
  const shrink = (r1 / r0) ** (-1 / FLARE);
  const pole = (end - shrink * start) / (1 - shrink);
  return r0 * ((pole - start) / (pole - x)) ** FLARE;
}

export function radiusM(horn: Horn, xM: number): number {
  const x = Math.min(xM, Math.max(INSERT_M, xM - horn.extra_m));
  if (horn.build === "pipe" || (horn.build === "bell" && x <= INSERT_M)) return PIPE_M;
  for (const piece of BELL) {
    if (piece[0] < x && x <= piece[1]) return flared(x, piece);
  }
  if (x > LONG_M) return BELL[BELL.length - 1][3];
  const i = BORE_M.findIndex(([place]) => x <= place);
  if (i <= 0) return BORE_M[0][1];
  const [[x0, r0], [x1, r1]] = [BORE_M[i - 1], BORE_M[i]];
  return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
}

function piecesOf(horn: Horn): Piece[] {
  const pieces: Piece[] = [];
  let start = 0;
  for (const [until, longest] of STRETCHES) {
    const end = until + (until >= INSERT_M ? horn.extra_m : 0);
    const count = Math.ceil((end - start) / longest - 1e-9);
    const long = (end - start) / count;
    for (let i = 0; i < count; i++) pieces.push([long, radiusM(horn, start + (i + 0.5) * long)]);
    start = end;
  }
  return pieces;
}

function waveNumber(hz: number, radius: number): number {
  const plain = (2 * Math.PI * hz) / SOUND_M_S;
  return plain * (1 + (DRAG / radius) * Math.sqrt(DRAG_M / plain));
}

function step(p: number, flow: number, hz: number, [long, radius]: Piece): [number, number] {
  const turn = waveNumber(hz, radius) * long;
  const area = radius * radius;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [p * cos - (flow / area) * sin, flow * cos + p * area * sin];
}

function miss(pieces: readonly Piece[], mouth: number, hz: number): number {
  let [p, flow] = [1, 0];
  for (const piece of pieces) [p, flow] = step(p, flow, hz, piece);
  return p - ((flow / mouth) * END * 2 * Math.PI * hz) / SOUND_M_S;
}

export function resonancesHz(horn: Horn): number[] {
  const pieces = piecesOf(horn);
  const mouth = radiusM(horn, LONG_M + horn.extra_m);
  const tones: number[] = [];
  let low = SEEK_FROM_HZ;
  let before = miss(pieces, mouth, low);
  while (low < SEEK_TO_HZ) {
    const high = low + SEEK_STEP_HZ;
    const after = miss(pieces, mouth, high);
    if (before * after <= 0) {
      let [a, b] = [low, high];
      for (let i = 0; i < HALVINGS; i++) {
        const middle = (a + b) / 2;
        if (before * miss(pieces, mouth, middle) <= 0) b = middle;
        else a = middle;
      }
      tones.push((a + b) / 2);
    }
    low = high;
    before = after;
  }
  return tones;
}

function nearest(tones: readonly number[], hz: number): number {
  const far = tones.map((tone) => Math.abs(Math.log(tone / hz)));
  return far.indexOf(Math.min(...far));
}

function waveOf(horn: Horn, hz: number): number[] {
  const pieces = piecesOf(horn);
  const whole = LONG_M + horn.extra_m;
  const values: number[] = [];
  let [p, flow, at] = [1, 0, 0];
  pieces.forEach((piece, i) => {
    const last = i === pieces.length - 1;
    while (values.length <= POINTS && (last || (whole * values.length) / POINTS < at + piece[0])) {
      values.push(step(p, flow, hz, [(whole * values.length) / POINTS - at, piece[1]])[0]);
    }
    [p, flow] = step(p, flow, hz, piece);
    at += piece[0];
  });
  const greatest = Math.max(...values.map(Math.abs));
  return values.map((value) => value / greatest);
}

/** The page's figures; `known` where the caller has the tube's tones already. */
export function figures(horn: Horn, known?: readonly number[]): TrumpetFigures {
  checkHorn(horn);
  const tones = known ?? resonancesHz(horn);
  const i = nearest(tones, horn.lips_hz);
  const named = note(tones[i]);
  const row = horn.build === "pipe" ? tones[0] : tones[3] / 4;
  return {
    resonances_hz: [...tones],
    number: i + 1,
    tone_hz: tones[i],
    key: named.key,
    octave: named.octave,
    cents: named.cents,
    from_hz: i ? Math.sqrt(tones[i - 1] * tones[i]) : null,
    to_hz: Math.sqrt(tones[i] * tones[i + 1]),
    step_hz: row,
    steps: tones[i] / row,
    wave: waveOf(horn, tones[i]),
  };
}

export function play(tones: readonly number[], tune: Tune): Played[] {
  const home = HOME_HZ * (tune === "high" ? 2 : 1);
  return (tune === "call" ? CALL : MELODY).map((semitones) => {
    const wanted = home * 2 ** (semitones / 12);
    const i = nearest(tones, wanted);
    return { wanted_hz: wanted, number: i + 1, tone_hz: tones[i], off_cents: cents(wanted, tones[i]) };
  });
}
