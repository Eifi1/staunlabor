/**
 * Hearing with 20 wires, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cochlear_implant.py` — a cochlear implant's bands, the channel each note of a tune
 * falls into, the strength of five vowels in every channel, and whether the vowels can still be told apart — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawings and the sound follow the reader's finger on the number of channels. A change to the model is made in
 * Python first. Like the engine it stands on the inner ear's map (`cochlea.ts`) and the vowels' tubes (`vowels.ts`).
 */

import { erbHz, frequencyAt, placeMm } from "./cochlea";
import {
  TEMPERATURE_C,
  TOP_HZ,
  VOWELS,
  formantsHz,
  harmonics,
  level,
  preset,
  speedOfSoundMS,
  type Vowel,
} from "./vowels";

export const RANGE_HZ: readonly [number, number] = [100, 8000];
export const CHANNELS: readonly [number, number] = [1, 32];
export const TUNE = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0];
export const CHANGES = 7;
export const NOTE_HZ: readonly [number, number] = [200, 2000];
export const VOICE_HZ: readonly [number, number] = [80, 300];
const GRID_HZ = 20;
const CHART_NOTE_HZ = 440 * 2 ** (3 / 12);
const CHART_VOICES_HZ = Array.from({ length: 11 }, (_, i) => 100 + 20 * i);

/** The engine's `Setup`: the number of channels, the tune's first note and the voice's pitch, Hz. */
export interface Setup {
  channels: number;
  note_hz: number;
  voice_hz: number;
}

/** The engine's `ImplantFigures`. */
export interface ImplantFigures {
  edges_hz: number[];
  centres_hz: number[];
  wide_mm: number;
  ear_filters: number;
  notes_hz: number[];
  note_channels: number[];
  pitches_kept: number;
  changes_kept: number;
  off_semitones: number;
  vowel_shares: number[][];
  named: string[];
  right: number;
}

/** The engine's `CurvePoint`. */
export interface CurvePoint {
  channels: number;
  changes_pct: number;
  vowels_pct: number;
}

/** One harmonic: its pitch, Hz, and its strength over the strongest's. */
export type Harmonic = readonly [hz: number, strength: number];

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.channels) || !within(s.channels, CHANNELS)) throw new Error("there are 1 to 32 channels");
  if (!within(s.note_hz, NOTE_HZ)) throw new Error("the tune starts at 200 to 2000 Hz");
  if (!within(s.voice_hz, VOICE_HZ)) throw new Error("the voice is 80 to 300 Hz");
}

const DEEP_MM = placeMm(RANGE_HZ[0]);
const SHALLOW_MM = placeMm(RANGE_HZ[1]);

const at = (share: number) => frequencyAt(DEEP_MM + (SHALLOW_MM - DEEP_MM) * share);

/** How far along the range's piece of the membrane the pitch `hz` lies, from 0 at its low end to 1. */
export const shareOf = (hz: number) => (DEEP_MM - placeMm(hz)) / (DEEP_MM - SHALLOW_MM);

function channelOf(hz: number, channels: number): number | null {
  if (!within(hz, RANGE_HZ)) return null;
  return Math.min(channels - 1, Math.trunc(shareOf(hz) * channels));
}

const earFilters = () => Math.log(erbHz(RANGE_HZ[1]) / erbHz(RANGE_HZ[0])) / ((24.7 * 4.37) / 1000);

function tune(noteHz: number, channels: number): { notes: number[]; into: number[]; changes: number } {
  const notes = TUNE.map((semitones) => noteHz * 2 ** (semitones / 12));
  const into = notes.map((hz) => channelOf(hz, channels) ?? 0);
  // A repeated note stays in its band, so every change of band is a change of pitch.
  return { notes, into, changes: into.filter((channel, i) => i > 0 && channel !== into[i - 1]).length };
}

let formants: Record<Vowel, number[]> | null = null;

/** Every vowel's formants, Hz, found once: the search is too slow for every move of a slider. */
function vowelFormants(): Record<Vowel, number[]> {
  if (!formants) {
    const sound = speedOfSoundMS(TEMPERATURE_C);
    const of = (vowel: Vowel) => formantsHz(preset("mri", vowel), sound, true);
    formants = { a: of("a"), e: of("e"), i: of("i"), o: of("o"), u: of("u") };
  }
  return formants;
}

/** The harmonics of `vowel` sung at `voiceHz`. */
export function vowelPartials(vowel: Vowel, voiceHz: number): Harmonic[] {
  return harmonics(voiceHz, vowelFormants()[vowel]).map((strength, i) => [(i + 1) * voiceHz, strength]);
}

function powersOf(partials: readonly Harmonic[], channels: number): number[] {
  const out = new Array<number>(channels).fill(0);
  for (const [hz, strength] of partials) {
    const into = channelOf(hz, channels);
    if (into !== null) out[into] += strength * strength;
  }
  return out;
}

const known = new Map<number, number[][]>();

/** Each vowel's smooth spectrum, its power summed over each band; kept, since every voice is compared with the same. */
function knownPowers(channels: number): number[][] {
  let found = known.get(channels);
  if (!found) {
    const count = Math.trunc((TOP_HZ - RANGE_HZ[0]) / GRID_HZ);
    const grid = Array.from({ length: count }, (_, i) => RANGE_HZ[0] + (i + 0.5) * GRID_HZ);
    found = VOWELS.map((vowel) => {
      const smooth = grid.map((hz): Harmonic => [hz, level(hz, vowelFormants()[vowel])]);
      return powersOf(smooth, channels);
    });
    known.set(channels, found);
  }
  return found;
}

function nearest(powers: readonly number[], channels: number): string {
  const used = powers.flatMap((power, i) => (power > 0 ? [i] : []));
  if (used.length < 2) return "";
  let [best, least] = ["", Infinity];
  knownPowers(channels).forEach((shape, vowel) => {
    const apart = used.map((i) => 10 * Math.log10(powers[i] / shape[i]));
    const mean = apart.reduce((sum, d) => sum + d, 0) / apart.length;
    const scatter = apart.reduce((sum, d) => sum + (d - mean) ** 2, 0);
    if (scatter < least) [best, least] = [VOWELS[vowel], scatter];
  });
  return best;
}

/** The page's numbers for `s`. */
export function figures(s: Setup): ImplantFigures {
  checkSetup(s);
  const n = s.channels;
  const centres = Array.from({ length: n }, (_, i) => at((i + 0.5) / n));
  const { notes, into, changes } = tune(s.note_hz, n);
  const sent = VOWELS.map((vowel) => powersOf(vowelPartials(vowel, s.voice_hz), n));
  const named = sent.map((powers) => nearest(powers, n));
  return {
    edges_hz: Array.from({ length: n + 1 }, (_, i) => at(i / n)),
    centres_hz: centres,
    wide_mm: (DEEP_MM - SHALLOW_MM) / n,
    ear_filters: earFilters(),
    notes_hz: notes,
    note_channels: into,
    pitches_kept: new Set(into).size,
    changes_kept: changes,
    off_semitones: Math.max(...notes.map((hz, i) => Math.abs(12 * Math.log2(centres[into[i]] / hz)))),
    vowel_shares: sent.map((powers) => {
      const whole = powers.reduce((sum, power) => sum + power, 0);
      return powers.map((power) => power / whole);
    }),
    named,
    right: named.filter((vowel, i) => vowel === VOWELS[i]).length,
  };
}

/** What survives for every number of channels, averaged over the tune's keys and the voices' pitches. */
export function curve(): CurvePoint[] {
  const sung = CHART_VOICES_HZ.flatMap((voice) =>
    VOWELS.map((vowel) => ({ vowel, partials: vowelPartials(vowel, voice) })),
  );
  return Array.from({ length: CHANNELS[1] - CHANNELS[0] + 1 }, (_, i) => {
    const channels = CHANNELS[0] + i;
    let kept = 0;
    for (let key = 0; key < 12; key += 1) kept += tune(CHART_NOTE_HZ * 2 ** (key / 12), channels).changes;
    const right = sung.filter((s) => nearest(powersOf(s.partials, channels), channels) === s.vowel).length;
    return { channels, changes_pct: (100 * kept) / (12 * CHANGES), vowels_pct: (100 * right) / sung.length };
  });
}
