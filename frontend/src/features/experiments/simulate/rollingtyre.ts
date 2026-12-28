/**
 * Steel on steel rolls on, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rolling_resistance.py`: what holds a car and
 * a train back, how far and how long each rolls once let go, and where both are at any
 * moment, all in closed form; held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the wheels and the speed, and the drawing follows at 60
 * frames a second. Not ported: the page's start, which comes with the defaults.
 * A change to the model is made in Python first.
 */

export type Wheels = "tyres" | "steel";

const AIR_KG_M3 = 1.2041;
const GRAVITY = 9.81;
const CAR_KG = 1800;
const CAR_DRAG_M2 = 0.65;
const TRAIN_KG = 366_000;
const TRAIN_LINEAR = 43;
const TRAIN_SQUARE = 7.5;
const SPEED_KM_H = [10, 160] as const;
const TYRES_PERMILLE = [6, 15] as const;
const STEEL_PERMILLE = [0.4, 2.5] as const;

/** The engine's `Setup`: the speed at which both are let go, what the two kinds of wheels cost, and who stands on which. */
export interface Setup {
  speed_km_h: number;
  tyres_permille: number;
  steel_permille: number;
  car_wheels: Wheels;
  train_wheels: Wheels;
}

/** The engine's `Vehicle`. */
interface Vehicle {
  mass_kg: number;
  rolling_n: number;
  linear: number;
  square: number;
}

/** The engine's `Roll`. */
interface Roll {
  rolling_n: number;
  air_n: number;
  n_per_tonne: number;
  slope_permille: number;
  wh_per_tkm: number;
  metres: number;
  seconds: number;
}

/** The engine's `RollingtyreFigures`. */
export interface RollingtyreFigures {
  car: Roll;
  train: Roll;
  car_tyres_m: number;
  car_steel_m: number;
  train_tyres_m: number;
  train_steel_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  car_m: number;
  car_km_h: number;
  train_m: number;
  train_km_h: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounded = [
    ["speed_km_h", s.speed_km_h, SPEED_KM_H],
    ["tyres_permille", s.tyres_permille, TYRES_PERMILLE],
    ["steel_permille", s.steel_permille, STEEL_PERMILLE],
  ] as const;
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  for (const [name, wheels] of [
    ["car_wheels", s.car_wheels],
    ["train_wheels", s.train_wheels],
  ] as const) {
    if (wheels !== "tyres" && wheels !== "steel") throw new Error(`${name} must be tyres or steel`);
  }
}

const rollingN = (s: Setup, wheels: Wheels, massKg: number) =>
  ((wheels === "tyres" ? s.tyres_permille : s.steel_permille) / 1000) * massKg * GRAVITY;

const carOn = (s: Setup, wheels: Wheels): Vehicle => ({
  mass_kg: CAR_KG,
  rolling_n: rollingN(s, wheels, CAR_KG),
  linear: 0,
  square: 0.5 * AIR_KG_M3 * CAR_DRAG_M2,
});

const trainOn = (s: Setup, wheels: Wheels): Vehicle => ({
  mass_kg: TRAIN_KG,
  rolling_n: rollingN(s, wheels, TRAIN_KG),
  linear: TRAIN_LINEAR,
  square: TRAIN_SQUARE,
});

const airN = (v: Vehicle, speed: number) => v.linear * speed + v.square * speed ** 2;

const rootOf = (v: Vehicle) => Math.sqrt(4 * v.square * v.rolling_n - v.linear ** 2);

const angle = (v: Vehicle, speed: number) => Math.atan((2 * v.square * speed + v.linear) / rootOf(v));

/** How long it takes from `start` to `end`, m/s. */
const secondsTo = (v: Vehicle, start: number, end: number) =>
  ((2 * v.mass_kg) / rootOf(v)) * (angle(v, start) - angle(v, end));

/** How far it rolls from `start` to `end`, m/s. */
function metresTo(v: Vehicle, start: number, end: number): number {
  const log = Math.log((v.rolling_n + airN(v, start)) / (v.rolling_n + airN(v, end)));
  return (v.mass_kg * log - v.linear * secondsTo(v, start, end)) / (2 * v.square);
}

function rollOf(vehicle: Vehicle, start: number): Roll {
  const air = airN(vehicle, start);
  const perTonne = ((vehicle.rolling_n + air) / vehicle.mass_kg) * 1000;
  return {
    rolling_n: vehicle.rolling_n,
    air_n: air,
    n_per_tonne: perTonne,
    slope_permille: perTonne / GRAVITY,
    wh_per_tkm: perTonne / 3.6,
    metres: metresTo(vehicle, start, 0),
    seconds: secondsTo(vehicle, start, 0),
  };
}

/** The engine's `figures`: the page's numbers for one start. */
export function figures(s: Setup): RollingtyreFigures {
  checkSetup(s);
  const start = s.speed_km_h / 3.6;
  const car = rollOf(carOn(s, s.car_wheels), start);
  const train = rollOf(trainOn(s, s.train_wheels), start);
  return {
    car,
    train,
    car_tyres_m: metresTo(carOn(s, "tyres"), start, 0),
    car_steel_m: metresTo(carOn(s, "steel"), start, 0),
    train_tyres_m: metresTo(trainOn(s, "tyres"), start, 0),
    train_steel_m: metresTo(trainOn(s, "steel"), start, 0),
  };
}

/** How far it has come, m, and its speed, km/h. */
function after(v: Vehicle, start: number, tS: number): readonly [number, number] {
  if (tS === 0) return [0, 3.6 * start];
  if (tS >= secondsTo(v, start, 0)) return [metresTo(v, start, 0), 0];
  const root = rootOf(v);
  const turned = Math.tan(angle(v, start) - (root * tS) / (2 * v.mass_kg));
  const speed = (root * turned - v.linear) / (2 * v.square);
  return [metresTo(v, start, speed), 3.6 * speed];
}

/** The engine's `at`: where the two are `tS` seconds after they were let go. */
export function at(s: Setup, tS: number): Moment {
  checkSetup(s);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("t_s must be 0 or more");
  const start = s.speed_km_h / 3.6;
  const [car_m, car_km_h] = after(carOn(s, s.car_wheels), start, tS);
  const [train_m, train_km_h] = after(trainOn(s, s.train_wheels), start, tS);
  return { car_m, car_km_h, train_m, train_km_h };
}
