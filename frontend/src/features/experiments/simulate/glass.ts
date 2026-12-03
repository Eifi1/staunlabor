/**
 * The singing glass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/glass.py` — the thin ring's tone, the
 * empty glass's, the tone with the liquid in it, and the rim's swing with its
 * nodes — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pours with a finger, and the tone, its sound and the
 * chart follow every millimetre of the level. A closed form, no time loop;
 * there is no route, and a change to the physics is made in Python first.
 */

export const GLASS_YOUNG_PA = 72e9;
export const GLASS_DENSITY_KG_M3 = 2520.0;
export const ALPHA = 1.25;
export const BASE = 4 / 3;
export const MODE = 2;
export const HIGHEST_MODE = 8;
export const THINNEST = 1 / 8;

/** The engine's `Glass`. */
export interface Glass {
  radius_m: number;
  wall_m: number;
  height_m: number;
  liquid_kg_m3: number;
}

function mode(n: number): void {
  if (!Number.isInteger(n) || n < MODE || n > HIGHEST_MODE) {
    throw new Error(`a bending mode of the rim has ${MODE} to ${HIGHEST_MODE} waves round it`);
  }
}

export function ringHz(glass: Glass, n: number = MODE): number {
  mode(n);
  const stiffness = (GLASS_YOUNG_PA * glass.wall_m ** 2) / 12;
  const omega =
    ((n * (n * n - 1)) / Math.sqrt(n * n + 1)) * Math.sqrt(stiffness / (GLASS_DENSITY_KG_M3 * glass.radius_m ** 4));
  return omega / (2 * Math.PI);
}

export function emptyHz(glass: Glass): number {
  return ringHz(glass) * Math.sqrt(1 + BASE * (glass.radius_m / glass.height_m) ** 4);
}

export function load(glass: Glass): number {
  return ((((ALPHA / 5) * glass.liquid_kg_m3) / GLASS_DENSITY_KG_M3) * glass.radius_m) / glass.wall_m;
}

function fillOk(fill: number): void {
  if (!(fill >= 0 && fill <= 1)) throw new Error("the glass is filled from empty (0) to the rim (1)");
}

export function toneHz(glass: Glass, fill: number): number {
  fillOk(fill);
  return emptyHz(glass) / Math.sqrt(1 + load(glass) * fill ** 4);
}

export function centsBelow(upperHz: number, lowerHz: number): number {
  if (upperHz <= 0 || lowerHz <= 0) throw new Error("a tone is above nothing");
  return 1200 * Math.log2(upperHz / lowerHz);
}

export function swing(angleRad: number, fingerRad: number, n: number = MODE): number {
  mode(n);
  return Math.sin(n * (angleRad - fingerRad));
}

/** Python's `%` on floats: the result takes the divisor's sign. */
const wrap = (x: number, m: number) => ((x % m) + m) % m;

export function nodesRad(fingerRad: number, n: number = MODE): number[] {
  mode(n);
  return Array.from({ length: 2 * n }, (_, k) => wrap(fingerRad + (k * Math.PI) / n, 2 * Math.PI));
}

/** The engine's `GlassFigures`. */
export interface GlassFigures {
  ring_hz: number;
  empty_hz: number;
  tone_hz: number;
  cents: number;
  half_hz: number;
  half_cents: number;
  full_hz: number;
  full_cents: number;
  load: number;
}

export function figures(glass: Glass, fill: number): GlassFigures {
  const empty = emptyHz(glass);
  const now = toneHz(glass, fill);
  const half = toneHz(glass, 0.5);
  const full = toneHz(glass, 1.0);
  return {
    ring_hz: ringHz(glass),
    empty_hz: empty,
    tone_hz: now,
    cents: centsBelow(empty, now),
    half_hz: half,
    half_cents: centsBelow(empty, half),
    full_hz: full,
    full_cents: centsBelow(empty, full),
    load: load(glass),
  };
}
