/**
 * The wagon on the hump, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/railway_shunting.py` — the run
 * down the hump, through the brake and up to the standing wagon, the touch, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow every slider. A change to the model is made in Python first.
 */

const G = 9.81;
/** The hump, m, and its slope as a share. */
export const HUMP_M = 2;
export const SLOPE = 0.04;
/** The way from the top to the brake's end, m, the last piece of it the brake. */
export const BRAKE_END_M = 100;
export const BRAKE_M = 20;
/** The speed at which wagons may touch, m/s. */
export const TARGET_M_S = 1.5;
/** What four buffers of category A take at the least, kJ. */
export const SURE_KJ = 120;
const AFTER_S = 30;

/** The engine's `Setup`: the rolling and the standing wagon, t; the speed at which the brake lets go, m/s; the way from there to the
 *  standing wagon, m; the rolling resistance in thousandths of the weight. */
export interface Setup {
  wagon_t: number;
  standing_t: number;
  release_m_s: number;
  distance_m: number;
  resistance_permille: number;
}

/** The engine's `Figures`. */
interface Figures {
  entry_m_s: number;
  touch_m_s: number;
  rolls_m: number;
  together_m_s: number;
  buffers_kj: number;
  most_m_s: number;
  right_m_s: number;
  hump_kj: number;
  rolling_kj: number;
  brake_kj: number;
  motion_kj: number;
  touch_s: number;
  end_s: number;
}

type Before = "slope" | "level" | "brake" | "track";

/** The engine's `Moment`. */
interface Moment {
  part: Before | "together" | "short";
  way_m: number;
  speed_m_s: number;
  pushed_m: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("wagon_t", s.wagon_t, 22, 90);
  within("standing_t", s.standing_t, 22, 90);
  within("release_m_s", s.release_m_s, 1, 5.5);
  within("distance_m", s.distance_m, 50, 400);
  within("resistance_permille", s.resistance_permille, 0.5, 3.5);
}

/** The run before the touch: each piece's name, its length, m, and the speeds at its start and end, m/s. */
function piecesOf(s: Setup): readonly (readonly [Before, number, number, number])[] {
  const loss = (2 * G * s.resistance_permille) / 1000;
  const slope = HUMP_M / SLOPE;
  const foot = Math.sqrt(2 * G * HUMP_M - loss * slope);
  const level = BRAKE_END_M - BRAKE_M - slope;
  const entry = Math.sqrt(foot ** 2 - loss * level);
  const rolls = Math.min(s.distance_m, s.release_m_s ** 2 / loss);
  const touch = Math.sqrt(Math.max(0, s.release_m_s ** 2 - loss * s.distance_m));
  return [
    ["slope", slope, 0, foot],
    ["level", level, foot, entry],
    ["brake", BRAKE_M, entry, s.release_m_s],
    ["track", rolls, s.release_m_s, touch],
  ];
}

/** The page's numbers of `s`. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const pieces = piecesOf(s);
  const entry = pieces[2][2];
  const [, rolls, , touch] = pieces[3];
  const both = s.wagon_t + s.standing_t;
  const reduced = (s.wagon_t * s.standing_t) / both;
  const together = (s.wagon_t * touch) / both;
  const rolling = (s.wagon_t * G * s.resistance_permille) / 1000;
  // A piece at an even pull takes its length over its mean speed.
  const touchS = pieces.reduce((sum, [, length, start, end]) => sum + (2 * length) / (start + end), 0);
  const hump = s.wagon_t * G * HUMP_M;
  return {
    entry_m_s: entry,
    touch_m_s: touch,
    rolls_m: rolls,
    together_m_s: together,
    buffers_kj: (reduced * touch ** 2) / 2,
    most_m_s: Math.sqrt((2 * SURE_KJ) / reduced),
    right_m_s: Math.sqrt(TARGET_M_S ** 2 + ((2 * G * s.resistance_permille) / 1000) * s.distance_m),
    hump_kj: hump,
    rolling_kj: rolling * (BRAKE_END_M + rolls),
    brake_kj: hump - rolling * BRAKE_END_M - (s.wagon_t * s.release_m_s ** 2) / 2,
    motion_kj: (both * together ** 2) / 2,
    touch_s: touchS,
    end_s: touchS + AFTER_S,
  };
}

/** The moment `tS` after the wagon has gone over the top; before it the wagon stands there. */
export function at(s: Setup, tS: number): Moment {
  checkSetup(s);
  if (!Number.isFinite(tS)) throw new Error("t_s must be a number");
  let [left, way] = [Math.max(0, tS), 0];
  for (const [part, length, start, end] of piecesOf(s)) {
    const lasts = (2 * length) / (start + end);
    if (left < lasts) {
      const pull = (end - start) / lasts;
      return {
        part,
        way_m: way + start * left + (pull * left ** 2) / 2,
        speed_m_s: start + pull * left,
        pushed_m: 0,
      };
    }
    left -= lasts;
    way += length;
  }
  const together = figures(s).together_m_s;
  if (together === 0) return { part: "short", way_m: way, speed_m_s: 0, pushed_m: 0 };
  const pull = (G * s.resistance_permille) / 1000;
  left = Math.min(left, together / pull);
  const pushed = together * left - (pull * left ** 2) / 2;
  return { part: "together", way_m: way + pushed, speed_m_s: together - pull * left, pushed_m: pushed };
}
