/**
 * The browser's port of the missing piece one hears anyway (`domain/experiments/melody_gap.py`, the page `missingpiece`), held
 * to it by `simulate.test.ts`: how likely every pitch is in a tune's hole, given the notes heard on both sides, and whether the
 * noise in the hole would have hidden the note.
 *
 * Why here: the drawing follows the sliders at once. Sums over 24 keys and 49 central pitches, no time loop, no random number. A
 * change to the model is made in Python first.
 */

import { limitDb } from "./tonethroughnoise";

export type Tune = "ode" | "twinkle" | "scale" | "pair" | "dice";
export type Fill = "silence" | "noise";
const FILLS: readonly Fill[] = ["silence", "noise"];

/** The tunes in semitones, middle C being 60. */
export const TUNES: Readonly<Record<Tune, readonly number[]>> = {
  ode: [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62],
  twinkle: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60],
  scale: [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60],
  pair: [58, 60, 62],
  dice: [62, 64, 69, 63, 68, 66, 63, 71, 60, 69, 60, 60, 66, 68, 70],
};

/** How often each step of the key occurs, from its keynote up in semitones: in major and in minor. */
const PROFILES = [
  [0.184, 0.001, 0.155, 0.003, 0.191, 0.109, 0.005, 0.214, 0.001, 0.078, 0.004, 0.055],
  [0.192, 0.005, 0.149, 0.179, 0.002, 0.144, 0.002, 0.201, 0.038, 0.012, 0.053, 0.022],
] as const;
const MAJOR_SHARE = 0.88;
const CENTRE_MEAN = 68;
const CENTRE_VAR = 13.2;
const RANGE_VAR = 29;
const STEP_VAR = 7.2;
/** The central pitches summed over, and how far from its middle a profile is summed, semitones. */
const CENTRES = Array.from({ length: 49 }, (_, i) => CENTRE_MEAN - 24 + i);
const REACH = 30;
/** The pitches put into the hole. */
export const PITCHES: readonly number[] = Array.from({ length: 25 }, (_, i) => 53 + i);

/** The page's sound: the tune's level and the noise's, dB, and the noise's band about its middle, Hz and octaves. */
export const TONE_DB = 55;
export const NOISE_DB = 75;
export const NOISE_HZ = 370;
export const NOISE_OCT = 1.5;

/** The engine's `Setup`. */
export interface Setup {
  tune: Tune;
  cut: number;
  before: number;
  after: number;
  fill: Fill;
}

/** The engine's `GapFigures`. */
export interface GapFigures {
  chances: number[];
  guess: number;
  guess_chance: number;
  missing: number;
  missing_chance: number;
  place: number;
  bits: number;
  spare_db: number;
}

function check(s: Setup): void {
  if (!Object.hasOwn(TUNES, s.tune)) throw new Error("the tune is one of the page's five");
  if (!FILLS.includes(s.fill)) throw new Error("the hole is filled with silence or noise");
  if (!(Number.isInteger(s.cut) && s.cut >= 1 && s.cut <= TUNES[s.tune].length)) {
    throw new Error("the note cut out is one of the tune's");
  }
  if (!(s.before >= 0 && s.after >= 0)) throw new Error("the notes heard on either side are none or more");
}

const bell = (away: number, variance: number) => Math.exp((-away * away) / (2 * variance));

/** The bell of every whole number of semitones away: the sums ask for the same few again and again. */
const bells = (variance: number) => Array.from({ length: 128 }, (_, away) => bell(away, variance));
const RANGE_BELL = bells(RANGE_VAR);
const STEP_BELL = bells(STEP_VAR);

/** One key about one central pitch, with what every note's chance is there: a first note's by its place among `PITCHES`, a later
 *  one's by the place of the note before, times 25, plus its own. */
interface Frame {
  share: number;
  first: Float64Array;
  next: Float64Array;
}

/** The profiles about `centre` for every pitch within reach of `from`, scaled to the sum 1; those of `PITCHES` are written. */
function fill(
  row: Float64Array,
  at: number,
  from: number,
  near: boolean,
  centre: number,
  profile: readonly number[],
): void {
  let sum = 0;
  const share = (pitch: number) =>
    (near ? STEP_BELL[Math.abs(pitch - from)] : 1) * RANGE_BELL[Math.abs(pitch - centre)] * profile[pitch % 12];
  for (let pitch = from - REACH; pitch <= from + REACH; pitch += 1) sum += share(pitch);
  for (let i = 0; i < PITCHES.length; i += 1) row[at + i] = share(PITCHES[i]) / sum;
}

function frameOf(key: number, centre: number, allCentres: number): Frame {
  const mode = key < 12 ? 0 : 1;
  // The key's profile by pitch class, C first.
  const profile = PROFILES[mode].map((_, pitch) => PROFILES[mode][(pitch - (key % 12) + 12) % 12]);
  const many = PITCHES.length;
  const [first, next] = [new Float64Array(many), new Float64Array(many * many)];
  fill(first, 0, centre, false, centre, profile);
  PITCHES.forEach((last, i) => fill(next, i * many, last, true, centre, profile));
  const ofKey = (mode === 0 ? MAJOR_SHARE : 1 - MAJOR_SHARE) / 12;
  return { share: (ofKey * bell(centre - CENTRE_MEAN, CENTRE_VAR)) / allCentres, first, next };
}

let kept: Frame[] | null = null;

/** All 24 keys about all 49 centres, worked out once, when first asked for: every tune takes its chances from them. */
function frames(): Frame[] {
  if (kept) return kept;
  const allCentres = CENTRES.reduce((sum, c) => sum + bell(c - CENTRE_MEAN, CENTRE_VAR), 0);
  kept = Array.from({ length: 24 }, (_, key) => CENTRES.map((centre) => frameOf(key, centre, allCentres))).flat();
  return kept;
}

/** The chance of `notes`, places among `PITCHES`, one after the other; `last` is the place before them, or none. */
function run(notes: readonly number[], last: number | null, { first, next }: Frame): number {
  let chance = 1;
  for (const note of notes) {
    chance *= last === null ? first[note] : next[last * PITCHES.length + note];
    last = note;
  }
  return chance;
}

/** How likely each of `PITCHES` is in the hole. */
function chances(s: Setup): number[] {
  const notes = TUNES[s.tune].map((pitch) => pitch - PITCHES[0]);
  const at = s.cut - 1;
  const before = notes.slice(Math.max(0, at - s.before), at);
  const after = notes.slice(at + 1, at + 1 + s.after);
  const last = before.at(-1) ?? null;
  const [follower, later] = [after.at(0) ?? null, after.slice(1)];
  const many = PITCHES.length;
  const total = PITCHES.map(() => 0);
  for (const frame of frames()) {
    // From the second note after the hole on, what stands in the hole no longer matters.
    const rest = frame.share * run(before, null, frame) * run(later, follower, frame);
    const { first, next } = frame;
    for (let i = 0; i < many; i += 1) {
      const here = last === null ? first[i] : next[last * many + i];
      total[i] += rest * here * (follower === null ? 1 : next[i * many + follower]);
    }
  }
  const sum = total.reduce((a, b) => a + b, 0);
  return total.map((w) => w / sum);
}

/** The pitch of a note, Hz. */
export const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** How far below the loudest tone that the filling would hide the missing note lies, dB. */
function spareDb(s: Setup): number {
  const filled = { fill: s.fill, tone_db: TONE_DB, noise_db: NOISE_DB, noise_hz: NOISE_HZ, wide_oct: NOISE_OCT };
  return limitDb({ ...filled, gap_ms: 200 }, hertz(TUNES[s.tune][s.cut - 1])) - TONE_DB;
}

/** The page's numbers for `s`. */
export function figures(s: Setup): GapFigures {
  check(s);
  const found = chances(s);
  const missing = TUNES[s.tune][s.cut - 1];
  const chance = found[missing - PITCHES[0]];
  const best = Math.max(...found);
  return {
    chances: found,
    guess: PITCHES[found.indexOf(best)],
    guess_chance: best,
    missing,
    missing_chance: chance,
    place: 1 + found.filter((other) => other > chance).length,
    bits: -Math.log2(chance),
    spare_db: spareDb(s),
  };
}

/** Among how many equally likely notes one would have to choose, over all notes of `tune` cut out in turn: with none heard, with
 *  those before the hole, and with those on both sides. */
export function choices(tune: Tune): [number, number, number] {
  const many = TUNES[tune].length;
  const mean = (before: number, after: number) => {
    const bits = TUNES[tune].map((_, i) => figures({ tune, cut: i + 1, before, after, fill: "noise" }).bits);
    return 2 ** (bits.reduce((a, b) => a + b, 0) / many);
  };
  return [mean(0, 0), mean(many, 0), mean(many, many)];
}
