/**
 * When each note of the tune and each vowel sounds, s into the round: one clock for the drawings and the sound of the implant's
 * page, and what goes in and comes out during each. Apart from both, so that neither has to read the other for it.
 */

import { TUNE, vowelPartials, type Harmonic, type ImplantFigures } from "./simulate/implant";
import { VOWELS } from "./simulate/vowels";

/** What goes in: the whistled tune, or the five vowels one after the other. */
export type Sound = "tune" | "vowels";
export const SOUNDS: readonly Sound[] = ["tune", "vowels"];

/** One note or vowel, from and to, s. */
interface Segment {
  from: number;
  to: number;
}

const BEAT_S = 0.42;
const VOWEL_S = 0.8;
/** How many notes stand in a line of the tune; the last of each is twice as long. */
const LINE = 7;

function inARow(lengths: readonly number[]): Segment[] {
  let end = 0;
  return lengths.map((length) => {
    const from = end;
    end += length;
    return { from, to: end };
  });
}

/** The round of each sound; its length is where the last segment ends. */
export const ROUNDS: Record<Sound, readonly Segment[]> = {
  tune: inARow(TUNE.map((_, i) => ((i + 1) % LINE === 0 ? 2 : 1) * BEAT_S)),
  vowels: inARow(VOWELS.map(() => VOWEL_S)),
};

/** How long a round of `sound` lasts, s. */
export const lengthOf = (sound: Sound) => ROUNDS[sound][ROUNDS[sound].length - 1].to;

/** Which note or vowel sounds at `clock`, counted from 0. */
export function segmentAt(sound: Sound, clock: number): number {
  const at = ROUNDS[sound].findIndex(({ to }) => clock < to);
  return at < 0 ? 0 : at;
}

/** What goes in during segment `at`: one tone, or a vowel's harmonics. */
export function partialsOf(sound: Sound, shown: ImplantFigures, voiceHz: number, at: number): Harmonic[] {
  return sound === "tune" ? [[shown.notes_hz[at], 1]] : vowelPartials(VOWELS[at], voiceHz);
}

/** The share of the power each channel gets during segment `at`. */
export function sharesOf(sound: Sound, shown: ImplantFigures, at: number): number[] {
  if (sound === "vowels") return shown.vowel_shares[at];
  return shown.centres_hz.map((_, channel) => (channel === shown.note_channels[at] ? 1 : 0));
}
