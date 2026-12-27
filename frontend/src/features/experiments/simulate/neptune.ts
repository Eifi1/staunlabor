/**
 * The planet found by reckoning, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/neptune_discovery.py`: Uranus's 21 errors against its tables,
 * what an unseen planet's pull makes of them, and the search for the planet that explains them. Held
 * to the engine by `simulate.test.ts`.
 *
 * Why here: the charts follow the sliders, and the search answers a button. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

/** Observation less theory, seconds of arc of mean longitude, every three years from 1780 to 1840 (Adams 1846). */
export const ERRORS: readonly number[] = [
  3.42, 8.19, 11.74, 17.75, 17.22, 19.52, 19.06, 20.24, 22.19, 20.52, 21.89, 21.19, 22.5, 20.78, 21.5, 18.97, 11.5,
  -4.29, -22.63, -46.7, -73.09,
];
export const YEARS: readonly number[] = ERRORS.map((_, i) => 1780 + 3 * i);

/** 1 January 1847, the day the directions are given for. */
export const EPOCH = 1847;
export const URANUS_AU = 19.189;
export const URANUS_DEG_YEAR = 4.28482;
export const URANUS_DEG = 15.52;
const SUN_EARTHS = 332_946;

/** Neptune as it is: where it stood at the epoch, its distance and its mass. */
export const NEPTUNE = { direction_deg: 327.4, distance_au: 30.07, mass_earths: 17.15 };
export const BODE_AU = 38.8;

export const DIRECTION_DEG: readonly [number, number] = [0, 360];
export const DISTANCE_AU: readonly [number, number] = [25, 45];
export const MASS_EARTHS: readonly [number, number] = [0, 120];

const PARTS = 24;
const POINTS = 128;
const RAD = Math.PI / 180;
const ARCSEC = 3600 / RAD;
const MIDDLE = 1810;
const STEP_DEG = 2;
const CUTS = 40;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The engine's `Planet`: the unseen planet's direction at the epoch, its distance and its mass. */
export interface Planet {
  direction_deg: number;
  distance_au: number;
  mass_earths: number;
}

/** The engine's `Reading`. */
export interface Reading {
  theory: number[];
  left: number[];
  rms: number;
  greatest: number;
  best_mass: number;
}

/** The engine's `PlanetFigures`. */
export interface PlanetFigures {
  lap_years: number;
  meets_years: number;
  overtaken: number;
  pull_ppm: number;
  swing_arcsec: number;
}

/** The engine's `Planet.__post_init__`: the same bounds, the same refusals. */
function checkPlanet(planet: Planet): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["direction", planet.direction_deg, DIRECTION_DEG],
    ["distance", planet.distance_au, DISTANCE_AU],
    ["mass", planet.mass_earths, MASS_EARTHS],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);

/** What of `values` is left without its shares along `basis`. */
function without(basis: number[][], values: readonly number[]): number[] {
  return basis.reduce(
    (rest, one) => {
      const share = dot(rest, one);
      return rest.map((r, i) => r - share * one[i]);
    },
    [...values],
  );
}

/** The four changes to Uranus's own orbit over the 21 years, made square to one another and of length one. */
function ordinary(): number[][] {
  const turn = YEARS.map((year) => URANUS_DEG_YEAR * (year - MIDDLE) * RAD);
  const basis: number[][] = [];
  for (const change of [YEARS.map(() => 1), turn, turn.map(Math.sin), turn.map(Math.cos)]) {
    const rest = without(basis, change);
    const length = Math.sqrt(dot(rest, rest));
    basis.push(rest.map((r) => r / length));
  }
  return basis;
}

const ORDINARY = ordinary();
const UNEXPLAINED = without(ORDINARY, ERRORS);

/** How far a planet at this distance goes round in a year. */
export function degYear(distanceAu: number): number {
  return URANUS_DEG_YEAR * (URANUS_AU / distanceAu) ** 1.5;
}

/** For j = 1, 2, … how far the part sin jψ of the pull moves Uranus along, seconds of arc per Earth mass. */
function pullParts(distanceAu: number): number[] {
  const far = distanceAu / URANUS_AU;
  const slower = 1 - degYear(distanceAu) / URANUS_DEG_YEAR;
  const outward: number[] = [];
  const along: number[] = [];
  for (let q = 0; q < POINTS; q++) {
    const psi = (2 * Math.PI * q) / POINTS;
    const cube = (1 + far * far - 2 * far * Math.cos(psi)) ** 1.5;
    outward.push((far * Math.cos(psi) - 1) / cube - Math.cos(psi) / far ** 2);
    along.push(Math.sin(psi) / far ** 2 - (far * Math.sin(psi)) / cube);
  }
  const angle = (jq: number) => (2 * Math.PI * (jq % POINTS)) / POINTS;
  return Array.from({ length: PARTS }, (_, i) => {
    const j = i + 1;
    const w = j * slower;
    const r = (2 / POINTS) * outward.reduce((sum, f, q) => sum + f * Math.cos(angle(j * q)), 0);
    const t = (2 / POINTS) * along.reduce((sum, f, q) => sum + f * Math.sin(angle(j * q)), 0);
    const x = (r - (2 * t) / w) / (1 - w * w);
    return ((-(t + 2 * w * x) / (w * w)) * ARCSEC) / SUN_EARTHS;
  });
}

/** The errors a planet of one Earth mass makes that no ordinary orbit of Uranus explains. */
function bendOf(parts: number[], directionDeg: number, distanceAu: number): number[] {
  const ahead = URANUS_DEG - directionDeg;
  const gain = URANUS_DEG_YEAR - degYear(distanceAu);
  const made = YEARS.map((year) => {
    const psi = (ahead + gain * (year - EPOCH)) * RAD;
    return parts.reduce((sum, part, j) => sum + part * Math.sin((j + 1) * psi), 0);
  });
  return without(ORDINARY, made);
}

const massFor = (bend: number[]) =>
  Math.min(MASS_EARTHS[1], Math.max(MASS_EARTHS[0], dot(UNEXPLAINED, bend) / dot(bend, bend)));

const rmsOf = (left: number[]) => Math.sqrt(dot(left, left) / left.length);

const restOf = (bend: number[], massEarths: number) => UNEXPLAINED.map((u, i) => u - massEarths * bend[i]);

/** What the theory with this planet says of the errors, and what is left of them. */
export function reading(planet: Planet): Reading {
  checkPlanet(planet);
  const bend = bendOf(pullParts(planet.distance_au), planet.direction_deg, planet.distance_au);
  const left = restOf(bend, planet.mass_earths);
  return {
    theory: left.map((r, i) => ERRORS[i] - r),
    left,
    rms: rmsOf(left),
    greatest: Math.max(...left.map(Math.abs)),
    best_mass: massFor(bend),
  };
}

/** The planet's way round, whatever the errors say. */
export function figures(planet: Planet): PlanetFigures {
  checkPlanet(planet);
  const gain = URANUS_DEG_YEAR - degYear(planet.distance_au);
  const meets = 360 / gain;
  const since = (URANUS_DEG - planet.direction_deg) / gain;
  const laps = Math.floor((EPOCH - since - MIDDLE) / meets + 0.5);
  return {
    lap_years: 360 / degYear(planet.distance_au),
    meets_years: meets,
    overtaken: EPOCH - since - laps * meets,
    pull_ppm: ((1e6 * planet.mass_earths) / SUN_EARTHS) * (URANUS_AU / (planet.distance_au - URANUS_AU)) ** 2,
    swing_arcsec: planet.mass_earths * Math.abs(pullParts(planet.distance_au)[1]),
  };
}

/** The planet at this distance that leaves least of the errors: all round in steps, then closer in. */
export function search(distanceAu: number): Planet {
  const parts = pullParts(distanceAu);
  const leftAt = (direction: number) => {
    const bend = bendOf(parts, direction, distanceAu);
    return rmsOf(restOf(bend, massFor(bend)));
  };
  let best = 0;
  let least = Infinity;
  for (let direction = 0; direction < 360; direction += STEP_DEG) {
    const left = leftAt(direction);
    if (left < least) [best, least] = [direction, left];
  }
  let [low, high] = [best - STEP_DEG, best + STEP_DEG];
  for (let cut = 0; cut < CUTS; cut++) {
    const [a, b] = [high - GOLDEN * (high - low), low + GOLDEN * (high - low)];
    if (leftAt(a) < leftAt(b)) high = b;
    else low = a;
  }
  const direction = ((low + high) / 2 + 360) % 360;
  const planet = {
    direction_deg: direction,
    distance_au: distanceAu,
    mass_earths: massFor(bendOf(parts, direction, distanceAu)),
  };
  checkPlanet(planet);
  return planet;
}

/** What is left, at the best mass, if Uranus overtook a planet at this distance in each of these years. */
export function valley(distanceAu: number, overtaken: readonly number[]): number[] {
  const parts = pullParts(distanceAu);
  const gain = URANUS_DEG_YEAR - degYear(distanceAu);
  return overtaken.map((year) => {
    const bend = bendOf(parts, URANUS_DEG - gain * (EPOCH - year), distanceAu);
    return rmsOf(restOf(bend, massFor(bend)));
  });
}
