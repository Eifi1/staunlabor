/**
 * The browser's port of one voice against the orchestra (`domain/experiments/singers_formant.py`, the page
 * `singersformant`), held to it by `simulate.test.ts`: a sung vowel's partials, the orchestra's average spectrum, and which
 * partials reach it.
 *
 * Why here: the drawings follow the sliders at once. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

import { transfer } from "./vowels";

/** The orchestra's average spectrum: where it is strongest, Hz, and how it falls above, dB an octave. */
const PEAK_HZ = 450;
const FALL_DB = 9;
/** The voice's source and what the lips add, dB an octave. */
const SOURCE_DB = -12;
const LIPS_DB = 6;
/** The two lowest resonances, which make the vowel, Hz. */
const VOWEL_HZ: readonly [number, number] = [500, 1000];
/** The upper three as in speech and as a bass sang them: the middle one and how far the outer two lie apart, Hz. */
export const SPEAKING_HZ: readonly [number, number] = [3500, 2000];
export const SINGING_HZ: readonly [number, number] = [2800, 600];
/** A straight tube's lowest resonance, Hz, and the last of those above the fifth that is multiplied out. */
const TUBE_HZ = 500;
const LAST = 100;
/** From here on a partial counts as high, Hz, and up to here partials are reckoned. */
const HIGH_HZ = 2000;
export const TOP_HZ = 5000;
/** From how much above speech's Sundberg would speak of a singer's formant, dB. */
export const CLEAR_DB = 6;

export const VOICE_DB: readonly [number, number] = [70, 100];
export const ORCHESTRA_DB: readonly [number, number] = [70, 100];
export const PITCH_HZ: readonly [number, number] = [80, 400];
export const CENTRE_HZ: readonly [number, number] = [2200, 3800];
export const SPAN_HZ: readonly [number, number] = [500, 2000];

/** The engine's `Setup`: the voice's and the orchestra's level, the note, and where the upper three resonances stand. */
export interface Setup {
  voice_db: number;
  orchestra_db: number;
  pitch_hz: number;
  centre_hz: number;
  span_hz: number;
}

/** The engine's `Partial`. */
export interface VoicePartial {
  hz: number;
  level_db: number;
  over_db: number;
}

/** The engine's `SingerFigures`. */
export interface SingerFigures {
  low_hz: number;
  low_db: number;
  high_hz: number;
  high_db: number;
  heard_low: number;
  heard_high: number;
  needed_db: number;
  high_share: number;
  third_db: number;
  excess_db: number;
  ringing: boolean;
}

function within(what: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(value >= low && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
}

function check(s: Setup): void {
  within("the voice's level in dB", s.voice_db, VOICE_DB);
  within("the orchestra's level in dB", s.orchestra_db, ORCHESTRA_DB);
  within("the note in Hz", s.pitch_hz, PITCH_HZ);
  within("the fourth resonance in Hz", s.centre_hz, CENTRE_HZ);
  within("the span of the upper resonances in Hz", s.span_hz, SPAN_HZ);
}

/** The five lowest resonances, Hz. */
export function resonancesHz(centreHz: number, spanHz: number): number[] {
  return [...VOWEL_HZ, centreHz - spanHz / 2, centreHz, centreHz + spanHz / 2];
}

/** What the tube's resonances above the fifth add at `hz`, as a factor. */
function aboveFifth(hz: number): number {
  const x = hz / TUBE_HZ;
  let out = Math.exp((x * x) / (4 * LAST));
  for (let n = 6; n <= LAST; n += 1) out /= 1 - (x / (2 * n - 1)) ** 2;
  return out;
}

/** How strong a partial at `hz` leaves the lips, dB against an arbitrary level: source, tract and lips. */
export function envelopeDb(hz: number, resonances: readonly number[]): number {
  const tract = 20 * Math.log10(transfer(hz, resonances) * aboveFifth(hz));
  return tract + (SOURCE_DB + LIPS_DB) * Math.log2(hz / TUBE_HZ);
}

/** The orchestra's average spectrum at `hz`, dB. */
export function orchestraLineDb(orchestraDb: number, hz: number): number {
  return orchestraDb - FALL_DB * Math.max(0, Math.log2(hz / PEAK_HZ));
}

const notesHz = (s: Setup) => Array.from({ length: Math.floor(TOP_HZ / s.pitch_hz) }, (_, i) => (i + 1) * s.pitch_hz);

/** What turns `envelopeDb` into levels: with it the partials' powers add up to the voice's level, dB. */
export function offsetDb(s: Setup): number {
  const resonances = resonancesHz(s.centre_hz, s.span_hz);
  const sum = notesHz(s).reduce((all, hz) => all + 10 ** (envelopeDb(hz, resonances) / 10), 0);
  return s.voice_db - 10 * Math.log10(sum);
}

/** The note's partials up to `TOP_HZ`. */
export function partials(s: Setup): VoicePartial[] {
  check(s);
  const resonances = resonancesHz(s.centre_hz, s.span_hz);
  const offset = offsetDb(s);
  return notesHz(s).map((hz) => {
    const level = envelopeDb(hz, resonances) + offset;
    return { hz, level_db: level, over_db: level - orchestraLineDb(s.orchestra_db, hz) };
  });
}

function thirdDb(centreHz: number, spanHz: number): number {
  const resonances = resonancesHz(centreHz, spanHz);
  return envelopeDb(resonances[2], resonances) - envelopeDb(resonances[0], resonances);
}

const best = (of: VoicePartial[]) => of.reduce((a, b) => (b.over_db > a.over_db ? b : a));
const heard = (of: VoicePartial[]) => of.filter((p) => p.over_db >= 0).length;

/** The page's numbers for `s`. */
export function figures(s: Setup): SingerFigures {
  const every = partials(s);
  const low = every.filter((p) => p.hz < HIGH_HZ);
  const high = every.filter((p) => p.hz >= HIGH_HZ);
  const [bestLow, bestHigh] = [best(low), best(high)];
  const third = thirdDb(s.centre_hz, s.span_hz);
  const excess = third - thirdDb(...SPEAKING_HZ);
  return {
    low_hz: bestLow.hz,
    low_db: bestLow.over_db,
    high_hz: bestHigh.hz,
    high_db: bestHigh.over_db,
    heard_low: heard(low),
    heard_high: heard(high),
    needed_db: s.voice_db - Math.max(bestLow.over_db, bestHigh.over_db),
    high_share: high.reduce((all, p) => all + 10 ** ((p.level_db - s.voice_db) / 10), 0),
    third_db: third,
    excess_db: excess,
    ringing: excess >= CLEAR_DB,
  };
}
