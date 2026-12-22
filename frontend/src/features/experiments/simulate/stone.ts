/**
 * The stone on a film of water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_film_stone.py` — the pocket's
 * pressure that carries the stone and the one that first lifts it, the
 * pressure under the foot, the film the pump's flow keeps, its drag and the
 * turning's time constant, stone on stone's friction, the pump's power, the
 * water's left-out inertia, the stone's turning while a hand pushes it and
 * after, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the stone turns frame by frame and the reader pushes it, stops the
 * pump and moves the sliders while it does. Closed forms, no time loop. Not
 * ported: Hamrock's best pocket, which only a check asks for, and the page's
 * stone, which comes with the defaults. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";

export const GRANITE_KG_M3 = 2750.0;
export const WATER_PA_S = 1.0e-3;
export const WATER_KG_M3 = 1000.0;
export const FRICTION = 0.6;
export const PUSH_S = 5.0;
export const MASS_KG = [500.0, 30_000.0] as const;
export const RADIUS_M = [0.2, 1.5] as const;
export const POCKET = [0.1, 0.9] as const;
export const FLOW_L_MIN = [0.0, 120.0] as const;
export const FORCE_N = [0.0, 1000.0] as const;

/** The engine's `Stone`: the column's mass, its foot's radius, the pocket's share of it, the pump, the hand. */
export interface Stone {
  mass_kg: number;
  radius_m: number;
  pocket: number;
  flow_l_min: number;
  force_n: number;
}

/** The engine's `Spin`: how fast the stone turns, rad/s, and how far it turned, rad. */
export interface Spin {
  omega_rad_s: number;
  angle_rad: number;
}

/** The engine's `StoneFigures`. */
export interface StoneFigures {
  floats: boolean;
  weight_n: number;
  height_m: number;
  inertia_kg_m2: number;
  carry_pa: number;
  lift_pa: number;
  mean_pa: number;
  film_m: number | null;
  drag_n_m_s: number | null;
  tau_s: number | null;
  pump_w: number;
  suction_share: number | null;
  dry_n_m: number;
  dry_push_n: number;
  pushed_rad_s: number;
  rim_m_s: number;
  hold_n: number | null;
  tenth_s: number | null;
  turns: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Stone.__post_init__`: the same bounds, the same refusals. */
function checkStone(stone: Stone): void {
  if (!within(stone.mass_kg, MASS_KG)) throw new Error("the stone is 500 kg to 30 tonnes");
  if (!within(stone.radius_m, RADIUS_M)) throw new Error("the foot's radius is 0.2 to 1.5 m");
  if (!within(stone.pocket, POCKET)) throw new Error("the pocket is a tenth to nine tenths of the foot's radius");
  if (!within(stone.flow_l_min, FLOW_L_MIN)) throw new Error("the pump presses naught to 120 L/min");
  if (!within(stone.force_n, FORCE_N)) throw new Error("the hand pushes with naught to 1000 N");
}

/** Whether water carries the stone: whenever the pump runs. */
function floats(stone: Stone): boolean {
  return stone.flow_l_min > 0;
}

function weightN(stone: Stone): number {
  return stone.mass_kg * G;
}

function innerM(stone: Stone): number {
  return stone.pocket * stone.radius_m;
}

/** `ln(R/r_i)`. */
function logRatio(stone: Stone): number {
  return Math.log(1 / stone.pocket);
}

function flowM3S(stone: Stone): number {
  return stone.flow_l_min / 60_000;
}

/** `p_r = 2·W·ln(R/r_i)/(π·(R² − r_i²))` (Hamrock's eq. 14-6). */
function carryPa(stone: Stone): number {
  const r = stone.radius_m;
  const ri = innerM(stone);
  return (2 * weightN(stone) * logRatio(stone)) / (Math.PI * (r * r - ri * ri));
}

/** `W/(π·r_i²)`: what first lifts it. */
function liftPa(stone: Stone): number {
  return weightN(stone) / (Math.PI * innerM(stone) ** 2);
}

/** The pressure under the foot at `rM` from the middle (Hamrock's eq. 14-2); naught with the pump off. */
export function pressurePa(stone: Stone, rM: number): number {
  checkStone(stone);
  if (!(Number.isFinite(rM) && rM >= 0 && rM <= stone.radius_m)) {
    throw new Error("a point under the foot is naught to its radius from the middle");
  }
  if (!floats(stone)) return 0.0;
  if (rM <= innerM(stone)) return carryPa(stone);
  return (carryPa(stone) * Math.log(stone.radius_m / rM)) / logRatio(stone);
}

/** `h = (6·η·Q·ln(R/r_i)/(π·p_r))^(1/3)` (Hamrock's eq. 14-5); none with the pump off. */
function filmM(stone: Stone): number | null {
  if (!floats(stone)) return null;
  return ((6 * WATER_PA_S * flowM3S(stone) * logRatio(stone)) / (Math.PI * carryPa(stone))) ** (1 / 3);
}

/** `c = π·η·(R⁴ − r_i⁴)/(2·h)` (Hamrock's eq. 14-7). */
function dragNMS(stone: Stone): number | null {
  const h = filmM(stone);
  if (h === null) return null;
  return (Math.PI * WATER_PA_S * (stone.radius_m ** 4 - innerM(stone) ** 4)) / (2 * h);
}

/** `c·v/R²`: the force at the rim the film holds the stone back with at `rimMS`; none with the pump off. */
export function holdN(stone: Stone, rimMS: number): number | null {
  checkStone(stone);
  if (!(Number.isFinite(rimMS) && rimMS >= 0)) throw new Error("the rim moves one way, at naught or more");
  const c = dragNMS(stone);
  return c === null ? null : (c * rimMS) / stone.radius_m ** 2;
}

/** `I = M·R²/2`. */
function inertiaKgM2(stone: Stone): number {
  return (stone.mass_kg * stone.radius_m ** 2) / 2;
}

function tauS(stone: Stone): number | null {
  const c = dragNMS(stone);
  return c === null ? null : inertiaKgM2(stone) / c;
}

function heightM(stone: Stone): number {
  return stone.mass_kg / (GRANITE_KG_M3 * Math.PI * stone.radius_m ** 2);
}

/** `(2/3)·f·W·(R³ − r_i³)/(R² − r_i²)`: stone on stone. */
function dryNM(stone: Stone): number {
  const r = stone.radius_m;
  const ri = innerM(stone);
  return ((2 / 3) * FRICTION * weightN(stone) * (r ** 3 - ri ** 3)) / (r * r - ri * ri);
}

function pumpW(stone: Stone): number {
  return floats(stone) ? carryPa(stone) * flowM3S(stone) : 0.0;
}

/** `27·ρ·Q²·ln(R/r_i)/(70·π·h²·W)`: the water's inertia, left out. */
function suctionShare(stone: Stone): number | null {
  const h = filmM(stone);
  if (h === null) return null;
  const pull = (27 * WATER_KG_M3 * flowM3S(stone) ** 2 * logRatio(stone)) / (70 * Math.PI * h * h);
  return pull / weightN(stone);
}

/** `I·dω/dt = F·R − c·ω` solved. */
function filmSpin(stone: Stone, c: number, omega: number, pushing: boolean, tS: number): Spin {
  const tau = inertiaKgM2(stone) / c;
  const top = pushing ? (stone.force_n * stone.radius_m) / c : 0.0;
  const fade = Math.exp(-tS / tau);
  const turned = top * tS + (omega - top) * tau * (1 - fade);
  return { omega_rad_s: top + (omega - top) * fade, angle_rad: turned };
}

/** Stone on stone: held at rest against a lesser push, slowed to a stand. */
function drySpin(stone: Stone, omega: number, pushing: boolean, tS: number): Spin {
  const hand = pushing ? stone.force_n * stone.radius_m : 0.0;
  const rate = (hand - dryNM(stone)) / inertiaKgM2(stone);
  if (omega === 0 && rate <= 0) return { omega_rad_s: 0.0, angle_rad: 0.0 };
  const moving = rate >= 0 ? tS : Math.min(tS, -omega / rate);
  return { omega_rad_s: omega + rate * moving, angle_rad: omega * moving + (rate * moving ** 2) / 2 };
}

/** The stone `tS` seconds after it turned at `omegaRadS`, the hand pushing all that while or not. */
export function spin(stone: Stone, omegaRadS: number, pushing: boolean, tS: number): Spin {
  checkStone(stone);
  if (!(Number.isFinite(omegaRadS) && omegaRadS >= 0)) throw new Error("the stone turns one way, at naught or more");
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a moment is naught or more seconds on");
  const c = dragNMS(stone);
  if (c !== null) return filmSpin(stone, c, omegaRadS, pushing, tS);
  return drySpin(stone, omegaRadS, pushing, tS);
}

/** The stone `tS` seconds after a push of `pushS` seconds began, from `omegaRadS`. */
export function course(stone: Stone, omegaRadS: number, pushS: number, tS: number): Spin {
  if (!(Number.isFinite(pushS) && pushS >= 0)) throw new Error("a push lasts naught or more seconds");
  if (tS <= pushS) return spin(stone, omegaRadS, true, tS);
  const pushed = spin(stone, omegaRadS, true, pushS);
  const after = spin(stone, pushed.omega_rad_s, false, tS - pushS);
  return { omega_rad_s: after.omega_rad_s, angle_rad: pushed.angle_rad + after.angle_rad };
}

function turnsAfter(stone: Stone, omega: number): number {
  const tau = tauS(stone);
  const angle = tau !== null ? omega * tau : (inertiaKgM2(stone) * omega ** 2) / (2 * dryNM(stone));
  return angle / (2 * Math.PI);
}

/** The page's numbers for `stone` and a push of `PUSH_S` from rest. */
export function figures(stone: Stone): StoneFigures {
  const pushed = spin(stone, 0.0, true, PUSH_S).omega_rad_s;
  const tau = tauS(stone);
  return {
    floats: floats(stone),
    weight_n: weightN(stone),
    height_m: heightM(stone),
    inertia_kg_m2: inertiaKgM2(stone),
    carry_pa: carryPa(stone),
    lift_pa: liftPa(stone),
    mean_pa: weightN(stone) / (Math.PI * stone.radius_m ** 2),
    film_m: filmM(stone),
    drag_n_m_s: dragNMS(stone),
    tau_s: tau,
    pump_w: pumpW(stone),
    suction_share: suctionShare(stone),
    dry_n_m: dryNM(stone),
    dry_push_n: dryNM(stone) / stone.radius_m,
    pushed_rad_s: pushed,
    rim_m_s: pushed * stone.radius_m,
    hold_n: holdN(stone, pushed * stone.radius_m),
    tenth_s: tau === null ? null : tau * Math.log(10),
    turns: turnsAfter(stone, pushed),
  };
}
