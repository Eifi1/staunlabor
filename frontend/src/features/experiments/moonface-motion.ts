/**
 * How the drawn moon moves while the page's time runs: `RUN_S`, `onward`, `facing`.
 *
 * A round takes weeks and the braking millions of years, so no one clock can show both. The drawing keeps what counts, the turns a
 * round, and lets the round run slowly while the moon turns fast, so that it never turns faster than half a turn a second. Nothing
 * here is physics: the turns a round are the port's (`simulate/moonface.ts`).
 */

import { figures, type MoonfaceFigures, type Setup } from "./simulate/moonface";

/** How long the run takes on the page, from the first turn to the lock, s. */
export const RUN_S = 18;
/** Rounds a second once the moon turns slowly, and the most turns a second. */
const ROUNDS = 1 / 8;
const TURNS = 1 / 2;
const BEND = TURNS / ROUNDS;

/** Rounds a second at `ratio` turns a round. */
const pace = (ratio: number) => (ratio > BEND ? TURNS / ratio : ROUNDS);

/** `∫ pace·(x − 1) dx` from one turn a round to `ratio`. */
function gained(ratio: number): number {
  if (ratio <= BEND) return (ROUNDS * (ratio - 1) ** 2) / 2;
  return (ROUNDS * (BEND - 1) ** 2) / 2 + TURNS * (ratio - BEND - Math.log(ratio / BEND));
}

/** The play: the setting, the way round so far and, for a moon that never locks, how far it has turned against its planet; both in turns. */
export interface Play {
  setup: Setup;
  rounds: number;
  drift: number;
}

/** The play `dt` seconds on. */
export function onward(now: Play, dt: number): Play {
  const { ratio } = figures(now.setup);
  const rounds = (now.rounds + pace(ratio) * dt) % 1;
  const drift = (now.drift + pace(ratio) * (ratio - 1) * dt) % 1;
  const gone = Math.min(1, now.setup.gone + dt / RUN_S);
  return { setup: { ...now.setup, gone }, rounds, drift };
}

/**
 * How far the marked middle of the moon's face is turned away from the planet, in turns, forwards counted positive. A moon that locks
 * within the time shown is drawn so that it stops with that middle towards the planet: which side it is in truth, the model does not say.
 */
export function facing(now: Play, shown: MoonfaceFigures): number {
  if (shown.state === "locked") return 0;
  const locks = figures({ ...now.setup, gone: 1 }).state === "locked";
  if (!locks) return now.drift;
  return (-RUN_S * gained(shown.ratio)) / (shown.first_ratio - 1);
}
