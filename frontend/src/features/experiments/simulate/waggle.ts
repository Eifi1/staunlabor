/**
 * The dance that shows the way, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/waggle_dance.py` — the waggle run's angle and
 * time for flowers at a place, the sun over Winterthur (the sundial's port), how exactly
 * a dance tells the place, how fast it turns with the day, and how far a guess lies off —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the flowers follow the finger on the map, and the dance follows them at sixty
 * frames a second. A change to the model is made in Python first.
 */

import { reading, type Dial } from "./sundial";

export const YEAR = 2026;
export const FIRST_DAY = 60;
export const LAST_DAY = 304;
export const FIRST_CLOCK_H = 5.0;
export const LAST_CLOCK_H = 22.0;
export const LEAST_M = 100.0;
export const MOST_M = 4500.0;
const BREAK_KM = 1.0328;
const NEAR_S = 0.2917;
const NEAR_S_KM = 1.4282;
const FAR_S = 1.0767;
const FAR_S_KM = 0.6683;
const BACK_S = 1.3712;
const BACK_S_KM = 0.5238;
const KAPPA = 24.5;
export const SPREAD_DEG = (1 / Math.sqrt(KAPPA)) * (180 / Math.PI);
const NEAR_SD_S = 0.1;
const FAR_SD_S = 0.19;
const NEAR_SD_KM = 0.1;
const FAR_SD_KM = 1.7;
const COURSE_STEP_H = 0.25;

/** The sundial's own dial: only its place matters here. */
const WINTERTHUR: Dial = {
  half_width_m: 2.0,
  hand_m: 2.1,
  latitude_deg: 47 + 29 / 60 + 56 / 3600,
  longitude_deg: 8 + 43 / 60 + 43 / 3600,
};

const RAD = Math.PI / 180;

/** The engine's `Flowers`: where they are from the hive, and when a bee dances for them. */
export interface Flowers {
  distance_m: number;
  bearing_deg: number;
  day: number;
  clock_h: number;
}

/** The engine's `DanceFigures`. */
export interface DanceFigures {
  azimuth_deg: number;
  altitude_deg: number;
  dance_deg: number;
  run_s: number;
  back_s: number;
  run_sd_s: number;
  from_m: number;
  to_m: number;
  aside_m: number;
  turn_deg: number;
  stale_m: number;
}

/** The engine's `Miss`. */
interface Miss {
  aside_deg: number;
  beyond_m: number;
  apart_m: number;
  inside: boolean;
}

function checkPlace(distanceM: number, bearingDeg: number): void {
  if (!(distanceM >= LEAST_M && distanceM <= MOST_M)) {
    throw new Error(`the flowers are ${LEAST_M} to ${MOST_M} m from the hive`);
  }
  if (!(bearingDeg >= 0 && bearingDeg <= 360)) throw new Error("a bearing is 0 to 360 degrees");
}

function checkTime(day: number, clockH: number): void {
  if (!Number.isInteger(day) || day < FIRST_DAY || day > LAST_DAY) {
    throw new Error(`the day is a whole one from ${FIRST_DAY} to ${LAST_DAY}`);
  }
  if (!(clockH >= FIRST_CLOCK_H && clockH <= LAST_CLOCK_H)) {
    throw new Error(`the clock shows ${FIRST_CLOCK_H} to ${LAST_CLOCK_H} h`);
  }
}

/** An angle in degrees brought to more than -180 and at most 180. */
function halfTurn(deg: number): number {
  const rest = deg % 360;
  if (rest > 180) return rest - 360;
  return rest <= -180 ? rest + 360 : rest;
}

/** The sun's azimuth and altitude over Winterthur, degrees. */
function sunAt(day: number, clockH: number): { azimuth: number; altitude: number } {
  const at = reading(WINTERTHUR, { year: YEAR, day, clock_h: clockH });
  return { azimuth: at.azimuth_deg, altitude: at.altitude_deg };
}

/** The waggle run's angle from straight up: the flowers' from the sun. */
function danceDeg(bearingDeg: number, azimuthDeg: number): number {
  return halfTurn(bearingDeg - azimuthDeg);
}

/** The seconds of one waggle run for flowers so far away. */
export function runS(distanceM: number): number {
  const km = distanceM / 1000;
  return km <= BREAK_KM ? NEAR_S + NEAR_S_KM * km : FAR_S + FAR_S_KM * km;
}

/** The distance a waggle run of so many seconds tells; naught for a run shorter than any. */
function distanceOfM(seconds: number): number {
  if (seconds <= runS(1000 * BREAK_KM)) return Math.max(0, (1000 * (seconds - NEAR_S)) / NEAR_S_KM);
  return (1000 * (seconds - FAR_S)) / FAR_S_KM;
}

function backS(distanceM: number): number {
  return BACK_S + (BACK_S_KM * distanceM) / 1000;
}

/** The run's standard deviation from dance to dance, on a line through the two measured. */
export function runSdS(distanceM: number): number {
  const slope = (FAR_SD_S - NEAR_SD_S) / (FAR_SD_KM - NEAR_SD_KM);
  return NEAR_SD_S + slope * (distanceM / 1000 - NEAR_SD_KM);
}

/** How far apart two places lie at one distance and `turnedDeg` from each other. */
function apartM(distanceM: number, turnedDeg: number): number {
  return 2 * distanceM * Math.sin((Math.abs(turnedDeg) * RAD) / 2);
}

/** How far a dance for the same flowers turns within the hour from `clockH` on. */
function turnDeg(day: number, clockH: number): number {
  return -halfTurn(sunAt(day, clockH + 1).azimuth - sunAt(day, clockH).azimuth);
}

/** The day's hours and how far the dance turns to the left in the hour round each, by daylight. */
export function course(day: number): [number, number][] {
  checkTime(day, FIRST_CLOCK_H);
  const steps = Math.trunc((LAST_CLOCK_H - FIRST_CLOCK_H) / COURSE_STEP_H);
  return Array.from({ length: steps + 1 }, (_, i) => FIRST_CLOCK_H + i * COURSE_STEP_H)
    .filter((h) => sunAt(day, h).altitude > 0 && sunAt(day, h + 1).altitude > 0)
    .map((h) => [h + 0.5, -turnDeg(day, h)]);
}

/** The sun and the dance for `flowers`, and how exactly it tells their place. */
export function figures(flowers: Flowers): DanceFigures {
  const { distance_m: distance, bearing_deg: bearing, day, clock_h: clock } = flowers;
  checkPlace(distance, bearing);
  checkTime(day, clock);
  const { azimuth, altitude } = sunAt(day, clock);
  const run = runS(distance);
  const sd = runSdS(distance);
  const turn = turnDeg(day, clock);
  return {
    azimuth_deg: azimuth,
    altitude_deg: altitude,
    dance_deg: danceDeg(bearing, azimuth),
    run_s: run,
    back_s: backS(distance),
    run_sd_s: sd,
    from_m: distanceOfM(run - sd),
    to_m: distanceOfM(run + sd),
    aside_m: apartM(distance, SPREAD_DEG),
    turn_deg: turn,
    stale_m: apartM(distance, turn),
  };
}

/** How far the guess at `distanceM` and `bearingDeg` lies from the flowers. */
export function miss(flowers: Flowers, distanceM: number, bearingDeg: number): Miss {
  checkPlace(flowers.distance_m, flowers.bearing_deg);
  checkPlace(distanceM, bearingDeg);
  const aside = halfTurn(bearingDeg - flowers.bearing_deg);
  const d = flowers.distance_m;
  const apart = Math.sqrt((distanceM - d) ** 2 + 4 * distanceM * d * Math.sin((aside * RAD) / 2) ** 2);
  const inTime = Math.abs(runS(distanceM) - runS(d)) <= runSdS(d);
  return {
    aside_deg: aside,
    beyond_m: distanceM - d,
    apart_m: apart,
    inside: inTime && Math.abs(aside) <= SPREAD_DEG,
  };
}
