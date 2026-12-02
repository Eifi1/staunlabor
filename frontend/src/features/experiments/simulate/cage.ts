/**
 * The Faraday cage, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cage.py` — the grid of rings and
 * spokes, the sweep of over-relaxation, the field read between the grid's
 * points, and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the bars and drags a probe through the field,
 * and the picture is redrawn point by point each time; a cage relaxes in a
 * few milliseconds here. There is no route; a change to the physics is made
 * in Python first.
 */

export const AROUND = 120;
export const STEP = (2 * Math.PI) / AROUND;
export const QUARTER = AROUND / 4;
export const COLUMNS = QUARTER + 1;
export const INSIDE_ROWS = 57;
export const OUTSIDE_ROWS = 76;
export const RING = INSIDE_ROWS;
export const ROWS = INSIDE_ROWS + OUTSIDE_ROWS + 1;
/** A bar at every point of the ring: the closed shell. */
export const SHELL = AROUND;
export const BARS: readonly number[] = [4, 6, 8, 10, 12, 20, 24, 30, 40, 60];
export const OMEGA = 1.92;
export const SWEEPS = 500;
export const SETTLED = 1e-12;
/** A held grid point's radius as a round wire, in grid steps: `e^(−γ)/√8`. */
export const POINT_RADIUS = Math.exp(-0.5772156649015329) / Math.sqrt(8);
const C = 2 - Math.cos(STEP);
export const LAMBDA = C + Math.sqrt(C * C - 1);

/** The engine's `Cage`. */
export interface Cage {
  radius_m: number;
  bars: number;
  field_v_m: number;
}

export function radii(): number[] {
  return Array.from({ length: ROWS }, (_, i) => Math.exp((i - RING) * STEP));
}

const RADII = radii();

export function held(bars: number): number[] {
  if (!BARS.includes(bars) && bars !== SHELL) throw new Error(`the cage has one of ${BARS.join(", ")} bars`);
  const out: number[] = [];
  for (let j = 0; j < COLUMNS; j += AROUND / bars) out.push(j);
  return out;
}

/** The potential before the first sweep, in units of `E₀·R`, one cell more at the end: always nought. */
export function start(bars: number): Float64Array {
  const phi = new Float64Array(ROWS * COLUMNS + 1);
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLUMNS; j++) phi[i * COLUMNS + j] = -RADII[i] * Math.cos(j * STEP);
  for (let i = 0; i < ROWS; i++) phi[i * COLUMNS + QUARTER] = 0.0;
  for (const j of held(bars)) phi[RING * COLUMNS + j] = 0.0;
  return phi;
}

interface Nodes {
  p: Int32Array;
  down: Int32Array;
  up: Int32Array;
  left: Int32Array;
  right: Int32Array;
  weight: Float64Array;
}

const nodesCache = new Map<number, Nodes>();

/** The engine's `_nodes`: the points a sweep moves, in its order, with their neighbours. */
function nodesOf(bars: number): Nodes {
  const cached = nodesCache.get(bars);
  if (cached) return cached;
  const barsAt = new Set(held(bars));
  const below = ROWS * COLUMNS;
  const list: [number, number, number, number, number, number][] = [];
  for (let i = 0; i < ROWS - 1; i++) {
    for (let j = 0; j < QUARTER; j++) {
      if (i === RING && barsAt.has(j)) continue;
      const p = i * COLUMNS + j;
      list.push([
        p,
        i > 0 ? p - COLUMNS : below,
        p + COLUMNS,
        j > 0 ? p - 1 : p + 1,
        p + 1,
        i > 0 ? 0.25 : 1 / (4 - 1 / LAMBDA),
      ]);
    }
  }
  const nodes: Nodes = {
    p: Int32Array.from(list.map((n) => n[0])),
    down: Int32Array.from(list.map((n) => n[1])),
    up: Int32Array.from(list.map((n) => n[2])),
    left: Int32Array.from(list.map((n) => n[3])),
    right: Int32Array.from(list.map((n) => n[4])),
    weight: Float64Array.from(list.map((n) => n[5])),
  };
  nodesCache.set(bars, nodes);
  return nodes;
}

/** One sweep of over-relaxation, in place; the largest change. */
export function sweep(bars: number, phi: Float64Array): number {
  const { p, down, up, left, right, weight } = nodesOf(bars);
  let largest = 0.0;
  for (let k = 0; k < p.length; k++) {
    const at = p[k];
    const change = OMEGA * ((phi[down[k]] + phi[up[k]] + phi[left[k]] + phi[right[k]]) * weight[k] - phi[at]);
    phi[at] += change;
    if (change > largest) largest = change;
    else if (-change > largest) largest = -change;
  }
  return largest;
}

/** The engine's `Relaxed`. */
export interface Relaxed {
  bars: number;
  phi: Float64Array;
  radial: Float64Array;
  turning: Float64Array;
  last_change: number;
  settled_after: number;
}

export function pointFields(phi: Float64Array): { radial: Float64Array; turning: Float64Array } {
  const w = COLUMNS;
  const radial = new Float64Array(ROWS * w);
  const turning = new Float64Array(ROWS * w);
  for (let i = 0; i < ROWS; i++) {
    for (let j = 0; j < w; j++) {
      const p = i * w + j;
      let alongU: number;
      if (i === 0) alongU = (phi[p + w] - phi[p] / LAMBDA) / (2 * STEP);
      else if (i === ROWS - 1) alongU = (phi[p] - phi[p - w]) / STEP;
      else alongU = (phi[p + w] - phi[p - w]) / (2 * STEP);
      let alongTheta: number;
      if (j === 0) alongTheta = 0.0;
      else if (j === QUARTER) alongTheta = -phi[p - 1] / STEP;
      else alongTheta = (phi[p + 1] - phi[p - 1]) / (2 * STEP);
      radial[p] = -alongU / RADII[i];
      turning[p] = -alongTheta / RADII[i];
    }
  }
  return { radial, turning };
}

const relaxedCache = new Map<number, Relaxed>();

/** The cage's potential after `SWEEPS` sweeps, and its field; kept per count of bars. */
export function relax(bars: number): Relaxed {
  const cached = relaxedCache.get(bars);
  if (cached) return cached;
  const phi = start(bars);
  let change = 0.0;
  let settledAfter = 0;
  for (let k = 1; k <= SWEEPS; k++) {
    change = sweep(bars, phi);
    if (!settledAfter && change < SETTLED) settledAfter = k;
  }
  const { radial, turning } = pointFields(phi);
  const relaxed: Relaxed = {
    bars,
    phi: phi.slice(0, ROWS * COLUMNS),
    radial,
    turning,
    last_change: change,
    settled_after: settledAfter,
  };
  relaxedCache.set(bars, relaxed);
  return relaxed;
}

/** The field at `(x, y)` in cage radii, as shares of the outside field: `[E_x, E_y]`. */
export function field(relaxed: Relaxed, x: number, y: number): [number, number] {
  const r = Math.hypot(x, y);
  const theta = Math.atan2(Math.abs(y), Math.abs(x));
  let rows = r > 0 ? Math.log(r) / STEP + RING : 0.0;
  rows = Math.min(Math.max(rows, 0.0), ROWS - 1.0);
  const across = Math.min(theta / STEP, QUARTER);
  const i = Math.min(Math.trunc(rows), ROWS - 2);
  const j = Math.min(Math.trunc(across), QUARTER - 1);
  const s = rows - i;
  const t = across - j;
  const w = COLUMNS;
  const read = (values: Float64Array) =>
    (1 - s) * ((1 - t) * values[i * w + j] + t * values[i * w + j + 1]) +
    s * ((1 - t) * values[(i + 1) * w + j] + t * values[(i + 1) * w + j + 1]);
  const radial = read(relaxed.radial);
  const turning = read(relaxed.turning);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const ex = radial * cosT - turning * sinT;
  const ey = radial * sinT + turning * cosT;
  const flip = (x >= 0 ? 1.0 : -1.0) * (y >= 0 ? 1.0 : -1.0);
  return [ex, ey * flip];
}

export function centreShare(relaxed: Relaxed): number {
  return relaxed.radial[0];
}

export function surfaceShare(relaxed: Relaxed): number {
  const phi = relaxed.phi;
  const w = COLUMNS;
  const slope = (-3 * phi[RING * w] + 4 * phi[(RING + 1) * w] - phi[(RING + 2) * w]) / (2 * STEP);
  return -slope / RADII[RING];
}

export function barRadiusShare(): number {
  return POINT_RADIUS * STEP;
}

/** Chapman, Hewett and Trefethen's middle field for `bars` thin bars (SIAM Review 2015, Eq. 5.14). */
export function homogenizedShare(bars: number): number {
  const rn = barRadiusShare() * bars;
  return 1 / (1 + bars / (2 * Math.log(1 / rn)));
}

/** The engine's `CageFigures`. */
export interface CageFigures {
  centre_share: number;
  centre_v_m: number;
  spacing_m: number | null;
  bar_radius_m: number;
  homogenized_share: number | null;
  surface_share: number | null;
  last_change_v: number;
  settled_after: number;
}

export function figures(cage: Cage): CageFigures {
  const relaxed = relax(cage.bars);
  const shell = cage.bars === SHELL;
  const share = centreShare(relaxed);
  return {
    centre_share: share,
    centre_v_m: share * cage.field_v_m,
    spacing_m: shell ? null : (2 * Math.PI * cage.radius_m) / cage.bars,
    bar_radius_m: barRadiusShare() * cage.radius_m,
    homogenized_share: shell ? null : homogenizedShare(cage.bars),
    surface_share: shell ? surfaceShare(relaxed) : null,
    last_change_v: relaxed.last_change * cage.field_v_m * cage.radius_m,
    settled_after: relaxed.settled_after,
  };
}
