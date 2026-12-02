/**
 * Moiré, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moire.py` — how far the two sheets'
 * lines lie apart at a place, the light seen from afar there, the bands'
 * spacing, direction and places, and how far they run when the top sheet
 * slides — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns and slides the top sheet with a finger, and the
 * predicted bands follow every frame. There is no route; a change to the model
 * is made in Python first.
 */

import { degrees, radians } from "./python";

export const LINE_SHARE = 0.5;
export const BROAD = 3.0;
export const NO_BANDS = 1e-12;

/** The engine's `Moire`: the two sheets' line spacings, the top one's turn and its middle. */
export interface Moire {
  period_m: number;
  top_period_m: number;
  angle_deg: number;
  x_m: number;
  y_m: number;
}

function turn(sheets: Moire): [number, number] {
  const rad = radians(sheets.angle_deg);
  return [Math.cos(rad), Math.sin(rad)];
}

export function bottomLines(sheets: Moire, x: number, _y: number): number {
  return x / sheets.period_m;
}

export function topLines(sheets: Moire, x: number, y: number): number {
  const [c, s] = turn(sheets);
  return ((x - sheets.x_m) * c + (y - sheets.y_m) * s) / sheets.top_period_m;
}

/** δ = u₁ − u₂: whole where lines lie on lines (pale), a half where they lie on gaps (dark). */
export function shift(sheets: Moire, x: number, y: number): number {
  return bottomLines(sheets, x, y) - topLines(sheets, x, y);
}

/** Python's `math.floor(v + 0.5)`: a half taken up. */
export function nearest(value: number): number {
  return Math.floor(value + 0.5);
}

/** The light seen from afar, as a share of the light box's: ½ − |δ − n|. */
export function seen(sheets: Moire, x: number, y: number): number {
  const d = shift(sheets, x, y);
  return 0.5 - Math.abs(d - nearest(d));
}

/** G = ∇δ, bands a metre. */
export function gradient(sheets: Moire): [number, number] {
  const [c, s] = turn(sheets);
  return [1 / sheets.period_m - c / sheets.top_period_m, -s / sheets.top_period_m];
}

function bands(sheets: Moire): number | null {
  const [gx, gy] = gradient(sheets);
  const g = Math.hypot(gx, gy);
  return g * Math.max(sheets.period_m, sheets.top_period_m) < NO_BANDS ? null : g;
}

export function spacingM(sheets: Moire): number | null {
  const g = bands(sheets);
  return g === null ? null : 1 / g;
}

/** The dark bands within `reachM` of the bottom sheet's middle, as distances along G. */
export function darkBandsM(sheets: Moire, reachM: number): number[] {
  const g = bands(sheets);
  if (g === null) return [];
  const atMiddle = shift(sheets, 0.0, 0.0);
  const first = Math.ceil(atMiddle - 0.5 - reachM * g);
  const last = Math.floor(atMiddle - 0.5 + reachM * g);
  const out: number[] = [];
  for (let k = first; k <= last; k++) out.push((k + 0.5 - atMiddle) / g);
  return out;
}

/** The engine's `MoireFigures`. */
export interface MoireFigures {
  spacing_m: number | null;
  bands_deg: number | null;
  speedup: number | null;
  lines_per_band: number | null;
  broad: boolean;
}

export function figures(sheets: Moire): MoireFigures {
  const d = spacingM(sheets);
  if (d === null) return { spacing_m: null, bands_deg: null, speedup: null, lines_per_band: null, broad: false };
  const gx = gradient(sheets)[0];
  const across = Math.min(1.0, Math.abs(gx) * d);
  const perBand = d / Math.max(sheets.period_m, sheets.top_period_m);
  return {
    spacing_m: d,
    bands_deg: degrees(Math.acos(across)),
    speedup: d / sheets.top_period_m,
    lines_per_band: perBand,
    broad: perBand >= BROAD,
  };
}
