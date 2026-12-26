/**
 * Two songs in one line, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/interleaved_songs.py`:
 * the tones in their order, the two lines with the least leaps, and what tempo and shift make of them, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the song is moved and the tempo changed while the tones sound. A change to the model is made in Python first.
 */

import { DRAWN_MS, holdsSt } from "./twostreams";

export type Song = "twinkle" | "lamb" | "joy";
type Named = "few" | "middle" | "most";

export const FIRST = [0, 2, 4, 0, 0, 2, 4, 0, 4, 5, 7, 7, 4, 5, 7, 7];
export const SONGS: Record<Song, number[]> = {
  twinkle: [0, 0, 7, 7, 9, 9, 7, 7, 5, 5, 4, 4, 2, 2, 0, 0],
  lamb: [4, 2, 0, 2, 4, 4, 4, 4, 2, 2, 2, 2, 4, 7, 7, 7],
  joy: [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, 2],
};
export const BEATS = FIRST.length;
export const SHIFT_ST: [number, number] = [0, 18];
export const GAP_MS: [number, number] = [80, DRAWN_MS];
const C4_HZ = 440 * 2 ** (-9 / 12);
/** Dowling's quartiles and median: how far the ranges lay apart where both songs had been named, semitones. */
export const NAMED_ST: [number, number, number] = [-0.8, 1.2, 4.2];

/** The engine's `Setup`: the second song, how far it is moved up, semitones, and ms from tone to tone. */
export interface Setup {
  song: Song;
  shift_st: number;
  gap_ms: number;
}

/** The engine's `Figures`. */
export interface SongFigures {
  per_s: number;
  apart_st: number;
  named: Named;
  right: number;
  level: number;
  clear_st: number;
  holds_st: number;
  torn: number;
  leap_played_st: number;
  leap_near_st: number;
}

function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(SONGS, setup.song)) throw new Error("the second song is one of twinkle, lamb, joy");
  const bounds: ["shift_st" | "gap_ms", [number, number]][] = [
    ["shift_st", SHIFT_ST],
    ["gap_ms", GAP_MS],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = setup[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** A tone's frequency, `semitones` above C4. */
export function hz(semitones: number): number {
  return C4_HZ * 2 ** (semitones / 12);
}

/** All the tones in their order, semitones over C4: one of the first song, one of the second. */
export function played(setup: Setup): number[] {
  return FIRST.flatMap((low, k) => [low, SONGS[setup.song][k] + setup.shift_st]);
}

/** The upper and the lower of the two lines with the least leaps, one tone of every pair each. */
export function nearLines(tones: number[]): [number[], number[]] {
  const pairs = Array.from({ length: tones.length / 2 }, (_, k) => [tones[2 * k], tones[2 * k + 1]]);
  return [pairs.map((pair) => Math.max(...pair)), pairs.map((pair) => Math.min(...pair))];
}

const leaps = (line: number[]) => line.slice(1).map((tone, k) => Math.abs(tone - line[k]));
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function namedAt(apartSt: number): Named {
  if (apartSt < NAMED_ST[0]) return "few";
  return apartSt > NAMED_ST[2] ? "most" : "middle";
}

/** The page's numbers. */
export function figures(setup: Setup): SongFigures {
  checkSetup(setup);
  const second = SONGS[setup.song];
  const steps = leaps(played(setup));
  const holds = holdsSt(setup.gap_ms);
  if (holds === null) throw new Error("the tempo's slider ends where the boundary does");
  const apart = Math.min(...second) + setup.shift_st - Math.max(...FIRST);
  return {
    per_s: 1000 / setup.gap_ms,
    apart_st: apart,
    named: namedAt(apart),
    right: FIRST.filter((low, k) => second[k] + setup.shift_st > low).length,
    level: FIRST.filter((low, k) => second[k] + setup.shift_st === low).length,
    clear_st: Math.max(...FIRST.map((low, k) => low - second[k])) + 1,
    holds_st: holds,
    torn: steps.filter((step) => step > holds).length,
    leap_played_st: mean(steps),
    leap_near_st: mean(nearLines(played(setup)).flatMap(leaps)),
  };
}
