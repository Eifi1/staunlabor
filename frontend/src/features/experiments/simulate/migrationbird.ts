/**
 * The bird that keeps its home clock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sun_compass_route.py` — a wheatear's flight to Africa night by night, on the
 * course of the stars, at one angle to the sunset or by the sun with the clock of home — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the whole way follows the reader's hand on the course. The page's start comes with the defaults. A change to
 * the model is made in Python first.
 */

export type Journey = "greenland" | "alaska";
export type Compass = "stars" | "sunset" | "home_clock";
type End = "arrived" | "pole" | "lost";
/** Degrees east and north. A flight's longitude runs on past 180. */
export type Place = readonly [number, number];

export const JOURNEYS: Readonly<Record<Journey, readonly [Place, Place]>> = {
  greenland: [
    [-54, 70],
    [-15, 15],
  ],
  alaska: [
    [-145.4, 65.5],
    [40, 12],
  ],
};
export const COMPASSES: readonly Compass[] = ["stars", "sunset", "home_clock"];
export const STEP_KM = 200;
export const MOST_WIND_KM = 60;
const EARTH_KM = 6371;
const MOST_NIGHTS = 100;
const FIRST_DAY = 213;
const EQUINOX_DAY = 80;
const YEAR_DAYS = 365.25;
const TILT_DEG = 23.44;
const SUNSET_DEG = -0.833;
const POLE_DEG = 89.9;

/** The engine's `Setup`. */
export interface Setup {
  journey: Journey;
  compass: Compass;
  course_deg: number;
  wind_km: number;
}

/** The engine's `Sight`. */
export interface Sight {
  sun_deg: number;
  meant_deg: number;
  course_deg: number;
}

/** The engine's `Route`. */
export interface Route {
  places: Place[];
  courses: number[];
  end: End;
  nights: number;
  flown_km: number;
}

/** The engine's `Figures`. */
export interface FlightFigures {
  shortest_km: number;
  shortest_course_deg: number;
  flown_km: number;
  nights: number;
  end: End;
  beside_km: number | null;
  turned_deg: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
const round = (degrees: number) => ((degrees % 360) + 360) % 360;
const mercator = (phi: number) => Math.asinh(Math.tan(phi));

function checkSetup(s: Setup): void {
  if (!(s.journey in JOURNEYS)) throw new Error("the journey starts in Greenland or in Alaska");
  if (!COMPASSES.includes(s.compass)) {
    throw new Error("the compass is the stars, the sunset or the sun with the clock of home");
  }
  if (!(s.course_deg >= 0 && s.course_deg <= 360)) throw new Error("the course is 0 to 360 degrees");
  if (!(Math.abs(s.wind_km) <= MOST_WIND_KM)) {
    throw new Error(`the wind carries the bird at most ${MOST_WIND_KM} km a night`);
  }
}

/** The great circle from one place to another: its length, radians, and its first course. */
function bearing(p: Place, q: Place): readonly [number, number] {
  const [lam, phi1, phi2] = [rad(q[0] - p[0]), rad(p[1]), rad(q[1])];
  const east = Math.cos(phi2) * Math.sin(lam);
  const north = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(lam);
  const up = Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(lam);
  return [Math.atan2(Math.hypot(east, north), up), Math.atan2(east, north)];
}

/** The shortest way in equal steps. */
export function greatCircle(journey: Journey, steps: number): Place[] {
  if (!(journey in JOURNEYS && steps >= 1 && steps <= 1000)) {
    throw new Error("the shortest way of a journey is drawn in 1 to 1000 steps");
  }
  const [home, goal] = JOURNEYS[journey];
  const [arc, course] = bearing(home, goal);
  const phi0 = rad(home[1]);
  return Array.from({ length: steps + 1 }, (_, i): Place => {
    const far = (arc * i) / steps;
    const up = Math.sin(phi0) * Math.cos(far) + Math.cos(phi0) * Math.sin(far) * Math.cos(course);
    const aside = Math.sin(far) * Math.sin(course);
    const ahead = Math.cos(phi0) * Math.cos(far) - Math.sin(phi0) * Math.sin(far) * Math.cos(course);
    return [home[0] + deg(Math.atan2(aside, ahead)), deg(Math.asin(up))];
  });
}

/** `sin δ = sin ε·sin L`, `L` growing evenly from the spring equinox on. Radians. */
function declination(night: number): number {
  const along = (2 * Math.PI * (FIRST_DAY + night - EQUINOX_DAY)) / YEAR_DAYS;
  return Math.asin(Math.sin(rad(TILT_DEG)) * Math.sin(along));
}

/** How far the sun has turned since noon as it sets, radians; half a turn where it does not set. */
function sunsetHour(phi: number, dec: number): number {
  const level = Math.sin(rad(SUNSET_DEG)) - Math.sin(phi) * Math.sin(dec);
  return Math.acos(Math.max(-1, Math.min(1, level / (Math.cos(phi) * Math.cos(dec)))));
}

/** Where the sun stands an angle `hour` after noon, from north through east, radians. */
function azimuth(phi: number, dec: number, hour: number): number {
  const west = Math.cos(dec) * Math.sin(hour);
  const south = Math.cos(dec) * Math.cos(hour) * Math.sin(phi) - Math.sin(dec) * Math.cos(phi);
  return Math.PI + Math.atan2(west, south);
}

/** What the bird sees at a place on an evening, `night` days after the first, and the course it takes. */
export function sight(setup: Setup, place: Place, night: number): Sight {
  checkSetup(setup);
  if (!(Number.isFinite(place[0]) && Math.abs(place[1]) <= POLE_DEG && night >= 0 && night <= MOST_NIGHTS)) {
    throw new Error("an evening of the flight, at a place that is not a pole");
  }
  const [phi, dec] = [rad(place[1]), declination(night)];
  const hour = sunsetHour(phi, dec);
  const sun = azimuth(phi, dec, hour);
  const [lon0, lat0] = JOURNEYS[setup.journey][0];
  const [phi0, dec0] = [rad(lat0), declination(0)];
  let meant = sun;
  if (setup.compass === "sunset") meant = azimuth(phi0, dec0, sunsetHour(phi0, dec0));
  // East of home the sun sets earlier by the clock of home: there it would still stand further east.
  else if (setup.compass === "home_clock") meant = azimuth(phi0, dec0, hour - rad(place[0] - lon0));
  const course = setup.course_deg + deg(sun - meant);
  return { sun_deg: round(deg(sun)), meant_deg: round(deg(meant)), course_deg: round(course) };
}

/** The flight, night by night. */
export function route(setup: Setup): Route {
  checkSetup(setup);
  const [home, goal] = JOURNEYS[setup.journey];
  let [lon, lat] = home;
  let flown = 0;
  const places: Place[] = [home];
  const courses: number[] = [];
  for (let night = 0; night < MOST_NIGHTS; night += 1) {
    const course = sight(setup, [lon, lat], night).course_deg;
    courses.push(course);
    let north = (STEP_KM * Math.cos(rad(course))) / EARTH_KM;
    let east = (STEP_KM * Math.sin(rad(course)) + setup.wind_km) / EARTH_KM;
    const phi = rad(lat);
    const share = north < 0 ? Math.min(1, (rad(goal[1]) - phi) / north) : 1;
    [north, east] = [share * north, share * east];
    if (phi + north >= rad(POLE_DEG)) return { places, courses, end: "pole", nights: night, flown_km: flown };
    // A stretch of one course: its part to the east is spread over the mean circle of latitude on the way.
    const flat = Math.abs(north) < 1e-9;
    const circle = flat ? Math.cos(phi) : north / (mercator(phi + north) - mercator(phi));
    [lon, lat] = [lon + deg(east / circle), deg(phi + north)];
    flown += EARTH_KM * Math.hypot(north, east);
    places.push([lon, lat]);
    if (share < 1) return { places, courses, end: "arrived", nights: night + share, flown_km: flown };
  }
  return { places, courses, end: "lost", nights: MOST_NIGHTS, flown_km: flown };
}

/** How many degrees east of the goal, at most half way round. */
const asideDeg = (goal: number, lon: number) => round(lon - goal + 180) - 180;

export function figures(setup: Setup): FlightFigures {
  const [home, goal] = JOURNEYS[setup.journey];
  const [arc, course] = bearing(home, goal);
  const way = route(setup);
  let beside: number | null = null;
  if (way.end === "arrived") {
    const aside = asideDeg(goal[0], way.places[way.places.length - 1][0]);
    beside = Math.sign(aside) * EARTH_KM * bearing(goal, [goal[0] + aside, goal[1]])[0];
  }
  return {
    shortest_km: arc * EARTH_KM,
    shortest_course_deg: round(deg(course)),
    flown_km: way.flown_km,
    nights: way.nights,
    end: way.end,
    beside_km: beside,
    // Small turns added up, so that a course that passes north does not jump.
    turned_deg: way.courses.slice(1).reduce((sum, b, i) => sum + asideDeg(way.courses[i], b), 0),
  };
}

/** The first evening's course that leads to the goal on the shortest flight without wind, to a tenth of a degree. */
export function bestCourse(journey: Journey, compass: Compass): number {
  const goal = JOURNEYS[journey][1];
  const aside = (course: number): readonly [number, number] | null => {
    const way = route({ journey, compass, course_deg: course, wind_km: 0 });
    return way.end === "arrived" ? [asideDeg(goal[0], way.places[way.places.length - 1][0]), way.flown_km] : null;
  };
  const whole = Array.from({ length: 361 }, (_, course) => aside(course));
  let [shortest, low] = [Infinity, 0];
  for (let course = 0; course < 360; course += 1) {
    const [one, two] = [whole[course], whole[course + 1]];
    // A goal passed on the far side of the globe changes the sign too, by a jump.
    const met = one && two && one[0] * two[0] <= 0 && Math.abs(one[0] - two[0]) < 90;
    if (met && one[1] < shortest) [shortest, low] = [one[1], course];
  }
  const east = (whole[low]?.[0] ?? 0) > 0;
  let high = low + 1;
  for (let k = 0; k < 12; k += 1) {
    const middle = (low + high) / 2;
    const there = aside(middle);
    if (there !== null && there[0] > 0 === east) low = middle;
    else high = middle;
  }
  return Math.floor(10 * low + 0.5) / 10;
}
