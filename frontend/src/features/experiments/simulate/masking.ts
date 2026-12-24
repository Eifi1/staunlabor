/**
 * What can be left out, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/auditory_masking.py`, held to it by
 * `simulate.test.ts`: the threshold in quiet, the ear's own scale, the threshold
 * a tone raises round itself, which tones of a sound are heard, and the bits
 * each critical band needs for its rounding noise to stay unheard.
 *
 * Why here: the reader moves two tones or a chord, and the curve, the tones
 * under it and the bars follow at once. Closed forms, no time loop. A change to
 * the model is made in Python first. Not ported: what a source measured and only
 * the text tells.
 */

export type Kind = "two" | "chord";
export const KINDS: readonly Kind[] = ["two", "chord"];
export type State = "heard" | "masked" | "quiet";

/** Zwicker's critical bands: their edges, Hz. */
export const EDGES_HZ: readonly number[] = [
  20, 100, 200, 300, 400, 510, 630, 770, 920, 1080, 1270, 1480, 1720, 2000, 2320, 2700, 3150, 3700, 4400, 5300, 6400,
  7700, 9500, 12000, 15500,
];
export const CUTS = 8;
export const DB_PER_BIT = 20 * Math.log10(2);
export const CD_BITS = 16;
export const CD_HZ = 44_100;
export const CD_CHANNELS = 2;
export const TRIAD: readonly number[] = [0, 4, 7];
export const PARTIALS = 10;
export const HZ: readonly [number, number] = [50, 15_000];
export const DB: readonly [number, number] = [0, 90];
export const ROOT_HZ: readonly [number, number] = [50, 800];
export const FALL_DB: readonly [number, number] = [3, 24];

/** The engine's `Sound`: two tones, or a chord whose partials get weaker upwards. */
export interface Sound {
  kind: Kind;
  a_hz: number;
  a_db: number;
  b_hz: number;
  b_db: number;
  root_hz: number;
  chord_db: number;
  fall_db: number;
}

/** A tone: its pitch, Hz, and its level, dB. */
export type Tone = readonly [number, number];

/** The engine's `Judged`: a tone, the threshold the louder heard ones leave at its pitch, and its lot. */
export interface Judged {
  hz: number;
  db: number;
  threshold_db: number;
  state: State;
}

/** The engine's `MaskingFigures`. */
export interface MaskingFigures {
  tones: Judged[];
  heard: number;
  left_out: number;
  bits: number[];
  most_bits: number;
  bands: number;
  rate_kbit: number;
  share: number;
  filled_kbit: number;
}

function within(what: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
}

/** The engine's `Sound.__post_init__`: the same bounds, the same refusals. */
function checkSound(s: Sound): void {
  if (!KINDS.includes(s.kind)) throw new Error("two tones or a chord");
  for (const hz of [s.a_hz, s.b_hz]) within("a tone's pitch in Hz", hz, HZ);
  for (const db of [s.a_db, s.b_db, s.chord_db]) within("a level in dB", db, DB);
  within("the lowest note in Hz", s.root_hz, ROOT_HZ);
  within("the fall per octave in dB", s.fall_db, FALL_DB);
}

export function quietDb(hz: number): number {
  const k = hz / 1000;
  return 3.64 * k ** -0.8 - 6.5 * Math.exp(-0.6 * (k - 3.3) ** 2) + 1e-3 * k ** 4;
}

export function bark(hz: number): number {
  return 13 * Math.atan(0.00076 * hz) + 3.5 * Math.atan((hz / 7500) ** 2);
}

function spreadDb(apart: number, levelDb: number): number {
  if (apart < -1) return 17 * apart - 0.4 * levelDb + 11;
  if (apart < 0) return (0.4 * levelDb + 6) * apart;
  if (apart < 1) return -17 * apart;
  return (0.15 * levelDb - 17) * apart - 0.15 * levelDb;
}

function maskedDb(hz: number, [pitch, level]: Tone): number {
  const z = bark(pitch);
  return level - 0.275 * z - 6.025 + spreadDb(bark(hz) - z, level);
}

export function thresholdDb(hz: number, tones: readonly Tone[]): number {
  const power = tones.reduce((sum, tone) => sum + 10 ** (maskedDb(hz, tone) / 10), 10 ** (quietDb(hz) / 10));
  return 10 * Math.log10(power);
}

function tonesOf(s: Sound): Tone[] {
  if (s.kind === "two") {
    return [
      [s.a_hz, s.a_db],
      [s.b_hz, s.b_db],
    ];
  }
  return TRIAD.flatMap((semitones) =>
    Array.from({ length: PARTIALS }, (_, k): Tone => [
      s.root_hz * 2 ** (semitones / 12) * (k + 1),
      s.chord_db - s.fall_db * Math.log2(k + 1),
    ]),
  );
}

function judge(tones: readonly Tone[]): Judged[] {
  // Loudest first; of equally loud ones the lower, then the earlier.
  const order = tones.map((_, i) => i).sort((i, j) => tones[j][1] - tones[i][1] || tones[i][0] - tones[j][0] || i - j);
  const kept: Tone[] = [];
  const judged: Judged[] = [];
  for (const i of order) {
    const [hz, db] = tones[i];
    const limit = thresholdDb(hz, kept);
    const state: State = db >= limit ? "heard" : db < quietDb(hz) ? "quiet" : "masked";
    judged[i] = { hz, db, threshold_db: limit, state };
    if (state === "heard") kept.push(tones[i]);
  }
  return judged;
}

/** The tones that are heard, as the threshold and the bits take them. */
export const heardOf = (judged: readonly Judged[]): Tone[] =>
  judged.filter((j) => j.state === "heard").map((j) => [j.hz, j.db]);

function bitsByBand(heard: readonly Tone[]): number[] {
  return EDGES_HZ.slice(1).map((high, band) => {
    const low = EDGES_HZ[band];
    const levels = heard.filter(([hz]) => hz >= low && hz < high).map(([, db]) => db);
    if (levels.length === 0) return 0;
    const cuts = Array.from({ length: CUTS + 1 }, (_, i) => thresholdDb(low + ((high - low) * i) / CUTS, heard));
    return Math.max(1, Math.ceil((Math.max(...levels) - Math.min(...cuts)) / DB_PER_BIT));
  });
}

function rateKbit(bits: readonly number[]): number {
  return bits.reduce((sum, b, band) => sum + 2 * (EDGES_HZ[band + 1] - EDGES_HZ[band]) * b, 0) / 1000;
}

export function cdKbit(channels: number = CD_CHANNELS): number {
  return (CD_BITS * CD_HZ * channels) / 1000;
}

export function figures(s: Sound): MaskingFigures {
  checkSound(s);
  const judged = judge(tonesOf(s));
  const heard = heardOf(judged);
  const bits = bitsByBand(heard);
  const most = Math.max(...bits);
  const rate = rateKbit(bits);
  return {
    tones: judged,
    heard: heard.length,
    left_out: judged.length - heard.length,
    bits,
    most_bits: most,
    bands: bits.filter((b) => b > 0).length,
    rate_kbit: rate,
    share: rate / cdKbit(1),
    filled_kbit: rateKbit(bits.map(() => most)),
  };
}
