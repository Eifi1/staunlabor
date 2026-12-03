/**
 * The water rocket, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rocket.py` — the water pressed out by
 * the air expanding adiabatically, the air pulse after it, the climb and the
 * fall, each stepped by Runge–Kutta and cut where its phase ends; the push
 * without gravity and drag (Tsiolkovsky's); the best fill — held to it by
 * `simulate.test.ts`.
 *
 * Why here: a launch answers the press at once, frame by frame, and the chart
 * of the height against the fill flies some hundred launches whenever the
 * pressure moves. There is no route; a change to the physics is made in
 * Python first.
 */

import { G } from "./constants";

/** The outside air's pressure, Pa. */
export const AIR_PA = 101325.0;
export const WATER_KG_M3 = 1000.0;
/** The outside air's density, kg/m³: the drag's. */
export const AIR_KG_M3 = 1.2;
/** Dry air's ratio of heat capacities. */
export const GAMMA = 1.4;
export const AIR_J_KG_K = 287.05;
export const ROOM_K = 293.15;
/** The step while the rocket pushes, and on the way up and down, s. */
export const STEP_S = 1e-4;
export const COAST_STEP_S = 5e-3;
/** Halvings of a step that place a phase's end within it. */
export const CUT_HALVINGS = 60;
/** The most water a bottle is filled with, as a share of it. */
export const MOST_FILL = 0.95;
/** The search for the best fill: a grid, then the golden section down to a width. */
export const BEST_GRID = 0.05;
export const BEST_WIDTH = 1e-4;
/** `((γ+1)/2)^(γ/(γ−1))`: above this pressure over the outside's the air's flow is choked. */
export const CHOKED_RATIO = ((GAMMA + 1) / 2) ** (GAMMA / (GAMMA - 1));

/** The engine's `Rocket`. */
export interface Rocket {
  volume_m3: number;
  fill: number;
  gauge_pa: number;
  nozzle_m: number;
  dry_kg: number;
  diameter_m: number;
  drag: number;
  exponent: number;
}

export type Phase = "water" | "air" | "rise" | "fall" | "landed";

/** The engine's `Flight`: the rocket between two steps. */
export interface Flight {
  t_s: number;
  phase: Phase;
  air_m3: number;
  air_kg: number;
  y_m: number;
  v_m_s: number;
}

export function startPa(rocket: Rocket): number {
  return AIR_PA + rocket.gauge_pa;
}

export function airStartM3(rocket: Rocket): number {
  return rocket.volume_m3 * (1 - rocket.fill);
}

export function airStartKg(rocket: Rocket): number {
  return (startPa(rocket) * airStartM3(rocket)) / (AIR_J_KG_K * ROOM_K);
}

function nozzleM2(rocket: Rocket): number {
  return (Math.PI * rocket.nozzle_m ** 2) / 4;
}

function bodyM2(rocket: Rocket): number {
  return (Math.PI * rocket.diameter_m ** 2) / 4;
}

/** The air's pressure in the bottle, absolute: `p₀·(ρ/ρ₀)^n`. */
export function pressurePa(rocket: Rocket, airM3: number, airKg: number): number {
  const ratio = (airKg * airStartM3(rocket)) / (airStartKg(rocket) * airM3);
  return startPa(rocket) * ratio ** rocket.exponent;
}

/** Bernoulli's `u = √(2(p − p_a)/ρ)`; none at the outside pressure. */
export function jetSpeed(pressure: number): number {
  return pressure > AIR_PA ? Math.sqrt((2 * (pressure - AIR_PA)) / WATER_KG_M3) : 0.0;
}

/** `1 − (p_a/p₀)^{1/n}`: the most water the air can press out. */
export function mostFill(rocket: Rocket): number {
  return 1 - (AIR_PA / startPa(rocket)) ** (1 / rocket.exponent);
}

function drains(rocket: Rocket): boolean {
  return rocket.fill < mostFill(rocket);
}

function waterStopM3(rocket: Rocket): number {
  const spent = airStartM3(rocket) * (startPa(rocket) / AIR_PA) ** (1 / rocket.exponent);
  return Math.min(rocket.volume_m3, spent);
}

function airEndKg(rocket: Rocket): number {
  if (!drains(rocket)) return airStartKg(rocket);
  const spent = (AIR_PA / startPa(rocket)) ** (1 / rocket.exponent);
  return ((airStartKg(rocket) * rocket.volume_m3) / airStartM3(rocket)) * spent;
}

/** The air pulse with `airKg` left: the mass flow out of the neck, kg/s, and its thrust, N. */
function airOut(rocket: Rocket, airKg: number): [number, number] {
  const rho = airKg / rocket.volume_m3;
  const p = pressurePa(rocket, rocket.volume_m3, airKg);
  if (p <= AIR_PA) return [0.0, 0.0];
  const a = nozzleM2(rocket);
  if (p >= CHOKED_RATIO * AIR_PA) {
    const pStar = p * (2 / (GAMMA + 1)) ** (GAMMA / (GAMMA - 1));
    const rhoStar = rho * (2 / (GAMMA + 1)) ** (1 / (GAMMA - 1));
    const cStar = Math.sqrt((GAMMA * pStar) / rhoStar);
    const flow = a * rhoStar * cStar;
    return [flow, flow * cStar + (pStar - AIR_PA) * a];
  }
  const rhoE = rho * (AIR_PA / p) ** (1 / GAMMA);
  const uE = Math.sqrt(((2 * GAMMA) / (GAMMA - 1)) * (p / rho - AIR_PA / rhoE));
  const flow = a * rhoE * uE;
  return [flow, flow * uE];
}

function dragN(rocket: Rocket, v: number): number {
  return 0.5 * AIR_KG_M3 * rocket.drag * bodyM2(rocket) * v * Math.abs(v);
}

export function waterKg(rocket: Rocket, flight: Flight): number {
  return WATER_KG_M3 * Math.max(0.0, rocket.volume_m3 - flight.air_m3);
}

function massKg(rocket: Rocket, flight: Flight): number {
  return rocket.dry_kg + flight.air_kg + waterKg(rocket, flight);
}

/** The rocket on the launcher, pumped up. */
export function launch(rocket: Rocket, pulse = true): Flight {
  const phase: Phase = rocket.fill > 0 ? "water" : pulse ? "air" : "rise";
  const kg = phase !== "rise" ? airStartKg(rocket) : airEndKg(rocket);
  return { t_s: 0.0, phase, air_m3: airStartM3(rocket), air_kg: kg, y_m: 0.0, v_m_s: 0.0 };
}

/** A phase's state: the air's volume or mass, the height, the speed (the
 *  coast's two last). The steps write into buffers kept here rather than new
 *  arrays: a chart flies some hundred launches of a few thousand steps each,
 *  and the arithmetic, the engine's term for term, is the same either way. */
type State = Float64Array;
type Rates = (x: State, dx: State) => void;

const K1 = new Float64Array(3);
const K2 = new Float64Array(3);
const K3 = new Float64Array(3);
const K4 = new Float64Array(3);
const STAGE = new Float64Array(3);

/** One classical Runge–Kutta step of `h` from `x`, into `out` (never `x`). */
function rk4(rates: Rates, x: State, h: number, out: State): State {
  const n = x.length;
  rates(x, K1);
  for (let i = 0; i < n; i++) STAGE[i] = x[i] + (h / 2) * K1[i];
  rates(STAGE, K2);
  for (let i = 0; i < n; i++) STAGE[i] = x[i] + (h / 2) * K2[i];
  rates(STAGE, K3);
  for (let i = 0; i < n; i++) STAGE[i] = x[i] + h * K3[i];
  rates(STAGE, K4);
  for (let i = 0; i < n; i++) out[i] = x[i] + (h / 6) * (K1[i] + 2 * K2[i] + 2 * K3[i] + K4[i]);
  return out;
}

const TRIAL = new Float64Array(3);

function cut(rates: Rates, x: State, h: number, past: (s: State) => boolean): number {
  let lo = 0.0;
  let hi = h;
  const trial = TRIAL.subarray(0, x.length);
  for (let n = 0; n < CUT_HALVINGS; n++) {
    const mid = (lo + hi) / 2;
    if (past(rk4(rates, x, mid, trial))) hi = mid;
    else lo = mid;
  }
  return hi;
}

function onPad(y: number, v: number, a: number): number {
  return y <= 0 && v <= 0 && a < 0 ? 0.0 : a;
}

function waterRates(rocket: Rocket, free: boolean): Rates {
  const area = nozzleM2(rocket);
  const mAir = airStartKg(rocket);
  const p0 = startPa(rocket);
  const v0 = airStartM3(rocket);
  return (x, dx) => {
    const volume = x[0];
    const y = x[1];
    const v = x[2];
    const u = jetSpeed(p0 * ((mAir * v0) / (mAir * volume)) ** rocket.exponent);
    const m = rocket.dry_kg + mAir + WATER_KG_M3 * (rocket.volume_m3 - volume);
    const push = WATER_KG_M3 * area * u * u;
    dx[0] = area * u;
    dx[1] = v;
    dx[2] = free ? push / m : onPad(y, v, (push - dragN(rocket, v)) / m - G);
  };
}

function airRates(rocket: Rocket): Rates {
  return (x, dx) => {
    const air = x[0];
    const y = x[1];
    const v = x[2];
    const [flow, push] = airOut(rocket, air);
    dx[0] = -flow;
    dx[1] = v;
    dx[2] = onPad(y, v, (push - dragN(rocket, v)) / (rocket.dry_kg + air) - G);
  };
}

function coastRates(rocket: Rocket, mass: number): Rates {
  return (x, dx) => {
    const v = x[1];
    dx[0] = v;
    dx[1] = -G - dragN(rocket, v) / mass;
  };
}

/** What every step of a rocket asks again: its rates and the ends of its
 *  phases, worked out once per rocket. */
interface Prepared {
  water: Rates;
  free: Rates;
  air: Rates;
  waterStop: number;
  airEnd: number;
  drains: boolean;
}

const PREPARED = new WeakMap<Rocket, Prepared>();

function prepared(rocket: Rocket): Prepared {
  let p = PREPARED.get(rocket);
  if (!p) {
    p = {
      water: waterRates(rocket, false),
      free: waterRates(rocket, true),
      air: airRates(rocket),
      waterStop: waterStopM3(rocket),
      airEnd: airEndKg(rocket),
      drains: drains(rocket),
    };
    PREPARED.set(rocket, p);
  }
  return p;
}

function grounded(y: number, v: number): [number, number] {
  return y < 0 ? [0.0, Math.max(0.0, v)] : [y, v];
}

const X3 = new Float64Array(3);
const OUT3 = new Float64Array(3);
const X2 = new Float64Array(2);
const OUT2 = new Float64Array(2);

function pushing(rocket: Rocket, flight: Flight, pulse: boolean): Flight {
  const p = prepared(rocket);
  const water = flight.phase === "water";
  const rates = water ? p.water : p.air;
  const x = X3;
  x[0] = water ? flight.air_m3 : flight.air_kg;
  x[1] = flight.y_m;
  x[2] = flight.v_m_s;
  const stop = water ? p.waterStop : p.airEnd;
  const past = water ? (s: State) => s[0] >= stop : (s: State) => s[0] <= stop;
  const after = rk4(rates, x, STEP_S, OUT3);
  if (!past(after)) {
    const [y, v] = grounded(after[1], after[2]);
    if (water) return { ...flight, t_s: flight.t_s + STEP_S, air_m3: after[0], y_m: y, v_m_s: v };
    return { ...flight, t_s: flight.t_s + STEP_S, air_kg: after[0], y_m: y, v_m_s: v };
  }
  const h = cut(rates, x, STEP_S, past);
  const end = rk4(rates, x, h, OUT3);
  const [y, v] = grounded(end[1], end[2]);
  const t = flight.t_s + h;
  if (!water) return { t_s: t, phase: "rise", air_m3: rocket.volume_m3, air_kg: stop, y_m: y, v_m_s: v };
  if (p.drains && pulse) return { t_s: t, phase: "air", air_m3: stop, air_kg: flight.air_kg, y_m: y, v_m_s: v };
  return { t_s: t, phase: "rise", air_m3: stop, air_kg: p.airEnd, y_m: y, v_m_s: v };
}

function coasting(rocket: Rocket, flight: Flight): Flight {
  const rising = flight.phase === "rise";
  if (rising && flight.v_m_s <= 0) return { ...flight, phase: "fall" };
  if (!rising && flight.y_m <= 0) return { ...flight, phase: "landed", y_m: 0.0 };
  const rates = coastRates(rocket, massKg(rocket, flight));
  const x = X2;
  x[0] = flight.y_m;
  x[1] = flight.v_m_s;
  const past = rising ? (s: State) => s[1] <= 0 : (s: State) => s[0] <= 0;
  const after = rk4(rates, x, COAST_STEP_S, OUT2);
  if (!past(after)) return { ...flight, t_s: flight.t_s + COAST_STEP_S, y_m: after[0], v_m_s: after[1] };
  const h = cut(rates, x, COAST_STEP_S, past);
  const end = rk4(rates, x, h, OUT2);
  if (rising) return { ...flight, t_s: flight.t_s + h, phase: "fall", y_m: end[0], v_m_s: 0.0 };
  return { ...flight, t_s: flight.t_s + h, phase: "landed", y_m: 0.0, v_m_s: end[1] };
}

/** The rocket one step later, a step cut short where its phase ends. */
export function step(rocket: Rocket, flight: Flight, pulse = true): Flight {
  if (flight.phase === "water" || flight.phase === "air") return pushing(rocket, flight, pulse);
  if (flight.phase === "rise" || flight.phase === "fall") return coasting(rocket, flight);
  return flight;
}

/** The page's clock: the steps that end by `toS`, as `step` takes them from the launch. */
export function advance(rocket: Rocket, flight: Flight, toS: number, pulse = true): Flight {
  let here = flight;
  while (here.phase !== "landed") {
    const after = step(rocket, here, pulse);
    if (after.t_s > toS + 1e-12) break;
    here = after;
  }
  return here;
}

/** The highest the rocket climbs. */
export function apogee(rocket: Rocket, pulse = true): number {
  let flight = launch(rocket, pulse);
  while (flight.phase !== "fall" && flight.phase !== "landed") flight = step(rocket, flight, pulse);
  return flight.y_m;
}

/** The speed the water alone gives without gravity and drag: `∫ u·dm/m`. */
export function idealDv(rocket: Rocket): number {
  if (rocket.fill === 0) return 0.0;
  const p = prepared(rocket);
  const stop = p.waterStop;
  const past = (s: State) => s[0] >= stop;
  const x = new Float64Array([airStartM3(rocket), 0.0, 0.0]);
  const after = new Float64Array(3);
  for (;;) {
    rk4(p.free, x, STEP_S, after);
    if (past(after)) return rk4(p.free, x, cut(p.free, x, STEP_S, past), after)[2];
    x.set(after);
  }
}

/** The fill that flies highest at this pressure, and its height. */
export function bestFill(rocket: Rocket, pulse = true): [number, number] {
  const height = (fill: number) => apogee({ ...rocket, fill }, pulse);
  const count = Math.round(MOST_FILL / BEST_GRID) + 1;
  const grid = Array.from({ length: count }, (_, k) => Math.min(MOST_FILL, k * BEST_GRID));
  const heights = grid.map(height);
  let k = 0;
  heights.forEach((h, i) => {
    if (h > heights[k]) k = i;
  });
  let lo = grid[Math.max(0, k - 1)];
  let hi = grid[Math.min(grid.length - 1, k + 1)];
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = hi - ratio * (hi - lo);
  let b = lo + ratio * (hi - lo);
  let ha = height(a);
  let hb = height(b);
  while (hi - lo > BEST_WIDTH) {
    if (ha > hb) {
      hi = b;
      b = a;
      hb = ha;
      a = hi - ratio * (hi - lo);
      ha = height(a);
    } else {
      lo = a;
      a = b;
      ha = hb;
      b = lo + ratio * (hi - lo);
      hb = height(b);
    }
  }
  const fill = (lo + hi) / 2;
  return [fill, height(fill)];
}

/** The engine's `RocketFigures`. */
export interface RocketFigures {
  air_kg: number;
  water_kg: number;
  jet_m_s: number;
  thrust_n: number;
  launch_m_s2: number | null;
  most_fill: number;
  drains: boolean;
  burn_s: number;
  jet_end_m_s: number;
  water_left_kg: number;
  burnout_m_s: number;
  burnout_m: number;
  pulse_s: number;
  top_m_s: number;
  top_m: number;
  ideal_dv_m_s: number;
  rocket_first_m_s: number;
  rocket_last_m_s: number;
  apogee_m: number;
  apogee_s: number;
  flight_s: number;
  landing_m_s: number;
  apogee_bare_m: number;
}

/** The jet's speed as the water starts to leave and as the last of it leaves. */
function jets(rocket: Rocket): [number, number] {
  if (rocket.fill === 0) return [0.0, 0.0];
  const end = pressurePa(rocket, waterStopM3(rocket), airStartKg(rocket));
  return [jetSpeed(startPa(rocket)), jetSpeed(end)];
}

/** Tsiolkovsky's `u·ln(m₀/m₁)` with the first jet's speed and with the last one's. */
export function tsiolkovsky(rocket: Rocket): [number, number] {
  const mAir = airStartKg(rocket);
  const m0 = rocket.dry_kg + mAir + WATER_KG_M3 * rocket.volume_m3 * rocket.fill;
  const m1 = rocket.dry_kg + mAir + WATER_KG_M3 * (rocket.volume_m3 - waterStopM3(rocket));
  const [first, last] = jets(rocket);
  return [first * Math.log(m0 / m1), last * Math.log(m0 / m1)];
}

export function figures(rocket: Rocket): RocketFigures {
  const mAir = airStartKg(rocket);
  const m0 = rocket.dry_kg + mAir + WATER_KG_M3 * rocket.volume_m3 * rocket.fill;
  const [u0, u1] = jets(rocket);
  const thrust = WATER_KG_M3 * nozzleM2(rocket) * u0 * u0;
  const first = thrust / m0 - G;
  const [boundFirst, boundLast] = tsiolkovsky(rocket);
  let flight = launch(rocket);
  const marks: Partial<Record<Phase, Flight>> = {};
  while (flight.phase !== "landed") {
    const after = step(rocket, flight);
    if (after.phase !== flight.phase) marks[flight.phase] = after;
    flight = after;
  }
  const waterOut = marks.water ?? launch(rocket);
  const pushed = marks.air ?? waterOut;
  const top = marks.rise!;
  return {
    air_kg: mAir,
    water_kg: WATER_KG_M3 * rocket.volume_m3 * rocket.fill,
    jet_m_s: u0,
    thrust_n: thrust,
    launch_m_s2: first > 0 ? first : null,
    most_fill: mostFill(rocket),
    drains: drains(rocket),
    burn_s: waterOut.t_s,
    jet_end_m_s: u1,
    water_left_kg: waterKg(rocket, waterOut),
    burnout_m_s: waterOut.v_m_s,
    burnout_m: waterOut.y_m,
    pulse_s: pushed.t_s - waterOut.t_s,
    top_m_s: pushed.v_m_s,
    top_m: pushed.y_m,
    ideal_dv_m_s: idealDv(rocket),
    rocket_first_m_s: boundFirst,
    rocket_last_m_s: boundLast,
    apogee_m: top.y_m,
    apogee_s: top.t_s,
    flight_s: flight.t_s,
    landing_m_s: Math.max(0.0, -flight.v_m_s),
    apogee_bare_m: apogee(rocket, false),
  };
}
