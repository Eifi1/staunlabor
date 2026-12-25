/**
 * The rounds the page of the tone behind the noise plays and draws: the tone, three gaps in it, and the tone again. Half a
 * tone stands at either end, so that the last round runs into the first without a seam.
 *
 * Apart from the drawings and the sound, which both keep to it.
 */

/** How long the tone sounds between two gaps, ms: no longer than in the experiments the clear gaps come from (`CLEAR_MS`),
 *  which gave the tone the same length as the noise. */
const TONE_MS = 250;
const GAPS = 3;

/** The start of every gap and the length of the whole, ms. */
export function rounds(gapMs: number): { gaps: number[]; length: number } {
  const each = TONE_MS + gapMs;
  return { gaps: Array.from({ length: GAPS }, (_, i) => TONE_MS / 2 + i * each), length: GAPS * each };
}
