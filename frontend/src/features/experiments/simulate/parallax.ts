/**
 * How far is a star, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stellar_parallax.py` — the page's six
 * stars turned to the ecliptic, a star's wobble over the year on its own motion,
 * its three photographs, the parallax read back from them with its error, the
 * distance and its range, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the star is drawn as the year runs, and every slider moves it at
 * once. No time loop: each place follows from the day. A change to the model is
 * made in Python first.
 */

const AU_M = 149_597_870_700.0;
const LIGHT_YEAR_M = 9_460_730_472_580_800.0;
export const YEAR_DAYS = 365.25;
const YEAR_S = YEAR_DAYS * 86_400;
export const EQUINOX_DAY = 79.0;
const OBLIQUITY_DEG = 23.44;
const MAS = (180 * 3600 * 1000) / Math.PI;
const COIN_M = 0.02;
const GOOD = 0.1;
const LEAST_PARALLAX_MAS = 0.01;
const MOST_PARALLAX_MAS = 5000.0;
const MOST_MOTION_MAS = 20_000.0;
export const LEAST_ERROR_MAS = 0.005;
export const MOST_ERROR_MAS = 60_000.0;
const BLIND = 1e-6;

/** The parallax's error with each instrument, milliarcseconds. */
export type Instrument = "eye" | "bessel" | "hipparcos" | "gaia";
export const INSTRUMENTS: Readonly<Record<Instrument, number>> = {
  eye: 30_000.0,
  bessel: 20.0,
  hipparcos: 0.97,
  gaia: 0.02,
};

const hours = (h: number, m: number, s: number) => 15 * (h + m / 60 + s / 3600);
const sexagesimal = (d: number, m: number, s: number) => Math.sign(d) * (Math.abs(d) + m / 60 + s / 3600);

/** The page's stars. */
export type StarName = "proxima" | "barnard" | "cygni" | "vega" | "regulus" | "polaris";
/** Right ascension and declination, degrees; the parallax and the motion a year
 *  east and north, milliarcseconds. */
export const STARS: Readonly<Record<StarName, readonly [number, number, number, number, number]>> = {
  proxima: [hours(14, 29, 34.157), sexagesimal(-62, 40, 33.87), 768.064, -3781.9987, 769.4283],
  barnard: [hours(17, 57, 48.49847), sexagesimal(4, 41, 36.1139), 546.9759, -801.551, 10362.394],
  cygni: [hours(21, 6, 53.9396), sexagesimal(38, 44, 57.902), 285.9949, 4164.209, 3249.614],
  vega: [hours(18, 36, 56.33635), sexagesimal(38, 47, 1.2802), 130.23, 200.94, 286.23],
  regulus: [hours(10, 8, 22.311), sexagesimal(11, 58, 1.95), 41.13, -248.73, 5.59],
  polaris: [hours(2, 31, 49.09), sexagesimal(89, 15, 50.8), 7.54, 44.48, -11.85],
};
export const STAR_NAMES = Object.keys(STARS) as readonly StarName[];

/** The engine's `Trial`: the star, its error and the first photograph's day. */
export interface Trial {
  parallax_mas: number;
  lon_deg: number;
  lat_deg: number;
  east_mas: number;
  north_mas: number;
  first_day: number;
  error_mas: number;
}

/** The engine's `ParallaxFigures`. */
export interface ParallaxFigures {
  distance_au: number;
  distance_ly: number;
  jump_mas: number;
  drift_mas: number;
  swing_mas: number;
  share: number;
  read_mas: number | null;
  error_mas: number | null;
  low_ly: number | null;
  high_ly: number | null;
  reach_ly: number;
  across_km_s: number;
  coin_m: number;
  best_day: number;
}

/** A shift on the sky, milliarcseconds east and north on the ecliptic's axes. */
export type Shift = readonly [number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const mod = (v: number, by: number) => ((v % by) + by) % by;
const inside = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Trial.__post_init__`: the same bounds, the same refusals. */
function checkTrial(t: Trial): void {
  if (!inside(t.parallax_mas, LEAST_PARALLAX_MAS, MOST_PARALLAX_MAS)) {
    throw new Error(`a parallax is ${LEAST_PARALLAX_MAS} to ${MOST_PARALLAX_MAS} milliarcseconds`);
  }
  if (!inside(t.lon_deg, 0, 360)) throw new Error("an ecliptic longitude is 0 to 360°");
  if (!inside(t.lat_deg, -90, 90)) throw new Error("an ecliptic latitude is −90 to 90°");
  if (![t.east_mas, t.north_mas].every((moves) => inside(moves, -MOST_MOTION_MAS, MOST_MOTION_MAS))) {
    throw new Error(`a star moves up to ${MOST_MOTION_MAS} milliarcseconds a year`);
  }
  if (!inside(t.first_day, 0, 366)) {
    throw new Error("the first photograph is taken on a day of the year, 0 to 366");
  }
  if (!inside(t.error_mas, LEAST_ERROR_MAS, MOST_ERROR_MAS)) {
    throw new Error(`an error is ${LEAST_ERROR_MAS} to ${MOST_ERROR_MAS} milliarcseconds`);
  }
}

/** The engine's `ecliptic`: longitude, latitude, and the motion east and north. */
export function ecliptic(raDeg: number, decDeg: number, east: number, north: number): [number, number, number, number] {
  const [a, d, tilt] = [radians(raDeg), radians(decDeg), radians(OBLIQUITY_DEG)];
  const [ce, se] = [Math.cos(tilt), Math.sin(tilt)];
  const turned = (x: number, y: number, z: number) => [x, ce * y + se * z, ce * z - se * y] as const;
  const to = turned(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
  const moves = turned(
    -east * Math.sin(a) - north * Math.sin(d) * Math.cos(a),
    east * Math.cos(a) - north * Math.sin(d) * Math.sin(a),
    north * Math.cos(d),
  );
  const [lon, lat] = [Math.atan2(to[1], to[0]), Math.asin(to[2])];
  const along = -moves[0] * Math.sin(lon) + moves[1] * Math.cos(lon);
  const up = (-moves[0] * Math.cos(lon) - moves[1] * Math.sin(lon)) * Math.sin(lat) + moves[2] * Math.cos(lat);
  return [mod(degrees(lon), 360), degrees(lat), along, up];
}

export function sunDeg(day: number): number {
  return (360 * (day - EQUINOX_DAY)) / YEAR_DAYS;
}

function bestDay(lonDeg: number): number {
  return mod(EQUINOX_DAY + ((lonDeg + 90) * YEAR_DAYS) / 360, YEAR_DAYS / 2);
}

export function star(name: StarName, errorMas: number): Trial {
  const [ra, dec, parallax, east, north] = STARS[name];
  const [lon, lat, along, up] = ecliptic(ra, dec, east, north);
  return {
    parallax_mas: parallax,
    lon_deg: lon,
    lat_deg: lat,
    east_mas: along,
    north_mas: up,
    first_day: Math.round(bestDay(lon)),
    error_mas: errorMas,
  };
}

function distanceAu(parallaxMas: number): number {
  return 1 / Math.tan(parallaxMas / MAS);
}

export function distanceLy(parallaxMas: number): number {
  return (distanceAu(parallaxMas) * AU_M) / LIGHT_YEAR_M;
}

function parallaxAt(ly: number): number {
  return MAS * Math.atan(AU_M / (ly * LIGHT_YEAR_M));
}

export function atDistance(t: Trial, ly: number): Trial {
  const parallax = parallaxAt(ly);
  const scale = parallax / t.parallax_mas;
  return { ...t, parallax_mas: parallax, east_mas: t.east_mas * scale, north_mas: t.north_mas * scale };
}

export function wobbleMas(t: Trial, years: number): Shift {
  const turn = radians(sunDeg(t.first_day) + 360 * years - t.lon_deg);
  return [t.parallax_mas * Math.sin(turn), -t.parallax_mas * Math.sin(radians(t.lat_deg)) * Math.cos(turn)];
}

export function seenMas(t: Trial, years: number): Shift {
  const [x, y] = wobbleMas(t, years);
  return [x + t.east_mas * years, y + t.north_mas * years];
}

function share(t: Trial): number {
  const turn = radians(sunDeg(t.first_day) - t.lon_deg);
  return Math.hypot(Math.sin(turn), Math.sin(radians(t.lat_deg)) * Math.cos(turn));
}

export function reachLy(errorMas: number): number {
  return distanceLy(errorMas / GOOD);
}

function readRangeLy(parallaxMas: number, errorMas: number): [number, number | null] {
  return [distanceLy(parallaxMas + errorMas), errorMas < parallaxMas ? distanceLy(parallaxMas - errorMas) : null];
}

export function figures(t: Trial): ParallaxFigures {
  checkTrial(t);
  const [first, second, third] = [0, 0.5, 1].map((years) => seenMas(t, years));
  const swing = Math.hypot(second[0] - (first[0] + third[0]) / 2, second[1] - (first[1] + third[1]) / 2);
  const k = share(t);
  const seen = k > BLIND;
  const read = seen ? swing / (2 * k) : null;
  const error = seen ? t.error_mas / k : null;
  const [low, high] = read !== null && error !== null ? readRangeLy(read, error) : [null, null];
  const far = distanceAu(t.parallax_mas);
  return {
    distance_au: far,
    distance_ly: distanceLy(t.parallax_mas),
    jump_mas: Math.hypot(second[0] - first[0], second[1] - first[1]),
    drift_mas: Math.hypot(third[0] - first[0], third[1] - first[1]),
    swing_mas: swing,
    share: k,
    read_mas: read,
    error_mas: error,
    low_ly: low,
    high_ly: high,
    reach_ly: reachLy(t.error_mas),
    across_km_s: ((Math.hypot(t.east_mas, t.north_mas) / MAS) * far * AU_M) / YEAR_S / 1000,
    coin_m: COIN_M / Math.tan(t.parallax_mas / MAS),
    best_day: bestDay(t.lon_deg),
  };
}
