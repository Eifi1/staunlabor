/**
 * The figure eight of the noon sun, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sun_analemma.py` — the sun's place on any day of a world's
 * year, the noon photo, how much longer the day is from noon to noon, and the whole figure's
 * extremes, width, shape and crossing — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the date and the orbit, and the photos follow at once. A change to the
 * model is made in Python first.
 */
import { trueAnomaly } from "./libration";

export const ECCENTRICITY = 0.016709;
export const TILT_DEG = 23.4393;
export const PERIHELION_DEG = 282.9381;
export const MARS_ECCENTRICITY = 0.0934;
export const MARS_TILT_DEG = 25.192;
export const MARS_PERIHELION_DEG = 251.0;
export const START_ANOMALY = 6.24004077;
export const RAD_A_DAY = 0.01720197;
export const MIN_A_DEG = 4.0;
export const ECCENTRICITIES = [0.0, 0.1] as const;
export const TILTS_DEG = [0.0, 40.0] as const;
export const LAST_DAY = 365.0;
export const DAYS = 366;
export const LONGITUDES = 360;
export const NARROWINGS = 60;

/** The engine's `Setup`: e, ε, λ_p and the days since noon on 1 January. */
export interface Setup {
  eccentricity: number;
  tilt_deg: number;
  perihelion_deg: number;
  day: number;
}

/** The engine's `Moment`: one day's photo at noon by the clock. */
export interface Moment {
  ahead_min: number;
  declination_deg: number;
  right_deg: number;
  up_deg: number;
}

/** The engine's shapes of the figure. */
export type Shape = "point" | "line" | "even" | "eight" | "loop";

/** The engine's `YearFigures`. */
export interface YearFigures {
  ahead_min: number;
  ahead_day: number;
  behind_min: number;
  behind_day: number;
  width_deg: number;
  shape: Shape;
  crossing_deg: number | null;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (angle: number) => (angle * 180) / Math.PI;
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals (a NaN is within none). */
function check({ eccentricity, tilt_deg, perihelion_deg, day }: Setup): void {
  if (!(eccentricity >= ECCENTRICITIES[0] && eccentricity <= ECCENTRICITIES[1])) {
    throw new Error("the orbit's eccentricity is 0 to 0.1");
  }
  if (!(tilt_deg >= TILTS_DEG[0] && tilt_deg <= TILTS_DEG[1])) throw new Error("the axis is tilted 0 to 40 degrees");
  if (!(perihelion_deg >= 0 && perihelion_deg <= 360)) {
    throw new Error("the perihelion's longitude is 0 to 360 degrees");
  }
  if (!(day >= 0 && day <= LAST_DAY)) throw new Error("the day is one of the year's");
}

function sun(setup: Setup, day: number): [number, number] {
  const mean = START_ANOMALY + rad(PERIHELION_DEG) + RAD_A_DAY * day;
  const nearest = rad(setup.perihelion_deg);
  const longitude = trueAnomaly(wrap(mean - nearest), setup.eccentricity) + nearest;
  const tilt = rad(setup.tilt_deg);
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  return [wrap(mean - ascension), Math.asin(Math.sin(tilt) * Math.sin(longitude))];
}

const aheadMin = (setup: Setup, day: number) => MIN_A_DEG * deg(sun(setup, day)[0]);

export function moment(setup: Setup): Moment {
  check(setup);
  const [ahead, height] = sun(setup, setup.day);
  return {
    ahead_min: MIN_A_DEG * deg(ahead),
    declination_deg: deg(height),
    right_deg: deg(Math.asin(Math.cos(height) * Math.sin(ahead))),
    up_deg: deg(Math.atan2(Math.sin(height), Math.cos(height) * Math.cos(ahead))),
  };
}

export function noonLongerS(setup: Setup): number {
  check(setup);
  return 60 * (aheadMin(setup, setup.day) - aheadMin(setup, setup.day + 1));
}

function aheadAt(setup: Setup, longitude: number): number {
  const nearest = rad(setup.perihelion_deg);
  const e = setup.eccentricity;
  const half = (longitude - nearest) / 2;
  const anomaly = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(half), Math.sqrt(1 + e) * Math.cos(half));
  const mean = anomaly - e * Math.sin(anomaly) + nearest;
  const ascension = Math.atan2(Math.cos(rad(setup.tilt_deg)) * Math.sin(longitude), Math.cos(longitude));
  return wrap(mean - ascension);
}

function crossingOf(setup: Setup): number | null {
  if (setup.tilt_deg === 0) return null;
  if (setup.eccentricity === 0) return 0;
  const apart = (longitude: number) => aheadAt(setup, longitude) - aheadAt(setup, Math.PI - longitude);
  const place = (k: number) => Math.PI * ((k + 0.5) / LONGITUDES - 0.5);
  for (let k = 1; k < LONGITUDES; k += 1) {
    let low = place(k - 1);
    let high = place(k);
    const below = apart(low) < 0;
    if (below === apart(high) < 0) continue;
    for (let i = 0; i < NARROWINGS; i += 1) {
      const middle = (low + high) / 2;
      if (apart(middle) < 0 === below) low = middle;
      else high = middle;
    }
    return deg(Math.asin(Math.sin(rad(setup.tilt_deg)) * Math.sin((low + high) / 2)));
  }
  return null;
}

function most(setup: Setup, sign: number): [number, number] {
  let best = 0;
  for (let day = 1; day < DAYS; day += 1) {
    if (sign * aheadMin(setup, day) > sign * aheadMin(setup, best)) best = day;
  }
  let low = best - 1;
  let high = best + 1;
  for (let i = 0; i < NARROWINGS; i += 1) {
    const third = (high - low) / 3;
    if (sign * aheadMin(setup, low + third) < sign * aheadMin(setup, high - third)) low += third;
    else high -= third;
  }
  const day = (low + high) / 2;
  return [aheadMin(setup, day), day];
}

function shapeOf(setup: Setup, crossing: number | null): Shape {
  if (setup.tilt_deg === 0) return setup.eccentricity === 0 ? "point" : "line";
  if (crossing === null) return "loop";
  return setup.eccentricity === 0 ? "even" : "eight";
}

export function yearFigures(setup: Setup): YearFigures {
  check(setup);
  const [ahead, aheadDay] = most(setup, 1);
  const [behind, behindDay] = most(setup, -1);
  const sideways = Array.from({ length: DAYS }, (_, day) => moment({ ...setup, day }).right_deg);
  const crossing = crossingOf(setup);
  return {
    ahead_min: ahead,
    ahead_day: aheadDay,
    behind_min: behind,
    behind_day: behindDay,
    width_deg: Math.max(...sideways) - Math.min(...sideways),
    shape: shapeOf(setup, crossing),
    crossing_deg: crossing,
  };
}
