/**
 * Braking fills the battery, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/regenerative_braking.py` — an
 * electric car over a pass, what the climb costs and the way down gives back,
 * and the share a stop on the level returns — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawings follow a slider at once, and the trick's chart asks
 * for dozens of stops. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const AIR_KG_M3 = 1.2041;
const GRAVITY = 9.81;
const ROLLING = 0.01;
const DRAG_M2 = 0.65;
const CAR_KG = 1800;
const KWH_J = 3.6e6;
export const PASSAGE = 0.84;
export const HEIGHTS_M: readonly [number, number] = [100, 2000];
export const GRADES_PCT: readonly [number, number] = [2, 15];
export const SPEEDS_KM_H: readonly [number, number] = [20, 100];
export const MASSES_KG: readonly [number, number] = [1000, 3500];
export const LIMITS_KW: readonly [number, number] = [0, 150];
const CRUISES_KM_H: readonly [number, number] = [20, 130];
export const APART_KM: readonly [number, number] = [0.3, 30];

/** The engine's `Pass`: height, slope and speed, the car's mass, the most power the battery takes in. */
export interface Pass {
  height_m: number;
  grade_pct: number;
  speed_km_h: number;
  mass_kg: number;
  limit_kw: number;
}

/** The engine's `PassFigures`. */
export interface PassFigures {
  way_km: number;
  minutes: number;
  slope_n: number;
  tyres_n: number;
  air_n: number;
  up_kwh: number;
  down_kwh: number;
  net_kwh: number;
  share: number;
  again_m: number;
  wheels_kw: number;
  battery_kw: number;
  back_kwh: number;
  tyres_kwh: number;
  air_kwh: number;
  drive_kwh: number;
  friction_kwh: number;
}

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) {
    throw new RangeError(`${name} is ${low} to ${high}`);
  }
}

/** The air's force on the car, N. */
function airForce(speed_km_h: number): number {
  const speed = speed_km_h / 3.6;
  return 0.5 * AIR_KG_M3 * DRAG_M2 * speed * speed;
}

/** The engine's `figures`: everything the page shows of one pass, up and down. */
export function figures(trip: Pass): PassFigures {
  within("the height in metres", trip.height_m, HEIGHTS_M);
  within("the slope in per cent", trip.grade_pct, GRADES_PCT);
  within("the speed in km/h", trip.speed_km_h, SPEEDS_KM_H);
  within("the mass in kilograms", trip.mass_kg, MASSES_KG);
  within("the most the battery takes in kilowatts", trip.limit_kw, LIMITS_KW);
  const angle = Math.atan(trip.grade_pct / 100);
  const weight = trip.mass_kg * GRAVITY;
  const way = trip.height_m / Math.sin(angle);
  const speed = trip.speed_km_h / 3.6;
  const seconds = way / speed;
  const slope = weight * Math.sin(angle);
  const tyres = ROLLING * weight * Math.cos(angle);
  const air = airForce(trip.speed_km_h);
  const climb = ((slope + tyres + air) * way) / KWH_J;
  const up = climb / PASSAGE;
  // What is left of the slope's pull for the generator, W; below naught the motor has to add it.
  const wheels = (slope - tyres - air) * speed;
  const given = wheels > 0 ? PASSAGE * wheels : wheels / PASSAGE;
  const battery = Math.min(given, trip.limit_kw * 1000);
  // What the battery does not take never reaches the generator: the friction brakes have it.
  const friction = battery < given ? wheels - battery / PASSAGE : 0;
  const down = (battery * seconds) / KWH_J;
  const back = Math.max(down, 0);
  return {
    way_km: way / 1000,
    minutes: seconds / 60,
    slope_n: slope,
    tyres_n: tyres,
    air_n: air,
    up_kwh: up,
    down_kwh: down,
    net_kwh: up - down,
    share: back / up,
    again_m: (back / up) * trip.height_m,
    wheels_kw: wheels / 1000,
    battery_kw: battery / 1000,
    back_kwh: back,
    tyres_kwh: (2 * tyres * way) / KWH_J,
    air_kwh: (2 * air * way) / KWH_J,
    drive_kwh: up - climb + ((wheels - friction - battery) * seconds) / KWH_J,
    friction_kwh: (friction * seconds) / KWH_J,
  };
}

/** The engine's `stop_share`: on the level, what comes back of the energy for one start, the way and the stop. */
export function stopShare(speed_km_h: number, apart_km: number): number {
  within("the speed between the stops in km/h", speed_km_h, CRUISES_KM_H);
  within("the way between the stops in km", apart_km, APART_KM);
  const speed = speed_km_h / 3.6;
  const motion = 0.5 * CAR_KG * speed * speed;
  const held = (ROLLING * CAR_KG * GRAVITY + airForce(speed_km_h)) * apart_km * 1000;
  return (PASSAGE * PASSAGE * motion) / (motion + held);
}
