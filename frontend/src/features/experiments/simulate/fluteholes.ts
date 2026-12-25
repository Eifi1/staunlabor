/**
 * The hole that shortens the flute, in the browser: a port of `backend/staunlabor/domain/experiments/tone_holes.py`:
 * the wave's phase followed along the tube and past each open hole, the tones it takes, the places at which six holes
 * give a scale, and the page's figures; held to it by `simulate.test.ts`.
 *
 * Why here: the reader lifts fingers and drills, and the tone, the drawing and the charts follow at once. No time loop:
 * each tone is found by halving. Not ported: the pipe's first holes, which the page takes from the defaults. A change to
 * the model is made in Python first.
 */

import { A4_HZ, cents, note } from "./pipes";

export const SOUND_M_S = 350.0;
export const BORE_MM = 20.93;
export const WALL_MM = 2.87;
export const TUBE_MM = 383.0;
export const END = 0.6133;
export const HOLE_ENDS = 1.5;
export const HOLES = 6;
export const STEPS = [-2, 0, 2, 3, 5, 7, 9] as const;
export const MOUTH_MM = (1000 * SOUND_M_S) / (2 * A4_HZ * 2 ** (STEPS[0] / 12)) - TUBE_MM - (END * BORE_MM) / 2;
export const NARROWEST_MM = 5.0;
export const WIDEST_MM = 11.0;
export const NEAREST_MM = 60.0;
export const FURTHEST_MM = 370.0;
export const GAP_MM = 12.0;
export const POINTS = 80;
export const HALVINGS = 60;

/** The engine's `Flute`: the holes from the mouth on, the fingers, and whether it is blown harder. */
export interface Flute {
  places_mm: readonly number[];
  widths_mm: readonly number[];
  closed: readonly boolean[];
  upper: boolean;
}

/** The engine's `ToneHoleFigures`. */
export interface ToneHoleFigures {
  tone_hz: number;
  key: number;
  octave: number;
  note_cents: number;
  first_open: number | null;
  sawn_mm: number;
  plain_hz: number;
  fork_cents: number;
  octave_cents: number;
  scale_hz: number[];
  scale_cents: number[];
  wave: number[];
}

/** The engine's `Flute.__post_init__`: the same bounds, the same refusals. */
function checkFlute({ places_mm, widths_mm, closed }: Flute): void {
  if (![places_mm, widths_mm, closed].every((list) => list.length === HOLES)) {
    throw new Error(`the flute has ${HOLES} holes`);
  }
  if (!widths_mm.every((w) => Number.isFinite(w) && w >= NARROWEST_MM && w <= WIDEST_MM)) {
    throw new Error(`a hole is ${NARROWEST_MM} to ${WIDEST_MM} mm wide`);
  }
  if (!places_mm.every((x) => Number.isFinite(x) && x >= NEAREST_MM && x <= FURTHEST_MM)) {
    throw new Error(`a hole is ${NEAREST_MM} to ${FURTHEST_MM} mm from the blow hole`);
  }
  if (places_mm.some((x, hole) => hole > 0 && x - places_mm[hole - 1] < GAP_MM - 1e-9)) {
    throw new Error(`two holes are at least ${GAP_MM} mm apart, in order from the mouth`);
  }
}

function holeMm(widthMm: number, k: number): number {
  const effective = WALL_MM + (HOLE_ENDS * widthMm) / 2;
  return ((BORE_MM / widthMm) ** 2 * Math.tan(k * effective)) / k;
}

function turned(flute: Flute, k: number): number {
  let phase = 0;
  let at = TUBE_MM + (END * BORE_MM) / 2;
  for (let hole = HOLES - 1; hole >= 0; hole--) {
    phase += k * (at - flute.places_mm[hole]);
    at = flute.places_mm[hole];
    if (flute.closed[hole]) continue;
    const half = Math.floor(phase / Math.PI) * Math.PI;
    const p = Math.sin(phase - half);
    const slope = Math.cos(phase - half);
    phase = half + Math.atan2(p, slope + p / (k * holeMm(flute.widths_mm[hole], k)));
  }
  return phase + k * (at + MOUTH_MM);
}

export function resonanceHz(flute: Flute, n: number): number {
  let low = ((n * Math.PI) / (TUBE_MM + (END * BORE_MM) / 2 + MOUTH_MM)) * (1 - 1e-12);
  let high = low;
  while (turned(flute, high) < n * Math.PI) high *= 1.25;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (turned(flute, middle) < n * Math.PI) low = middle;
    else high = middle;
  }
  return (1000 * SOUND_M_S * (low + high)) / 2 / (2 * Math.PI);
}

export function sawnMm(hz: number, n: number): number {
  return (1000 * n * SOUND_M_S) / (2 * hz) - MOUTH_MM - (END * BORE_MM) / 2;
}

export function fingering(opened: number): boolean[] {
  return Array.from({ length: HOLES }, (_, hole) => hole < HOLES - opened);
}

export function targetHz(opened: number): number {
  return A4_HZ * 2 ** (STEPS[opened] / 12);
}

export function tunedMm(widthsMm: readonly number[]): number[] {
  const places = Array.from({ length: HOLES }, (_, hole) => NEAREST_MM + GAP_MM * hole);
  for (let hole = HOLES - 1; hole >= 0; hole--) {
    let low = NEAREST_MM + GAP_MM * hole;
    let high = hole < HOLES - 1 ? places[hole + 1] - GAP_MM : FURTHEST_MM;
    const closed = fingering(HOLES - hole);
    for (let i = 0; i < HALVINGS; i++) {
      places[hole] = (low + high) / 2;
      const hz = resonanceHz({ places_mm: places, widths_mm: widthsMm, closed, upper: false }, 1);
      if (hz > targetHz(HOLES - hole)) low = places[hole];
      else high = places[hole];
    }
  }
  return places;
}

function waveOf(flute: Flute, hz: number): number[] {
  const k = (2 * Math.PI * hz) / (1000 * SOUND_M_S);
  let at = TUBE_MM + (END * BORE_MM) / 2;
  let p = 0;
  let slope = 1;
  let hole = HOLES - 1;
  const values: number[] = [];
  for (let i = POINTS; i >= 0; i--) {
    const x = (TUBE_MM * i) / POINTS;
    for (; hole >= 0 && flute.places_mm[hole] >= x; hole--) {
      if (flute.closed[hole]) continue;
      const step = k * (at - flute.places_mm[hole]);
      const [before, rising] = [p, slope];
      p = before * Math.cos(step) + rising * Math.sin(step);
      slope = rising * Math.cos(step) - before * Math.sin(step) + p / (k * holeMm(flute.widths_mm[hole], k));
      at = flute.places_mm[hole];
    }
    const step = k * (at - x);
    values.push(p * Math.cos(step) + slope * Math.sin(step));
  }
  const greatest = values.reduce((most, value) => (Math.abs(value) > Math.abs(most) ? value : most));
  return values.reverse().map((value) => value / greatest);
}

export function figures(flute: Flute): ToneHoleFigures {
  checkFlute(flute);
  const n = flute.upper ? 2 : 1;
  const tone = resonanceHz(flute, n);
  const named = note(tone);
  const first = flute.closed.indexOf(false);
  const plain = resonanceHz({ ...flute, closed: fingering(first < 0 ? 0 : HOLES - first) }, n);
  const scale = Array.from({ length: HOLES + 1 }, (_, opened) =>
    resonanceHz({ ...flute, closed: fingering(opened) }, 1),
  );
  return {
    tone_hz: tone,
    key: named.key,
    octave: named.octave,
    note_cents: named.cents,
    first_open: first < 0 ? null : first,
    sawn_mm: sawnMm(tone, n),
    plain_hz: plain,
    fork_cents: cents(plain, tone),
    octave_cents: cents(2 * resonanceHz(flute, 1), resonanceHz(flute, 2)),
    scale_hz: scale,
    scale_cents: scale.map((hz, opened) => cents(targetHz(opened), hz)),
    wave: waveOf(flute, tone),
  };
}
