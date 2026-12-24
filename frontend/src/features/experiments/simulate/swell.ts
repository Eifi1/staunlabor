/**
 * The long waves that come first, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wave_dispersion.py` — how long and how fast waves
 * are on deep water, when each period reaches the beach, the storm's distance and day from
 * two readings with their rounding, and a set made of two waves — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the days run and the crests move at once, and the drawings follow. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const G = 9.81;
export const DAY_S = 86_400;
export const SHORTEST_S = 8;
export const TENTHS = 10;
export const LEAST_KM = 500;
export const MOST_KM = 15_000;
export const MOST_DAYS = 60;
export const LEAST_LONGEST_S = 12;
export const MOST_LONGEST_S = 22;
export const LEAST_GAP_H = 6;
export const MOST_GAP_H = 96;
export const LEAST_SET = 5;
export const MOST_SET = 20;

export type Stage = "calm" | "first" | "both" | "over";

/** The engine's `Setup`: the storm, the day, the longest swell, the hours between the readings; the set close up. */
export interface Setup {
  distance_km: number;
  days: number;
  longest_s: number;
  gap_h: number;
  period_s: number;
  set_waves: number;
}

/** The engine's `Reckoned`: what two readings at the beach say of the storm. */
export interface Reckoned {
  early_s: number;
  late_s: number;
  km: number | null;
  least_km: number;
  most_km: number | null;
  days: number | null;
}

/** The engine's `SwellFigures`. */
export interface SwellFigures {
  first_d: number;
  last_d: number;
  stage: Stage;
  front_km: number;
  rear_km: number;
  now_s: number | null;
  a_minute: number | null;
  reckoned: Reckoned | null;
  length_m: number;
  crest_ms: number;
  set_ms: number;
  set_m: number;
  waves_seen: number;
  set_s: number;
  crest_life_s: number;
}

const within = (x: number, least: number, most: number) => Number.isFinite(x) && x >= least && x <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.distance_km, LEAST_KM, MOST_KM)) throw new Error(`the storm is ${LEAST_KM} to ${MOST_KM} km away`);
  if (!within(s.days, 0, MOST_DAYS)) throw new Error(`the days since the storm are naught to ${MOST_DAYS}`);
  if (!within(s.longest_s, LEAST_LONGEST_S, MOST_LONGEST_S)) {
    throw new Error(`the longest swell has ${LEAST_LONGEST_S} to ${MOST_LONGEST_S} s`);
  }
  if (!within(s.gap_h, LEAST_GAP_H, MOST_GAP_H)) {
    throw new Error(`the readings are ${LEAST_GAP_H} to ${MOST_GAP_H} hours apart`);
  }
  if (!within(s.period_s, SHORTEST_S, MOST_LONGEST_S)) {
    throw new Error(`a set's waves have ${SHORTEST_S} to ${MOST_LONGEST_S} s`);
  }
  if (!within(s.set_waves, LEAST_SET, MOST_SET)) throw new Error(`a set has ${LEAST_SET} to ${MOST_SET} waves`);
}

function lengthM(periodS: number): number {
  return (G * periodS * periodS) / (2 * Math.PI);
}

function crestMs(periodS: number): number {
  return (G * periodS) / (2 * Math.PI);
}

function groupMs(periodS: number): number {
  return (G * periodS) / (4 * Math.PI);
}

/** When swell of one period comes, days after the storm. */
export function arrivalD(distanceKm: number, periodS: number): number {
  return (1000 * distanceKm) / groupMs(periodS) / DAY_S;
}

/** Which period comes so many days after the storm, s. */
export function periodAt(distanceKm: number, days: number): number {
  return (4 * Math.PI * 1000 * distanceKm) / (G * days * DAY_S);
}

function read(periodS: number): number {
  return Math.floor(periodS * TENTHS + 0.5) / TENTHS;
}

function stormKm(rise: number, gapH: number): number {
  return (G * 3600 * gapH) / (4 * Math.PI * rise) / 1000;
}

export function reckon(earlyS: number, lateS: number, gapH: number): Reckoned {
  const early = read(earlyS);
  const late = read(lateS);
  const half = 0.5 / TENTHS;
  const apart = Math.round((early - late) * TENTHS);
  const rise = 1 / late - 1 / early;
  return {
    early_s: early,
    late_s: late,
    km: apart >= 1 ? stormKm(rise, gapH) : null,
    least_km: stormKm(1 / (late - half) - 1 / (early + half), gapH),
    most_km: apart >= 2 ? stormKm(1 / (late + half) - 1 / (early - half), gapH) : null,
    days: apart >= 1 ? gapH / 24 / late / rise : null,
  };
}

/** The set's two waves as their mean and half their difference: ω, δω, k, δk. */
function pair(s: Setup): [number, number, number, number] {
  const omega = (2 * Math.PI) / s.period_s;
  const dOmega = omega / (2 * s.set_waves);
  const long = (omega - dOmega) ** 2 / G;
  const short = (omega + dOmega) ** 2 / G;
  return [omega, dOmega, (short + long) / 2, (short - long) / 2];
}

/** The water at a place and a moment, −1 to 1, and the set's outline there. */
export function level(s: Setup, xM: number, seconds: number): [number, number] {
  const [omega, dOmega, k, dK] = pair(s);
  const outline = Math.cos(dK * xM - dOmega * seconds);
  return [outline * Math.cos(k * xM - omega * seconds), Math.abs(outline)];
}

/** How far the crest and the middle of the set that were together at the start have run, m. */
export function marked(s: Setup, seconds: number): [number, number] {
  const [omega, dOmega, k, dK] = pair(s);
  return [(omega / k) * seconds, (dOmega / dK) * seconds];
}

function stageOf(s: Setup, first: number, last: number): Stage {
  if (s.days < first) return "calm";
  if (s.days > last) return "over";
  return s.days - s.gap_h / 24 < first ? "first" : "both";
}

export function figures(s: Setup): SwellFigures {
  checkSetup(s);
  const first = arrivalD(s.distance_km, s.longest_s);
  const last = arrivalD(s.distance_km, SHORTEST_S);
  const stage = stageOf(s, first, last);
  const here = stage === "first" || stage === "both";
  const now = here ? periodAt(s.distance_km, s.days) : null;
  const [omega, dOmega, k, dK] = pair(s);
  const setM = Math.PI / dK;
  const setMs = dOmega / dK;
  return {
    first_d: first,
    last_d: last,
    stage,
    front_km: (groupMs(s.longest_s) * s.days * DAY_S) / 1000,
    rear_km: (groupMs(SHORTEST_S) * s.days * DAY_S) / 1000,
    now_s: now,
    a_minute: now === null ? null : 60 / now,
    reckoned:
      now !== null && stage === "both" ? reckon(periodAt(s.distance_km, s.days - s.gap_h / 24), now, s.gap_h) : null,
    length_m: lengthM(s.period_s),
    crest_ms: crestMs(s.period_s),
    set_ms: setMs,
    set_m: setM,
    waves_seen: (setM * k) / (2 * Math.PI),
    set_s: Math.PI / dOmega,
    crest_life_s: setM / (omega / k - setMs),
  };
}
