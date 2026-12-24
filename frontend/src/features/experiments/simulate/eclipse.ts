/**
 * Not an eclipse every month, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eclipse_seasons.py` — every new moon
 * of the century by Meeus's short series, how far the moon's shadow passes from
 * the earth's middle, the kind of eclipse it brings, the bars of the trick and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the shadow crosses the drawing sixty times a second, and the tilt's
 * slider reckons the century's 1237 new moons anew at every step. Closed forms,
 * no time steps. Not ported: the season and the saros's shift, which only the
 * page's sentences and the checks name. A change to the model is made in Python
 * first.
 */

export const TILT_DEG = 5.145;
export const MOST_TILT_DEG = 6.0;
export const FIRST_MOON = 13;
export const LAST_MOON = 1249;
export const MOONS_A_CENTURY = 1236.85;
export const SYNODIC_D = 29.530588861;
export const NODE_STEP_DEG = 390.67050284;
export const ANOMALY_STEP_DEG = 385.81693528;
export const EARTH_RADIUS_KM = 6378.14;
export const PENUMBRA_OVER = 0.5461;
export const CENTRAL = 0.9972;
export const TOUCH = 1.5433;
export const NARROWS = 0.00464;
export const MOON_KM = 384_400.0;
export const AU_KM = 149_597_870.7;
export const SUN_RADIUS_KM = 695_700.0;
export const MOON_RADIUS_KM = 1737.15;
export const KINDS = ["partial", "annular", "hybrid", "total"] as const;
export const BIN = 0.5;
export const SIDE_BINS = 14;

export type Kind = (typeof KINDS)[number];

/** The engine's `Setup`: the new moon, by Meeus's count, and the tilt of the moon's path, degrees. */
export interface Setup {
  moon: number;
  tilt_deg: number;
}

/** The engine's `Passing`: one new moon, its shadow going past the earth or over it. */
export interface Passing {
  moon: number;
  /** When its axis is nearest the earth's middle, Julian day in terrestrial time. */
  jde: number;
  /** Its distance then, north positive, and the umbra's radius there, earth radii. */
  gamma: number;
  u: number;
  kind: Kind | null;
  /** The way's slope against the earth's plane, radians, and the speed, earth radii an hour. */
  slope: number;
  speed: number;
}

/** The engine's `EclipseFigures`. */
export interface EclipseFigures {
  passing: Passing;
  year: number;
  month: number;
  day: number;
  hour: number;
  gap_km: number;
  hours: number | null;
  ground_km: number | null;
  next_moon: number | null;
  next_d: number | null;
  year_count: number;
  century_count: number;
  kinds: Record<Kind, number>;
}

const { sin, cos, abs, floor } = Math;
/** As Python's `math.radians`: by the factor, to the same bit. */
const radians = (deg: number) => deg * (Math.PI / 180);

/** The engine's `_series`: `T`, `E`, and `M`, `M′`, `F`, `Ω` in radians at new moon `k`. */
function series(k: number): { t: number; e: number; m: number; mp: number; f: number; o: number } {
  const t = k / MOONS_A_CENTURY;
  const m = 2.5534 + 29.1053567 * k - 0.0000014 * t * t - 0.00000011 * t ** 3;
  const mp = 201.5643 + ANOMALY_STEP_DEG * k + 0.0107582 * t * t + 0.00001238 * t ** 3 - 0.000000058 * t ** 4;
  const f = 160.7108 + NODE_STEP_DEG * k - 0.0016118 * t * t - 0.00000227 * t ** 3 + 0.000000011 * t ** 4;
  const o = 124.7746 - 1.56375588 * k + 0.0020672 * t * t + 0.00000215 * t ** 3;
  const e = 1 - 0.002516 * t - 0.0000074 * t * t;
  return { t, e, m: radians(m), mp: radians(mp), f: radians(f), o: radians(o) };
}

/** When the shadow's axis is nearest the earth's middle: Julian day, terrestrial time. */
function nearestJde(k: number, f1: number): number {
  const { t, e, m, mp, o } = series(k);
  const a1 = radians(299.77 + 0.107408 * k - 0.009173 * t * t);
  const mean = 2451550.09766 + SYNODIC_D * k + 0.00015437 * t * t - 0.00000015 * t ** 3 + 0.00000000073 * t ** 4;
  return (
    mean -
    0.4075 * sin(mp) +
    0.1721 * sin(m) * e +
    0.0161 * sin(2 * mp) -
    0.0097 * sin(2 * f1) +
    0.0073 * sin(mp - m) * e -
    0.005 * sin(mp + m) * e -
    0.0023 * sin(mp - 2 * f1) +
    0.0021 * sin(2 * m) * e +
    0.0012 * sin(mp + 2 * f1) +
    0.0006 * sin(2 * mp + m) * e -
    0.0004 * sin(3 * mp) -
    0.0003 * sin(m + 2 * f1) * e +
    0.0003 * sin(a1) -
    0.0002 * sin(m - 2 * f1) * e -
    0.0002 * sin(2 * mp - m) * e -
    0.0002 * sin(o)
  );
}

/** Meeus's kinds: what a shadow whose axis passes at `gamma` with an umbra of radius `u` brings. */
function kindOf(gamma: number, u: number): Kind | null {
  const off = abs(gamma);
  if (off > TOUCH + u) return null;
  if (off >= CENTRAL + abs(u)) return "partial";
  if (u < 0) return "total";
  // Between 0 and 0.0047 the globe's bulge may still reach the umbra's tip.
  if (u <= 0.0047 && off < CENTRAL && u < NARROWS * Math.sqrt(1 - gamma * gamma)) return "hybrid";
  return "annular";
}

function checked(k: number, tiltDeg: number): void {
  if (!(Number.isInteger(k) && k >= FIRST_MOON && k <= LAST_MOON)) {
    throw new Error(`the new moons run from ${FIRST_MOON} to ${LAST_MOON}`);
  }
  if (!(Number.isFinite(tiltDeg) && tiltDeg >= 0 && tiltDeg <= MOST_TILT_DEG)) {
    throw new Error(`the moon's path is tilted 0 to ${MOST_TILT_DEG} degrees`);
  }
}

/** The shadow at new moon `k`, on a path tilted `tiltDeg`. */
export function passing(k: number, tiltDeg: number = TILT_DEG): Passing {
  checked(k, tiltDeg);
  const { e, m, mp, f, o } = series(k);
  const f1 = f - radians(0.02665) * sin(o);
  const p =
    0.207 * sin(m) * e +
    0.0024 * sin(2 * m) * e -
    0.0392 * sin(mp) +
    0.0116 * sin(2 * mp) -
    0.0073 * sin(mp + m) * e +
    0.0067 * sin(mp - m) * e +
    0.0118 * sin(2 * f1);
  const q =
    5.2207 -
    0.0048 * cos(m) * e +
    0.002 * cos(2 * m) * e -
    0.3299 * cos(mp) -
    0.006 * cos(mp + m) * e +
    0.0041 * cos(mp - m) * e;
  const tilted = sin(radians(tiltDeg)) / sin(radians(TILT_DEG));
  const gamma = (p * cos(f1) + q * sin(f1)) * (1 - 0.0048 * abs(cos(f1))) * tilted;
  const u = 0.0059 + 0.0046 * cos(m) * e - 0.0182 * cos(mp) + 0.0004 * cos(2 * mp) - 0.0005 * cos(m + mp);
  return {
    moon: k,
    jde: nearestJde(k, f1),
    gamma,
    u,
    kind: kindOf(gamma, u),
    slope: Math.atan((NODE_STEP_DEG / 360) * Math.tan(radians(tiltDeg)) * cos(f1)),
    speed: 0.5458 + 0.04 * cos(mp),
  };
}

/** Every new moon from 2001 to 2100. */
export function century(tiltDeg: number = TILT_DEG): Passing[] {
  return Array.from({ length: LAST_MOON - FIRST_MOON + 1 }, (_, i) => passing(FIRST_MOON + i, tiltDeg));
}

/** Year, month, day and hour of a Julian day (Gregorian). */
export function calendar(jde: number): [number, number, number, number] {
  const z = floor(jde + 0.5);
  const a = floor((z - 1867216.25) / 36524.25);
  const b = z + 1 + a - floor(a / 4) + 1524;
  const c = floor((b - 122.1) / 365.25);
  const d = floor(365.25 * c);
  const n = floor((b - d) / 30.6001);
  const month = n < 14 ? n - 1 : n - 13;
  return [month > 2 ? c - 4716 : c - 4715, month, b - d - floor(30.6001 * n), (jde + 0.5 - z) * 24];
}

/** `2·√((1.5433 + u)² − γ²)/n`: from the penumbra's first touch of the earth to its last, hours. */
function hoursOnEarth(p: Passing): number | null {
  if (p.kind === null) return null;
  return (2 * Math.sqrt((TOUCH + p.u) ** 2 - p.gamma * p.gamma)) / p.speed;
}

/** `2·|u − 0.0046·√(1 − γ²)|`: how thick the umbra, or the zone behind its tip, is on the ground, km. */
function groundKm(p: Passing): number | null {
  if (p.kind === null || abs(p.gamma) >= CENTRAL) return null;
  return 2 * abs(p.u - NARROWS * Math.sqrt(1 - p.gamma * p.gamma)) * EARTH_RADIUS_KM;
}

/** `a·sin i`: how far the moon can stand above the earth's plane, earth radii. */
export function offsetRadii(tiltDeg: number = TILT_DEG): number {
  return (MOON_KM / EARTH_RADIUS_KM) * sin(radians(tiltDeg));
}

/** `r_m·d/(R_s − r_m)`: how long the moon's umbra is at the sun's mean distance, km. */
export function umbraKm(moonKm: number = MOON_KM): number {
  return (MOON_RADIUS_KM * (AU_KM - moonKm)) / (SUN_RADIUS_KM - MOON_RADIUS_KM);
}

/** The century's new moons by where the shadow passes: a row a bar from south to north, all and eclipses. */
export function bars(tiltDeg: number = TILT_DEG): [number, number][] {
  const out = Array.from({ length: 2 * SIDE_BINS }, (): [number, number] => [0, 0]);
  for (const p of century(tiltDeg)) {
    const row = out[floor(p.gamma / BIN) + SIDE_BINS];
    row[0] += 1;
    if (p.kind !== null) row[1] += 1;
  }
  return out;
}

/** The page's numbers for one new moon. */
export function figures(setup: Setup): EclipseFigures {
  checked(setup.moon, setup.tilt_deg);
  const every = century(setup.tilt_deg);
  const here = every[setup.moon - FIRST_MOON];
  const [year, month, day, hour] = calendar(here.jde);
  const eclipses = every.filter((p) => p.kind !== null);
  const coming = eclipses.find((p) => p.moon > setup.moon);
  const count = (kind: Kind) => eclipses.filter((p) => p.kind === kind).length;
  return {
    passing: here,
    year,
    month,
    day,
    hour,
    gap_km: Math.max(0, abs(here.gamma) - TOUCH - here.u) * EARTH_RADIUS_KM,
    hours: hoursOnEarth(here),
    ground_km: groundKm(here),
    next_moon: coming ? coming.moon : null,
    next_d: coming ? coming.jde - here.jde : null,
    year_count: eclipses.filter((p) => calendar(p.jde)[0] === year).length,
    century_count: eclipses.length,
    kinds: { partial: count("partial"), annular: count("annular"), hybrid: count("hybrid"), total: count("total") },
  };
}
