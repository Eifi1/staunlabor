/**
 * The sundial you stand in, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/analemmatic_sundial.py` — the
 * analemmatic dial in Winterthur, the Sun by the USNO's approximate solar
 * coordinates, the Swiss clock — held to it by `simulate.test.ts`.
 *
 * Closed forms, nothing stepped: the page answers a slider at once and draws
 * a whole year for its charts. A change to the model is made in Python first.
 */

import { TO_DEG, TO_RAD, pyMod } from "./python";

// Not ported: Winterthur's coordinates, which come with the defaults' dial;
// the zone's meridian and the least hand that reaches the ellipse, which only
// the engine's tests and checks read.

export const DEG_PER_HOUR = 15.0;
export const FIRST_YEAR = 1996;
export const LAST_YEAR = 2100;
export const MARCH = 3;
export const OCTOBER = 10;
export const CLOCK_ROUNDS = 4;

const MONTH_STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** The dial and its pointer, as the engine's `Dial`. */
export interface Dial {
  half_width_m: number;
  hand_m: number;
  latitude_deg: number;
  longitude_deg: number;
}

/** A day of a year and the Swiss clock's time, as the engine's `Moment`. */
export interface Moment {
  year: number;
  day: number;
  clock_h: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Dial`, with its refusals. */
export function makeDial(d: Dial): Dial {
  if (!within(d.half_width_m, 0.5, 10)) throw new Error("the ellipse is 0.5 to 10 m from its middle to its east end");
  if (!within(d.hand_m, 0.3, 5)) throw new Error("the hand is 0.3 to 5 m above the ground");
  if (!within(d.latitude_deg, 25, 80)) throw new Error("the dial lies between 25° and 80° north");
  if (!within(d.longitude_deg, -180, 180)) throw new Error("a longitude lies between −180° and 180°");
  return d;
}

/** The engine's `Moment`, with its refusals. */
export function makeMoment(m: Moment): Moment {
  if (!Number.isInteger(m.year) || !within(m.year, FIRST_YEAR, LAST_YEAR))
    throw new Error(`the year lies from ${FIRST_YEAR} to ${LAST_YEAR}`);
  if (!Number.isInteger(m.day) || !within(m.day, 1, daysInYear(m.year)))
    throw new Error("the day is one of the year's");
  if (!within(m.clock_h, 0, 24)) throw new Error("the clock shows 0 to 24 h");
  return m;
}

// ── the calendar and the clock ──────────────────────────────────────────────

export function isLeap(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInYear(year: number): number {
  return isLeap(year) ? 366 : 365;
}

function leapsBefore(year: number): number {
  const y = year - 1;
  return Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400);
}

export function daysToYear(year: number): number {
  return 365 * (year - 2000) + leapsBefore(year) - leapsBefore(2000);
}

export function monthStart(year: number, month: number): number {
  return MONTH_STARTS[month - 1] + (month > 2 && isLeap(year) ? 1 : 0) + 1;
}

export function weekday(year: number, day: number): number {
  return pyMod(daysToYear(year) + day - 1 + 6, 7);
}

export function lastSunday(year: number, month: number): number {
  const last = month < 12 ? monthStart(year, month + 1) - 1 : daysInYear(year);
  return last - weekday(year, last);
}

export function summerTime(year: number, day: number): boolean {
  return lastSunday(year, MARCH) <= day && day < lastSunday(year, OCTOBER);
}

export function zoneH(year: number, day: number): number {
  return summerTime(year, day) ? 2.0 : 1.0;
}

export function daysSinceJ2000(year: number, day: number, utH: number): number {
  return daysToYear(year) + (day - 1) + utH / 24 - 0.5;
}

// ── the Sun ─────────────────────────────────────────────────────────────────

/** 0–360°: JavaScript's `%` is C's `fmod`, exact, as the engine's. */
function turn(deg: number): number {
  const r = deg % 360.0;
  return r < 0 ? r + 360.0 : r;
}

function halfTurn(deg: number): number {
  const r = turn(deg);
  return r >= 180.0 ? r - 360.0 : r;
}

export interface Sun {
  mean_anomaly_deg: number;
  mean_longitude_deg: number;
  ecliptic_longitude_deg: number;
  obliquity_deg: number;
  right_ascension_deg: number;
  declination_deg: number;
  equation_of_time_min: number;
}

export function sun(d: number): Sun {
  const g = turn(357.529 + 0.98560028 * d);
  const q = turn(280.459 + 0.98564736 * d);
  const gRad = g * TO_RAD;
  const ecliptic = turn(q + 1.915 * Math.sin(gRad) + 0.02 * Math.sin(2 * gRad));
  const tilt = 23.439 - 0.00000036 * d;
  const lam = ecliptic * TO_RAD;
  const eps = tilt * TO_RAD;
  const alpha = turn(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * TO_DEG);
  const delta = Math.asin(Math.sin(eps) * Math.sin(lam)) * TO_DEG;
  const minutes = (halfTurn(q - alpha) * 60) / DEG_PER_HOUR;
  return {
    mean_anomaly_deg: g,
    mean_longitude_deg: q,
    ecliptic_longitude_deg: ecliptic,
    obliquity_deg: tilt,
    right_ascension_deg: alpha,
    declination_deg: delta,
    equation_of_time_min: minutes,
  };
}

/** The Sun's altitude and azimuth (from north through east), degrees. */
export function skyPosition(dial: Dial, hourAngleDeg: number, declinationDeg: number): [number, number] {
  const h = hourAngleDeg * TO_RAD;
  const dec = declinationDeg * TO_RAD;
  const phi = dial.latitude_deg * TO_RAD;
  const altitude = Math.asin(Math.cos(h) * Math.cos(dec) * Math.cos(phi) + Math.sin(dec) * Math.sin(phi)) * TO_DEG;
  const azimuth = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(h)) * TO_DEG;
  return [altitude, turn(azimuth)];
}

// ── the dial ────────────────────────────────────────────────────────────────

export function hourPoint(dial: Dial, hourAngleDeg: number): [number, number] {
  const h = hourAngleDeg * TO_RAD;
  const m = dial.half_width_m;
  return [m * Math.sin(h), m * Math.sin(dial.latitude_deg * TO_RAD) * Math.cos(h)];
}

export function dateOffsetM(dial: Dial, declinationDeg: number): number {
  return dial.half_width_m * Math.tan(declinationDeg * TO_RAD) * Math.cos(dial.latitude_deg * TO_RAD);
}

export function shadowCrossing(dial: Dial, footM: number, azimuthDeg: number): [number, number] {
  const a = azimuthDeg * TO_RAD;
  const ux = -Math.sin(a);
  const uy = -Math.cos(a);
  const m = dial.half_width_m;
  const b = m * Math.sin(dial.latitude_deg * TO_RAD);
  const quad = (ux / m) ** 2 + (uy / b) ** 2;
  const half = (footM * uy) / (b * b);
  const rest = (footM / b) ** 2 - 1;
  const s = (-half + Math.sqrt(half * half - quad * rest)) / quad;
  return [s * ux, footM + s * uy];
}

export function timeReadH(dial: Dial, xM: number, yM: number): number {
  const m = dial.half_width_m;
  const h = Math.atan2(xM / m, yM / (m * Math.sin(dial.latitude_deg * TO_RAD))) * TO_DEG;
  return turn(180.0 + h) / DEG_PER_HOUR;
}

// ── a moment on the dial ────────────────────────────────────────────────────

/** The engine's `Reading`. */
export interface Reading {
  clock_h: number;
  zone_h: number;
  summer: boolean;
  d: number;
  equation_of_time_min: number;
  declination_deg: number;
  mean_local_h: number;
  true_local_h: number;
  lead_min: number;
  hour_angle_deg: number;
  altitude_deg: number;
  azimuth_deg: number;
  foot_m: number;
  shadow_m: number | null;
  tip: [number, number] | null;
  crossing: [number, number] | null;
  time_read_h: number | null;
  reaches: boolean;
}

function localH(dial: Dial, moment: Moment, zone: number): number {
  return turn((moment.clock_h - zone + dial.longitude_deg / DEG_PER_HOUR) * DEG_PER_HOUR) / DEG_PER_HOUR;
}

/** What the shadow does with the Sun up: its length, its end, where its line
 *  crosses the ellipse and what it reads there. */
function shadowOf(dial: Dial, foot: number, altitude: number, azimuth: number) {
  const shadow = dial.hand_m / Math.tan(altitude * TO_RAD);
  const a = azimuth * TO_RAD;
  const tip: [number, number] = [-shadow * Math.sin(a), foot - shadow * Math.cos(a)];
  const crossing = shadowCrossing(dial, foot, azimuth);
  const read = timeReadH(dial, crossing[0], crossing[1]);
  const reaches = shadow >= Math.hypot(crossing[0], crossing[1] - foot);
  return { shadow_m: shadow, tip, crossing, time_read_h: read, reaches };
}

export function reading(dial: Dial, moment: Moment): Reading {
  const zone = zoneH(moment.year, moment.day);
  const d = daysSinceJ2000(moment.year, moment.day, moment.clock_h - zone);
  const s = sun(d);
  const mean = localH(dial, moment, zone);
  const trueH = turn((mean + s.equation_of_time_min / 60) * DEG_PER_HOUR) / DEG_PER_HOUR;
  const hourAngle = halfTurn((trueH - 12) * DEG_PER_HOUR);
  const [altitude, azimuth] = skyPosition(dial, hourAngle, s.declination_deg);
  const foot = dateOffsetM(dial, s.declination_deg);
  const lead = (halfTurn((moment.clock_h - trueH) * DEG_PER_HOUR) * 60) / DEG_PER_HOUR;
  const down = { shadow_m: null, tip: null, crossing: null, time_read_h: null, reaches: false };
  return {
    clock_h: moment.clock_h,
    zone_h: zone,
    summer: zone === 2.0,
    d,
    equation_of_time_min: s.equation_of_time_min,
    declination_deg: s.declination_deg,
    mean_local_h: mean,
    true_local_h: trueH,
    lead_min: lead,
    hour_angle_deg: hourAngle,
    altitude_deg: altitude,
    azimuth_deg: azimuth,
    foot_m: foot,
    ...(altitude > 0 ? shadowOf(dial, foot, altitude, azimuth) : down),
  };
}

export function clockForH(dial: Dial, year: number, day: number, trueH: number): number {
  const zone = zoneH(year, day);
  const base = trueH + zone - dial.longitude_deg / DEG_PER_HOUR;
  let clock = base;
  for (let i = 0; i < CLOCK_ROUNDS; i++) {
    clock = base - sun(daysSinceJ2000(year, day, clock - zone)).equation_of_time_min / 60;
  }
  return clock;
}

/** The engine's `DayPoint`. */
export interface DayPoint {
  day: number;
  noon_clock_h: number;
  equation_of_time_min: number;
  declination_deg: number;
}

export function yearCurve(dial: Dial, year: number): DayPoint[] {
  const points: DayPoint[] = [];
  for (let day = 1; day <= daysInYear(year); day++) {
    const noon = clockForH(dial, year, day, 12.0);
    const s = sun(daysSinceJ2000(year, day, noon - zoneH(year, day)));
    points.push({
      day,
      noon_clock_h: noon,
      equation_of_time_min: s.equation_of_time_min,
      declination_deg: s.declination_deg,
    });
  }
  return points;
}

/** The Swiss clock's date and time at a moment of the browser's clock
 *  (milliseconds since 1970, UTC): the day's zone by the engine's rule. Not in
 *  the engine, which never asks what time it is. */
export function momentAt(ms: number): Moment {
  const atZone = (zone: number) => {
    const t = new Date(ms + zone * 3_600_000);
    const year = t.getUTCFullYear();
    const day = Math.floor((Date.UTC(year, t.getUTCMonth(), t.getUTCDate()) - Date.UTC(year, 0, 1)) / 86_400_000) + 1;
    const clock = t.getUTCHours() + t.getUTCMinutes() / 60;
    return { year, day, clock_h: clock };
  };
  const winter = atZone(1);
  return zoneH(winter.year, winter.day) === 2 ? atZone(2) : winter;
}
