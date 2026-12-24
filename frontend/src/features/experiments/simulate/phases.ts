/**
 * The phases of the moon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moon_phases.py` — the lit share
 * `(1 − cos θ)/2`, the months and the eclipse year, the moon's latitude on its
 * tilted path, the earth's shadows and the eclipse limits, the new and full
 * moons with the eclipse each brings, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the moon goes round sixty times a second on the page, and the
 * drawing, the face, the year's latitudes and the figures follow the clock and
 * the sliders at once. Closed forms, no time steps. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const SIDEREAL_MONTH_D = 27.321661554;
export const DRACONIC_MONTH_D = 27.212220815;
export const SIDEREAL_YEAR_D = 365.256363004;
export const TILT_DEG = 5.145;
export const SOLAR_DAY_H = 24.0;
export const MOON_KM = 384_400.0;
export const EARTH_RADIUS_KM = 6378.14;
export const AU_KM = 149_597_870.7;
export const SUN_RADIUS_KM = 695_700.0;
export const MOON_RADIUS_KM = 1737.15;
export const MOST_TILT_DEG = 15.0;
export const MOST_D = 36_525.0;
export const AHEAD = 100;
export const YEAR_D = 365.2425;
export const NAMED_DEG = 6.0;
export const KINDS = ["solar_annular", "solar_partial", "lunar_total", "lunar_partial", "lunar_penumbral"] as const;
export const PHASES = [
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
] as const;

export type Kind = (typeof KINDS)[number];
export type Phase = (typeof PHASES)[number];

/** The engine's `Orbit`: the path's tilt, the moon's age and the sun past the node at the clock's start. */
export interface Orbit {
  tilt_deg: number;
  age_d: number;
  node_deg: number;
}

/** The engine's `Syzygy`: a new or full moon, the moon's latitude then and its eclipse. */
export interface Syzygy {
  t_d: number;
  new: boolean;
  latitude_deg: number;
  kind: Kind | null;
}

/** The engine's `PhasesFigures`. */
export interface PhasesFigures {
  age_d: number;
  lon_deg: number;
  sun_node_deg: number;
  latitude_deg: number;
  elongation_deg: number;
  lit: number;
  waxing: boolean;
  phase: Phase;
  now: Kind | null;
  next_d: number | null;
  next_kind: Kind | null;
  solar_count: number;
  lunar_count: number;
  penumbral_count: number;
  synodic_d: number;
  sidereal_d: number;
  draconic_d: number;
  eclipse_year_d: number;
  season_d: number;
  node_years: number;
  daily_deg: number;
  later_min: number;
  solar_limit_deg: number;
  lunar_limit_deg: number;
  window_d: number;
}

const finite = (x: number) => Number.isFinite(x);
/** As Python's `math.radians` and `math.degrees`: by the factor, to the same bit. */
const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
/** Python's `%` on floats: the remainder with the divisor's sign, as CPython makes it. */
const mod = (a: number, b: number) => {
  const r = a % b;
  return r !== 0 && r < 0 !== b < 0 ? r + b : r;
};
const asinDeg = (x: number) => degrees(Math.asin(x));

export function synodicMonthD(): number {
  return 1 / (1 / SIDEREAL_MONTH_D - 1 / SIDEREAL_YEAR_D);
}

export function eclipseYearD(): number {
  const s = synodicMonthD();
  return (s * DRACONIC_MONTH_D) / (s - DRACONIC_MONTH_D);
}

export function nodePeriodD(): number {
  return 1 / (1 / DRACONIC_MONTH_D - 1 / SIDEREAL_MONTH_D);
}

export function lunarDayH(): number {
  const s = synodicMonthD();
  return (SOLAR_DAY_H * s) / (s - 1);
}

/** The moon's and the sun's horizontal parallax and apparent radius, degrees. */
export function anglesDeg(): [number, number, number, number] {
  return [
    asinDeg(EARTH_RADIUS_KM / MOON_KM),
    asinDeg(EARTH_RADIUS_KM / AU_KM),
    asinDeg(MOON_RADIUS_KM / MOON_KM),
    asinDeg(SUN_RADIUS_KM / AU_KM),
  ];
}

/** The earth's umbra and penumbra at the moon's distance, their radius, degrees. */
export function shadowDeg(): [number, number] {
  const [pm, ps, , rs] = anglesDeg();
  return [ps + pm - rs, ps + pm + rs];
}

/** The moon's latitude at new or full moon under which each eclipse happens, degrees. */
export function latitudeLimits(): Record<Kind, number> {
  const [pm, ps, rm, rs] = anglesDeg();
  const [umbra, penumbra] = shadowDeg();
  return {
    solar_annular: pm - ps,
    solar_partial: pm - ps + rs + rm,
    lunar_total: umbra - rm,
    lunar_partial: umbra + rm,
    lunar_penumbral: penumbra + rm,
  };
}

/** `sin Δλ = tan β/tan i`; 90° where every new or full moon is close enough. */
export function nodeLimitDeg(latitude: number, tiltDeg: number): number {
  if (tiltDeg <= latitude) return 90.0;
  return asinDeg(Math.tan(radians(latitude)) / Math.tan(radians(tiltDeg)));
}

/** `k = (1 − cos θ)/2`. */
export function litShare(elongation: number): number {
  return (1 - Math.cos(radians(elongation))) / 2;
}

/** `cos θ = cos β·cos D`, degrees in [0, 180]. */
export function elongationDeg(lonDeg: number, latitude: number): number {
  const c = Math.cos(radians(latitude)) * Math.cos(radians(lonDeg));
  return degrees(Math.acos(Math.max(-1.0, Math.min(1.0, c))));
}

/** The engine's `phase_name`. */
export function phaseName(lonDeg: number): Phase {
  for (let k = 0; k < 4; k++) {
    if (Math.abs(mod(lonDeg - 90 * k + 180, 360) - 180) <= NAMED_DEG) return PHASES[2 * k];
  }
  return PHASES[2 * Math.floor(mod(lonDeg, 360) / 90) + 1];
}

/** The engine's `Orbit.__post_init__`: the same bounds, the same refusals. */
export function checkOrbit(orbit: Orbit): void {
  if (!(finite(orbit.tilt_deg) && orbit.tilt_deg >= 0 && orbit.tilt_deg <= MOST_TILT_DEG)) {
    throw new Error(`the moon's path is tilted 0 to ${MOST_TILT_DEG} degrees`);
  }
  if (!(finite(orbit.age_d) && orbit.age_d >= 0 && orbit.age_d <= synodicMonthD())) {
    throw new Error("the moon is 0 to 29.53 days past new moon");
  }
  if (!(finite(orbit.node_deg) && orbit.node_deg >= 0 && orbit.node_deg <= 360)) {
    throw new Error("the sun stands 0 to 360 degrees past the node");
  }
}

function moment(tD: number): void {
  if (!(finite(tD) && tD >= 0 && tD <= MOST_D)) throw new Error(`the clock runs from 0 to ${MOST_D} days`);
}

export function elongationLonDeg(orbit: Orbit, tD: number): number {
  moment(tD);
  return mod((360 * (orbit.age_d + tD)) / synodicMonthD(), 360);
}

export function sunNodeDeg(orbit: Orbit, tD: number): number {
  moment(tD);
  return mod(orbit.node_deg + (360 * tD) / eclipseYearD(), 360);
}

function latitudeOn(tiltDeg: number, pastNodeDeg: number): number {
  return degrees(Math.atan(Math.tan(radians(tiltDeg)) * Math.sin(radians(pastNodeDeg))));
}

export function latitudeDeg(orbit: Orbit, tD: number): number {
  return latitudeOn(orbit.tilt_deg, sunNodeDeg(orbit, tD) + elongationLonDeg(orbit, tD));
}

function kindOf(isNew: boolean, latitude: number): Kind | null {
  const limits = latitudeLimits();
  const kinds = isNew ? KINDS.slice(0, 2) : KINDS.slice(2);
  return kinds.find((k) => Math.abs(latitude) <= limits[k]) ?? null;
}

/** Every new and full moon from `startD` to `endD` and the eclipse each brings. */
export function syzygies(orbit: Orbit, startD: number, endD: number): Syzygy[] {
  moment(startD);
  moment(endD);
  const half = synodicMonthD() / 2;
  let n = Math.floor((orbit.age_d + startD) / half);
  while (n * half - orbit.age_d < startD) n += 1;
  const out: Syzygy[] = [];
  for (let t = n * half - orbit.age_d; t <= endD; t = n * half - orbit.age_d) {
    const isNew = n % 2 === 0;
    const latitude = latitudeOn(orbit.tilt_deg, sunNodeDeg(orbit, t) + (isNew ? 0 : 180));
    out.push({ t_d: t, new: isNew, latitude_deg: latitude, kind: kindOf(isNew, latitude) });
    n += 1;
  }
  return out;
}

/** The first eclipse after `tD`, within `AHEAD` new and full moons, or none. */
export function nextEclipse(orbit: Orbit, tD: number): Syzygy | null {
  moment(tD);
  const end = Math.min(MOST_D, tD + (AHEAD * synodicMonthD()) / 2);
  const later = syzygies(orbit, tD, end).filter((s) => s.t_d > tD + 1e-6);
  return later.find((s) => s.kind !== null) ?? null;
}

/** The eclipse at `tD`, from the moon's angle to the sun or to the shadow's middle. */
export function eclipseNow(orbit: Orbit, tD: number): Kind | null {
  const e = elongationDeg(elongationLonDeg(orbit, tD), latitudeDeg(orbit, tD));
  const limits = latitudeLimits();
  const solar = KINDS.slice(0, 2).find((k) => e <= limits[k]) ?? null;
  return solar ?? KINDS.slice(2).find((k) => 180 - e <= limits[k]) ?? null;
}

/** The page's numbers for `orbit` at `tD` days on the clock. */
export function figures(orbit: Orbit, tD: number): PhasesFigures {
  checkOrbit(orbit);
  if (!(finite(tD) && tD >= 0 && tD <= MOST_D - YEAR_D)) {
    throw new Error(`the figures are reckoned from 0 to ${MOST_D - YEAR_D} days`);
  }
  const s = synodicMonthD();
  const ey = eclipseYearD();
  const lon = elongationLonDeg(orbit, tD);
  const latitude = latitudeDeg(orbit, tD);
  const e = elongationDeg(lon, latitude);
  const coming = nextEclipse(orbit, tD);
  const year = syzygies(orbit, tD, tD + YEAR_D).flatMap((z) => (z.kind === null ? [] : [z.kind]));
  const limits = latitudeLimits();
  const solarLimit = nodeLimitDeg(limits.solar_partial, orbit.tilt_deg);
  return {
    age_d: (lon / 360) * s,
    lon_deg: lon,
    sun_node_deg: sunNodeDeg(orbit, tD),
    latitude_deg: latitude,
    elongation_deg: e,
    lit: litShare(e),
    waxing: lon < 180,
    phase: phaseName(lon),
    now: eclipseNow(orbit, tD),
    next_d: coming ? coming.t_d - tD : null,
    next_kind: coming ? coming.kind : null,
    solar_count: year.filter((k) => k.startsWith("solar")).length,
    lunar_count: year.filter((k) => k === "lunar_total" || k === "lunar_partial").length,
    penumbral_count: year.filter((k) => k === "lunar_penumbral").length,
    synodic_d: s,
    sidereal_d: SIDEREAL_MONTH_D,
    draconic_d: DRACONIC_MONTH_D,
    eclipse_year_d: ey,
    season_d: ey / 2,
    node_years: nodePeriodD() / YEAR_D,
    daily_deg: 360 / s,
    later_min: 60 * (lunarDayH() - SOLAR_DAY_H),
    solar_limit_deg: solarLimit,
    lunar_limit_deg: nodeLimitDeg(limits.lunar_partial, orbit.tilt_deg),
    window_d: (2 * solarLimit) / (360 / ey),
  };
}
