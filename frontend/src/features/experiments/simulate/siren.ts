/**
 * The siren, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/siren.py` — a ring's tone, holes
 * times turns, the puffs' lines as hole and nozzle shape them, Seebeck's ring
 * of alternate gaps, the open share at the nozzle, a tone's nearest note, the
 * chord — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the disc faster or slower, moves the nozzle or
 * widens a hole, and the tone, the lines and the sound follow at once. Closed
 * forms, no time loop: the disc in the drawing turns with the frame clock, and
 * a change to the model is made in Python first. Not ported: the engine's
 * bounds on a ring's holes and its Seebeck ring's count, which only the
 * engine's `Ring` and the defaults use; the page takes its disc from them.
 */

export const A4_HZ = 440.0;
export const SEMITONES = 12;
export const A4_NUMBER = 69;
export const CHORD = [24, 30, 36, 48] as const;
export const SEEBECK_SHIFT = 0.1;
export const HOLE = 0.2;
export const NOZZLE = 0.1;
export const TURNS_PER_S = 11.0;
export const NARROWEST_HOLE = 0.05;
export const WIDEST_HOLE = 0.5;
export const WIDEST_NOZZLE = 0.5;
export const MOST_SHIFT = 0.25;
export const FASTEST_TURNS_PER_S = 40.0;
export const HARMONICS = 12;

/** The engine's `Ring`: its holes, and every second gap shorter by `shift` of the spacing. */
export interface Ring {
  holes: number;
  shift: number;
}

/** The engine's `Disc`: its rings, the hole's and the nozzle's widths as shares of the spacing. */
export interface Disc {
  rings: Ring[];
  hole: number;
  nozzle: number;
}

/** The engine's `Line`. */
export interface Line {
  hz: number;
  order: number;
  amplitude: number;
}

/** The engine's `Note`: 0 for C to 11 for B, its octave, the cents above it. */
export interface Note {
  key: number;
  octave: number;
  cents: number;
}

/** CPython's `%` on floats, to the bit: `fmod`, moved to the divisor's sign. */
function floatMod(a: number, b: number): number {
  const r = a % b;
  if (r === 0) return b < 0 ? -0 : 0;
  return r < 0 !== b < 0 ? r + b : r;
}

/** Python's `%` on integers. */
const intMod = (a: number, b: number) => ((a % b) + b) % b;

function turnsOk(turnsPerS: number): void {
  if (!(turnsPerS >= 0 && turnsPerS <= FASTEST_TURNS_PER_S)) {
    throw new Error(`the disc turns 0 to ${FASTEST_TURNS_PER_S} times a second`);
  }
}

export function toneHz(holes: number, turnsPerS: number): number {
  if (!Number.isInteger(holes) || holes < 1) throw new Error("a ring has a whole number of holes, at least one");
  if (!(Number.isFinite(turnsPerS) && turnsPerS >= 0)) {
    throw new Error("a disc turns forward, a finite number of times a second");
  }
  return holes * turnsPerS;
}

export function repeatHz(ring: Ring, turnsPerS: number): number {
  turnsOk(turnsPerS);
  const f = toneHz(ring.holes, turnsPerS);
  return ring.shift > 0 ? f / 2 : f;
}

const sinc = (x: number) => (x === 0 ? 1.0 : Math.sin(x) / x);

export function puff(disc: Disc, nu: number): number {
  return Math.max(disc.hole, disc.nozzle) * sinc(Math.PI * nu * disc.hole) * sinc(Math.PI * nu * disc.nozzle);
}

function ringOf(disc: Disc, holes: number): Ring {
  const ring = disc.rings.find((r) => r.holes === holes);
  if (!ring) throw new Error(`the disc has no ring of ${holes} holes`);
  return ring;
}

export function lines(disc: Disc, holes: number, turnsPerS: number, count: number = HARMONICS): Line[] {
  const ring = ringOf(disc, holes);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("a ring's lines are counted in whole harmonics, at least one");
  }
  const rate = repeatHz(ring, turnsPerS);
  if (ring.shift === 0) {
    return Array.from({ length: count }, (_, j) => {
      const k = j + 1;
      return { hz: k * rate, order: k, amplitude: 2 * Math.abs(puff(disc, k)) };
    });
  }
  return Array.from({ length: 2 * count }, (_, j) => {
    const m = j + 1;
    return {
      hz: m * rate,
      order: m,
      amplitude: 2 * Math.abs(puff(disc, m / 2)) * Math.abs(Math.cos((Math.PI * m * (1 - ring.shift)) / 2)),
    };
  });
}

const centres = (ring: Ring): number[] => (ring.shift === 0 ? [0.0] : [0.0, 1 - ring.shift]);

export function openShare(disc: Disc, holes: number, x: number): number {
  const ring = ringOf(disc, holes);
  if (!Number.isFinite(x)) throw new Error("the disc stands somewhere");
  const period = ring.shift === 0 ? 1.0 : 2.0;
  const a = disc.hole;
  const b = disc.nozzle;
  const at = floatMod(x, period);
  let share = 0.0;
  for (const c of centres(ring)) {
    const d = Math.min(Math.abs(at - c), Math.abs(at - c - period), Math.abs(at - c + period));
    if (b === 0) {
      share += d <= a / 2 ? 1.0 : 0.0;
    } else {
      const overlap = Math.max(0.0, Math.min(d + b / 2, a / 2) - Math.max(d - b / 2, -a / 2));
      share += overlap / Math.min(a, b);
    }
  }
  return share;
}

export function note(hz: number): Note {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const number = A4_NUMBER + SEMITONES * Math.log2(hz / A4_HZ);
  const nearest = Math.floor(number + 0.5);
  return {
    key: intMod(nearest, SEMITONES),
    octave: Math.floor(nearest / SEMITONES) - 1,
    cents: 100 * (number - nearest),
  };
}

export function cents(lowHz: number, highHz: number): number {
  if (!(lowHz > 0 && highHz > 0)) throw new Error("an interval is between two tones above nothing");
  return 1200 * Math.log2(highHz / lowHz);
}

/** The engine's `SirenFigures`. */
export interface SirenFigures {
  holes: number;
  tone_hz: number;
  repeat_hz: number;
  rpm: number;
  note: Note;
  lower_share: number | null;
}

export function figures(disc: Disc, holes: number, turnsPerS: number): SirenFigures {
  const ring = ringOf(disc, holes);
  if (!(turnsPerS > 0)) throw new Error("a tone needs the disc turning");
  const f = toneHz(holes, turnsPerS);
  let lower: number | null = null;
  if (ring.shift > 0) {
    const [first, second] = lines(disc, holes, turnsPerS, 1);
    lower = first.amplitude / second.amplitude;
  }
  return {
    holes,
    tone_hz: f,
    repeat_hz: repeatHz(ring, turnsPerS),
    rpm: 60 * turnsPerS,
    note: note(f),
    lower_share: lower,
  };
}

/** The engine's `ChordFigures`. */
export interface ChordFigures {
  holes: number[];
  tones_hz: number[];
  ratios: number[];
  cents: number[];
}

export function chord(disc: Disc, turnsPerS: number): ChordFigures {
  turnsOk(turnsPerS);
  if (!(turnsPerS > 0)) throw new Error("a chord needs the disc turning");
  const even = disc.rings
    .filter((r) => r.shift === 0)
    .map((r) => r.holes)
    .sort((a, b) => a - b);
  if (even.length === 0) throw new Error("the disc has no ring of evenly spaced holes");
  const tones = even.map((n) => toneHz(n, turnsPerS));
  return {
    holes: even,
    tones_hz: tones,
    ratios: tones.map((f) => f / tones[0]),
    cents: tones.map((f) => cents(tones[0], f)),
  };
}
