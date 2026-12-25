/**
 * The puppet that speaks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cue_combination.py` — where a voice is heard when the eye sees another mouth move, how
 * widely it scatters there, and single words drawn — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the puppet speaks, and every word drawn moves with them at once. A change to
 * the model is made in Python first.
 */

import { uniforms } from "./wander";

export const EYE_DEG: [number, number] = [1, 40];
export const EAR_DEG: [number, number] = [2, 20];
export const APART_DEG: [number, number] = [4, 15];
export const MOST_WORDS = 60;

/** The engine's `Stage`, degrees: how widely eye and ear scatter, and how far the two mouths are apart. */
export interface Stage {
  eye_deg: number;
  ear_deg: number;
  apart_deg: number;
}

/** The engine's `Figures`: the eye's weight, and where and how widely scattered the voice is heard. */
export interface VoiceFigures {
  share: number;
  heard_deg: number;
  spread_deg: number;
}

/** The engine's `Word`: where the ear alone puts it, where the eye sees it, and where it is heard. */
export interface Word {
  ear_deg: number;
  eye_deg: number;
  heard_deg: number;
}

/** The engine's `Tally`: words from nearer the puppet's mouth, as heard and by the ear alone. */
export interface Tally {
  heard: number;
  ear: number;
}

function checkStage(stage: Stage): void {
  const bounds: [keyof Stage, [number, number]][] = [
    ["eye_deg", EYE_DEG],
    ["ear_deg", EAR_DEG],
    ["apart_deg", APART_DEG],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = stage[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** Where and how sharply the voice is heard. */
export function figures(stage: Stage): VoiceFigures {
  checkStage(stage);
  const sees = 1 / stage.eye_deg ** 2;
  const hears = 1 / stage.ear_deg ** 2;
  const share = sees / (sees + hears);
  return { share, heard_deg: share * stage.apart_deg, spread_deg: 1 / Math.sqrt(sees + hears) };
}

/** The first `count` words from `seed`; a longer speech begins with the shorter one's words. */
export function words(stage: Stage, seed: number, count: number): Word[] {
  if (!(count >= 0 && count <= MOST_WORDS)) throw new Error(`the puppet says 0 to ${MOST_WORDS} words`);
  const { share } = figures(stage);
  const draws = uniforms(seed, 2 * count);
  return Array.from({ length: count }, (_, k) => {
    const far = Math.sqrt(-2 * Math.log(1 - draws[2 * k]));
    const turn = 2 * Math.PI * draws[2 * k + 1];
    const ear = stage.ear_deg * far * Math.cos(turn);
    const eye = stage.apart_deg + stage.eye_deg * far * Math.sin(turn);
    return { ear_deg: ear, eye_deg: eye, heard_deg: (1 - share) * ear + share * eye };
  });
}

/** Counts the words that came from the puppet's half of the way. */
export function tally(stage: Stage, said: Word[]): Tally {
  const half = stage.apart_deg / 2;
  return {
    heard: said.filter((word) => word.heard_deg > half).length,
    ear: said.filter((word) => word.ear_deg > half).length,
  };
}
