/**
 * Solar cells in a row, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/solar_cell.py` — Lambert's W from its
 * logarithm, a cell's voltage at a current and its current at a voltage (the
 * single-diode model, both closed forms), a bypass diode's cap, the row's
 * voltages added, its short circuit and its best power, the lamp's light, the
 * motor's line (`dc-machine.ts`) and where the row meets it, the light the
 * motor starts at, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the lamp, covers cells and switches the diodes,
 * and the motor, the cells' voltages and the curves follow at once. Not
 * ported: the page's start (`START_SOURCE`, `START_DISTANCE_M`), which comes
 * with the defaults, and silicon's limit, a figure of the texts only. A change
 * to the model is made in Python first.
 */

import { motorCurrentA, motorShaftNm, motorV, type DcMachine } from "./dc-machine";

export const THERMAL_V = 0.02585;
export const IDEALITY = 1.0;
export const SUN_W_M2 = 1000.0;
export const JSC_A_CM2 = 0.035;
export const J0_A_CM2 = 1e-12;
export const RS_OHM_CM2 = 1.3;
export const RSH_OHM_CM2 = 1000.0;
export const CELL_CM2 = 10.0;
export const CELLS = 4;
export const BYPASS_V = 0.4;
export const LAMP_W = 50.0;
export const BEAM_DEG = 36.0;
export const USABLE = 0.3;
export const NEAREST_M = 0.25;
export const FARTHEST_M = 1.0;
export const MOTOR: DcMachine = { k_v_s: 0.004, resistance_ohm: 4.0, friction_nm: 2e-4 };
export const DRAG_NM_S = 4e-6;
export const BEST_SAMPLES = 200;

export const FULL_A = JSC_A_CM2 * CELL_CM2;
export const DARK_A = J0_A_CM2 * CELL_CM2;
export const SERIES_OHM = RS_OHM_CM2 / CELL_CM2;
export const SHUNT_OHM = RSH_OHM_CM2 / CELL_CM2;

export type Source = "lamp" | "sun";

const finite = (x: number) => Number.isFinite(x);
const kneeV = () => IDEALITY * THERMAL_V;

/** `W(e^L)`: `w` with `w + ln w = L`, by Newton's method in `ln w` from the right of the root. */
export function lambertWExp(logX: number): number {
  if (!finite(logX)) throw new Error("W's argument is a finite logarithm");
  let u = logX < 1 ? logX : Math.log(logX);
  for (let k = 0; k < 100; k++) {
    const eu = Math.exp(u);
    const next = u - (eu + u - logX) / (eu + 1);
    if (!(next < u)) break;
    u = next;
  }
  return Math.exp(u);
}

function checkLight(light: number): void {
  if (!(finite(light) && light >= 0)) throw new Error("a cell's light current is naught or more");
}

function checkCurrent(current: number): void {
  if (!(finite(current) && current >= 0)) throw new Error("the row's current flows forwards, naught or more");
}

/** A cell's voltage carrying `current` and the slope `dV/dI` there. */
function cell(light: number, current: number): [number, number] {
  checkLight(light);
  checkCurrent(current);
  const a = kneeV();
  const w = lambertWExp(Math.log((DARK_A * SHUNT_OHM) / a) + ((light + DARK_A - current) * SHUNT_OHM) / a);
  const volts =
    light === 0 && current === 0 ? 0 : (light + DARK_A) * SHUNT_OHM - current * (SERIES_OHM + SHUNT_OHM) - a * w;
  return [volts, -SHUNT_OHM / (1 + w) - SERIES_OHM];
}

/** A cell's voltage with light current `light` carrying `current`. */
export function cellV(light: number, current: number): number {
  return cell(light, current)[0];
}

/** The current a cell gives at `volts`. */
export function cellI(light: number, volts: number): number {
  checkLight(light);
  if (!finite(volts)) throw new Error("a voltage is a finite number");
  if (light === 0 && volts === 0) return 0;
  const a = kneeV();
  const r = 1 + SERIES_OHM / SHUNT_OHM;
  const logX =
    Math.log((DARK_A * SERIES_OHM) / (a * r)) +
    (volts / a) * (1 - SERIES_OHM / (SERIES_OHM + SHUNT_OHM)) +
    ((light + DARK_A) * SERIES_OHM) / (a * r);
  return (light + DARK_A - volts / SHUNT_OHM) / r - (a / SERIES_OHM) * lambertWExp(logX);
}

function pair(light: number, current: number, bypass: boolean): [number, number] {
  const [volts, slope] = cell(light, current);
  return bypass && volts < -BYPASS_V ? [-BYPASS_V, 0] : [volts, slope];
}

function checkLights(lights: readonly number[]): void {
  if (lights.length === 0) throw new Error("a row has a cell or more");
  for (const light of lights) checkLight(light);
}

function row(lights: readonly number[], current: number, bypass: boolean): [number, number] {
  const pairs = lights.map((light) => pair(light, current, bypass));
  return [pairs.reduce((sum, [v]) => sum + v, 0), pairs.reduce((sum, [, s]) => sum + s, 0)];
}

/** The row's voltage at `current`: its cells' (and diodes') voltages added. */
export function rowV(lights: readonly number[], current: number, bypass: boolean): number {
  checkLights(lights);
  return row(lights, current, bypass)[0];
}

const ceiling = (lights: readonly number[]) => Math.max(...lights) + DARK_A + 1e-3;

/** The root of a falling function between `lo` (above naught) and `hi`, halving until the bracket cannot shrink. */
function halve(falling: (x: number) => number, lo: number, hi: number): number {
  for (let k = 0; k < 200; k++) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) break;
    if (falling(mid) > 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** The row's current short-circuited. */
export function rowShortA(lights: readonly number[], bypass: boolean): number {
  checkLights(lights);
  if (row(lights, 0, bypass)[0] <= 0) return 0;
  return halve((i) => row(lights, i, bypass)[0], 0, ceiling(lights));
}

/** The engine's `Best`: the most power the row gives, and where. */
export interface Best {
  power_w: number;
  current_a: number;
  volts: number;
}

/** The row's maximum power point: the best of the samples, then `V + I·dV/dI = 0` beside it, halved. */
export function bestPoint(lights: readonly number[], bypass: boolean): Best {
  const short = rowShortA(lights, bypass);
  if (short === 0) return { power_w: 0, current_a: 0, volts: 0 };
  const samples = Array.from({ length: BEST_SAMPLES + 1 }, (_, k) => (short * k) / BEST_SAMPLES);
  const powers = samples.map((i) => i * row(lights, i, bypass)[0]);
  let top = 0;
  for (let k = 1; k < powers.length; k++) if (powers[k] > powers[top]) top = k;
  const lo = samples[Math.max(0, top - 1)];
  const hi = samples[Math.min(BEST_SAMPLES, top + 1)];
  const rising = (i: number) => {
    const [volts, slope] = row(lights, i, bypass);
    return volts + i * slope;
  };
  const current = rising(hi) > 0 ? hi : halve(rising, lo, hi);
  const volts = row(lights, current, bypass)[0];
  return { power_w: current * volts, current_a: current, volts };
}

/** The lamp's beam as a solid angle, `Ω = 2π(1 − cos θ)`. */
export function beamSr(): number {
  return 2 * Math.PI * (1 - Math.cos((BEAM_DEG / 2) * (Math.PI / 180)));
}

/** `E = η·P/(Ω·d²)`: the lamp's usable light on the cells at `distance`. */
export function lampWM2(distance: number): number {
  if (!(finite(distance) && NEAREST_M <= distance && distance <= FARTHEST_M))
    throw new Error(`the lamp stands ${NEAREST_M * 100} to ${FARTHEST_M * 100} cm from the cells`);
  return (USABLE * LAMP_W) / (beamSr() * distance ** 2);
}

/** The light on the row: the sun's, or the lamp's at `distance`. */
export function irradianceWM2(source: Source, distance: number): number {
  if (source === "sun") return SUN_W_M2;
  if (source === "lamp") return lampWM2(distance);
  throw new Error("the light is the lamp's or the sun's");
}

/** A cell's light current under `irradiance` with the share `cover` of it covered. */
export function lightA(irradiance: number, cover: number): number {
  if (!(finite(irradiance) && irradiance >= 0)) throw new Error("the light is naught or more");
  if (!(finite(cover) && cover >= 0 && cover <= 1)) throw new Error("a cover takes 0 to 100 % of a cell");
  return ((FULL_A * irradiance) / SUN_W_M2) * (1 - cover);
}

/** `I = τ_f/k`: the current at which the motor's torque beats its friction. */
export function needA(): number {
  return MOTOR.friction_nm / MOTOR.k_v_s;
}

/** `ω = (k·I − τ_f)/b`: the motor's steady speed; naught while the friction holds it. */
export function motorSpeedRadS(current: number): number {
  const torque = motorShaftNm(MOTOR, current);
  return torque > 0 ? torque / DRAG_NM_S : 0;
}

/** `V = k·ω + I·R` at the steady speed for `current`: the motor's line. */
export function motorLineV(current: number): number {
  checkCurrent(current);
  return motorV(MOTOR, motorSpeedRadS(current), current);
}

/** The engine's `CellState`. */
export interface CellState {
  light_a: number;
  volts: number;
  current_a: number;
  bypass_a: number;
  heat_w: number;
}

function stateOf(light: number, current: number, bypass: boolean): CellState {
  const volts = cellV(light, current);
  if (bypass && volts < -BYPASS_V) {
    const through = cellI(light, -BYPASS_V);
    return {
      light_a: light,
      volts: -BYPASS_V,
      current_a: through,
      bypass_a: current - through,
      heat_w: BYPASS_V * through,
    };
  }
  return { light_a: light, volts, current_a: current, bypass_a: 0, heat_w: Math.max(0, -volts * current) };
}

/** The engine's `MotorPoint`. */
export interface MotorPoint {
  current_a: number;
  volts: number;
  speed_rpm: number;
  turns: boolean;
  power_w: number;
  cells: CellState[];
}

/** The row on the motor: where the row's voltage meets the motor's line, halved. */
export function operatingPoint(lights: readonly number[], bypass: boolean): MotorPoint {
  checkLights(lights);
  const current =
    row(lights, 0, bypass)[0] <= 0 ? 0 : halve((i) => row(lights, i, bypass)[0] - motorLineV(i), 0, ceiling(lights));
  const speed = motorSpeedRadS(current);
  const volts = row(lights, current, bypass)[0];
  const drawn = motorCurrentA(MOTOR, volts, speed);
  return {
    current_a: drawn,
    volts,
    speed_rpm: (speed * 60) / (2 * Math.PI),
    turns: speed > 0,
    power_w: drawn * volts,
    cells: lights.map((light) => stateOf(light, current, bypass)),
  };
}

/** The least light on the uncovered row at which the motor starts, W/m². */
export function startWM2(): number {
  const need = needA();
  const junction = (need * MOTOR.resistance_ohm) / CELLS + need * SERIES_OHM;
  const light = need + DARK_A * (Math.exp(junction / kneeV()) - 1) + junction / SHUNT_OHM;
  return (light / FULL_A) * SUN_W_M2;
}

/** How near the lamp must come for the motor to start, m. */
export function startDistanceM(): number {
  return Math.sqrt((USABLE * LAMP_W) / (beamSr() * startWM2()));
}

/** The engine's `SolarFigures`. */
export interface SolarFigures {
  irradiance_w_m2: number;
  lights_a: number[];
  point: MotorPoint;
  row_open_v: number;
  row_short_a: number;
  best: Best;
  motor_share: number;
  cell_open_v: number;
  cell_short_a: number;
  cell_best_w: number;
  fill_factor: number;
  efficiency: number;
  need_a: number;
  start_w_m2: number;
  start_distance_m: number;
  weakest: number | null;
  heat_w: number;
}

/** The page's numbers: the light, each cell's covered share, with or without bypass diodes. */
export function figures(source: Source, distance: number, covers: readonly number[], bypass: boolean): SolarFigures {
  if (covers.length !== CELLS) throw new Error(`the row has ${CELLS} cells`);
  const irradiance = irradianceWM2(source, distance);
  const lights = covers.map((c) => lightA(irradiance, c));
  const point = operatingPoint(lights, bypass);
  const best = bestPoint(lights, bypass);
  const lit = lightA(irradiance, 0);
  const one = bestPoint([lit], false);
  const openV = cellV(lit, 0);
  const short = cellI(lit, 0);
  const least = Math.min(...lights);
  return {
    irradiance_w_m2: irradiance,
    lights_a: lights,
    point,
    row_open_v: rowV(lights, 0, bypass),
    row_short_a: rowShortA(lights, bypass),
    best,
    motor_share: best.power_w > 0 ? point.power_w / best.power_w : 0,
    cell_open_v: openV,
    cell_short_a: short,
    cell_best_w: one.power_w,
    fill_factor: short > 0 ? one.power_w / (openV * short) : 0,
    efficiency: irradiance > 0 ? one.power_w / (irradiance * CELL_CM2 * 1e-4) : 0,
    need_a: needA(),
    start_w_m2: startWM2(),
    start_distance_m: startDistanceM(),
    weakest: least < Math.max(...lights) ? lights.indexOf(least) : null,
    heat_w: Math.max(...point.cells.map((c) => c.heat_w)),
  };
}
