/**
 * Noise one does not hear, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/frequency_modulation.py` (the tune, the three disturbances, both receivers and the
 * page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the disturbance up and hears it at once, and every piece of the sound is worked out as it is
 * needed. The page's start comes with the defaults. A change to the model is made in Python first.
 */

import { degrees } from "./python";

export const KINDS = ["crackle", "hiss", "station"] as const;
export const AUDIO_KHZ = 15.0;
export const SPREAD: readonly [number, number] = [1, 5];
export const STRENGTH: readonly [number, number] = [0.0, 1.5];
export const PIECE_S = 0.6;
export const PIECES = 4;
const NOTE_S = 0.3;
const TUNE_HZ: readonly number[] = [392.0, 494.0, 587.0, 523.0, 494.0, 440.0, 494.0, 392.0];
const OTHER_HZ: readonly number[] = [262.0, 262.0, 330.0, 294.0, 220.0, 220.0, 247.0, 262.0];
const PARTIALS: readonly number[] = [1.0, 0.5, 0.25];
const RISE_S = 0.02;
const FALL_S = 0.1;
const BURST_EVERY_S = 0.05;
const BURST_S = 0.0015;
const BESIDE_HZ = 1000.0;
const REACH = 8;

const STEP = 0x6d2b79f5;
const BURST_SEED = 100;
/** The read values a second. */
export const READ_HZ = 2000 * AUDIO_KHZ;

type Disturbance = (typeof KINDS)[number];

/** The engine's `Broadcast`. */
export interface Broadcast {
  kind: Disturbance;
  strength: number;
  spread: number;
}

/** The engine's `Read`. */
export interface Read {
  along: Float64Array;
  across: Float64Array;
  out: Float64Array;
  clear_db: number | null;
}

/** The engine's `RadioFigures`. */
export interface RadioFigures {
  height_db: number | null;
  beat_db: number | null;
  height_khz: number;
  beat_khz: number;
  gain_db: number;
  turn_deg: number | null;
  tune_turns: number;
}

/** The engine's `Broadcast.__post_init__`: the same bounds, the same refusals. */
function checked({ kind, strength, spread }: Broadcast): void {
  if (!KINDS.includes(kind)) throw new Error("the disturbance is a crackle, a hiss or another station");
  if (!(STRENGTH[0] <= strength && strength <= STRENGTH[1]))
    throw new Error("the disturbance is 0 to 1.5 times as strong as the station");
  if (!(SPREAD[0] <= spread && spread <= SPREAD[1] && Number.isInteger(spread)))
    throw new Error("the swing is 1 to 5 times the highest tone, a whole number");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) | 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const PARTIALS_SUM = PARTIALS.reduce((sum, a) => sum + a, 0);

/** What a tune is at second `t`, −1 to 1. */
function tune(notes: readonly number[], t: number): number {
  const k = Math.floor(t / NOTE_S);
  const into = t - k * NOTE_S;
  const loud = Math.max(0, Math.min(1, into / RISE_S, (NOTE_S - into) / FALL_S));
  const angle = 2 * Math.PI * notes[k % notes.length] * into;
  let sum = 0;
  for (let n = 0; n < PARTIALS.length; n += 1) sum += PARTIALS[n] * Math.sin((n + 1) * angle);
  return (loud * sum) / PARTIALS_SUM;
}

/** The width a wave needs that swings so far, by Carson's rule. */
const widthKhz = (swingKhz: number) => 2 * (swingKhz + AUDIO_KHZ);

/** The most a small hand at the tip turns the long one. */
const turnDeg = (strength: number) => (strength < 1 ? degrees(Math.asin(strength)) : null);

/** The noise's hand at sample `i`, second `t` of the piece, in a receiver `share` times as wide as the height's. */
function noise(b: Broadcast, piece: number, seed: number, share: number): (i: number, t: number) => [number, number] {
  const bursts = Array.from(
    { length: Math.round(PIECE_S / BURST_EVERY_S) },
    (_, k) => (k + draw(BURST_SEED + piece, k)) * BURST_EVERY_S,
  );
  const rms = b.strength * Math.sqrt(share);
  // The latest burst's start: the samples come in order.
  let begun = 0;
  return (i, t) => {
    let loud = rms;
    if (b.kind === "crackle") {
      while (begun < bursts.length && bursts[begun] <= t) begun += 1;
      loud = begun ? rms * Math.exp(-(t - bursts[begun - 1]) / BURST_S) : 0;
    }
    const size = loud * Math.sqrt(-Math.log(1 - draw(seed, 2 * i)));
    const angle = 2 * Math.PI * draw(seed, 2 * i + 1);
    return [size * Math.cos(angle), size * Math.sin(angle)];
  };
}

function clearDb(clean: Float64Array, out: Float64Array): number | null {
  let [music, off] = [0, 0];
  for (let i = 0; i < clean.length; i += 1) {
    music += clean[i] ** 2;
    off += (out[i] - clean[i]) ** 2;
  }
  return off > 0 ? 10 * Math.log10(music / off) : null;
}

/** The tune as it was sent, at the moments the receivers read. */
export function sent(piece: number): Float64Array {
  if (!(Number.isInteger(piece) && piece >= 0 && piece < PIECES)) throw new Error("the tune has four pieces");
  return Float64Array.from({ length: Math.round(PIECE_S * READ_HZ) }, (_, m) =>
    tune(TUNE_HZ, piece * PIECE_S + (m + 0.5) / READ_HZ),
  );
}

/** The piece sent in the wave's height, disturbed and read as the received hand's length. */
export function height(b: Broadcast, piece: number): Read {
  checked(b);
  const clean = sent(piece);
  const hiss = noise(b, piece, 2 * piece + 1, 1);
  const along = new Float64Array(clean.length);
  const across = new Float64Array(clean.length);
  const out = new Float64Array(clean.length);
  for (let m = 0; m < clean.length; m += 1) {
    const t = (m + 0.5) / READ_HZ;
    let [re, im] = [0, 0];
    if (b.kind === "station") {
      const size = b.strength * (1 + tune(OTHER_HZ, piece * PIECE_S + t));
      const angle = 2 * Math.PI * BESIDE_HZ * t;
      [re, im] = [size * Math.cos(angle), size * Math.sin(angle)];
    } else [re, im] = hiss(m, t);
    along[m] = 1 + clean[m] + re;
    across[m] = im;
    out[m] = b.strength ? Math.hypot(along[m], im) - 1 : clean[m];
  }
  return { along, across, out, clear_db: clearDb(clean, out) };
}

/** Every `each`-th value of the errors behind a low-pass of 15 kHz. */
function lowPass(errors: Float64Array, count: number, each: number): Float64Array {
  const reach = REACH * each;
  // An even `each` has the read moment between two values.
  const first = Math.ceil(0.5 * each - 0.5 - reach);
  const weights = Float64Array.from({ length: 2 * reach + 1 }, (_, j) => {
    const p = first + j - (0.5 * each - 0.5);
    if (Math.abs(p) >= reach) return 0;
    const sinc = p ? Math.sin((Math.PI * p) / each) / ((Math.PI * p) / each) : 1;
    return (sinc * (1 + Math.cos((Math.PI * p) / reach))) / 2;
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  return Float64Array.from({ length: count }, (_, m) => {
    const at = m * each + first;
    let value = 0;
    const last = Math.min(weights.length, errors.length - at);
    for (let j = Math.max(0, -at); j < last; j += 1) value += weights[j] * errors[at + j];
    return value / total;
  });
}

/** The piece sent in the wave's beat, disturbed and read as the received hand's turning. */
export function beat(b: Broadcast, piece: number): Read {
  checked(b);
  const clean = sent(piece);
  const each = b.spread + 1;
  const rate = READ_HZ * each;
  const perTurn = rate / (2 * Math.PI * 1000 * AUDIO_KHZ * b.spread);
  const hiss = noise(b, piece, 2 * piece + 2, each);
  const count = Math.round(PIECE_S * rate);
  const along = new Float64Array(count + 1);
  const across = new Float64Array(count + 1);
  const errors = new Float64Array(count);
  let [ahead, turned, before] = [0, 0, 0];
  for (let i = 0; i <= count; i += 1) {
    const t = i / rate;
    let [re, im] = [0, 0];
    if (b.kind === "station") {
      const angle = ahead + 2 * Math.PI * BESIDE_HZ * t;
      [re, im] = [b.strength * Math.cos(angle), b.strength * Math.sin(angle)];
    } else [re, im] = hiss(i, t);
    along[i] = 1 + re;
    across[i] = im;
    const off = Math.atan2(im, 1 + re);
    if (i) {
      // The receiver sees the whole turn since the last sample, and only to within half a circle.
      const seen = turned + off - before;
      errors[i - 1] = (seen - 2 * Math.PI * Math.floor(seen / (2 * Math.PI) + 0.5) - turned) * perTurn;
    }
    before = off;
    const middle = piece * PIECE_S + (i + 0.5) / rate;
    turned = tune(TUNE_HZ, middle) / perTurn;
    if (b.kind === "station") ahead += tune(OTHER_HZ, middle) / perTurn - turned;
  }
  const offBy = lowPass(errors, clean.length, each);
  // A row of errors of 1e-16 is rounding, not a disturbance.
  const out = b.strength ? clean.map((x, m) => x + offBy[m]) : clean;
  return { along, across, out, clear_db: clearDb(clean, out) };
}

/** Everything the page writes, from both receivers' readings. */
export function figures(b: Broadcast, inHeight: Read, inBeat: Read): RadioFigures {
  const swing = AUDIO_KHZ * b.spread;
  return {
    height_db: inHeight.clear_db,
    beat_db: inBeat.clear_db,
    height_khz: widthKhz(0),
    beat_khz: widthKhz(swing),
    gain_db: 10 * Math.log10(3 * b.spread ** 2),
    turn_deg: turnDeg(b.strength),
    tune_turns: (1000 * swing) / TUNE_HZ[0] / (2 * Math.PI),
  };
}
