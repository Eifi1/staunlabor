/**
 * The endless scale, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/shepard.py` — a key's partials an
 * octave apart under the fixed raised-cosine envelope, their sum, the
 * spectrum's centre and how far it strays, the ear's shorter way round —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader presses a key or lets the tone glide, and the bars,
 * the circle and the sound follow every frame. Closed forms, no time loop;
 * there is no route, and a change to the model is made in Python first.
 */

export const A4_HZ = 440.0;
export const SEMITONES = 12;
export const HALF_ROUND = Math.floor(SEMITONES / 2);
export const C0_HZ = A4_HZ * 2 ** (-57 / 12);
export const PEAK_HZ = C0_HZ * 2 ** 5;
export const OCTAVES = 6;
export const FEWEST_OCTAVES = 2;
export const MOST_OCTAVES = 10;
export const LOWEST_PEAK_HZ = 250.0;
export const HIGHEST_PEAK_HZ = 1000.0;

/** The engine's `Envelope`. */
export interface Envelope {
  peak_hz: number;
  octaves: number;
}

/** The engine's `Partial`: a frequency and its intensity as a share of the peak's. */
export interface Partial {
  hz: number;
  weight: number;
}

/** CPython's `%` on floats, to the bit: `fmod`, moved to the divisor's sign. */
function floatMod(a: number, b: number): number {
  const r = a % b;
  if (r === 0) return b < 0 ? -0 : 0;
  return r < 0 !== b < 0 ? r + b : r;
}

/** Python's `sum` over floats, to the bit: since 3.12 it carries Neumaier's
 *  compensation, and a plain running sum lands a bit off where the centre's
 *  cents cancel to nearly nothing. */
function pySum(values: readonly number[]): number {
  let total = 0.0;
  let c = 0.0;
  for (const x of values) {
    const t = total + x;
    c += Math.abs(total) >= Math.abs(x) ? total - t + x : x - t + total;
    total = t;
  }
  return c !== 0 && Number.isFinite(c) ? total + c : total;
}

/** Python's `%` on integers. */
const intMod = (a: number, b: number) => ((a % b) + b) % b;

function stepOk(step: number): void {
  if (!Number.isFinite(step)) throw new Error("a step is a number of semitones");
}

export function bottomHz(envelope: Envelope): number {
  return envelope.peak_hz * 2 ** (-envelope.octaves / 2);
}

export function topHz(envelope: Envelope): number {
  return envelope.peak_hz * 2 ** (envelope.octaves / 2);
}

function bell(octaves: number, x: number): number {
  if (!(x >= 0 && x <= octaves)) return 0.0;
  return 0.5 * (1 - Math.cos((2 * Math.PI * x) / octaves));
}

export function weight(envelope: Envelope, hz: number): number {
  if (!(hz > 0)) throw new Error("a partial has a frequency above nothing");
  return bell(envelope.octaves, Math.log2(hz / bottomHz(envelope)));
}

export function phase(envelope: Envelope, step: number): number {
  stepOk(step);
  const bottom = Math.log2(envelope.peak_hz / C0_HZ) - envelope.octaves / 2;
  return floatMod(step / SEMITONES - bottom, 1);
}

export function partials(envelope: Envelope, step: number): Partial[] {
  const at = phase(envelope, step);
  const bottom = bottomHz(envelope);
  return Array.from({ length: envelope.octaves }, (_, k) => ({
    hz: bottom * 2 ** (at + k),
    weight: bell(envelope.octaves, at + k),
  }));
}

export function loudness(envelope: Envelope, step: number): number {
  return pySum(partials(envelope, step).map((p) => p.weight));
}

export function centreHz(envelope: Envelope, step: number): number {
  const tone = partials(envelope, step);
  const total = pySum(tone.map((p) => p.weight));
  return 2 ** (pySum(tone.map((p) => p.weight * Math.log2(p.hz))) / total);
}

export function wobbleCents(envelope: Envelope): number {
  const w = envelope.octaves;
  const u = (w / Math.PI) * Math.acos((w / Math.PI) * Math.sin(Math.PI / w));
  return 1200 * Math.abs(u / 2 - Math.sin((Math.PI * u) / w) / (2 * Math.sin(Math.PI / w)));
}

export function note(step: number): number {
  stepOk(step);
  return intMod(Math.floor(step + 0.5), SEMITONES);
}

/** Which way the ear takes a step, the shorter way round the circle of notes. */
export type Direction = "up" | "down" | "same" | "either";

export function direction(fromStep: number, toStep: number): Direction {
  if (!Number.isInteger(fromStep) || !Number.isInteger(toStep)) {
    throw new Error("the ear compares two keys, whole steps");
  }
  const apart = intMod(toStep - fromStep, SEMITONES);
  if (apart === 0) return "same";
  if (apart === HALF_ROUND) return "either";
  return apart < HALF_ROUND ? "up" : "down";
}

export function nearestStep(step: number, key: number): number {
  if (!Number.isInteger(key) || key < 0 || key >= SEMITONES) {
    throw new Error(`a key is one of the ${SEMITONES} notes, 0 to ${SEMITONES - 1}`);
  }
  const here = Math.floor(step + 0.5);
  const apart = intMod(key - here, SEMITONES);
  return here + (apart <= HALF_ROUND ? apart : apart - SEMITONES);
}

/** The engine's `ShepardFigures`. */
export interface ShepardFigures {
  note: number;
  bottom_hz: number;
  top_hz: number;
  loudest_hz: number;
  centre_hz: number;
  centre_cents: number;
  loudness: number;
  wobble_cents: number;
}

export function figures(envelope: Envelope, step: number): ShepardFigures {
  const tone = partials(envelope, step);
  const centre = centreHz(envelope, step);
  // Python's `max` keeps the first of equals.
  const loudest = tone.reduce((best, p) => (p.weight > best.weight ? p : best), tone[0]);
  return {
    note: note(step),
    bottom_hz: bottomHz(envelope),
    top_hz: topHz(envelope),
    loudest_hz: loudest.hz,
    centre_hz: centre,
    centre_cents: 1200 * Math.log2(centre / envelope.peak_hz),
    loudness: loudness(envelope, step),
    wobble_cents: wobbleCents(envelope),
  };
}
