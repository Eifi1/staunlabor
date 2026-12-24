/**
 * Nothing keeps warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vacuum_flask.py` (the air in the gap by Lasance's
 * approximation, radiation between two like walls, neck and stopper, the outer wall's balance, the
 * drink's temperature over a day), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and its curves follow the sliders. Not ported: the page's flask, which comes
 * with the defaults. A change to the model is made in Python first.
 */

export const SIGMA = 5.670374419e-8;
export const ZERO_C = 273.15;
export const AIR_W_M_K = 0.0262;
export const AIR_K = 300.0;
export const LASANCE = 7.6e-5;
export const GLASS = 0.91;
export const SILVER = 0.02;
export const OUTSIDE_W_M2_K = 10.0;
export const LITRES = 0.9;
export const RADIUS_M = 0.04;
export const GAP_M = 0.005;
export const AREA_M2 = (2 * LITRES) / 1000 / RADIUS_M + Math.PI * RADIUS_M * RADIUS_M;
export const WATER_J_KG_K = 4184.0;
export const HEAT_J_K = LITRES * WATER_J_KG_K;
export const AIR_PA = 100_000.0;
export const VACUUM_PA = 0.001;
export const HOURS = 24;
export const STEP_S = 300.0;
export const DRINK_C = [0.0, 95.0] as const;
export const ROOM_C = [0.0, 40.0] as const;
export const PRESSURE_PA = [VACUUM_PA, AIR_PA] as const;
export const NECK_RANGE_W_K = [0.0, 0.2] as const;

/** The engine's `Flask`: drink and room, °C, the gap's air, Pa, silver or not, neck and stopper, W/K. */
export interface Flask {
  drink_c: number;
  room_c: number;
  pressure_pa: number;
  silvered: boolean;
  neck_w_k: number;
}

/** The engine's `Losses`: what leaves by each way, W (negative: comes in), and the outer wall, °C. */
export interface Losses {
  radiation_w: number;
  gas_w: number;
  neck_w: number;
  total_w: number;
  wall_c: number;
}

/** The engine's `FlaskFigures`: the losses at the filling, the drink after six hours and after a day. */
export interface FlaskFigures {
  start: Losses;
  six_c: number;
  day_c: number;
}

const NO_DRINK = "the drink is 0 to 95 °C";
const NO_PRESSURE = "the gap holds 0.001 to 100 000 Pa of air";

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new RangeError(message);
}

/** The engine's `Flask.__post_init__`. */
function checkFlask(flask: Flask): void {
  within(flask.drink_c, DRINK_C, NO_DRINK);
  within(flask.room_c, ROOM_C, "the room is 0 to 40 °C");
  within(flask.pressure_pa, PRESSURE_PA, NO_PRESSURE);
  within(flask.neck_w_k, NECK_RANGE_W_K, "neck and stopper let through 0 to 0.2 W/K");
}

const fourth = (kelvin: number) => kelvin * kelvin * kelvin * kelvin;

/** `1/(2/ε − 1)`: what two like walls facing each other exchange, over two black ones. */
export function effective(emissivity: number): number {
  if (!(emissivity > 0 && emissivity <= 1)) throw new RangeError("an emissivity is above 0 and at most 1");
  return 1 / (2 / emissivity - 1);
}

/** `k/d` through the gap's air at this pressure, by Lasance's approximation. */
export function gasPerArea(pressurePa: number): number {
  within(pressurePa, PRESSURE_PA, NO_PRESSURE);
  return AIR_W_M_K / GAP_M / (1 + (LASANCE * AIR_K) / (pressurePa * GAP_M));
}

/** The three ways at a drink's temperature, for a flask already checked. */
function flows(flask: Flask, drinkC: number): Losses {
  const gas = gasPerArea(flask.pressure_pa);
  const grey = SIGMA * effective(flask.silvered ? SILVER : GLASS);
  const inner = drinkC + ZERO_C;
  const room = flask.room_c + ZERO_C;
  let wall = room;
  for (let i = 0; i < 8; i++) {
    const over = OUTSIDE_W_M2_K * (wall - room) - gas * (inner - wall) - grey * (fourth(inner) - fourth(wall));
    wall -= over / (OUTSIDE_W_M2_K + gas + 4 * grey * wall * wall * wall);
  }
  const radiation_w = AREA_M2 * grey * (fourth(inner) - fourth(wall));
  const gas_w = AREA_M2 * gas * (inner - wall);
  const neck_w = flask.neck_w_k * (inner - room);
  return { radiation_w, gas_w, neck_w, total_w: radiation_w + gas_w + neck_w, wall_c: wall - ZERO_C };
}

/** The three ways out (or in) at the drink's temperature, and the outer wall's. */
export function losses(flask: Flask, drinkC: number): Losses {
  checkFlask(flask);
  within(drinkC, DRINK_C, NO_DRINK);
  return flows(flask, drinkC);
}

/** The drink's temperature every five minutes from the filling on, °C. */
export function course(flask: Flask, hours: number = HOURS): number[] {
  checkFlask(flask);
  if (!(hours >= 1 && hours <= HOURS)) throw new RangeError("the course runs for 1 to 24 whole hours");
  const slope = (temp: number) => -flows(flask, temp).total_w / HEAT_J_K;
  let temp = flask.drink_c;
  const out = [temp];
  const steps = Math.round((hours * 3600) / STEP_S);
  for (let i = 0; i < steps; i++) {
    const k1 = slope(temp);
    const k2 = slope(temp + (STEP_S * k1) / 2);
    const k3 = slope(temp + (STEP_S * k2) / 2);
    const k4 = slope(temp + STEP_S * k3);
    temp += (STEP_S * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    out.push(temp);
  }
  return out;
}

/** The drink's temperature after whole hours, °C. */
export function after(flask: Flask, hours: number): number {
  return course(flask, hours).at(-1) ?? flask.drink_c;
}

/** The page's numbers. */
export function figures(flask: Flask): FlaskFigures {
  const temps = course(flask);
  return {
    start: losses(flask, flask.drink_c),
    six_c: temps[Math.round((6 * 3600) / STEP_S)],
    day_c: temps[temps.length - 1],
  };
}

/** The same drink, room and neck in the four flasks: air and bare glass, only pumped empty, only
 *  silvered, both. */
export function four(flask: Flask): [Flask, Flask, Flask, Flask] {
  return [
    { ...flask, pressure_pa: AIR_PA, silvered: false },
    { ...flask, pressure_pa: VACUUM_PA, silvered: false },
    { ...flask, pressure_pa: AIR_PA, silvered: true },
    { ...flask, pressure_pa: VACUUM_PA, silvered: true },
  ];
}
