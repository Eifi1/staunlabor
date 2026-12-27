/**
 * The Sun that has already set, in the browser: a port of `backend/staunlabor/domain/experiments/horizon_refraction.py` — how far
 * the air lifts the Sun at the horizon, how flat that makes it, and how much longer it is seen — held to it by `simulate.test.ts`.
 *
 * Why here: the reader lets the Sun sink, and the drawing and the line beside it follow each frame. Closed forms and one halving,
 * no time loop. A change to the model is made in Python first.
 */

import { midnightAltitudeDeg, noonAltitudeDeg, riseHourAngleDeg, TILT_DEG } from "./seasons";
import { HALF_SUN_MIN, refractionMin } from "./sextant";

export type Season = "equinox" | "summer" | "winter";

export const LATITUDE_DEG = [0, 70] as const;
export const AIR_C = [-40, 30] as const;
const SEASONS: Record<Season, number> = { equinox: 0, summer: TILT_DEG, winter: -TILT_DEG };
/** The temperature Bennett's formula is for, as its correction writes it: 283 K over 273 K. */
const BENNETT_K = 283;
const ZERO_C_K = 273;
/** A degree of the earth's turning, minutes of time. */
const MIN_PER_DEG = 4;
/** The page's run: the true height of the Sun's middle, from and to, minutes of arc. */
export const FROM_ARCMIN = 24;
export const TO_ARCMIN = -60;
const HALVINGS = 50;

/** The engine's `Setup`: the latitude, the day and the air's temperature at the eye. */
export interface Setup {
  latitude_deg: number;
  season: Season;
  air_c: number;
}

/** The engine's `SunsetFigures`: heights in minutes of arc, times in minutes. */
export interface SunsetFigures {
  noon_arcmin: number;
  midnight_arcmin: number;
  lift_arcmin: number;
  touch_arcmin: number;
  gone_arcmin: number;
  tall_arcmin: number;
  late_min: number | null;
  sinking_min: number | null;
  longer_min: number;
  all_night_deg: number;
  all_night_airless_deg: number;
}

function checkSetup(s: Setup): void {
  const inside = (value: number, [low, high]: readonly [number, number]) => low <= value && value <= high;
  if (!inside(s.latitude_deg, LATITUDE_DEG)) throw new RangeError("the latitude is 0 to 70 degrees");
  if (!Object.hasOwn(SEASONS, s.season)) throw new RangeError("the season is equinox, summer or winter");
  if (!inside(s.air_c, AIR_C)) throw new RangeError("the air is -40 to 30 degrees Celsius");
}

/** What the air adds at the height `seen`, both minutes of arc. */
export function liftArcmin(seen: number, airC: number): number {
  return (refractionMin(seen / 60) * BENNETT_K) / (ZERO_C_K + airC);
}

/** The height at which something that truly stands `truly` high is seen, minutes of arc. */
export function seenArcmin(truly: number, airC: number): number {
  let low = truly;
  let high = truly + 90;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (middle - liftArcmin(middle, airC) < truly) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const turnedDeg = (s: Setup, height: number) => riseHourAngleDeg(s.latitude_deg, SEASONS[s.season], height / 60);

/** The minutes since the Sun's upper edge truly went below the horizon, as its middle truly stands `height` high; null if one of
 *  the two does not come that day. */
export function sinceMin(s: Setup, height: number): number | null {
  const lowest = 60 * midnightAltitudeDeg(s.latitude_deg, SEASONS[s.season]);
  const highest = 60 * noonAltitudeDeg(s.latitude_deg, SEASONS[s.season]);
  if (height < lowest || height > highest || lowest > -HALF_SUN_MIN || highest < -HALF_SUN_MIN) return null;
  return MIN_PER_DEG * (turnedDeg(s, height) - turnedDeg(s, -HALF_SUN_MIN));
}

/** The page's numbers for `s`. */
export function figures(s: Setup): SunsetFigures {
  checkSetup(s);
  const declination = SEASONS[s.season];
  const lift = liftArcmin(0, s.air_c);
  const touch = HALF_SUN_MIN - lift;
  const gone = -HALF_SUN_MIN - lift;
  const late = sinceMin(s, gone);
  const touched = sinceMin(s, touch);
  return {
    noon_arcmin: 60 * noonAltitudeDeg(s.latitude_deg, declination),
    midnight_arcmin: 60 * midnightAltitudeDeg(s.latitude_deg, declination),
    lift_arcmin: lift,
    touch_arcmin: touch,
    gone_arcmin: gone,
    tall_arcmin: seenArcmin(touch + HALF_SUN_MIN, s.air_c),
    late_min: late,
    sinking_min: late === null || touched === null ? null : late - touched,
    longer_min: 2 * MIN_PER_DEG * (turnedDeg(s, gone) - turnedDeg(s, -HALF_SUN_MIN)),
    all_night_deg: 90 - TILT_DEG + gone / 60,
    all_night_airless_deg: 90 - TILT_DEG - HALF_SUN_MIN / 60,
  };
}
