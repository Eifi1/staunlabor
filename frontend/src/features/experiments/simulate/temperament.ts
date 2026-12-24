/**
 * Twelve fifths that do not meet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/musical_tuning.py` — the twelve notes
 * of a tuning, what twelve fifths miss seven octaves by, every key's fifth and
 * third against the pure ones, a triad's pitches, its beats and the partials
 * played — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pulls at the fifths and the circle, the bars and the
 * sound follow at once. A change to the model is made in Python first.
 */

export const OCTAVE_CT = 1200;
export const NOTES = 12;
export const OCTAVES = 7;
export const FIFTH_CT = 1200 * Math.log2(3 / 2);
export const THIRD_CT = 1200 * Math.log2(5 / 4);
export const COMMA_CT = NOTES * FIFTH_CT - OCTAVES * OCTAVE_CT;
export const SYNTONIC_CT = 4 * FIFTH_CT - 2 * OCTAVE_CT - THIRD_CT;
export const EQUAL_CT = COMMA_CT / NOTES;
export const MEANTONE_CT = SYNTONIC_CT / 4;
export const KINDS = ["chain", "werckmeister"] as const;
export const NARROWED_MOST = 7;
export const WERCKMEISTER: readonly number[] = [3, 4, 5, 8];
export const C_AT = 3;
export const A_AT = 6;
export const A4_HZ = 440;
export const PARTIALS = [5, 4, 3] as const;

/** The engine's `Tuning`: how it is tuned, a chain's narrowing, the triad's root and the fifths laid. */
export interface Tuning {
  kind: (typeof KINDS)[number];
  narrowed_ct: number;
  key: number;
  laid: number;
}

/** The engine's `TuningFigures`. */
export interface TuningFigures {
  places_ct: number[];
  climbed_ct: number;
  miss_ct: number;
  fifths_ct: number[];
  thirds_ct: number[];
  root_hz: number;
  third_hz: number;
  fifth_hz: number;
  fifth_beats: number;
  third_beats: number;
}

const ALL = Array.from({ length: NOTES }, (_, i) => i);
const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
/** Python's `%` on a positive divisor: never negative. */
const within = (ct: number) => ((ct % OCTAVE_CT) + OCTAVE_CT) % OCTAVE_CT;
const wholeUpTo = (value: number, most: number) => Number.isInteger(value) && value >= 0 && value <= most;

/** The engine's `Tuning.__post_init__`: the same bounds, the same refusals. */
function checkTuning(t: Tuning): void {
  if (!KINDS.includes(t.kind)) throw new Error("the tuning is a chain of equal fifths or Werckmeister's");
  if (!(Number.isFinite(t.narrowed_ct) && t.narrowed_ct >= 0 && t.narrowed_ct <= NARROWED_MOST)) {
    throw new Error(`a fifth is narrowed by 0 to ${NARROWED_MOST} cents`);
  }
  if (!wholeUpTo(t.key, NOTES - 1)) throw new Error("the key is a whole number from 0 to 11");
  if (!wholeUpTo(t.laid, NOTES)) throw new Error("the fifths laid are a whole number from 0 to 12");
}

export function laidFifths(t: Tuning): number[] {
  if (t.kind === "chain") return ALL.map(() => FIFTH_CT - t.narrowed_ct);
  return ALL.map((i) => FIFTH_CT - (WERCKMEISTER.includes(i) ? COMMA_CT / 4 : 0));
}

function places(t: Tuning): number[] {
  const fifths = laidFifths(t);
  return ALL.map((i) => within(i >= C_AT ? total(fifths.slice(C_AT, i)) : -total(fifths.slice(i, C_AT))));
}

const intervalCt = (notes: readonly number[], root: number, fifthsOn: number) =>
  within(notes[(root + fifthsOn) % NOTES] - notes[root]);

export function figures(t: Tuning): TuningFigures {
  checkTuning(t);
  const laid = laidFifths(t);
  const notes = places(t);
  const root = A4_HZ * 2 ** ((notes[t.key] - notes[A_AT]) / OCTAVE_CT);
  const third = root * 2 ** (intervalCt(notes, t.key, 4) / OCTAVE_CT);
  const fifth = root * 2 ** (intervalCt(notes, t.key, 1) / OCTAVE_CT);
  return {
    places_ct: notes,
    climbed_ct: total(laid.slice(0, t.laid)),
    miss_ct: total(laid) - OCTAVES * OCTAVE_CT,
    fifths_ct: ALL.map((i) => intervalCt(notes, i, 1) - FIFTH_CT),
    thirds_ct: ALL.map((i) => intervalCt(notes, i, 4) - THIRD_CT),
    root_hz: root,
    third_hz: third,
    fifth_hz: fifth,
    fifth_beats: Math.abs(2 * fifth - 3 * root),
    third_beats: Math.abs(4 * third - 5 * root),
  };
}

export function voicesHz(root: number, third: number, fifth: number): number[] {
  return [root, third, fifth].flatMap((hz, i) => Array.from({ length: PARTIALS[i] }, (_, n) => (n + 1) * hz));
}
