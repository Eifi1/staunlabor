/**
 * The planet that turns back, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/retrograde_loop.py` — the planets on
 * JPL's ellipses, the planet in the earth's sky, the loop nearest to a day, the
 * same on circles and the stars beside the road — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the planets and the line of sight move at sixty frames a second. A
 * loop is searched for once, when it is chosen. A change to the model is made
 * in Python first.
 */

export const ELEMENTS = {
  venus: [
    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  ],
  earth: [
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  ],
  mars: [
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ],
  jupiter: [
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  ],
} as const;
export const PLANETS = ["venus", "mars", "jupiter"] as const;
export const CENTURY_D = 36_525;
export const STEP_D = 0.01;
export const SEARCH_STEPS = 40;
export const HALVINGS = 50;
export const KEPLER_STEPS = 8;
export const LEAST_DAY = -36_525;
export const MOST_DAY = 17_000;
export const STARS = {
  hamal: [31.79, 23.46],
  aldebaran: [68.98, 16.51],
  elnath: [81.57, 28.61],
  alhena: [99.43, 16.4],
  castor: [113.65, 31.89],
  pollux: [116.33, 28.03],
  regulus: [152.09, 11.97],
  algieba: [154.99, 19.84],
  denebola: [177.26, 14.57],
  porrima: [190.42, -1.45],
  spica: [201.3, -11.16],
  zubenelgenubi: [222.67, -16],
  antares: [247.35, -26.43],
  nunki: [283.82, -26.3],
  deneb_algedi: [326.76, -16.13],
  skat: [343.66, -15.82],
} as const;
export const OBLIQUITY = 23.43928;

export type Planet = (typeof PLANETS)[number];
export type Body = keyof typeof ELEMENTS;
export type Star = keyof typeof STARS;
/** The engine's `Vector`: au from the sun or the earth, z to the north. */
export type Vector = readonly [number, number, number];

/** The engine's `Look`: whose loop, and the day, counted from noon of 1 January 2000. */
export interface Look {
  planet: Planet;
  day: number;
}

/** The engine's `Sight`: the planet in the earth's sky, degrees and au; east counts up. */
export interface Sight {
  lon: number;
  lat: number;
  au: number;
  speed: number;
  from_sun: number;
}

/** The engine's `Loop`: when the planet turns back, is overtaken and turns on, how far
 *  back it went, when it was nearest and how near. */
export interface Loop {
  start: number;
  middle: number;
  end: number;
  arc: number;
  nearest: number;
  nearest_au: number;
}

/** The engine's `Circles`: the same if both planets went round on circles. */
export interface Circles {
  synodic: number;
  at_sun: number;
  at_earth: number;
  lasts: number;
  arc: number;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
/** Python's `%`: never negative. */
const mod = (value: number, by: number) => ((value % by) + by) % by;

/** The same angle between −180° and 180°. */
export const turned = (degrees: number) => mod(degrees + 180, 360) - 180;

/** Refuses what the engine's `Look` refuses. */
function checked(look: Look): void {
  if (!PLANETS.includes(look.planet)) throw new Error(`a planet is one of ${PLANETS.join(", ")}`);
  if (!(look.day >= LEAST_DAY && look.day <= MOST_DAY)) {
    throw new Error(`a day lies between ${LEAST_DAY} and ${MOST_DAY}`);
  }
}

/** Where a planet stands, au from the sun, x towards the spring equinox, z to the north. */
export function place(name: Body, day: number): Vector {
  const [start, drift] = ELEMENTS[name];
  const [a, e, tilt, mean, peri, node] = start.map((s, k) => s + (drift[k] * day) / CENTURY_D);
  const anomaly = rad(turned(mean - peri));
  let ecc = anomaly + e * Math.sin(anomaly);
  for (let k = 0; k < KEPLER_STEPS; k += 1) {
    ecc += (anomaly - ecc + e * Math.sin(ecc)) / (1 - e * Math.cos(ecc));
  }
  const u = a * (Math.cos(ecc) - e);
  const v = a * Math.sqrt(1 - e * e) * Math.sin(ecc);
  const [w, o, i] = [rad(peri - node), rad(node), rad(tilt)];
  const along = u * Math.cos(w) - v * Math.sin(w);
  const across = u * Math.sin(w) + v * Math.cos(w);
  return [
    along * Math.cos(o) - across * Math.sin(o) * Math.cos(i),
    along * Math.sin(o) + across * Math.cos(o) * Math.cos(i),
    across * Math.sin(i),
  ];
}

/** The planet as seen from the earth: the difference of the two places. */
export function fromEarth(planet: Planet, day: number): Vector {
  const [p, e] = [place(planet, day), place("earth", day)];
  return [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
}

const length = (v: Vector) => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
const lonOf = (v: Vector) => mod(deg(Math.atan2(v[1], v[0])), 360);

const speedOf = (planet: Planet, day: number) =>
  turned(lonOf(fromEarth(planet, day + STEP_D)) - lonOf(fromEarth(planet, day - STEP_D))) / (2 * STEP_D);

const receding = (planet: Planet, day: number) =>
  length(fromEarth(planet, day + STEP_D)) - length(fromEarth(planet, day - STEP_D));

export function sight(planet: Planet, day: number): Sight {
  const v = fromEarth(planet, day);
  const e = place("earth", day);
  const au = length(v);
  const towardsSun = -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / (au * length(e));
  return {
    lon: lonOf(v),
    lat: deg(Math.asin(v[2] / au)),
    au,
    speed: speedOf(planet, day),
    from_sun: deg(Math.acos(Math.max(-1, Math.min(1, towardsSun)))),
  };
}

/** A planet's mean motion round the sun, degrees a day. */
export const aDay = (name: Body) => ELEMENTS[name][1][3] / CENTURY_D;

/** Where `f` changes its sign between two days, by halving. */
function zero(f: (day: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  const first = f(low) > 0;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (f(middle) > 0 === first) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** From the overtaking a day at a time until the planet goes east, then between the last two days. */
function standstill(planet: Planet, middle: number, way: 1 | -1): number {
  let day = middle;
  while (speedOf(planet, day) <= 0) day += way;
  return zero((d) => speedOf(planet, d), Math.min(day - way, day), Math.max(day - way, day));
}

/** The loop whose overtaking is nearest to `day`, by the planets' angle at the sun. */
export function loopNear(planet: Planet, day: number): Loop {
  const rate = aDay(planet) - aDay("earth");
  let middle = day;
  for (let k = 0; k < SEARCH_STEPS; k += 1) {
    middle -= turned(lonOf(place(planet, middle)) - lonOf(place("earth", middle))) / rate;
  }
  const [start, end] = [standstill(planet, middle, -1), standstill(planet, middle, 1)];
  const nearest = zero((d) => receding(planet, d), start, end);
  return {
    start,
    middle,
    end,
    arc: turned(lonOf(fromEarth(planet, start)) - lonOf(fromEarth(planet, end))),
    nearest,
    nearest_au: length(fromEarth(planet, nearest)),
  };
}

/** The loop the visitor looks at: the one nearest to their day. */
export function loopFor(look: Look): Loop {
  checked(look);
  return loopNear(look.planet, look.day);
}

/** The loop if both planets went round on circles, evenly. */
export function circles(planet: Planet): Circles {
  const synodic = 360 / Math.abs(aDay("earth") - aDay(planet));
  const a = ELEMENTS[planet][0][0];
  const root = Math.sqrt(a);
  const atSun = Math.acos(root / (a - root + 1));
  const atEarth = deg(Math.atan2(a * Math.sin(atSun), Math.abs(a * Math.cos(atSun) - 1)));
  const lasts = (deg(atSun) / 180) * synodic;
  return { synodic, at_sun: deg(atSun), at_earth: atEarth, lasts, arc: 2 * atEarth - aDay("earth") * lasts };
}

/** A star's ecliptic longitude and latitude, degrees. */
export function star(name: Star): [number, number] {
  const [ra, dec] = STARS[name].map(rad);
  const tilt = rad(OBLIQUITY);
  const [x, y, z] = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  const lat = Math.asin(z * Math.cos(tilt) - y * Math.sin(tilt));
  return [mod(deg(Math.atan2(y * Math.cos(tilt) + z * Math.sin(tilt), x)), 360), deg(lat)];
}
