/**
 * Seeing with the ears, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bat_echolocation.py` — the echo's delay, its level
 * and whether it is heard, how much higher it comes back, every call of a chase, and how
 * far each pitch carries — held to it by `simulate.test.ts`.
 *
 * Why here: the bat flies and the figures follow it at sixty frames a second. A change to
 * the model is made in Python first.
 */

const AIR_C = 15;
const AIR_HUMIDITY = 80;
export const SOUND_MS = 331.3 * Math.sqrt(1 + AIR_C / 273.15);
const REF_M = 0.1;
export const THRESHOLD_DB = 20;
const SEARCH_S = 0.1;
const WAIT = 3;
export const MOST_HZ = 170;
const LONGEST_CALL_S = 0.0056;
const CALL_SHARE = 0.5;
export const CATCH_M = 0.1;
const LEAST_M = 0.1;
export const MOST_M = 6;
export const LEAST_SPEED = 1;
export const MOST_SPEED = 10;
export const LEAST_KHZ = 10;
export const MOST_KHZ = 120;
export const LEAST_MM = 2;
export const MOST_MM = 40;
export const LEAST_DB = 100;
export const MOST_DB = 140;
export const COURSE_KHZ = [4, 160] as const;
const COURSE_STEPS = 60;
const FARTHEST_M = 1000;

/** The engine's `Hunt`: a bat on its way to an insect, and how it calls. */
export interface Hunt {
  distance_m: number;
  speed_ms: number;
  pitch_khz: number;
  prey_mm: number;
  level_db: number;
}

/** The engine's `EchoFigures`. */
export interface EchoFigures {
  delay_ms: number;
  wave_mm: number;
  strength_db: number;
  echo_db: number;
  heard: boolean;
  range_m: number;
  shift_khz: number;
  rate_hz: number;
  clear_m: number;
}

/** The engine's `Call`. */
export interface Call {
  at_s: number;
  distance_m: number;
  delay_s: number;
  length_s: number;
  heard: boolean;
}

/** The engine's `Chase`. */
export interface Chase {
  calls: Call[];
  end_s: number;
  caught: boolean;
}

function within(value: number, least: number, most: number, words: string): void {
  if (!(value >= least && value <= most)) {
    throw new Error(words.replace("{}", String(least)).replace("{}", String(most)));
  }
}

const checkPrey = (mm: number) => within(mm, LEAST_MM, MOST_MM, "the insect is {} to {} mm large");
const checkLevel = (db: number) => within(db, LEAST_DB, MOST_DB, "the call is {} to {} dB loud");

function checkHunt(hunt: Hunt): void {
  within(hunt.distance_m, LEAST_M, MOST_M, "the insect is {} to {} m away");
  within(hunt.speed_ms, LEAST_SPEED, MOST_SPEED, "the two near each other at {} to {} m/s");
  within(hunt.pitch_khz, LEAST_KHZ, MOST_KHZ, "the call is {} to {} kHz high");
  checkPrey(hunt.prey_mm);
  checkLevel(hunt.level_db);
}

/** The night air's absorption of a pure tone, dB a metre, at sea level: ISO 9613-1. */
export function airDbPerM(khz: number): number {
  const t = AIR_C + 273.15;
  const f2 = (1000 * khz) ** 2;
  const warm = t / 293.15;
  const h = AIR_HUMIDITY * 10 ** (-6.8346 * (273.16 / t) ** 1.261 + 4.6151);
  const frO = 24 + (4.04e4 * h * (0.02 + h)) / (0.391 + h);
  const frN = warm ** -0.5 * (9 + 280 * h * Math.exp(-4.17 * (warm ** (-1 / 3) - 1)));
  const oxygen = (0.01275 * Math.exp(-2239.1 / t)) / (frO + f2 / frO);
  const nitrogen = (0.1068 * Math.exp(-3352.0 / t)) / (frN + f2 / frN);
  return 8.686 * f2 * (1.84e-11 * warm ** 0.5 + warm ** -2.5 * (oxygen + nitrogen));
}

/** The target strength of a hard ball, dB, 10 cm from it. */
function strengthDb(khz: number, preyMm: number): number {
  const a = preyMm / 2000;
  const ka2 = ((2 * Math.PI * 1000 * khz * a) / SOUND_MS) ** 2;
  const back = ((a / 2) * ((5 / 3) * ka2)) / Math.sqrt(1 + ((5 / 3) * ka2) ** 2);
  return 20 * Math.log10(back / REF_M);
}

/** What a sound loses on a way from 10 cm to `metres`, the air taking `air` dB a metre. */
function lossDb(metres: number, air: number): number {
  return 20 * Math.log10(metres / REF_M) + air * (metres - REF_M);
}

/** How far a sound comes that may lose `spareDb`: `ways` = 1 one way, 2 there and back. */
function reachM(spareDb: number, ways: number, air: number): number {
  let near = REF_M;
  let far = FARTHEST_M;
  if (spareDb <= 0) return near;
  for (let i = 0; i < 60; i += 1) {
    const middle = (near + far) / 2;
    if (ways * lossDb(middle, air) <= spareDb) near = middle;
    else far = middle;
  }
  return near;
}

/** How near the insect must be for its echo to be heard. */
function rangeM(khz: number, preyMm: number, levelDb: number): number {
  return reachM(levelDb + strengthDb(khz, preyMm) - THRESHOLD_DB, 2, airDbPerM(khz));
}

/** The time from a call to its echo, for a bat that flies towards the echo. */
function delayS(distanceM: number, speedMs: number): number {
  return (2 * distanceM) / (SOUND_MS + speedMs);
}

/** The time from one call to the next. */
export function pauseS(distanceM: number, speedMs: number, heard: boolean): number {
  if (!heard) return SEARCH_S;
  return Math.min(SEARCH_S, Math.max(1 / MOST_HZ, WAIT * delayS(distanceM, speedMs)));
}

/** The call and its echo with the bat at `hunt.distance_m`. */
export function figures(hunt: Hunt): EchoFigures {
  checkHunt(hunt);
  const { distance_m: d, speed_ms: v, pitch_khz: khz } = hunt;
  const strength = strengthDb(khz, hunt.prey_mm);
  const range = rangeM(khz, hunt.prey_mm, hunt.level_db);
  const pause = pauseS(d, v, d <= range);
  return {
    delay_ms: 1000 * delayS(d, v),
    wave_mm: SOUND_MS / khz,
    strength_db: strength,
    echo_db: hunt.level_db + strength - 2 * lossDb(d, airDbPerM(khz)),
    heard: d <= range,
    range_m: range,
    shift_khz: (khz * 2 * v) / (SOUND_MS - v),
    rate_hz: 1 / pause,
    clear_m: (SOUND_MS * pause) / 2,
  };
}

/** Every call from `hunt.distance_m` until the insect is within reach. */
export function chase(hunt: Hunt): Chase {
  checkHunt(hunt);
  const v = hunt.speed_ms;
  const range = rangeM(hunt.pitch_khz, hunt.prey_mm, hunt.level_db);
  const calls: Call[] = [];
  let at = 0;
  let d = hunt.distance_m;
  while (d > CATCH_M) {
    const heard = d <= range;
    const delay = delayS(d, v);
    calls.push({
      at_s: at,
      distance_m: d,
      delay_s: delay,
      length_s: Math.min(LONGEST_CALL_S, CALL_SHARE * delay),
      heard,
    });
    at += pauseS(d, v, heard);
    d = hunt.distance_m - v * at;
  }
  return { calls, end_s: (hunt.distance_m - CATCH_M) / v, caught: calls.some((call) => call.heard) };
}

/** The last call given `clock` seconds into a chase; the first before any. */
export function lastCall(calls: readonly Call[], clock: number): Call {
  let last = calls[0];
  for (const call of calls) if (call.at_s <= clock) last = call;
  return last;
}

/** How far away an insect of this size is heard, over the pitch of the call: kHz and m. */
export function pitchCourse(preyMm: number, levelDb: number): [number, number][] {
  checkPrey(preyMm);
  checkLevel(levelDb);
  const [low, high] = COURSE_KHZ;
  return Array.from({ length: COURSE_STEPS + 1 }, (_, i) => {
    const khz = low * (high / low) ** (i / COURSE_STEPS);
    return [khz, rangeM(khz, preyMm, levelDb)];
  });
}
