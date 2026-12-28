/**
 * A string on a globe between two towns, held aside by a finger, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/great_circle.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the string follows the reader's hand. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

/** Degrees north and east. */
export type Point = readonly [number, number];
export type Town = "zurich" | "tokyo" | "san_francisco" | "new_york" | "sydney" | "valparaiso" | "shanghai";

export const EARTH_KM = 6371;
export const PLACES: Readonly<Record<Town, Point>> = {
  zurich: [47 + 27 / 60 + 53 / 3600, 8 + 32 / 60 + 57 / 3600],
  tokyo: [35 + 45 / 60 + 55 / 3600, 140 + 23 / 60 + 8 / 3600],
  san_francisco: [37 + 37 / 60 + 8 / 3600, -(122 + 22 / 60 + 30 / 3600)],
  new_york: [40 + 38 / 60 + 23 / 3600, -(73 + 46 / 60 + 44 / 3600)],
  sydney: [-(33 + 56 / 60 + 46 / 3600), 151 + 10 / 60 + 38 / 3600],
  valparaiso: [-33, -71.6],
  shanghai: [31.4, 121.8],
};
const TOWN_DEG = 70;
export const FINGER_DEG = 80;
const APART_DEG = 175;

/** The engine's `Flight`: two towns and the latitude the finger holds the string at. */
export interface Flight {
  start_lat: number;
  start_lon: number;
  goal_lat: number;
  goal_lon: number;
  finger_deg: number;
}

/** The engine's `Figures`. */
export interface FlightFigures {
  string_km: number;
  great_km: number;
  line_km: number;
  best_deg: number;
  line_deg: number;
  furthest_deg: number;
  start_course_deg: number;
  goal_course_deg: number;
  line_course_deg: number;
}

/** The engine's `Ways`. */
export interface Ways {
  string: Point[];
  line: Point[];
  middle: Point;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
/** Python's `%`: never negative. */
const mod = (a: number, b: number) => ((a % b) + b) % b;
const compass = (radians: number) => mod(deg(radians), 360);

/** From the start's longitude to the goal's the short way round, degrees, east positive. */
const apart = (f: Flight) => mod(f.goal_lon - f.start_lon + 180, 360) - 180;

/** The engine's `Flight.__post_init__`. */
function check(f: Flight): void {
  if (!(Math.abs(f.start_lat) <= TOWN_DEG && Math.abs(f.goal_lat) <= TOWN_DEG)) {
    throw new Error(`a town lies within ${TOWN_DEG} degrees of the equator`);
  }
  if (!(Math.abs(f.start_lon) <= 180 && Math.abs(f.goal_lon) <= 180)) {
    throw new Error("a longitude is -180 to 180 degrees");
  }
  if (!(Math.abs(f.finger_deg) <= FINGER_DEG)) {
    throw new Error(`the finger stays within ${FINGER_DEG} degrees of the equator`);
  }
  if (Math.abs(apart(f)) > APART_DEG) {
    throw new Error(`the towns lie at most ${APART_DEG} degrees of longitude apart`);
  }
  if (f.start_lat === f.goal_lat && f.start_lon === f.goal_lon) throw new Error("start and goal are two places");
}

/** How far above the equator Mercator's map draws a latitude, in radii of its globe. */
export const mapHeight = (latDeg: number) => Math.asinh(Math.tan(rad(latDeg)));

/** Northward and eastward parts of the way from one place to another, and the cosine between them. */
function parts([lat1, lon1]: Point, [lat2, lon2]: Point): readonly [number, number, number] {
  const [phi1, phi2, lam] = [rad(lat1), rad(lat2), rad(lon2) - rad(lon1)];
  return [
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(lam),
    Math.cos(phi2) * Math.sin(lam),
    Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(lam),
  ];
}

/** The angle between two places seen from the Earth's middle, radians. */
function arc(a: Point, b: Point): number {
  const [along, aside, inward] = parts(a, b);
  return Math.atan2(Math.hypot(along, aside), inward);
}

/** The course at `a` on the shortest way to `b`, radians from north, clockwise. */
function course(a: Point, b: Point): number {
  const [along, aside] = parts(a, b);
  return Math.atan2(aside, along);
}

/** Start, finger and goal; the longitudes run on past 180 the short way. */
function towns(f: Flight): readonly [Point, Point, Point] {
  const half = apart(f) / 2;
  return [
    [f.start_lat, f.start_lon],
    [f.finger_deg, f.start_lon + half],
    [f.goal_lat, f.start_lon + 2 * half],
  ];
}

/** The string from the start to the finger and on to the goal. */
export function stringKm(f: Flight): number {
  check(f);
  const [start, finger, goal] = towns(f);
  return EARTH_KM * (arc(start, finger) + arc(finger, goal));
}

/** The latitude furthest from the equator on the shortest way: a town's, or the turning point's. */
function furthest(f: Flight, leave: number, arrive: number): number {
  const lats = [f.start_lat, f.goal_lat];
  if (Math.cos(leave) * Math.cos(arrive) < 0) {
    const turn = deg(Math.acos(Math.min(1, Math.cos(rad(f.start_lat)) * Math.abs(Math.sin(leave)))));
    lats.push(Math.sign(Math.cos(leave)) * turn);
  }
  return lats.reduce((most, lat) => (Math.abs(lat) > Math.abs(most) ? lat : most));
}

/** The straight line on Mercator's map: its length, km, and its course, radians. */
function mapLine(f: Flight): readonly [number, number] {
  const [lam, phi] = [rad(apart(f)), rad(f.goal_lat - f.start_lat)];
  const up = mapHeight(f.goal_lat) - mapHeight(f.start_lat);
  const shrink = Math.abs(phi) > 1e-9 ? phi / up : Math.cos(rad(f.start_lat));
  return [EARTH_KM * Math.hypot(phi, shrink * lam), Math.atan2(lam, up)];
}

export function figures(f: Flight): FlightFigures {
  const string_km = stringKm(f);
  const [start, , goal] = towns(f);
  const [leave, arrive] = [course(start, goal), course(goal, start) + Math.PI];
  const slopes = Math.tan(rad(f.start_lat)) + Math.tan(rad(f.goal_lat));
  const [line_km, lineCourse] = mapLine(f);
  return {
    string_km,
    great_km: EARTH_KM * arc(start, goal),
    line_km,
    best_deg: deg(Math.atan(slopes / (2 * Math.cos(rad(apart(f) / 2))))),
    line_deg: deg(Math.atan(Math.sinh((mapHeight(f.start_lat) + mapHeight(f.goal_lat)) / 2))),
    furthest_deg: furthest(f, leave, arrive),
    start_course_deg: compass(leave),
    goal_course_deg: compass(arrive),
    line_course_deg: compass(lineCourse),
  };
}

/** The place a share of the shortest way from `a` to `b`, its longitude within half a turn of `a`'s. */
function along(a: Point, b: Point, share: number): Point {
  const whole = arc(a, b);
  if (whole < 1e-12) return a;
  const [u, v] = [Math.sin((1 - share) * whole) / Math.sin(whole), Math.sin(share * whole) / Math.sin(whole)];
  const [phi1, phi2, lam] = [rad(a[0]), rad(b[0]), rad(b[1] - a[1])];
  const x = u * Math.cos(phi1) + v * Math.cos(phi2) * Math.cos(lam);
  const y = v * Math.cos(phi2) * Math.sin(lam);
  const z = u * Math.sin(phi1) + v * Math.sin(phi2);
  return [deg(Math.atan2(z, Math.hypot(x, y))), a[1] + deg(Math.atan2(y, x))];
}

/** Both ways in equal steps, `steps` for each half of the string and for the line. */
export function ways(f: Flight, steps: number): Ways {
  if (!(steps >= 1 && steps <= 1000)) throw new Error("a way is drawn in 1 to 1000 steps");
  check(f);
  const [start, finger, goal] = towns(f);
  const shares = Array.from({ length: steps + 1 }, (_, i) => i / steps);
  const [low, high] = [mapHeight(f.start_lat), mapHeight(f.goal_lat)];
  return {
    string: [...shares.map((s) => along(start, finger, s)), ...shares.slice(1).map((s) => along(finger, goal, s))],
    line: shares.map((s): Point => [
      deg(Math.atan(Math.sinh(low + s * (high - low)))),
      start[1] + s * (goal[1] - start[1]),
    ]),
    middle: along(start, goal, 0.5),
  };
}
