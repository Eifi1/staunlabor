/**
 * A falling ruler as a clock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ruler_drop.py` — the time a distance fallen stands for, the banknote that is gone
 * before the fingers close, the drawn waits of the visitor's run and what his five tries come to — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the visitor's times never leave the page, and the stick falls at 60 frames a second. The draws are
 * Mulberry32's on 32-bit integers (`dilemma.ts`), so a seed gives the engine's waits. There is no route; a change to the
 * model is made in Python first.
 */

import { draw } from "./dilemma";

const GRAVITY = { earth: 9.80665, moon: 1.622 };
/** The mean of the students who caught a falling stick, and its spread between them, ms. */
export const STUDENTS_MS = [202, 25];
export const FELL_MM = [10, 500];
export const NOTE_MM = [100, 200];
export const RULER_MM = 300;
export const STICK_MM = 1000;
const READING_MM = 5;
export const EARLIEST_MS = 110;
export const TRIES = 5;
const WAIT_MS = [1000, 3000];

/** Where things fall. */
export type Place = "earth" | "moon";

/** The engine's `Drop`: the reading on Earth and the banknote's length, mm, and where both fall for the drawing. */
export interface Drop {
  fell_mm: number;
  note_mm: number;
  place: Place;
}

/** The engine's `DropFigures`. */
export interface DropFigures {
  time_ms: number;
  low_ms: number;
  high_ms: number;
  fallen_mm: number;
  speed_m_s: number;
  note_ms: number;
  ruler_ms: number;
  caught: boolean;
  early: boolean;
}

/** The engine's `Outcome` of the visitor's five tries. */
export interface Outcome {
  middle_ms: number | null;
  best_ms: number | null;
  middle_mm: number | null;
  through: number;
}

const within = (x: number, [low, high]: readonly number[]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Drop.__post_init__`: the same bounds, the same refusals. */
function checkDrop(d: Drop): void {
  if (!within(d.fell_mm, FELL_MM)) throw new Error("the ruler falls 1 to 50 cm");
  if (!within(d.note_mm, NOTE_MM)) throw new Error("the banknote is 10 to 20 cm long");
  if (!(d.place in GRAVITY)) throw new Error("things fall on the earth or on the moon");
}

const fallMs = (mm: number, gravity: number) => 1000 * Math.sqrt((2 * mm) / 1000 / gravity);

/** How far a thing let go has fallen after `ms`, mm; on Earth unless told otherwise. */
export function fallenMm(ms: number, place: Place = "earth"): number {
  if (!(Number.isFinite(ms) && ms >= 0)) throw new Error("a time is naught or more");
  return (1000 * GRAVITY[place] * (ms / 1000) ** 2) / 2;
}

/** The model's numbers for the page. */
export function figures(drop: Drop): DropFigures {
  checkDrop(drop);
  const earth = GRAVITY.earth;
  const here = GRAVITY[drop.place];
  const time = fallMs(drop.fell_mm, earth);
  const note = fallMs(drop.note_mm / 2, here);
  return {
    time_ms: time,
    low_ms: fallMs(drop.fell_mm - READING_MM, earth),
    high_ms: fallMs(drop.fell_mm + READING_MM, earth),
    fallen_mm: fallenMm(time, drop.place),
    speed_m_s: (here * time) / 1000,
    note_ms: note,
    ruler_ms: fallMs(RULER_MM, here),
    caught: time <= note,
    early: time < EARLIEST_MS,
  };
}

/** The drawn wait `index` of a run, ms. */
export function waitMs(seed: number, index: number): number {
  const [low, high] = WAIT_MS;
  return low + (high - low) * draw(seed, index);
}

/** What the visitor's five tries come to; `null` is a stick that fell through. */
export function outcome(times: readonly (number | null)[]): Outcome {
  if (times.length !== TRIES || !times.every((t) => t === null || (Number.isFinite(t) && t >= 0))) {
    throw new Error("a run is 5 times, each naught or more");
  }
  const caught = times.filter((t): t is number => t !== null).sort((a, b) => a - b);
  const half = Math.floor(TRIES / 2);
  const middle = caught.length > half ? caught[half] : null;
  return {
    middle_ms: middle,
    best_ms: caught.length ? caught[0] : null,
    middle_mm: middle === null ? null : fallenMm(middle),
    through: TRIES - caught.length,
  };
}
