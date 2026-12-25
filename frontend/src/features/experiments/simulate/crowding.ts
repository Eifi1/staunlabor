/**
 * Why a letter beside the gaze is lost among its neighbours, in the browser: a port of
 * `backend/staunlabor/domain/experiments/visual_crowding.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the letters and the space they need is drawn anew at once, and his own test
 * answers every press. Closed forms, no time loop. There is no route; a change to the model is made in Python first.
 */

import type { CrowdingRequest } from "@/shared/types/experiments";
import { sizeLimitDeg, thresholdArcmin } from "./fovea";

export const BOUMA = 0.5;
export const ACROSS = 0.55;
export const SURVEY = 0.24;
export const NEIGHBOURS = ["line", "across"] as const;
export const ANGLES_DEG = [2.0, 10.0] as const;
export const SPACINGS_DEG = [0.7, 6.0] as const;
export const LETTERS_DEG = [0.5, 1.5] as const;
export const FACTORS = [0.2, 0.7] as const;
const SPAN_FACTORS = [0.1, 1.0] as const;
export const ROOM_DEG = 0.2;
export const INWARD = 0.8;
export const TEST_LETTER = 0.14;
export const TEST_STEPS = [-5, 2] as const;
const SLACK = 1e-9;

/** The engine's `Setup`: a letter beside the gaze and its two neighbours. */
export type Setup = CrowdingRequest;

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's refusals. */
function check(s: Setup): void {
  if (!NEIGHBOURS.includes(s.neighbours)) throw new RangeError("the neighbours stand in line or across");
  if (!within(s.angle_deg, ANGLES_DEG)) throw new RangeError("the letter stands 2 to 10 degrees from the gaze");
  if (!within(s.spacing_deg, SPACINGS_DEG)) throw new RangeError("the neighbours stand 0.7 to 6 degrees off");
  if (!within(s.letter_deg, LETTERS_DEG)) throw new RangeError("the letters are 0.5 to 1.5 degrees high");
  if (!within(s.factor, FACTORS)) throw new RangeError("the factor is 0.2 to 0.7");
  if (s.spacing_deg < s.letter_deg + ROOM_DEG - SLACK) throw new RangeError("the letters would touch");
  if (s.spacing_deg > INWARD * s.angle_deg + SLACK) throw new RangeError("the inner neighbour would reach the cross");
}

/** The need for space in that direction as a share of the need in line with the gaze. */
const share = (neighbours: Setup["neighbours"]) => (neighbours === "across" ? ACROSS : 1);

/** How many letters of an endless, evenly spaced row are free with the eyes on one of them: `1 + 2⌊1/b⌋`. */
export function span(factor: number): number {
  if (!within(factor, SPAN_FACTORS)) throw new RangeError("a row is counted for a factor of 0.1 to 1");
  return 1 + 2 * Math.floor(1 / factor + SLACK);
}

export interface CrowdingFigures {
  /** The least height that can be read there alone, degrees. */
  least_deg: number;
  /** The space needed in line with the cross and across, degrees, and the one that counts here. */
  line_deg: number;
  across_deg: number;
  needed_deg: number;
  /** The spacing over the angle to the gaze, and whether it is enough. */
  ratio: number;
  free: boolean;
  /** The angle to the gaze up to which these neighbours leave the letter free (at most the 10° to which the rule is
   *  followed here), and up to which its size will do, degrees. */
  free_to_deg: number;
  size_to_deg: number;
  /** How many letters of an endless row are free. */
  span: number;
}

export function figures(s: Setup): CrowdingFigures {
  check(s);
  const along = s.factor * s.angle_deg;
  const needed = share(s.neighbours) * along;
  return {
    least_deg: thresholdArcmin(s.angle_deg) / 60,
    line_deg: along,
    across_deg: ACROSS * along,
    needed_deg: needed,
    ratio: s.spacing_deg / s.angle_deg,
    free: s.spacing_deg >= needed - SLACK,
    free_to_deg: Math.min(ANGLES_DEG[1], s.spacing_deg / (share(s.neighbours) * s.factor)),
    size_to_deg: sizeLimitDeg(60 * s.letter_deg) ?? 0,
    span: span(s.factor),
  };
}

/** The visitor's test: the spacing over the distance from the cross at `step`, `0.5·10^(k/10)`. */
export function trialRatio(step: number): number {
  if (!within(step, TEST_STEPS)) throw new RangeError("the test's steps go from -5 to 2");
  return BOUMA * 10 ** (step / 10);
}
