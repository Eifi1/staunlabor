/**
 * The Sun brought down to the sea, in the browser: a port of `backend/staunlabor/domain/experiments/sextant_sight.py` — the two
 * mirrors, the noon height with dip, refraction and the Sun's half width, and the ship's place from reading and clock — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader turns the arm, and the telescope, the chart and the reckoning follow at once. Closed forms and one halving,
 * no time loop. A change to the model is made in Python first.
 */

const DIP_MIN = 1.75;
export const HALF_SUN_MIN = 16;
const BENNETT = [7.31, 4.4] as const;
const DEG_PER_HOUR = 15;
const MILE_KM = 1.852;
export const PRACTICE_MILES = 1.5;
export const HORIZON_MIRROR_DEG = 65;
export const LATITUDE_DEG = [-60, 60] as const;
export const LONGITUDE_DEG = [-180, 180] as const;
export const DECLINATION_DEG = [-23.44, 23.44] as const;
export const EYE_M = [0, 30] as const;
const READING_DEG = [0, 120] as const;
export const CLOCK_S = [-120, 120] as const;
const HALVINGS = 60;

/** The engine's `Sight`: the ship's place, the Sun's declination, the eye's height, the reading and the clock's error. */
export interface Sight {
  latitude_deg: number;
  longitude_deg: number;
  declination_deg: number;
  eye_m: number;
  reading_deg: number;
  clock_s: number;
}

/** The engine's `SightFigures`. */
export interface SightFigures {
  altitude_deg: number;
  touch_deg: number;
  drum_deg: number;
  arm_deg: number;
  image_min: number;
  dip_min: number;
  refraction_min: number;
  half_sun_min: number;
  observed_deg: number;
  zenith_deg: number;
  found_latitude_deg: number;
  clock_h: number;
  found_longitude_deg: number;
  north_miles: number;
  east_miles: number;
  off_miles: number;
  off_km: number;
  as_at_sea: boolean;
  uncorrected_miles: number;
}

const RAD = Math.PI / 180;
const mod = (value: number, by: number) => ((value % by) + by) % by;

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(low <= value && value <= high)) throw new RangeError(`${name} is from ${low} to ${high}`);
}

function checkSight(s: Sight): void {
  within("the ship's latitude", s.latitude_deg, LATITUDE_DEG);
  within("the ship's longitude", s.longitude_deg, LONGITUDE_DEG);
  within("the Sun's declination", s.declination_deg, DECLINATION_DEG);
  within("the eye's height", s.eye_m, EYE_M);
  within("the reading", s.reading_deg, READING_DEG);
  within("the clock's error", s.clock_s, CLOCK_S);
}

/** A direction reflected in the index mirror and then in the horizon mirror, over the line of sight. */
function imageDeg(altitudeDeg: number, armDeg: number): number {
  const afterIndex = 2 * (HORIZON_MIRROR_DEG + armDeg) - altitudeDeg;
  return 2 * HORIZON_MIRROR_DEG - afterIndex;
}

/** Bennett's refraction, minutes of arc, at a height as seen, degrees; the page `sunsetlate` takes it from here. */
export const refractionMin = (apparentDeg: number) =>
  1 / Math.tan((apparentDeg + BENNETT[0] / (apparentDeg + BENNETT[1])) * RAD);

function apparentDeg(edgeDeg: number): number {
  let low = edgeDeg - 0.1;
  let high = edgeDeg + 1;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (middle - refractionMin(middle) / 60 < edgeDeg) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(sight: Sight): SightFigures {
  checkSight(sight);
  const { latitude_deg: latitude, declination_deg: declination } = sight;
  const side = latitude >= declination ? 1 : -1;
  const altitude = 90 - Math.abs(latitude - declination);
  const dip = DIP_MIN * Math.sqrt(sight.eye_m);
  const touch = apparentDeg(altitude - HALF_SUN_MIN / 60) + dip / 60;
  const arm = sight.reading_deg / 2;

  const apparent = sight.reading_deg - dip / 60;
  const refraction = refractionMin(apparent);
  const observed = apparent + (HALF_SUN_MIN - refraction) / 60;
  const zenith = 90 - observed;
  const found = declination + side * zenith;
  const north = 60 * (found - latitude);

  const clock = mod(12 - sight.longitude_deg / DEG_PER_HOUR + sight.clock_s / 3600, 24);
  // A clock that is ahead puts the ship too far west.
  const turned = 0 - (sight.clock_s / 3600) * DEG_PER_HOUR;
  const east = 60 * turned * Math.cos(latitude * RAD);
  const off = Math.hypot(north, east);
  return {
    altitude_deg: altitude,
    touch_deg: touch,
    drum_deg: Math.floor(600 * touch + 0.5) / 600,
    arm_deg: arm,
    image_min: 60 * imageDeg(touch, arm),
    dip_min: dip,
    refraction_min: refraction,
    half_sun_min: HALF_SUN_MIN,
    observed_deg: observed,
    zenith_deg: zenith,
    found_latitude_deg: found,
    clock_h: clock,
    found_longitude_deg: mod(sight.longitude_deg + turned + 180, 360) - 180,
    north_miles: north,
    east_miles: east,
    off_miles: off,
    off_km: MILE_KM * off,
    as_at_sea: off <= PRACTICE_MILES,
    uncorrected_miles: Math.abs(HALF_SUN_MIN - refraction - dip),
  };
}
