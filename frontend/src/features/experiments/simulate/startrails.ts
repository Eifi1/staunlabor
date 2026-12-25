/**
 * The circles round the pole star, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/star_trails.py`: how the sky turns over a place on the Earth, where a star
 * stands, and where it falls in the picture. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawings follow the sliders and the clock. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const SIDEREAL_DAY_H = 23.9344696;
export const LATITUDE_DEG: readonly [number, number] = [-90, 90];
export const OPEN_H: readonly [number, number] = [0, SIDEREAL_DAY_H];
export const DECLINATION_DEG: readonly [number, number] = [-90, 90];
/** The page's four places. */
export const PLACES = { pole: 90, middle: 47, equator: 0, south: -34 };
const BEHIND = -0.5;
const FLAT_DEG = 1e-9;
const RAD = Math.PI / 180;

/** The engine's `Watch`: the latitude, how long the shutter has been open, and the marked star's declination. */
export interface Watch {
  latitude_deg: number;
  open_h: number;
  declination_deg: number;
}

type Course = "always" | "never" | "crosses" | "edge";

/** The engine's `WatchFigures`. */
export interface WatchFigures {
  pole_deg: number;
  turned_deg: number;
  trail_deg: number;
  highest_deg: number;
  lowest_deg: number;
  course: Course;
  up_h: number;
  steep_deg: number | null;
  never_sets_deg: number;
}

/** A star's direction: its parts towards the north, the east and straight up. */
export type Direction = [north: number, east: number, up: number];

/** The engine's `Watch.__post_init__`: the same bounds, the same refusals. */
function checkWatch(watch: Watch): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["latitude", watch.latitude_deg, LATITUDE_DEG],
    ["time", watch.open_h, OPEN_H],
    ["declination", watch.declination_deg, DECLINATION_DEG],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

export function direction(latitudeDeg: number, declinationDeg: number, hourDeg: number): Direction {
  const [lat, dec, hour] = [latitudeDeg * RAD, declinationDeg * RAD, hourDeg * RAD];
  return [
    Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(hour),
    -Math.cos(dec) * Math.sin(hour),
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour),
  ];
}

/** Where a direction falls in the picture of a camera looking at the horizon towards `azimuthDeg` (north 0, east 90): to
 *  the right and up, the zenith at 1; `null` for what lies far behind it. */
export function picture([north, east, up]: Direction, azimuthDeg: number): [number, number] | null {
  const turn = azimuthDeg * RAD;
  const ahead = north * Math.cos(turn) + east * Math.sin(turn);
  if (ahead < BEHIND) return null;
  const right = east * Math.cos(turn) - north * Math.sin(turn);
  return [right / (1 + ahead), up / (1 + ahead)];
}

function courseOf(highest: number, lowest: number): Course {
  if (Math.abs(highest) < FLAT_DEG && Math.abs(lowest) < FLAT_DEG) return "edge";
  if (lowest >= -FLAT_DEG) return "always";
  return highest <= FLAT_DEG ? "never" : "crosses";
}

export function figures(watch: Watch): WatchFigures {
  checkWatch(watch);
  const [lat, dec] = [watch.latitude_deg, watch.declination_deg];
  const turned = (360 * watch.open_h) / SIDEREAL_DAY_H;
  const highest = 90 - Math.abs(lat - dec);
  const lowest = Math.abs(lat + dec) - 90;
  const course = courseOf(highest, lowest);
  let steep: number | null = null;
  let up = course === "never" ? 0 : SIDEREAL_DAY_H;
  if (course === "crosses") {
    up = (SIDEREAL_DAY_H * Math.acos(-Math.tan(lat * RAD) * Math.tan(dec * RAD))) / Math.PI;
    steep = Math.acos(Math.sin(Math.abs(lat) * RAD) / Math.cos(dec * RAD)) / RAD;
  }
  return {
    pole_deg: Math.abs(lat),
    turned_deg: turned,
    trail_deg: turned * Math.cos(dec * RAD),
    highest_deg: highest,
    lowest_deg: lowest,
    course,
    up_h: up,
    steep_deg: steep,
    never_sets_deg: 90 - Math.abs(dec),
  };
}
