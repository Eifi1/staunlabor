/**
 * The box of the creaking door as the page follows it: where it is, how far the belt has run and the last seconds' readings.
 *
 * Apart from `creakingdoor-page.tsx`, which only shows it. Every step is the port's (`simulate/creakingdoor.ts`); nothing here knows
 * any physics. A change of a slider keeps the box where it is, so that whether it jerks or glides can depend on where it comes from.
 */

import { READING_S, record, type Box, type State } from "./simulate/creakingdoor";

/** So many seconds are drawn, and so many of the last ones tell whether the box still sticks now and then. */
export const SHOWN_S = 8;
const LATELY_S = 2;
/** At most so much time passes in one frame, s: a tab that was away does not run on for minutes. */
const LONGEST_FRAME_S = 0.1;

const SHOWN = Math.round(SHOWN_S / READING_S);
const LATELY = Math.round(LATELY_S / READING_S);

export interface Run {
  now: State;
  readings: readonly State[];
  /** How far the belt has run, m. */
  belt_m: number;
  /** Time that has passed and is less than a reading, s. */
  rest_s: number;
}

function on(run: Run, box: Box, samples: number): Run {
  const { readings, end } = record(box, run.now, samples);
  return {
    now: end,
    readings: [...run.readings, ...readings].slice(-SHOWN),
    belt_m: run.belt_m + samples * READING_S * box.speed_m_s,
    rest_s: run.rest_s,
  };
}

/** The box set down on the belt and followed until its beginning no longer shows. */
export function begun(box: Box): Run {
  const down: State = { stretch_m: 0, moves_m_s: box.speed_m_s, sticks: true };
  return on({ now: down, readings: [], belt_m: 0, rest_s: 0 }, box, 2 * SHOWN);
}

/** The run `dt` seconds later. */
export function later(run: Run, box: Box, dt: number): Run {
  const time = run.rest_s + Math.min(LONGEST_FRAME_S, dt);
  const samples = Math.floor(time / READING_S);
  const next = samples > 0 ? on(run, box, samples) : run;
  return { ...next, rest_s: time - samples * READING_S };
}

/** The run as long later as is drawn: what a change does while the animation stands. */
export function settled(run: Run, box: Box): Run {
  return on(run, box, SHOWN);
}

/** The box pressed onto the belt for a moment, so that it sticks and is carried along. */
export function held(run: Run, box: Box): Run {
  return { ...run, now: { ...run.now, moves_m_s: box.speed_m_s, sticks: true } };
}

/** Whether the box has stuck to the belt in the last moments. */
export function sticksLately(run: Run): boolean {
  return run.readings.slice(-LATELY).some((reading) => reading.sticks);
}
