/**
 * The stars that nod together, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stellar_aberration.py` — the page's four
 * stars, the constant of aberration from the earth's speed, where a star is seen
 * on a day, the parallax beside it, the walker's umbrella and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the star is drawn as the year runs, and every slider moves it at
 * once. No time loop: each place follows from the day. A change to the model is
 * made in Python first.
 */

import { ecliptic, EQUINOX_DAY, STARS, sunDeg, wobbleMas, YEAR_DAYS } from "./parallax";

const LIGHT_KM_S = 299_792.458;
const ARCSEC = 648_000 / Math.PI;
export const EARTH_KM_S = 29.789;
const YEAR_MIN = YEAR_DAYS * 1440;
export const MOST_SPEED_KM_S = 45.0;
export const MOST_WALK_M_S = 10.0;
export const LEAST_RAIN_M_S = 3.0;
export const MOST_RAIN_M_S = 10.0;
const FLAT = 1e-6;

/** Right ascension and declination, degrees, and the parallax, milliarcseconds. */
const BRADLEY_STARS = {
  eltanin: [15 * (17 + 56 / 60 + 36.36988 / 3600), 51 + 29 / 60 + 20.0242 / 3600, 21.14],
  camel: [15 * (6 + 4 / 60 + 29.12056 / 3600), 51 + 34 / 60 + 24.2287 / 3600, 7.9421],
} as const;
export const STAR_NAMES = ["eltanin", "camel", "polaris", "regulus"] as const;
export type StarName = (typeof STAR_NAMES)[number];

/** The engine's `Setup`. */
export interface Setup {
  lon_deg: number;
  lat_deg: number;
  parallax_mas: number;
  day: number;
  speed_km_s: number;
  walk_m_s: number;
  rain_m_s: number;
}

/** The engine's `AberrationFigures`. */
export interface AberrationFigures {
  kappa_arcsec: number;
  width_arcsec: number;
  height_arcsec: number;
  shift_arcsec: number;
  south_day: number | null;
  ratio: number | null;
  light_min: number | null;
  parallax_arcsec: number;
  factor: number | null;
  tilt_deg: number;
  like_rain_km_s: number | null;
}

/** Seconds of arc east and north of the star's place, on the ecliptic's axes. */
export type Shift = readonly [number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: readonly (readonly [string, number, number, number, string])[] = [
    ["an ecliptic longitude", s.lon_deg, 0, 360, "°"],
    ["an ecliptic latitude", s.lat_deg, -90, 90, "°"],
    ["a parallax", s.parallax_mas, 1, 1000, " milliarcseconds"],
    ["a day of the year", s.day, 0, 366, ""],
    ["the earth's speed", s.speed_km_s, 0, MOST_SPEED_KM_S, " km/s"],
    ["the walker's speed", s.walk_m_s, 0, MOST_WALK_M_S, " m/s"],
    ["the rain's speed", s.rain_m_s, LEAST_RAIN_M_S, MOST_RAIN_M_S, " m/s"],
  ];
  for (const [name, value, low, high, unit] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) {
      throw new Error(`${name} is ${low} to ${high}${unit}`);
    }
  }
}

/** The engine's `star`, with its defaults for the day, the earth and the walker. */
export function star(name: StarName): Setup {
  const [ra, dec, parallax] = name === "eltanin" || name === "camel" ? BRADLEY_STARS[name] : STARS[name];
  const [lon, lat] = ecliptic(ra, dec, 0, 0);
  return {
    lon_deg: lon,
    lat_deg: lat,
    parallax_mas: parallax,
    day: EQUINOX_DAY,
    speed_km_s: EARTH_KM_S,
    walk_m_s: 1.5,
    rain_m_s: 6.5,
  };
}

function constantArcsec(speedKmS: number): number {
  return ARCSEC * Math.asin(speedKmS / LIGHT_KM_S);
}

function umbrellaDeg(walkMS: number, rainMS: number): number {
  return degrees(Math.atan(walkMS / rainMS));
}

export function place(s: Setup, day: number): Shift {
  const [kappa, turn] = [constantArcsec(s.speed_km_s), radians(sunDeg(day) - s.lon_deg)];
  return [-kappa * Math.cos(turn), -kappa * Math.sin(radians(s.lat_deg)) * Math.sin(turn)];
}

/** The parallax alone, seconds of arc, for the drawing: the parallax page's `wobbleMas`, held to the engine there.
 *  A faster earth on the same year runs on a wider circle. */
export function parallaxPlace(s: Setup, day: number): Shift {
  const { lon_deg, lat_deg } = s;
  const parallax_mas = (s.parallax_mas * s.speed_km_s) / EARTH_KM_S;
  const still = { parallax_mas, lon_deg, lat_deg, east_mas: 0, north_mas: 0, first_day: day, error_mas: 1 };
  const [x, y] = wobbleMas(still, 0);
  return [x / 1000, y / 1000];
}

function southDay(s: Setup): number | null {
  const height = Math.sin(radians(s.lat_deg));
  if (s.speed_km_s === 0 || Math.abs(height) < FLAT) return null;
  const day = EQUINOX_DAY + ((s.lon_deg + 90 * Math.sign(height)) * YEAR_DAYS) / 360;
  return ((day % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
}

export function figures(s: Setup): AberrationFigures {
  checkSetup(s);
  const kappa = constantArcsec(s.speed_km_s);
  const parallax = (((2 * s.parallax_mas) / 1000) * s.speed_km_s) / EARTH_KM_S;
  const ratio = s.speed_km_s > 0 ? LIGHT_KM_S / s.speed_km_s : null;
  return {
    kappa_arcsec: kappa,
    width_arcsec: 2 * kappa,
    height_arcsec: 2 * kappa * Math.abs(Math.sin(radians(s.lat_deg))),
    shift_arcsec: Math.hypot(...place(s, s.day)),
    south_day: southDay(s),
    ratio,
    light_min: ratio === null ? null : YEAR_MIN / (2 * Math.PI * ratio),
    parallax_arcsec: parallax,
    factor: ratio === null ? null : (2 * kappa) / parallax,
    tilt_deg: umbrellaDeg(s.walk_m_s, s.rain_m_s),
    like_rain_km_s: ratio !== null && s.walk_m_s > 0 ? (s.walk_m_s * ratio) / 1000 : null,
  };
}
