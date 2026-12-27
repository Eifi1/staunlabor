/**
 * A day 40 minutes longer, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/mars_time.py` (the page's name
 * is `marsday`): the Mars Sol Date, the clocks of the landers, and where the shift of Curiosity's team falls on the office's clock,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the sols run on and the sliders answer at once, and the time on Mars now is asked for every few seconds. Closed forms, no
 * time loop. Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

import type { MarsdayRequest } from "@/shared/types/experiments";

export const DAY_S = 86_400;
export const SOL_D = 1.0274912517;
export const EPOCH_JD = 2_451_549.5;
export const EPOCH_SOLS = 44_796;
export const EPOCH_SHIFT = 0.0009626;
export const UNIX_JD = 2_440_587.5;
export const LEAPS = [
  [915_148_800, 64.184],
  [1_136_073_600, 65.184],
  [1_230_768_000, 66.184],
  [1_341_100_800, 67.184],
  [1_435_708_800, 68.184],
  [1_483_228_800, 69.184],
];
export const LAST_UNIX = 4_102_444_800;
export const FIRST_SOL = 1;
export const LAST_SOL = 80;
export const LONGEST_H = 12;
export const NIGHT_FROM_H = 22;
export const NIGHT_TO_H = 6;
export const BODY_DAY_H = 24.2;

/** The engine's `Lander`: the longitude its clock keeps, degrees east, and the Mars Sol Date there of its sol 0. */
export interface Lander {
  east_deg: number;
  sol0: number;
}

export const PRIME: Lander = { east_deg: 0, sol0: 0 };
export const CURIOSITY: Lander = { east_deg: 137.42, sol0: 49_269 };
export const PERSEVERANCE: Lander = { east_deg: 77.43, sol0: 52_304 };

/** The engine's `Setup`: the sol, the shift's hour and length on the rover's clock, the office's zone. */
export type Setup = MarsdayRequest;

/** The engine's `MarsClock`. */
interface MarsClock {
  sol: number;
  hour: number;
}

/** The engine's `MarsdayFigures`. */
export interface MarsdayFigures {
  day: number;
  start_h: number;
  end_h: number;
  length_h: number;
  night_h: number;
  gap_h: number;
  moved_h: number;
  days: number;
  drift_min: number;
  turn_sols: number;
  turn_days: number;
  hour_min: number;
  body_min: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(Number.isInteger(setup.sol) && within(setup.sol, FIRST_SOL, LAST_SOL))) {
    throw new Error(`the page has the whole sols ${FIRST_SOL} to ${LAST_SOL}`);
  }
  if (!within(setup.shift_h, 0, 24)) throw new Error("the shift begins between 0 and 24 o'clock");
  if (!within(setup.length_h, 1, LONGEST_H)) throw new Error(`a shift lasts 1 to ${LONGEST_H} hours`);
  if (!within(setup.zone_h, -12, 14)) throw new Error("a clock on Earth is 12 hours behind UTC to 14 ahead");
}

function ttMinusUtcS(unixS: number): number {
  let lead = LEAPS[0][1];
  for (const [since, value] of LEAPS) if (unixS >= since) lead = value;
  return lead;
}

function msdOf(unixS: number): number {
  if (!within(unixS, LEAPS[0][0], LAST_UNIX)) throw new Error("the clock is asked for from 1999 to 2099");
  const ttD = unixS / DAY_S + ttMinusUtcS(unixS) / DAY_S;
  return (ttD + (UNIX_JD - EPOCH_JD)) / SOL_D + EPOCH_SOLS - EPOCH_SHIFT;
}

export function landerClock(unixS: number, lander: Lander): MarsClock {
  const since = msdOf(unixS) + lander.east_deg / 360 - lander.sol0;
  const sol = Math.floor(since);
  return { sol, hour: 24 * (since - sol) };
}

function startUnix(setup: Setup): number {
  const msd = CURIOSITY.sol0 + setup.sol + setup.shift_h / 24 - CURIOSITY.east_deg / 360;
  const ttD = (msd - EPOCH_SOLS + EPOCH_SHIFT) * SOL_D - (UNIX_JD - EPOCH_JD);
  return ttD * DAY_S - LEAPS[3][1];
}

function nightH(startH: number, lengthH: number): number {
  const nights = [
    [NIGHT_FROM_H - 24, NIGHT_TO_H],
    [NIGHT_FROM_H, NIGHT_TO_H + 24],
    [NIGHT_FROM_H + 24, NIGHT_TO_H + 48],
  ];
  return nights.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(startH + lengthH, b) - Math.max(startH, a)), 0);
}

export function figures(setup: Setup): MarsdayFigures {
  checkSetup(setup);
  const local = startUnix(setup) / DAY_S + setup.zone_h / 24;
  const day = Math.floor(local);
  const start = 24 * (local - day);
  const length = setup.length_h * SOL_D;
  const drift = SOL_D - 1;
  return {
    day,
    start_h: start,
    end_h: (start + length) % 24,
    length_h: length,
    night_h: nightH(start, length),
    gap_h: ((start - setup.shift_h + 36) % 24) - 12,
    moved_h: 24 * drift * setup.sol,
    days: SOL_D * setup.sol,
    drift_min: 1440 * drift,
    turn_sols: 1 / drift,
    turn_days: SOL_D / drift,
    hour_min: 60 * SOL_D,
    body_min: 60 * (24 * SOL_D - BODY_DAY_H),
  };
}
