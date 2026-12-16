/**
 * The sparkling grid, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hermann_grid.py` — the error
 * function's series, the field's size from Spillmann's figures, the straight
 * grid filtered in closed form, the raster for discs and wavy lines and its
 * wrapped Gaussians, the figures, the picture, the profile and the darkening
 * against the eccentricity — held to it by `simulate.test.ts`.
 *
 * Why here: every slider asks for a new filtered picture, and on a raster
 * that is some ten million sums; the page answers at once. Closed forms and
 * sums, no time loop. There is no route; a change to the model is made in
 * Python first.
 */

import { pyMod } from "./python";

export const FIELD_CENTRES: readonly (readonly [number, number])[] = [
  [0.0, 4.5 / 60],
  [15.0, 1.7],
  [60.0, 3.4],
];
export const SURROUND_RATIO = 4.0;
export const CENTRE_PER_SIGMA = 4 * SURROUND_RATIO * Math.sqrt(Math.log(SURROUND_RATIO) / (SURROUND_RATIO ** 2 - 1));
export const REACH = 6.0;
export const SQUARE_MIN = 0.5;
export const SQUARE_MAX = 4.0;
export const LINE_MIN = 0.05;
export const LINE_MAX = 1.0;
export const ECCENTRICITY_MAX = 20.0;
export const DISC_RATIO = 1.6;
export const DISC_LINES = 0.25;
export const WAVE = 0.08;
export const RASTER = 128;
export const PICTURE = 64;
export const PROFILE = 81;
export const ECCENTRICITY_STEPS = 40;

const SQRT2 = Math.sqrt(2);
const SQRT_PI = Math.sqrt(Math.PI);
const SERIES_STOP = 1e-17;

/** The engine's `Grid`: a square's side and a line's width in degrees, how
 *  far from where one looks the field is read, the discs and the waves. */
export interface Grid {
  square_deg: number;
  line_deg: number;
  eccentricity_deg: number;
  discs: boolean;
  wavy: boolean;
}

/** The engine's `HermannFigures`. */
export interface HermannFigures {
  centre_deg: number;
  line: number;
  crossing: number;
  darkening: number;
}

/** The engine's `erf`: `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`, ±1 from `REACH` on. */
export function erf(x: number): number {
  if (x >= REACH) return 1.0;
  if (x <= -REACH) return -1.0;
  let term = x;
  let total = x;
  let n = 0;
  while (Math.abs(term) > SERIES_STOP * Math.abs(total)) {
    n += 1;
    term *= (2 * x * x) / (2 * n + 1);
    total += term;
  }
  return (2 / SQRT_PI) * Math.exp(-x * x) * total;
}

export const period = (grid: Grid) => grid.square_deg + grid.line_deg;

/** The field's centre across, degrees, at an eccentricity: Spillmann's figures, straight lines between. */
export function centreDeg(eccentricityDeg: number): number {
  for (let k = 0; k + 1 < FIELD_CENTRES.length; k++) {
    const [e0, d0] = FIELD_CENTRES[k];
    const [e1, d1] = FIELD_CENTRES[k + 1];
    if (eccentricityDeg <= e1) return d0 + ((d1 - d0) * (eccentricityDeg - e0)) / (e1 - e0);
  }
  throw new RangeError("no field size known beyond 60°");
}

/** The centre's and the surround's spread, degrees. */
export function spreads(eccentricityDeg: number): [number, number] {
  const centre = centreDeg(eccentricityDeg) / CENTRE_PER_SIGMA;
  return [centre, SURROUND_RATIO * centre];
}

/** The share of a Gaussian of spread `σ` about `x` on the lines one way. */
export function onLines(grid: Grid, x: number, sigma: number): number {
  const p = period(grid);
  const half = grid.line_deg / 2;
  const r = sigma * SQRT2;
  const reach = REACH * r;
  let total = 0.0;
  const last = Math.ceil((x + reach + half) / p);
  for (let i = Math.floor((x - reach - half) / p); i <= last; i++) {
    const c = i * p;
    total += 0.5 * (erf((c + half - x) / r) - erf((c - half - x) / r));
  }
  return total;
}

/** The straight grid filtered at `(x, y)` in closed form, a crossing at the origin. */
export function plain(grid: Grid, x: number, y: number): number {
  const [centre, surround] = spreads(grid.eccentricity_deg);
  const offS = (1 - onLines(grid, x, surround)) * (1 - onLines(grid, y, surround));
  const offC = (1 - onLines(grid, x, centre)) * (1 - onLines(grid, y, centre));
  return offS - offC;
}

/** How far a wavy line swings to either side, degrees; naught if straight. */
export const amplitude = (grid: Grid) => (grid.wavy ? WAVE * period(grid) : 0.0);

const wrap = (d: number, p: number) => d - p * Math.floor(d / p + 0.5);
const ramp = (d: number, width: number) => Math.min(1.0, Math.max(0.0, 0.5 - d / width));

function lineShare(off: number, slope: number, half: number, h: number): number {
  const norm = Math.sqrt(1 + slope * slope);
  return ramp(Math.abs(off) / norm - half, (h * (1 + Math.abs(slope))) / norm);
}

/** The luminance of a raster cell `h` a side about `(x, y)`, a crossing at the origin. */
export function luminance(grid: Grid, x: number, y: number, h: number): number {
  const p = period(grid);
  const half = grid.line_deg / 2;
  const a = amplitude(grid);
  const k = (2 * Math.PI) / p;
  const up = lineShare(wrap(x + a * Math.sin(k * y), p), -a * k * Math.cos(k * y), half, h);
  const across = lineShare(wrap(y - a * Math.sin(k * x), p), a * k * Math.cos(k * x), half, h);
  const lines = 1 - (1 - up) * (1 - across);
  if (!grid.discs) return lines;
  const dx = wrap(x, p);
  const dy = wrap(y, p);
  const disc = ramp(Math.sqrt(dx * dx + dy * dy) - DISC_RATIO * half, h);
  return disc + DISC_LINES * lines * (1 - disc);
}

/** One period of the grid, `RASTER` cells a side from `(−p/2, −p/2)`: `cells[j][i]`. */
export function raster(grid: Grid): Float64Array[] {
  const p = period(grid);
  const h = p / RASTER;
  const middles = Array.from({ length: RASTER }, (_, i) => -p / 2 + (i + 0.5) * h);
  return middles.map((y) => Float64Array.from(middles, (x) => luminance(grid, x, y, h)));
}

/** A Gaussian of spread `σ` about `x` laid on the raster's cells one way, wrapped round the period. */
export function weights(p: number, x: number, sigma: number): Float64Array {
  const h = p / RASTER;
  const r = sigma * SQRT2;
  const reach = REACH * r;
  const first = Math.floor((x - reach + p / 2) / h);
  const last = Math.ceil((x + reach + p / 2) / h);
  const out = new Float64Array(RASTER);
  let below = erf((-p / 2 + first * h - x) / r);
  for (let m = first; m < last; m++) {
    const above = erf((-p / 2 + (m + 1) * h - x) / r);
    out[pyMod(m, RASTER)] += 0.5 * (above - below);
    below = above;
  }
  return out;
}

/** `Σ_i wx_i·row[i]`, term by term in order, as the engine's `_along`. */
function along(row: ArrayLike<number>, wx: Float64Array): number {
  let total = 0.0;
  for (let i = 0; i < wx.length; i++) if (wx[i] !== 0) total += wx[i] * row[i];
  return total;
}

function gathered(cells: Float64Array[], wx: Float64Array, wy: Float64Array): number {
  let total = 0.0;
  for (let j = 0; j < cells.length; j++) if (wy[j] !== 0) total += wy[j] * along(cells[j], wx);
  return total;
}

/** The raster filtered at `(x, y)`. */
export function rastered(grid: Grid, cells: Float64Array[], x: number, y: number): number {
  const p = period(grid);
  const [centre, surround] = spreads(grid.eccentricity_deg);
  const seen = gathered(cells, weights(p, x, centre), weights(p, y, centre));
  return seen - gathered(cells, weights(p, x, surround), weights(p, y, surround));
}

/** Whether the grid has the closed form: straight lines, no discs. */
export const exact = (grid: Grid) => !(grid.discs || grid.wavy);

function readings(grid: Grid, cells: Float64Array[] | null): [number, number] {
  const p = period(grid);
  if (cells === null) return [plain(grid, 0.0, p / 2), plain(grid, 0.0, 0.0)];
  return [rastered(grid, cells, 0.0, p / 2), rastered(grid, cells, 0.0, 0.0)];
}

export function figures(grid: Grid): HermannFigures {
  const [line, crossing] = readings(grid, exact(grid) ? null : raster(grid));
  return { centre_deg: centreDeg(grid.eccentricity_deg), line, crossing, darkening: line - crossing };
}

/** The filtered picture over one period, `PICTURE` points a side on cell middles from `(−p/2, −p/2)`, rows up. */
export function picture(grid: Grid): number[][] {
  const p = period(grid);
  const places = Array.from({ length: PICTURE }, (_, i) => -p / 2 + ((i + 0.5) * p) / PICTURE);
  const [centre, surround] = spreads(grid.eccentricity_deg);
  if (exact(grid)) {
    const offC = places.map((x) => 1 - onLines(grid, x, centre));
    const offS = places.map((x) => 1 - onLines(grid, x, surround));
    return places.map((_, b) => places.map((__, a) => offS[a] * offS[b] - offC[a] * offC[b]));
  }
  const cells = raster(grid);
  const blurred = [centre, surround].map((sigma) => {
    const ws = places.map((x) => weights(p, x, sigma));
    // The raster blurred along each row first, then up each column.
    const rows = cells.map((row) => ws.map((wx) => along(row, wx)));
    const columns = places.map((_, a) => Float64Array.from(rows, (row) => row[a]));
    return ws.map((wy) => columns.map((column) => along(column, wy)));
  });
  return places.map((_, b) => places.map((__, a) => blurred[0][b][a] - blurred[1][b][a]));
}

/** The filtered picture along a line through crossings, `−p` to `p` in `PROFILE` points. */
export function profile(grid: Grid): [number[], number[]] {
  const p = period(grid);
  const a = amplitude(grid);
  const k = (2 * Math.PI) / p;
  const xs = Array.from({ length: PROFILE }, (_, i) => -p + (2 * p * i) / (PROFILE - 1));
  if (exact(grid)) return [xs, xs.map((x) => plain(grid, x, 0.0))];
  const cells = raster(grid);
  return [xs, xs.map((x) => rastered(grid, cells, x, a * Math.sin(k * x)))];
}

/** The darkening at a crossing against the eccentricity, naught to `ECCENTRICITY_MAX`. */
export function eccentricityPath(grid: Grid): [number[], number[]] {
  const cells = exact(grid) ? null : raster(grid);
  const eccentricities = Array.from(
    { length: ECCENTRICITY_STEPS + 1 },
    (_, k) => (ECCENTRICITY_MAX * k) / ECCENTRICITY_STEPS,
  );
  const darkenings = eccentricities.map((e) => {
    const [line, crossing] = readings({ ...grid, eccentricity_deg: e }, cells);
    return line - crossing;
  });
  return [eccentricities, darkenings];
}
