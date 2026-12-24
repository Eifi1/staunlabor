/**
 * The washboard road, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/washboard_road.py` — what a pass of the
 * blade makes of a ripple, the growth rate, the creep, the critical speed, the
 * road fresh from the grader, a pass over all its waves with the least lift, and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor drives pass after pass and changes the speed under way,
 * and the road, its history and the chart follow at once. Every pass is a closed
 * form, wave by wave; there is no time loop. Not ported: the exhibit's first blade
 * and road, which come with the defaults the page fetches. A change to the model is
 * made in Python first.
 */

import { G } from "./constants";

export const FRICTION = 0.56;
export const IMPRINT = 0.9;
export const SPRING_B0 = 560;
export const BRAKE_C0 = 8.7e-2;
export const BRAKE_V0 = 0.1;
export const SAND_KG_M2 = 145;
export const LAP_M = 2.5;
export const FEWEST = 4;
export const MOST = 50;
export const ROUGH_M = 1.2e-3;
export const PLACES = 250;
export const LEAST_KG = 0.1;
export const MOST_KG = 1;
export const LEAST_MS = 0.2;
export const MOST_MS = 2;

/** The engine's `Blade`: its speed and the mass that holds it down. */
export interface Blade {
  speed_ms: number;
  mass_kg: number;
}

/** The engine's `Wave`: one ripple, `re·cos(k·x) − im·sin(k·x)`, metres. */
export interface Wave {
  re: number;
  im: number;
}

/** The road's waves, of `FEWEST` to `MOST` ripples to the lap. */
export type Road = readonly Wave[];

/** The engine's `Pass`: the road left, the least lift as a share of the weight, whether the blade takes off. */
export interface Pass {
  road: Road;
  lift: number;
  leaves: boolean;
}

/** The engine's `RoadFigures`. */
export interface RoadFigures {
  height_m: number;
  ripples: number;
}

/** The engine's `WashboardFigures`. */
export interface WashboardFigures {
  critical_ms: number;
  grows: boolean;
  ripples: number;
  wavelength_m: number;
  growth: number;
  factor: number;
  creep_m: number;
  limit_m: number;
}

const COUNTS = Array.from({ length: MOST - FEWEST + 1 }, (_, i) => FEWEST + i);

function checkMass(massKg: number): void {
  if (!(massKg >= LEAST_KG && massKg <= MOST_KG)) {
    throw new Error(`the blade weighs ${LEAST_KG} to ${MOST_KG} kg`);
  }
}

function checkBlade(blade: Blade): void {
  if (!(blade.speed_ms >= LEAST_MS && blade.speed_ms <= MOST_MS)) {
    throw new Error(`the blade goes ${LEAST_MS} to ${MOST_MS} m/s`);
  }
  checkMass(blade.mass_kg);
}

const wavenumber = (ripples: number) => (2 * Math.PI * ripples) / LAP_M;

const size = (w: Wave) => Math.hypot(w.re, w.im);
const times = (a: Wave, b: Wave): Wave => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });

function gainAt(k: number, v: number, m: number): Wave {
  const alpha = (FRICTION * G * SAND_KG_M2) / (m * v * v);
  const beta = SPRING_B0 / (m * v);
  const gamma = (BRAKE_C0 * G * SAND_KG_M2 * IMPRINT) / (v + BRAKE_V0) ** 2;
  const found = { re: alpha - gamma * k * k, im: beta * k };
  const left = { re: alpha * IMPRINT - gamma * k * k, im: beta * k - k ** 3 };
  const share = IMPRINT / (left.re ** 2 + left.im ** 2);
  const quotient = times(found, { re: left.re, im: -left.im });
  return { re: share * quotient.re, im: share * quotient.im };
}

/** What a pass makes of a wave of `ripples` to the lap: its size by the length, its place by the turn. */
export function gain(blade: Blade, ripples: number): Wave {
  checkBlade(blade);
  if (!(ripples >= FEWEST && ripples <= MOST)) {
    throw new Error(`the model holds for ${FEWEST} to ${MOST} ripples to the lap`);
  }
  return gainAt(wavenumber(ripples), blade.speed_ms, blade.mass_kg);
}

/** `σ = ln|G|`, the growth rate a pass. */
export function growth(blade: Blade, ripples: number): number {
  return Math.log(size(gain(blade, ripples)));
}

/** How far a pass moves the wave along the road, forwards positive. */
export function creepM(blade: Blade, ripples: number): number {
  const g = gain(blade, ripples);
  return -Math.atan2(g.im, g.re) / wavenumber(ripples);
}

/** The lap's wave a pass makes grow the most, or shrink the least. */
function fastest(v: number, m: number): number {
  let best = FEWEST;
  let most = -1;
  for (const n of COUNTS) {
    const now = size(gainAt(wavenumber(n), v, m));
    if (now > most) [best, most] = [n, now];
  }
  return best;
}

/** The lowest speed at which one of the lap's waves grows, by halving. */
export function criticalMs(massKg: number): number {
  checkMass(massKg);
  let low = LEAST_MS;
  let high = MOST_MS;
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (size(gainAt(wavenumber(fastest(middle, massKg)), middle, massKg)) > 1) high = middle;
    else low = middle;
  }
  return high;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The road fresh from the grader: every wave `ROUGH_M/n` high, begun anywhere. */
export function graded(seed: number): Road {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  return COUNTS.map((n, i) => {
    const a = 2 * Math.PI * draw(seed, i);
    return { re: (ROUGH_M / n) * Math.cos(a), im: (ROUGH_M / n) * Math.sin(a) };
  });
}

/** The road's height at `places` places evenly round the lap, metres. */
export function heights(road: Road, places: number): number[] {
  if (road.length !== COUNTS.length) throw new Error(`a road has the waves of ${FEWEST} to ${MOST} ripples to the lap`);
  if (!(Number.isInteger(places) && places >= 1 && places <= 1000)) {
    throw new Error("a road is drawn at 1 to 1000 places");
  }
  return Array.from({ length: places }, (_, i) => {
    const turn = (2 * Math.PI * i) / places;
    return road.reduce((sum, w, j) => {
      const at = (FEWEST + j) * turn;
      return sum + (w.re * Math.cos(at) - w.im * Math.sin(at));
    }, 0);
  });
}

/** One pass of the blade over `road`: every wave times its gain, and the least lift `1 + ÿ/g`. */
export function drive(road: Road, blade: Blade): Pass {
  const after = road.map((w, j) => times(gain(blade, FEWEST + j), w));
  const pull = after.map((w, j) => {
    const share = -((wavenumber(FEWEST + j) * blade.speed_ms) ** 2) / (IMPRINT * G);
    return { re: share * w.re, im: share * w.im };
  });
  const lift = 1 + Math.min(...heights(pull, PLACES));
  return { road: after, lift, leaves: lift <= 0 };
}

/** The road as it lies: from the lowest trough to the highest crest, and its strongest wave. */
export function look(road: Road): RoadFigures {
  const at = heights(road, PLACES);
  const strongest = road.reduce((best, w, j) => (size(w) > size(road[best]) ? j : best), 0);
  return { height_m: Math.max(...at) - Math.min(...at), ripples: FEWEST + strongest };
}

/** The page's numbers for `blade`. */
export function figures(blade: Blade): WashboardFigures {
  checkBlade(blade);
  const n = fastest(blade.speed_ms, blade.mass_kg);
  const factor = size(gain(blade, n));
  return {
    critical_ms: criticalMs(blade.mass_kg),
    grows: factor > 1,
    ripples: n,
    wavelength_m: LAP_M / n,
    growth: Math.log(factor),
    factor,
    creep_m: creepM(blade, n),
    limit_m: (2 * IMPRINT * G) / (wavenumber(n) * blade.speed_ms) ** 2,
  };
}
