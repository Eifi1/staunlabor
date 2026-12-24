/**
 * How big is the earth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eratosthenes.py` — the noon sun's
 * angle, a stick's shadow, the ground due north on the WGS 84 ellipsoid by
 * Simpson's rule, the way from place to place, the girth and its range by the
 * reading, the near sun of a flat earth, the shadow it expects of a third stick
 * and how much wrong readings explain, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the sticks along the globe and the shadows and the
 * girth follow at once. No time loop. Not ported: the page's start, which comes
 * with the defaults. A change to the model is made in Python first.
 */

const AXIS_M = 6_378_137.0;
const FLATTENING = 1 / 298.257223563;
const ECC2 = FLATTENING * (2 - FLATTENING);
const ARC_STEPS = 200;
const AU_M = 149_597_870_700.0;
const SUN_RADIUS_M = 695_700_000.0;
const STICK_M = 1.0;
const STADIA = 5000.0;
const NOON_MIN_DEG = 4.0;
const LEAST_STADION_M = 150;
const MOST_STADION_M = 210;

export const MOST_LAT_DEG = 65.0;
const MOST_SUN_DEG = 24.0;
export const LEAST_APART_DEG = 1.0;
const MOST_EAST_DEG = 60.0;
const MOST_ERROR_MM = 50.0;
const SAME_M = 1e-9;

/** How the ground between the sticks is measured. */
export type Measure = "north" | "direct" | "stadia";
const MEASURES: readonly Measure[] = ["north", "direct", "stadia"];

/** The engine's `Trial`: the sticks' latitudes, the sun's, the reading and the ground. */
export interface Trial {
  south_deg: number;
  north_deg: number;
  east_deg: number;
  third_deg: number;
  sun_deg: number;
  error_mm: number;
  measure: Measure;
  stadion_m: number;
}

/** The engine's `EratosthenesFigures`. */
export interface EratosthenesFigures {
  south_shadow_m: number;
  north_shadow_m: number;
  third_shadow_m: number;
  south_z_deg: number;
  north_z_deg: number;
  third_z_deg: number;
  apart_deg: number;
  parts: number;
  ground_m: number;
  north_m: number;
  direct_m: number;
  girth_m: number;
  girth_low_m: number;
  girth_high_m: number | null;
  off: number;
  meridian_m: number;
  noon_later_min: number;
  blur_m: number;
  disc_sun_m: number;
  disc_third_m: number;
  disc_slack_m: number;
  disc_fails: boolean;
  ray_spread_deg: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const within = (v: number, most: number) => Number.isFinite(v) && Math.abs(v) <= most;

/** The engine's `Trial.__post_init__`: the same bounds, the same refusals. */
function checkTrial(t: Trial): void {
  if (![t.south_deg, t.north_deg, t.third_deg].every((lat) => within(lat, MOST_LAT_DEG))) {
    throw new Error(`a stick stands up to ${MOST_LAT_DEG}° from the equator`);
  }
  if (t.north_deg - t.south_deg < LEAST_APART_DEG) {
    throw new Error("the northern stick stands at least a degree north of the southern");
  }
  if (!within(t.east_deg, MOST_EAST_DEG)) {
    throw new Error(`the sticks stand up to ${MOST_EAST_DEG}° of longitude apart`);
  }
  if (!within(t.sun_deg, MOST_SUN_DEG)) {
    throw new Error(`the sun stands overhead up to ${MOST_SUN_DEG}° from the equator`);
  }
  if (!(within(t.error_mm, MOST_ERROR_MM) && t.error_mm >= 0)) {
    throw new Error(`a shadow is read to within naught to ${MOST_ERROR_MM} mm`);
  }
  if (!MEASURES.includes(t.measure)) throw new Error(`the ground is measured as one of ${MEASURES.join(", ")}`);
  if (!(within(t.stadion_m, MOST_STADION_M) && t.stadion_m >= LEAST_STADION_M)) {
    throw new Error("a stadion was 150 to 210 m long");
  }
}

function zenithDeg(latDeg: number, sunDeg: number): number {
  return latDeg - sunDeg;
}

export function shadowM(zDeg: number): number {
  return STICK_M * Math.tan(radians(zDeg));
}

function angleDeg(shadow: number): number {
  return degrees(Math.atan(shadow / STICK_M));
}

export function meridianM(fromDeg: number, toDeg: number): number {
  const start = radians(fromDeg);
  const step = (radians(toDeg) - start) / ARC_STEPS;
  let total = 0;
  for (let i = 0; i <= ARC_STEPS; i++) {
    const weight = i === 0 || i === ARC_STEPS ? 1 : i % 2 ? 4 : 2;
    total += weight * (1 - ECC2 * Math.sin(start + i * step) ** 2) ** -1.5;
  }
  return (AXIS_M * (1 - ECC2) * total * step) / 3;
}

const MERIDIAN_M = 4 * meridianM(0, 90);
const RADIUS_M = MERIDIAN_M / (2 * Math.PI);

function directM(t: Trial): number {
  const [a, b, east] = [radians(t.south_deg), radians(t.north_deg), radians(t.east_deg)];
  const across = Math.cos(b) * Math.sin(east);
  const along = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(east);
  const level = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(east);
  return RADIUS_M * Math.atan2(Math.sqrt(across * across + along * along), level);
}

function groundM(t: Trial): number {
  if (t.measure === "stadia") return STADIA * t.stadion_m;
  return t.measure === "direct" ? directM(t) : meridianM(t.south_deg, t.north_deg);
}

function girthM(ground: number, apartDeg: number): number {
  return (ground * 360) / apartDeg;
}

function girthRangeM(t: Trial): [number, number | null] {
  const e = t.error_mm / 1000;
  const s1 = shadowM(zenithDeg(t.south_deg, t.sun_deg));
  const s2 = shadowM(zenithDeg(t.north_deg, t.sun_deg));
  const wide = angleDeg(s2 + e) - angleDeg(s1 - e);
  const narrow = angleDeg(s2 - e) - angleDeg(s1 + e);
  const ground = groundM(t);
  return [girthM(ground, wide), narrow > 0 ? girthM(ground, narrow) : null];
}

function blurM(zDeg: number): number {
  const half = degrees(Math.asin(SUN_RADIUS_M / AU_M));
  return shadowM(Math.abs(zDeg) + half) - shadowM(Math.abs(zDeg) - half);
}

function discSunM(t: Trial): number {
  const s1 = shadowM(zenithDeg(t.south_deg, t.sun_deg));
  const s2 = shadowM(zenithDeg(t.north_deg, t.sun_deg));
  return (meridianM(t.south_deg, t.north_deg) * STICK_M) / (s2 - s1);
}

export function discShadowM(t: Trial, latDeg: number): number {
  const s1 = shadowM(zenithDeg(t.south_deg, t.sun_deg));
  return s1 + (STICK_M * meridianM(t.south_deg, latDeg)) / discSunM(t);
}

function discSlackM(t: Trial): number {
  const a = meridianM(t.south_deg, t.third_deg) / meridianM(t.south_deg, t.north_deg);
  return (t.error_mm / 1000) * (1 + Math.abs(a) + Math.abs(1 - a));
}

function raySpreadDeg(t: Trial): number {
  const lift = (lat: number) => {
    const z = radians(zenithDeg(lat, t.sun_deg));
    return degrees(Math.atan((RADIUS_M * Math.sin(z)) / (AU_M - RADIUS_M * Math.cos(z))));
  };
  return lift(t.north_deg) - lift(t.south_deg);
}

export function figures(t: Trial): EratosthenesFigures {
  checkTrial(t);
  const south = zenithDeg(t.south_deg, t.sun_deg);
  const north = zenithDeg(t.north_deg, t.sun_deg);
  const third = zenithDeg(t.third_deg, t.sun_deg);
  const apart = angleDeg(shadowM(north)) - angleDeg(shadowM(south));
  const ground = groundM(t);
  const girth = girthM(ground, apart);
  const [low, high] = girthRangeM(t);
  const [discThird, slack] = [discShadowM(t, t.third_deg), discSlackM(t)];
  return {
    south_shadow_m: shadowM(south),
    north_shadow_m: shadowM(north),
    third_shadow_m: shadowM(third),
    south_z_deg: south,
    north_z_deg: north,
    third_z_deg: third,
    apart_deg: apart,
    parts: 360 / apart,
    ground_m: ground,
    north_m: meridianM(t.south_deg, t.north_deg),
    direct_m: directM(t),
    girth_m: girth,
    girth_low_m: low,
    girth_high_m: high,
    off: girth / MERIDIAN_M - 1,
    meridian_m: MERIDIAN_M,
    noon_later_min: 0 - NOON_MIN_DEG * t.east_deg,
    blur_m: blurM(north),
    disc_sun_m: discSunM(t),
    disc_third_m: discThird,
    disc_slack_m: slack,
    disc_fails: Math.abs(shadowM(third) - discThird) > slack + SAME_M,
    ray_spread_deg: raySpreadDeg(t),
  };
}
