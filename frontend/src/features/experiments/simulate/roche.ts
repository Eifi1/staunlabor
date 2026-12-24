/**
 * Too close to Saturn, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/roche_limit.py` — the three limits, the
 * shape a loose moon takes at every distance, the strength a firm one needs,
 * the pieces' flight into a ring and the page's figures — held to it by
 * `simulate.test.ts`. The elliptic integrals are the buckling's port's.
 *
 * Why here: the moon is drawn inwards and its pieces fly sixty times a second,
 * and its shape follows. Closed forms and a bisection, no time steps. A change
 * to the model is made in Python first.
 */

import { incomplete } from "./buckling";

export type Planet = "saturn" | "jupiter" | "earth";
export type Body = "loose" | "firm";
type State = "whole" | "torn" | "firm" | "lifting";
/** a₁, a₂, a₃ over the radius of the ball of the same volume. */
export type Axes = readonly [number, number, number];

export const G = 6.6743e-11;
export const RADIUS_KM: Record<Planet, number> = { saturn: 58_232.0, jupiter: 69_911.0, earth: 6371.0 };
export const DENSITY: Record<Planet, number> = { saturn: 687.0, jupiter: 1326.0, earth: 5513.0 };
export const RINGS_KM = [
  [74_658.0, 91_975.0],
  [91_975.0, 117_507.0],
  [122_340.0, 136_780.0],
] as const;
export const MOONS = [
  [133_583.0, 420.0],
  [137_670.0, 500.0],
  [139_353.0, 480.0],
  [141_700.0, 490.0],
  [151_422.0, 640.0],
  [151_472.0, 630.0],
  [185_520.0, 1150.0],
] as const;
export const STILL = 2 ** (1 / 3);
export const LOCKED = 3 ** (1 / 3);
export const LAST_SHAPE = 0.4825736;
export const DISTANCES = [1.1, 4.0] as const;
export const DENSITIES = [300.0, 4000.0] as const;
export const RADII_KM = [1.0, 500.0] as const;
export const HALVINGS = 48;

/** The engine's `Setup`: the distance in planet's radii, the density in kg/m³. */
export interface Setup {
  planet: Planet;
  body: Body;
  distance: number;
  density: number;
  radius_km: number;
}

/** The engine's `RocheFigures`. */
export interface RocheFigures {
  state: State;
  distance_km: number;
  loose_km: number;
  locked_km: number;
  still_km: number;
  needed: number;
  tide: number;
  axes: Axes | null;
  strength_pa: number;
  round_h: number;
  close_rounds: number;
  close_days: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.planet in RADIUS_KM)) throw new Error("the planet is saturn, jupiter or earth");
  if (s.body !== "loose" && s.body !== "firm") throw new Error("the moon is loose or firm");
  if (!(s.distance >= DISTANCES[0] && s.distance <= DISTANCES[1])) {
    throw new Error(`the moon is ${DISTANCES[0]} to ${DISTANCES[1]} planet's radii away`);
  }
  if (!(s.density >= DENSITIES[0] && s.density <= DENSITIES[1])) {
    throw new Error(`the moon's density is ${DENSITIES[0]} to ${DENSITIES[1]} kg/m³`);
  }
  if (!(s.radius_km >= RADII_KM[0] && s.radius_km <= RADII_KM[1])) {
    throw new Error(`the moon's radius is ${RADII_KM[0]} to ${RADII_KM[1]} km`);
  }
}

/** A₁, A₂, A₃ of the ellipsoid 1 : b : c: how strongly it pulls along each axis. */
function indexSymbols(b: number, c: number): Axes {
  const sinPhi = Math.sqrt(1 - c * c);
  const k2 = (1 - b * b) / (1 - c * c);
  const [f, e] = incomplete(Math.acos(c), Math.sqrt(k2));
  const front = (2 * b * c) / sinPhi ** 3;
  const first = (front * (f - e)) / k2;
  const third = (front * ((b * sinPhi) / c - e)) / (1 - k2);
  return [first, 2 - first - third, third];
}

/** a₂/a₁ and µ = Ω²/(πGρ) of the level ellipsoid with a₃/a₁ = `c`. */
export function balance(c: number): [number, number] {
  let [low, high, tide] = [c, 1.0, 0.0];
  for (let i = 0; i < HALVINGS; i++) {
    const b = (low + high) / 2;
    const [first, second, third] = indexSymbols(b, c);
    const along = (2 / 3) * (first - b * b * second);
    tide = (2 * (b * b * second - c * c * third)) / (c * c);
    if (along > tide) low = b;
    else high = b;
  }
  return [(low + high) / 2, tide];
}

export const [LAST_WIDTH, MOST_TIDE] = balance(LAST_SHAPE);
export const LOOSE = (4 / (3 * MOST_TIDE)) ** (1 / 3);
export const LAST_LENGTH = (LAST_WIDTH * LAST_SHAPE) ** (-1 / 3);

/** The distance in R·(ρ_M/ρ_m)^(1/3), the measure in which the limits are plain numbers. */
function scaled(s: Setup): number {
  return s.distance * (s.density / DENSITY[s.planet]) ** (1 / 3);
}

/** The loose moon's three axes at the scaled distance `at`; null within the limit. */
export function shape(at: number): Axes | null {
  if (!(at > 0)) throw new Error("a distance is more than naught");
  if (at < LOOSE) return null;
  const tide = 4 / (3 * at ** 3);
  let [low, high] = [LAST_SHAPE, 1.0];
  for (let i = 0; i < HALVINGS; i++) {
    const c = (low + high) / 2;
    if (balance(c)[1] > tide) low = c;
    else high = c;
  }
  const c = (low + high) / 2;
  const [b] = balance(c);
  const long = (b * c) ** (-1 / 3);
  return [long, b * long, c * long];
}

function limitKm(s: Setup, number: number): number {
  return number * RADIUS_KM[s.planet] * (DENSITY[s.planet] / s.density) ** (1 / 3);
}

/** The density whose limit with `number` lies `distance` planet's radii out, kg/m³. */
export function densityAt(planet: Planet, distance: number, number: number): number {
  if (!(distance > 0)) throw new Error("a distance is more than naught");
  return DENSITY[planet] * (number / distance) ** 3;
}

function rate(s: Setup): number {
  return Math.sqrt(((4 / 3) * Math.PI * G * DENSITY[s.planet]) / s.distance ** 3);
}

function strengthPa(s: Setup): number {
  const own = (4 / 3) * Math.PI * G * s.density;
  return Math.max(0, ((s.density * (1000 * s.radius_km) ** 2) / 4) * (3 * rate(s) ** 2 - own));
}

/** Where a piece is after `rounds` rounds that was let go at rest `x` outwards and `y` ahead. */
export function drift(x: number, y: number, rounds: number): [number, number] {
  const nt = 2 * Math.PI * rounds;
  return [x * (4 - 3 * Math.cos(nt)), y + 6 * x * (Math.sin(nt) - nt)];
}

function stateOf(s: Setup): State {
  const at = scaled(s);
  if (s.body === "loose") return at < LOOSE ? "torn" : "whole";
  return at < LOCKED ? "lifting" : "firm";
}

/** The page's numbers for `s`. */
export function figures(s: Setup): RocheFigures {
  checkSetup(s);
  const at = scaled(s);
  const away = s.distance * RADIUS_KM[s.planet];
  const hours = (2 * Math.PI) / rate(s) / 3600;
  const rounds = away / (12 * LAST_LENGTH * s.radius_km);
  return {
    state: stateOf(s),
    distance_km: away,
    loose_km: limitKm(s, LOOSE),
    locked_km: limitKm(s, LOCKED),
    still_km: limitKm(s, STILL),
    needed: densityAt(s.planet, s.distance, LOOSE),
    tide: (LOCKED / at) ** 3,
    axes: s.body === "loose" ? shape(at) : [1, 1, 1],
    strength_pa: strengthPa(s),
    round_h: hours,
    close_rounds: rounds,
    close_days: (rounds * hours) / 24,
  };
}
