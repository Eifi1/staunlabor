/**
 * The tone nobody plays, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/missing_fundamental.py` — where the
 * partials lie, how well the wave fits itself after a delay, how much a long
 * delay counts, and the pitch the model takes from it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing and the sound follow the reader's finger on a partial.
 * A change to the model is made in Python first.
 */

export const PARTIALS = 12;
export const NOTE_HZ = [60, 400] as const;
export const SPEAKER_HZ = [0, 1000] as const;
export const SHIFT_PCT = [0, 100] as const;
export const LONGEST_S = 0.033;
export const PER_CYCLE = 24;
export const HALVINGS = 50;
export const MARGIN = 1e-6;
export const WAVERS = 0.9;
export const MULTIPLE = 0.05;
export const FEW = 3;

/** The engine's `Tone`: the note, Hz, the partials the reader lets sound, the loudspeaker's lowest frequency, Hz, and
 *  the shift of all partials, per cent of the note. */
export interface Tone {
  note_hz: number;
  partials: readonly number[];
  speaker_hz: number;
  shift_pct: number;
}

/** The engine's `Repeat`. */
export interface Repeat {
  delay_s: number;
  pitch_hz: number;
  match: number;
  score: number;
}

/** The engine's `ToneFigures`. */
export interface ToneFigures {
  sounding: number[];
  frequencies: number[];
  best: Repeat | null;
  rival: Repeat | null;
  there: boolean;
  wavers: boolean;
  few: boolean;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;
const isPartial = (n: number) => Number.isInteger(n) && n >= 1 && n <= PARTIALS;

/** The engine's `Tone.__post_init__`: the same bounds, the same refusals. */
function checkTone(tone: Tone): void {
  if (!within(tone.note_hz, NOTE_HZ)) throw new Error("the note is 60 to 400 Hz");
  if (!tone.partials.every(isPartial) || new Set(tone.partials).size < tone.partials.length) {
    throw new Error("the partials are whole numbers from 1 to 12, each once");
  }
  if (!within(tone.speaker_hz, SPEAKER_HZ)) throw new Error("the loudspeaker plays from 0 to 1000 Hz on");
  if (!within(tone.shift_pct, SHIFT_PCT)) throw new Error("the shift is 0 to 100 % of the note");
}

export function frequency(tone: Tone, n: number): number {
  return tone.note_hz * (n + tone.shift_pct / 100);
}

export function match(frequencies: readonly number[], delayS: number): number {
  return frequencies.reduce((sum, f) => sum + Math.cos(2 * Math.PI * f * delayS), 0) / frequencies.length;
}

export function weight(delayS: number): number {
  return Math.max(0, 1 - delayS / LONGEST_S);
}

const climb = (frequencies: readonly number[], delayS: number) =>
  -frequencies.reduce((sum, f) => sum + f * Math.sin(2 * Math.PI * f * delayS), 0);

export function repeats(frequencies: readonly number[]): Repeat[] {
  const start = (1 - MARGIN) / Math.min(...frequencies);
  const steps = Math.ceil((LONGEST_S - start) * PER_CYCLE * Math.max(...frequencies));
  const step = (LONGEST_S - start) / steps;
  const found: Repeat[] = [];
  let before = climb(frequencies, start);
  for (let i = 1; i <= steps; i++) {
    const after = climb(frequencies, start + i * step);
    if (before > 0 && after <= 0) {
      let low = start + (i - 1) * step;
      let high = start + i * step;
      for (let k = 0; k < HALVINGS; k++) {
        const middle = (low + high) / 2;
        if (climb(frequencies, middle) > 0) low = middle;
        else high = middle;
      }
      const delay = (low + high) / 2;
      const fit = match(frequencies, delay);
      found.push({ delay_s: delay, pitch_hz: 1 / delay, match: fit, score: weight(delay) * fit });
    }
    before = after;
  }
  return found.sort((a, b) => b.score - a.score);
}

/** Whether `repeat` comes after twice, three times … the best delay, and so says nothing new. */
function isMultiple(repeat: Repeat, best: Repeat): boolean {
  const times = repeat.delay_s / best.delay_s;
  return times >= 1 && Math.abs(times - Math.round(times)) <= MULTIPLE;
}

export function figures(tone: Tone): ToneFigures {
  checkTone(tone);
  const sounding = [...tone.partials].sort((a, b) => a - b).filter((n) => frequency(tone, n) >= tone.speaker_hz);
  const frequencies = sounding.map((n) => frequency(tone, n));
  if (sounding.length === 0) {
    return { sounding, frequencies, best: null, rival: null, there: false, wavers: false, few: false };
  }
  const found = repeats(frequencies);
  const best = found[0];
  const rival = found.find((repeat) => !isMultiple(repeat, best)) ?? null;
  return {
    sounding,
    frequencies,
    best,
    rival,
    there: Math.abs(best.pitch_hz / frequencies[0] - 1) < 1e-4,
    wavers: rival !== null && rival.score > WAVERS * best.score,
    few: sounding.length <= FEW,
  };
}
