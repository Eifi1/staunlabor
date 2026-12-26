/**
 * The voice played faster, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pitch_time.py` — the phrase of five
 * vowels made from the talking tubes' harmonics, the recording run faster,
 * cut into pieces laid over one another blindly or where they fit, and the
 * pitch measured in what is played — held to it by `simulate.test.ts`. The
 * tract and the harmonics' strengths are the talking tubes' (`vowels.ts`).
 *
 * Why here: the drawing and the sound are the samples themselves and follow
 * the reader's sliders at once. No route; a change is made in Python first.
 */

import { TEMPERATURE_C, formantsHz, harmonics, preset, speedOfSoundMS, type Vowel } from "./vowels";

export const METHODS = ["tape", "blind", "matched"] as const;
export type Method = (typeof METHODS)[number];
export const RATE_HZ = 16000;
export const PHRASE: readonly Vowel[] = ["a", "i", "o", "u", "e"];
export const SYLLABLES_S = 4.0;
export const EDGE_S = 0.03;
export const LOUDNESS = 0.12;
export const EVEN = 1e-9;
export const SOUGHT_HZ = [36.0, 800.0] as const;
export const STRIDE = 3;
export const NEARLY = 0.9;

export const SPEED = [0.5, 3.0] as const;
export const PITCH_HZ = [80.0, 250.0] as const;
export const PIECE_MS = [10.0, 80.0] as const;
export const TOLERANCE_MS = [0.0, 10.0] as const;

/** The engine's `Setup`: the way, the speed, the voice's pitch, a piece's length, how far it may be moved. */
export interface Setup {
  method: Method;
  speed: number;
  pitch_hz: number;
  piece_ms: number;
  tolerance_ms: number;
}

/** The engine's `Played`: what is played, and where in the recording each piece's middle was taken. */
export interface Played {
  samples: Float64Array;
  middles: number[];
}

/** The engine's `SpeedFigures`. */
export interface SpeedFigures {
  recording_s: number;
  played_s: number;
  syllables_s: number;
  heard_hz: number;
  skipped_s: number;
  skipped_periods: number;
  cuts_hz: number;
  enough_s: number;
  seam: number;
}

function check(setup: Setup): void {
  if (!METHODS.includes(setup.method)) throw new Error("the way is tape, blind or matched");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.speed, SPEED, "the speed is 0.5 to 3"],
    [setup.pitch_hz, PITCH_HZ, "the voice is 80 to 250 Hz"],
    [setup.piece_ms, PIECE_MS, "a piece is 10 to 80 ms long"],
    [setup.tolerance_ms, TOLERANCE_MS, "a piece is moved by 0 to 10 ms"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(what);
  }
}

const FORMANTS = new Map<Vowel, number[]>();

/** The harmonics' amplitudes of `vowel`, together `LOUDNESS` strong; its formants are sought once. */
function strengths(vowel: Vowel, pitchHz: number): number[] {
  const formants = FORMANTS.get(vowel) ?? formantsHz(preset("mri", vowel), speedOfSoundMS(TEMPERATURE_C), true);
  FORMANTS.set(vowel, formants);
  const levels = harmonics(pitchHz, formants);
  const size = Math.sqrt(levels.reduce((sum, v) => sum + v * v, 0) / 2);
  return levels.map((v) => (LOUDNESS * v) / size);
}

/** The phrase, the recording run `speed` times as fast; tones above half of `RATE_HZ` are left out. */
export function spoken(pitchHz: number, speed: number): Float64Array {
  const syllable = 1 / SYLLABLES_S;
  const most = Math.trunc(RATE_HZ / 2 / (pitchHz * speed));
  const kept = PHRASE.map((vowel) => strengths(vowel, pitchHz).slice(0, most));
  const out = new Float64Array(Math.round((PHRASE.length * syllable * RATE_HZ) / speed));
  for (let i = 0; i < out.length; i += 1) {
    const t = (i * speed) / RATE_HZ;
    const place = Math.min(PHRASE.length - 1, Math.trunc(t / syllable));
    const since = t - place * syllable;
    const edge = Math.min(1, since / EDGE_S, (syllable - since) / EDGE_S);
    const turn = 2 * Math.PI * pitchHz * t;
    let value = 0;
    for (let n = 0; n < kept[place].length; n += 1) value += kept[place][n] * Math.sin((n + 1) * turn);
    out[i] = Math.sin((Math.PI / 2) * Math.max(0, edge)) ** 2 * value;
  }
  return out;
}

/** The middle within `reach` of `wanted` whose rise looks most like what follows the middle `before`. */
function best(voice: Float64Array, before: number, wanted: number, hop: number, reach: number): number {
  const at = (i: number) => (i >= 0 && i < voice.length ? voice[i] : 0);
  const follows = Float64Array.from({ length: hop }, (_, j) => at(before + j));
  let least = Infinity;
  let chosen = wanted;
  for (let step = 0; step <= 2 * reach; step += 1) {
    const middle = wanted + Math.floor((step + 1) / 2) * (step % 2 ? -1 : 1);
    let off = 0;
    for (let j = 0; j < hop; j += 1) off += (follows[j] - at(middle - hop + j)) ** 2;
    if (off < least - EVEN * hop) {
      least = off;
      chosen = middle;
    }
  }
  return chosen;
}

const hopOf = (setup: Setup) => Math.round((setup.piece_ms / 2000) * RATE_HZ);

/** Hann's window, `j` samples from the piece's middle. */
export const weight = (j: number, hop: number) => Math.cos((Math.PI * j) / (2 * hop)) ** 2;

/** What is played at this setting. */
export function played(setup: Setup): Played {
  check(setup);
  if (setup.method === "tape") return { samples: spoken(setup.pitch_hz, setup.speed), middles: [] };
  const voice = spoken(setup.pitch_hz, 1);
  const hop = hopOf(setup);
  const reach = setup.method === "matched" ? Math.round((setup.tolerance_ms / 1000) * RATE_HZ) : 0;
  const samples = new Float64Array(Math.round(voice.length / setup.speed));
  const middles: number[] = [];
  for (let k = 0; k <= Math.ceil(samples.length / hop); k += 1) {
    const wanted = Math.round(k * hop * setup.speed);
    const middle = k > 0 && reach > 0 ? best(voice, middles[k - 1], wanted, hop, reach) : wanted;
    middles.push(middle);
    for (let j = -hop; j < hop; j += 1) {
      const to = k * hop + j;
      const source = middle + j;
      if (to >= 0 && to < samples.length && source >= 0 && source < voice.length) {
        samples[to] += weight(j, hop) * voice[source];
      }
    }
  }
  return { samples, middles };
}

/** How alike `samples` are to themselves `lag` later (1: the same), on every `STRIDE`-th sample. */
function likeness(samples: Float64Array, lag: number): number {
  let both = 0;
  let own = 0;
  let other = 0;
  for (let i = 0; i < samples.length - lag; i += STRIDE) {
    const a = samples[i];
    const b = samples[i + lag];
    both += a * b;
    own += a * a;
    other += b * b;
  }
  return both / Math.sqrt(own * other);
}

/** How often a second `samples` repeat themselves: their pitch, as long as it is one. */
function heard(samples: Float64Array): number {
  const first = Math.trunc(RATE_HZ / SOUGHT_HZ[1]);
  const last = Math.trunc(RATE_HZ / SOUGHT_HZ[0]);
  const alike = Array.from({ length: last - first + 1 }, (_, i) => likeness(samples, first + i));
  const floor = NEARLY * Math.max(...alike.slice(1, -1));
  const k = alike.findIndex(
    (v, i) => i > 0 && i < alike.length - 1 && v >= floor && alike[i - 1] <= v && v >= alike[i + 1],
  );
  const [before, top, after] = alike.slice(k - 1, k + 2);
  const bend = before - 2 * top + after;
  return RATE_HZ / (first + k + (bend === 0 ? 0 : (0.5 * (before - after)) / bend));
}

/** What is left of a tone in the middle of a seam that passes over so many of its periods: `|cos(πn)|`. */
export const seamLeft = (skippedPeriods: number) => Math.abs(Math.cos(Math.PI * skippedPeriods));

/** The lowest tone's rest in the middle of a seam, over all seams of this setting. */
function seams(setup: Setup, middles: number[]): number {
  if (middles.length === 0) return 1;
  const hop = hopOf(setup);
  let sum = 0;
  for (let k = 1; k < middles.length; k += 1) {
    sum += seamLeft(((middles[k] - middles[k - 1] - hop) * setup.pitch_hz) / RATE_HZ);
  }
  return sum / (middles.length - 1);
}

/** The page's numbers for this setting; `result` is what `played` gives for it, if it is there already. */
export function figures(setup: Setup, result: Played = played(setup)): SpeedFigures {
  const hopS = setup.piece_ms / 2000;
  const recording = PHRASE.length / SYLLABLES_S;
  return {
    recording_s: recording,
    played_s: recording / setup.speed,
    syllables_s: SYLLABLES_S * setup.speed,
    heard_hz: heard(result.samples),
    skipped_s: (setup.speed - 1) * hopS,
    skipped_periods: (setup.speed - 1) * hopS * setup.pitch_hz,
    cuts_hz: 1 / hopS,
    enough_s: 1 / (2 * setup.pitch_hz),
    seam: seams(setup, result.middles),
  };
}
