/**
 * The beats of the page of the missing piece: which notes of the tune are heard, and how long a round of them lasts. Every note
 * takes one beat, since the model knows no rhythm, and one beat of silence stands between two rounds.
 *
 * Apart from the drawing and the sound, which both keep to it.
 */

import { TUNES, type Setup } from "./simulate/missingpiece";

export const BEAT_MS = 400;

/** The first and the last place heard, counted from 0, the hole among them, and the round's length, ms. */
export function heardPart({ tune, cut, before, after }: Setup): { from: number; to: number; length: number } {
  const from = Math.max(0, cut - 1 - before);
  const to = Math.min(TUNES[tune].length - 1, cut - 1 + after);
  return { from, to, length: (to - from + 2) * BEAT_MS };
}
