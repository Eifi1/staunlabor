/**
 * Ball, cone and cylinder, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ball_cone_cylinder.py`, the
 * slices at the cut and the volumes up to it, held to it by `simulate.test.ts`.
 *
 * Why here: the cut follows the reader's hand. Closed forms, no time loop. A change to the model is made in Python first.
 */

export type Way = "slices" | "lever";

/** The ball's radius across its axis, centimetres. */
export const RADIUS_CM = 10;
/** Where the cut can lie, per cent of the length. */
export const CUT_PCT = [0, 100] as const;
/** How long the ball can be, per cent of its width: 100 is round. */
export const STRETCH_PCT = [40, 200] as const;

/** The engine's `Setup`: side by side or on the lever, where the cut lies, how long the ball is for its width. */
export interface Setup {
  way: Way;
  cut_pct: number;
  stretch_pct: number;
}

/** The engine's `Figures`: the length and the cut's place, the slices in per cent of the cylinder's, the volumes up to the cut. */
export interface ArchimedesFigures {
  length_cm: number;
  along_cm: number;
  ball_pct: number;
  cone_pct: number;
  ball_cm3: number;
  cone_cm3: number;
  cylinder_cm3: number;
}

/** The engine's refusals. */
function check(s: Setup): void {
  if (s.way !== "slices" && s.way !== "lever") throw new Error("the way is slices or lever");
  if (!(CUT_PCT[0] <= s.cut_pct && s.cut_pct <= CUT_PCT[1]))
    throw new Error("the cut lies at 0 to 100 per cent of the length");
  if (!(STRETCH_PCT[0] <= s.stretch_pct && s.stretch_pct <= STRETCH_PCT[1]))
    throw new Error("the ball is 40 to 200 per cent as long as it is wide");
}

/** The slices of the ball and of the cone (or double cone) there, per cent of the cylinder's slice. */
export function shares(way: Way, cutPct: number): [ball: number, cone: number] {
  if (way === "slices") return [(cutPct * (100 - cutPct)) / 25, (100 - 2 * cutPct) ** 2 / 100];
  return [(cutPct * (100 - cutPct)) / 100, cutPct ** 2 / 100];
}

/** The slices at the cut and the volumes up to it. */
export function figures(s: Setup): ArchimedesFigures {
  check(s);
  const length = (2 * RADIUS_CM * s.stretch_pct) / 100;
  const u = s.cut_pct / 100;
  const side = s.way === "slices";
  const wide = side ? RADIUS_CM : 2 * RADIUS_CM;
  const ball = side ? 2 * u ** 2 - (4 * u ** 3) / 3 : u ** 2 / 2 - u ** 3 / 3;
  const cone = side ? u - 2 * u ** 2 + (4 * u ** 3) / 3 : u ** 3 / 3;
  const whole = Math.PI * wide ** 2 * length;
  const [ballPct, conePct] = shares(s.way, s.cut_pct);
  return {
    length_cm: length,
    along_cm: u * length,
    ball_pct: ballPct,
    cone_pct: conePct,
    ball_cm3: ball * whole,
    cone_cm3: cone * whole,
    cylinder_cm3: u * whole,
  };
}
