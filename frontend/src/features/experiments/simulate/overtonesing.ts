/**
 * Two notes from one mouth, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/overtone_singing.py` —
 * which partial of a held low note two resonances of the mouth lift out, and by how much — held to it by `simulate.test.ts`.
 *
 * Why here: the picture, the sentences and the sound follow the sliders at once. A change to the model is made in Python first.
 */

import { transfer } from "./vowels";

/** The five resonances in ordinary singing, Hz. */
const SPOKEN_HZ = [529, 1544, 2438, 3094, 4236];
/** By how much the melody's partial has to stand above its louder neighbour, dB. */
const CLEAR_DB = 15;
/** From here on a partial can be the melody, and up to here partials are reckoned, Hz. */
const MELODY_HZ = 700;
export const TOP_HZ = 3500;
export const PITCH_HZ: [number, number] = [100, 200];
export const TARGET_HZ: [number, number] = [800, 2600];
export const TIGHT: [number, number] = [0, 100];

/** Two notes; no partial far enough out; or the resonances apart, a vowel. */
type Kind = "two" | "miss" | "vowel";

/** The engine's `Song`: the drone, Hz, where the second and third resonance meet, Hz, and how far they have come, per cent. */
export interface Song {
  pitch_hz: number;
  target_hz: number;
  tight: number;
}

/** The engine's `SongFigures`. */
export interface SongFigures {
  kind: Kind;
  partial: number;
  melody_hz: number;
  lead_db: number;
  over_drone_db: number;
  gap_hz: number;
  key: number;
  off_cents: number;
}

function checkSong(song: Song): void {
  const bounds: [keyof Song, [number, number]][] = [
    ["pitch_hz", PITCH_HZ],
    ["target_hz", TARGET_HZ],
    ["tight", TIGHT],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = song[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The five resonances, the second and third on their way to the target. */
export function resonancesHz(song: Song): number[] {
  const [first, second, third, fourth, fifth] = SPOKEN_HZ;
  const share = song.tight / 100;
  const on = (from: number) => share * song.target_hz + (1 - share) * from;
  return [first, on(second), on(third), fourth, fifth];
}

/** How strong a partial at `hz` leaves the lips, dB against the drone's first partial at the vocal folds. */
export function envelopeDb(song: Song, hz: number): number {
  return 20 * Math.log10((transfer(hz, resonancesHz(song)) * song.pitch_hz) / hz);
}

/** The strength of every partial up to `TOP_HZ`, dB, the drone's first partial first. */
export function partialsDb(song: Song): number[] {
  checkSong(song);
  return Array.from({ length: Math.floor(TOP_HZ / song.pitch_hz) }, (_, i) =>
    envelopeDb(song, (i + 1) * song.pitch_hz),
  );
}

function kindOf(song: Song, gap: number, lead: number): Kind {
  if (gap >= song.pitch_hz) return "vowel";
  return lead >= CLEAR_DB ? "two" : "miss";
}

/** Which partial stands out, by how much, and which note it is. */
export function figures(song: Song): SongFigures {
  const levels = partialsDb(song);
  // The last one has no upper neighbour to stand out from.
  let n = 0;
  for (let m = 2; m < levels.length; m += 1)
    if (m * song.pitch_hz >= MELODY_HZ && (n === 0 || levels[m - 1] > levels[n - 1])) n = m;
  const lead = levels[n - 1] - Math.max(levels[n - 2], levels[n]);
  const [, second, third] = resonancesHz(song);
  const gap = third - second;
  const semitones = 12 * Math.log2(n);
  const key = Math.round(semitones);
  return {
    kind: kindOf(song, gap, lead),
    partial: n,
    melody_hz: n * song.pitch_hz,
    lead_db: lead,
    over_drone_db: levels[n - 1] - levels[0],
    gap_hz: gap,
    key,
    off_cents: 100 * (semitones - key),
  };
}
