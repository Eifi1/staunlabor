/**
 * Two states of one ocean, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thermohaline.py` — the flow between the two boxes, the fresh water it carries
 * back, both ends of the stretch with two states, the rests, the years in Runge and Kutta's steps and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the fresh water grows and falls under the reader's hand and the drawing follows frame by frame. Not ported:
 * the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

import { rk4, type Rhs } from "./numerics";

const ALPHA_K = 1.7e-4;
const BETA_PSU = 0.8e-3;
export const SALT_PSU = 35.0;
const BOX_M3 = 1e17;
const FLOW_SV_K = 1.0;
export const BRAKE_SV_PSU = (FLOW_SV_K * BETA_PSU) / ALPHA_K;
const SVERDRUP_M3_S = 1e6;
const YEAR_S = 365.25 * 86400;
const STEP_YEARS = 2.0;
const MOST_YEARS = 100_000.0;
export const FRESH_SV: readonly [number, number] = [0.0, 1.5];
export const CONTRASTS_K: readonly [number, number] = [10.0, 25.0];
export const MIXINGS_SV: readonly [number, number] = [0.0, 6.0];
const RAMP_SV = 0.05;

/** The engine's `Sea`: the fresh water, how much warmer the warm box is, the exchange that does not ask for the density. */
export interface Sea {
  fresh_sv: number;
  contrast_k: number;
  mixing_sv: number;
}

/** Whether the fresh water falls, stays or grows. */
export type Ramp = -1 | 0 | 1;

/** The engine's `OceancurrentFigures`. */
export interface OceancurrentFigures {
  flow_sv: number;
  salt_psu: number;
  thermal_sv: number;
  weakest_sv: number;
  stop_sv: number;
  restart_sv: number;
  running_sv: number | null;
  tipping_sv: number | null;
  stopped_sv: number | null;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Sea.__post_init__`: the same bounds, the same refusals. */
function checkSea(sea: Sea): void {
  const refuse = (what: string, [low, high]: readonly [number, number]) => {
    throw new Error(`${what} is ${low} to ${high}`);
  };
  if (!within(sea.fresh_sv, FRESH_SV)) refuse("the fresh water, Sv,", FRESH_SV);
  if (!within(sea.contrast_k, CONTRASTS_K)) refuse("the boxes' difference in temperature, degrees,", CONTRASTS_K);
  if (!within(sea.mixing_sv, MIXINGS_SV)) refuse("the other exchange, Sv,", MIXINGS_SV);
}

function saltOk(salt: number): void {
  if (!within(salt, [0, SALT_PSU])) throw new Error(`the boxes' difference in salt is 0 to ${SALT_PSU} g/kg`);
}

export function flowSv(sea: Sea, salt: number): number {
  return FLOW_SV_K * sea.contrast_k - BRAKE_SV_PSU * salt;
}

export function carriedSv(sea: Sea, salt: number): number {
  return ((Math.abs(flowSv(sea, salt)) + sea.mixing_sv) * salt) / SALT_PSU;
}

function stopSv(sea: Sea): number {
  return (FLOW_SV_K * sea.contrast_k + sea.mixing_sv) ** 2 / (4 * BRAKE_SV_PSU * SALT_PSU);
}

function restartSv(sea: Sea): number {
  return (sea.mixing_sv * FLOW_SV_K * sea.contrast_k) / (BRAKE_SV_PSU * SALT_PSU);
}

/** The flows at which the sea can rest: running, the tipping point between, stopped. */
function restsSv(sea: Sea): [number | null, number | null, number | null] {
  const thermal = FLOW_SV_K * sea.contrast_k;
  const load = BRAKE_SV_PSU * SALT_PSU * sea.fresh_sv;
  const middle = (thermal - sea.mixing_sv) / 2;
  const half = (thermal + sea.mixing_sv) / 2;
  const runs = sea.fresh_sv <= stopSv(sea);
  const stands = sea.fresh_sv >= restartSv(sea);
  const root = Math.sqrt(Math.max(0, half * half - load));
  return [
    runs ? middle + root : null,
    runs && stands ? middle - root : null,
    stands ? half - Math.sqrt(middle * middle + load) : null,
  ];
}

export function restPsu(sea: Sea, salt: number): number {
  checkSea(sea);
  saltOk(salt);
  const [running, tipping, stopped] = restsSv(sea);
  const falls = running === null || (tipping !== null && flowSv(sea, salt) < tipping);
  return (FLOW_SV_K * sea.contrast_k - ((falls ? stopped : running) ?? 0)) / BRAKE_SV_PSU;
}

export function advance(sea: Sea, salt: number, years: number, ramp: Ramp): [number, number] {
  checkSea(sea);
  saltOk(salt);
  if (!within(years, [0, MOST_YEARS])) throw new Error(`the time is 0 to ${MOST_YEARS} years`);
  if (![-1, 0, 1].includes(ramp)) throw new Error("the fresh water falls, stays or grows: -1, 0 or 1");
  const fresh = (t: number) => Math.min(FRESH_SV[1], Math.max(FRESH_SV[0], sea.fresh_sv + (ramp * RAMP_SV * t) / 1000));
  const pace = (2 * SALT_PSU * SVERDRUP_M3_S * YEAR_S) / BOX_M3;
  const rate: Rhs = (t, y) => [pace * (fresh(t) - carriedSv(sea, y[0]))];
  const steps = Math.ceil(years / STEP_YEARS);
  let y = [salt];
  for (let i = 0; i < steps; i += 1) y = rk4(rate, (i * years) / steps, y, years / steps);
  return [fresh(years), y[0]];
}

export function figures(sea: Sea, salt: number): OceancurrentFigures {
  checkSea(sea);
  saltOk(salt);
  const [running, tipping, stopped] = restsSv(sea);
  const thermal = FLOW_SV_K * sea.contrast_k;
  return {
    flow_sv: flowSv(sea, salt),
    salt_psu: salt,
    thermal_sv: thermal,
    weakest_sv: (thermal - sea.mixing_sv) / 2,
    stop_sv: stopSv(sea),
    restart_sv: restartSv(sea),
    running_sv: running,
    tipping_sv: tipping,
    stopped_sv: stopped,
  };
}
