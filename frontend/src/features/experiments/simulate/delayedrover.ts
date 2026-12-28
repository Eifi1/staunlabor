/**
 * Steering eight minutes late, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/signal_delay.py`: how old a
 * rover's picture is on a day, how a drive on sight ends, and what three ways to drive make on average; held to it by `simulate.test.ts`.
 * Mars's distance is the port of the planet that turns back (`./retrograde`), as in the engine.
 *
 * Why here: the page draws the drive frame by frame and stops it when the reader presses. Closed forms, no time loop. A change to the model
 * is made in Python first.
 */

import { sight } from "./retrograde";

const LIGHT_KM_S = 299_792.458;
const AU_KM = 149_597_870.7;
const MOON_KM = 384_399;

export const DAYS: readonly [number, number] = [9497, 13_149];
export const SPEED_CM_S: readonly [number, number] = [0.1, 10];
export const SIGHT_M: readonly [number, number] = [5, 50];

const AHEAD_M = 5;
const TOP_CM_S = 4.2;
const RAPID_M_H = 79.7;
const M_H_PER_CM_S = 36;
const AUTO_SHARE = RAPID_M_H / (TOP_CM_S * M_H_PER_CM_S);
const EASE = 0.8;
const SHOWN_S = 20;

/** The engine's `Place`. */
export type Place = "mars" | "moon";

/** The engine's `Setup`. */
export interface Setup {
  place: Place;
  day: number;
  speed_cm_s: number;
  sight_m: number;
}

/** The engine's `Ways`. */
export interface Ways {
  creep_m_h: number;
  stopgo_m_h: number;
  auto_m_h: number;
}

/** The engine's `DelayFigures`. */
export interface DelayFigures {
  distance_mkm: number;
  one_way_s: number;
  round_trip_s: number;
  rock_m: number;
  hit_s: number;
  seen_s: number;
  behind_m: number;
  blind_m: number;
  limit_cm_s: number;
  easy_cm_s: number;
  pace: number;
  ways: Ways;
}

/** The engine's `Outcome`. */
export interface Outcome {
  halt_s: number;
  halt_m: number;
  hit: boolean;
  end_s: number;
}

/** The engine's `Drive`. */
export interface Drive {
  rover_m: number;
  screen_m: number;
  rock_seen: boolean;
  command: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.place !== "mars" && s.place !== "moon") throw new Error("the rover drives on one of mars, moon");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the day", s.day, DAYS],
    ["the speed, cm/s,", s.speed_cm_s, SPEED_CM_S],
    ["the sight, m,", s.sight_m, SIGHT_M],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

export function oneWayS(place: Place, day: number): number {
  const km = place === "moon" ? MOON_KM : sight("mars", day).au * AU_KM;
  return km / LIGHT_KM_S;
}

export function waysAt(oneWay: number, speedCmS: number, sightM: number): Ways {
  const speed = speedCmS / 100;
  const wait = 2 * oneWay;
  const creep = speed * wait <= sightM ? speed : sightM / wait;
  const stopgo = sightM / (sightM / speed + wait);
  return { creep_m_h: 3600 * creep, stopgo_m_h: 3600 * stopgo, auto_m_h: AUTO_SHARE * M_H_PER_CM_S * speedCmS };
}

export function figures(setup: Setup): DelayFigures {
  checkSetup(setup);
  const oneWay = oneWayS(setup.place, setup.day);
  const speed = setup.speed_cm_s / 100;
  const rock = AHEAD_M + setup.sight_m;
  const limit = (100 * setup.sight_m) / (2 * oneWay);
  const easy = Math.floor(10 * EASE * limit) / 10;
  return {
    distance_mkm: (oneWay * LIGHT_KM_S) / 1e6,
    one_way_s: oneWay,
    round_trip_s: 2 * oneWay,
    rock_m: rock,
    hit_s: rock / speed,
    seen_s: AHEAD_M / speed + oneWay,
    behind_m: speed * oneWay,
    blind_m: speed * 2 * oneWay,
    limit_cm_s: limit,
    easy_cm_s: Math.min(SPEED_CM_S[1], Math.max(SPEED_CM_S[0], easy)),
    pace: 10 * Math.max(1, Math.ceil((rock / speed + oneWay) / (10 * SHOWN_S))),
    ways: waysAt(oneWay, setup.speed_cm_s, setup.sight_m),
  };
}

export function outcome(setup: Setup, stopS: number | null): Outcome {
  if (stopS !== null && !(stopS >= 0)) throw new Error("stop is pressed at the start or later");
  const f = figures(setup);
  const arrives = stopS === null ? Infinity : stopS + f.one_way_s;
  const hit = arrives >= f.hit_s;
  const halt = hit ? f.hit_s : arrives;
  return { halt_s: halt, halt_m: hit ? f.rock_m : (halt * setup.speed_cm_s) / 100, hit, end_s: halt + f.one_way_s };
}

export function drive(setup: Setup, tS: number, stopS: number | null): Drive {
  if (!(tS >= 0)) throw new Error("the time must be naught or more");
  const f = figures(setup);
  const end = outcome(setup, stopS);
  const way = (t: number) => (t >= end.halt_s ? end.halt_m : (Math.max(0, t) * setup.speed_cm_s) / 100);
  return {
    rover_m: way(tS),
    screen_m: way(tS - f.one_way_s),
    rock_seen: tS >= f.seen_s && end.halt_s >= f.seen_s - f.one_way_s,
    command: stopS !== null && tS >= stopS ? Math.min(1, (tS - stopS) / f.one_way_s) : null,
  };
}
