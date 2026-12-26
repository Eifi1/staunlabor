/**
 * Half full is not half as bright, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moon_brightness.py` — the moon's measured phase curve, the surge near full
 * moon, the lit share and the ball of chalk, the invented heap of grains and what of it lies in the shade, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the month runs sixty times a second on the page, and the bars, the heap and the figures follow it at once.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

import { synodicMonthD } from "./phases";

const WAXING = [2.9994e-2, -1.6057e-4, 3.1543e-6, -2.0667e-8, 6.2553e-11];
const WANING = [3.3234e-2, -3.0725e-4, 6.1575e-6, -4.7723e-8, 1.4681e-10];
const MOST_DEG = 150;
const SURGE = 0.35;
const SURGE_DEG = 7;
const FULL_MAG = -12.73;
const CANDLE_MAG = 16.57;
const FOOT_CANDLE_LX = 1 / 0.3048 ** 2;
export const MOST_DAY = 12;
export const PERIOD = 12;
export const GRAINS = [
  [0.9, 0.9, 0.9],
  [2.3, 0.5, 0.5],
  [3.7, 1.0, 1.0],
  [2.5, 1.75, 0.6],
  [5.4, 0.7, 0.7],
  [6.9, 0.85, 0.85],
  [6.1, 1.95, 0.55],
  [8.5, 0.6, 0.6],
  [10.2, 1.05, 1.05],
  [11.5, 0.4, 0.4],
  [9.0, 1.65, 0.5],
] as const;
const TOP = 3;
const RAYS = 240;
const CLEAR = 1e-6;
const HALVINGS = 60;

const RAD = Math.PI / 180;

/** The engine's `Night`: days from full moon, before it negative. */
export interface Night {
  day: number;
}

/** The engine's `Spot`: a place the earth sees on the heap, and whether the sun reaches it. */
export interface Spot {
  x: number;
  y: number;
  lit: boolean;
}

/** The engine's `HalfmoonFigures`. */
export interface HalfmoonFigures {
  phase_deg: number;
  lit: number;
  chalk: number;
  moon: number;
  patch: number;
  moons: number;
  surge: number;
  shade: number;
  lux: number;
  half_day: number;
}

/** The phase angle on a day, degrees, negative before full moon. */
export const phaseDeg = (day: number): number => (360 * day) / synodicMonthD();

function dimmingMag(phase: number): number {
  const a = Math.abs(phase);
  if (!(a <= MOST_DEG)) throw new Error(`the phase curve holds up to ${MOST_DEG} degrees`);
  return (phase <= 0 ? WAXING : WANING).reduce((sum, c, k) => sum + c * a ** (k + 1), 0);
}

/** `10^(−0.4·Δm)`: the moon's light against the full moon's, the surge left out. */
export const moonShare = (phase: number): number => 10 ** (-0.4 * dimmingMag(phase));

/** How many times brighter than its curve the moon is near full moon. */
export const surge = (phase: number): number => 1 + SURGE * Math.max(0, 1 - Math.abs(phase) / SURGE_DEG);

/** How much of the disc is lit. */
export const litShare = (phase: number): number => (1 + Math.cos(phase * RAD)) / 2;

/** A ball of chalk's light against its full phase. */
export function chalkShare(phase: number): number {
  const a = Math.abs(phase) * RAD;
  return (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI;
}

/** How far along the ray from `(x, y)` the first grain is met; infinity if none. */
function hit(x: number, y: number, dx: number, dy: number): number {
  let first = Infinity;
  for (const [gx, gy, r] of GRAINS) {
    const reach = r / Math.abs(dy);
    const over = x + ((gy - y) * dx) / dy - gx;
    for (let k = Math.ceil((over - reach) / PERIOD); k <= Math.floor((over + reach) / PERIOD); k++) {
      const px = x - gx - k * PERIOD;
      const py = y - gy;
      const b = px * dx + py * dy;
      const root = b * b - (px * px + py * py - r * r);
      if (root < 0) continue;
      let t = -b - Math.sqrt(root);
      if (t < CLEAR) t = -b + Math.sqrt(root);
      if (t > CLEAR && t < first) first = t;
    }
  }
  return first;
}

/** What the earth sees of the heap; sun and earth each half the phase angle from the vertical. */
export function seen(phase: number): Spot[] {
  const half = (phase / 2) * RAD;
  const ex = Math.sin(half);
  const up = Math.cos(half);
  return Array.from({ length: RAYS }, (_, k) => {
    const x0 = ((k + 0.5) * PERIOD) / RAYS;
    const way = Math.min(hit(x0, TOP, -ex, -up), TOP / up);
    const x = x0 - way * ex;
    const y = TOP - way * up;
    return { x, y, lit: hit(x, y, -ex, up) === Infinity };
  });
}

function halfLightDay(): number {
  let near = 0;
  let far = synodicMonthD() / 4;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (near + far) / 2;
    if (moonShare(phaseDeg(-middle)) > 0.5) near = middle;
    else far = middle;
  }
  return near;
}

/** The page's numbers for one night. */
export function figures(night: Night): HalfmoonFigures {
  if (!(Math.abs(night.day) <= MOST_DAY))
    throw new Error(`the night is at most ${MOST_DAY} days before or after full moon`);
  const phase = phaseDeg(night.day);
  const lit = litShare(phase);
  const moon = moonShare(phase);
  return {
    phase_deg: phase,
    lit,
    chalk: chalkShare(phase),
    moon,
    patch: moon / lit,
    moons: 1 / moon,
    surge: surge(phase),
    shade: seen(phase).filter((spot) => !spot.lit).length / RAYS,
    lux: 10 ** (-0.4 * (FULL_MAG + CANDLE_MAG)) * FOOT_CANDLE_LX * moon,
    half_day: halfLightDay(),
  };
}
