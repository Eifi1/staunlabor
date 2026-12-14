/**
 * The compass needles, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/compass_needles.py` — the disc's
 * pivots on the square or the triangular lattice, every pair's geometry, the
 * stir from a seed, the arrangements set by hand, the fields of the Earth, the
 * hand magnet and every needle, the leapfrog step, the energies per needle,
 * the endless lattices' sums, a lone needle's swing and the spacing at which
 * the north takes over — held to it by `simulate.test.ts`.
 *
 * Why here: 197 or 241 needles, every one feeling every other, answer the
 * hand magnet sixty times a second. The step uses no sine or cosine, only
 * sums, products, quotients and square roots, which IEEE rounds alike here and
 * in CPython; done in the engine's order, the swarm lands on the engine's bits
 * however long it runs, which a chaotic swarm needs (the cases hold it to 0).
 * There is no route; a change to the physics is made in Python first.
 *
 * The page's loop works on typed arrays in place (`stepNeedles`, the engine's
 * `advance` without its new state each frame); the cases replay the engine's
 * runs through it. Not ported, as the page never needs them: the engine's
 * `run` (its frame, `FRAME_S`, and longest run, `MAX_DURATION_S`), and
 * `fields_t` as a function of its own (`fillFields` is it, into the page's
 * buffers).
 */
import { pyMod, roundHalfEven } from "./python";

export const MU0_OVER_4PI = 1e-7;
export const FIELD_NORTH_T = 21464e-9;
export const FIELD_EAST_T = 1391e-9;
export const NEEDLE_MOMENT_A_M2 = 0.01;
export const NEEDLE_LENGTH_M = 0.02;
export const NEEDLE_MASS_KG = 1e-4;
export const NEEDLE_INERTIA_KG_M2 = (NEEDLE_MASS_KG * NEEDLE_LENGTH_M * NEEDLE_LENGTH_M) / 12;
export const DECAY_S = 1.0;
export const DAMPING_N_M_S = (2 * NEEDLE_INERTIA_KG_M2) / DECAY_S;
export const MAGNET_MOMENT_A_M2 = 1.0;
export const MAGNET_HEIGHT_M = 0.03;
export const DISC_RADIUS = 8.0;
export const SPACING_M = 0.025;
export const MIN_SPACING_M = 0.025;
export const MAX_SPACING_M = 0.08;
export const STEP_S = 0.004;
export const MAX_FRAME_S = 1.0;
export const NORTH_COS = Math.sqrt(0.5);
export const LATTICE_SUM_RADIUS = 100.0;

const MASK_STEP = 0x6d2b79f5;

export type Lattice = "square" | "triangular";
export const LATTICES: readonly Lattice[] = ["square", "triangular"];
export type Arrangement = "north" | "rows" | "whirl";
export const ARRANGEMENTS: readonly Arrangement[] = ["north", "rows", "whirl"];
export type Endless = "rows" | "parallel";
export const GROUND: Record<Lattice, Endless> = { square: "rows", triangular: "parallel" };

/** The engine's `Disc`: the lattice and the spacing, m. */
export interface Disc {
  lattice: Lattice;
  spacing_m: number;
}

/** Where the hand holds the magnet, m from the disc's centre (x east, y north). */
export interface Magnet {
  x_m: number;
  y_m: number;
}

/** Each needle's direction (east, north) and spin, rad/s; since the stir, s. */
export interface Needles {
  east: number[];
  north: number[];
  spin: number[];
  t: number;
}

/** Every pair once, `i < j`: the unit vector from `i` to `j` and `k = μ₀m/(4πr³)`, T. */
export interface Pairs {
  count: number;
  i: Int32Array;
  j: Int32Array;
  ux: Float64Array;
  uy: Float64Array;
  k: Float64Array;
  x: Float64Array;
  y: Float64Array;
}

function checkLattice(lattice: string): void {
  if (!(LATTICES as readonly string[]).includes(lattice)) throw new Error("the lattice is square or triangular");
}

export function checkDisc(disc: Disc): void {
  checkLattice(disc.lattice);
  if (!(MIN_SPACING_M <= disc.spacing_m && disc.spacing_m <= MAX_SPACING_M))
    throw new Error("the needles stand 2.5 cm to 8 cm apart");
}

/** The pivots in spacings from the centre, row by row from the south. */
export function sites(lattice: Lattice, radius = DISC_RADIUS): [number, number][] {
  checkLattice(lattice);
  if (!(0 <= radius && radius <= LATTICE_SUM_RADIUS))
    throw new Error("a disc is at most 100 spacings across its radius");
  const half = Math.sqrt(3) / 2;
  const n = Math.trunc(radius) + 2;
  const out: [number, number][] = [];
  for (let row = -2 * n; row <= 2 * n; row++) {
    for (let col = -2 * n; col <= 2 * n; col++) {
      const x = lattice === "square" ? col : col + row / 2;
      const y = lattice === "square" ? row : row * half;
      if (x * x + y * y <= radius * radius + 1e-9) out.push([x, y]);
    }
  }
  return out;
}

/** Needles at `points` (in spacings) `spacingM` apart: every pair. */
export function place(points: readonly (readonly [number, number])[], spacingM: number): Pairs {
  const count = points.length;
  if (count === 0) throw new Error("a disc has one needle at least");
  const x = Float64Array.from(points, (p) => p[0] * spacingM);
  const y = Float64Array.from(points, (p) => p[1] * spacingM);
  const size = (count * (count - 1)) / 2;
  const p: Pairs = {
    count,
    i: new Int32Array(size),
    j: new Int32Array(size),
    ux: new Float64Array(size),
    uy: new Float64Array(size),
    k: new Float64Array(size),
    x,
    y,
  };
  const scale = MU0_OVER_4PI * NEEDLE_MOMENT_A_M2;
  let n = 0;
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      if (r === 0) throw new Error("two needles cannot share a pivot");
      p.i[n] = a;
      p.j[n] = b;
      p.ux[n] = dx / r;
      p.uy[n] = dy / r;
      p.k[n] = scale / (r2 * r);
      n++;
    }
  }
  return p;
}

export const pairs = (disc: Disc): Pairs => place(sites(disc.lattice), disc.spacing_m);

/** `ε = μ₀m²/(4πa³)`, J. */
export const unitJ = (spacingM: number) =>
  (MU0_OVER_4PI * NEEDLE_MOMENT_A_M2 * NEEDLE_MOMENT_A_M2) / (spacingM * spacingM * spacingM);

/** `μ₀m/(4πa³)`, T: a needle's field at its neighbour beside it. */
export const neighbourFieldT = (spacingM: number) =>
  (MU0_OVER_4PI * NEEDLE_MOMENT_A_M2) / (spacingM * spacingM * spacingM);

/** The Earth's horizontal field, T. */
export const earthT = () => Math.sqrt(FIELD_EAST_T * FIELD_EAST_T + FIELD_NORTH_T * FIELD_NORTH_T);

/** Where a lone needle points: the horizontal field's direction (east, north). */
export function northUnit(): [number, number] {
  const b = earthT();
  return [FIELD_EAST_T / b, FIELD_NORTH_T / b];
}

/** Mulberry32 from `seed`, as the engine's `_uniforms`. */
function uniforms(seed: number): () => number {
  if (!(Number.isInteger(seed) && 0 <= seed && seed <= 0xffffffff))
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  let state = seed >>> 0;
  return () => {
    state = (state + MASK_STEP) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` needles turned every which way, at rest. */
export function stir(count: number, seed: number): Needles {
  if (!(Number.isInteger(count) && 1 <= count && count <= 10000)) throw new Error("a disc has one to 10 000 needles");
  const draw = uniforms(seed);
  const east: number[] = [];
  const north: number[] = [];
  while (east.length < count) {
    const u = 2 * draw() - 1;
    const v = 2 * draw() - 1;
    const q = u * u + v * v;
    if (0 < q && q <= 1) {
      const r = Math.sqrt(q);
      east.push(u / r);
      north.push(v / r);
    }
  }
  return { east, north, spin: new Array<number>(count).fill(0), t: 0 };
}

/** The needles set by hand: north, in rows alternately east and west, or in a whirl. */
export function arranged(
  lattice: Lattice,
  points: readonly (readonly [number, number])[],
  arrangement: Arrangement,
): Needles {
  checkLattice(lattice);
  if (!ARRANGEMENTS.includes(arrangement)) throw new Error("the needles are set north, in rows or in a whirl");
  const [ex, ny] = northUnit();
  const rowHeight = lattice === "square" ? 1.0 : Math.sqrt(3) / 2;
  const east: number[] = [];
  const north: number[] = [];
  for (const [x, y] of points) {
    if (arrangement === "north") {
      east.push(ex);
      north.push(ny);
    } else if (arrangement === "rows") {
      east.push(pyMod(roundHalfEven(y / rowHeight), 2) === 0 ? 1.0 : -1.0);
      north.push(0.0);
    } else {
      const r = Math.sqrt(x * x + y * y);
      east.push(r > 0 ? -y / r : 0.0);
      north.push(r > 0 ? x / r : 1.0);
    }
  }
  return { east, north, spin: new Array<number>(points.length).fill(0), t: 0 };
}

/** The hand magnet's field in the needles' plane at `(px, py)`, T. */
export function magnetFieldT(px: number, py: number, magnet: Magnet): [number, number] {
  const dx = px - magnet.x_m;
  const dy = py - magnet.y_m;
  const h = MAGNET_HEIGHT_M;
  const d2 = dx * dx + dy * dy + h * h;
  const f = (3 * MU0_OVER_4PI * MAGNET_MOMENT_A_M2 * h) / (d2 * d2 * Math.sqrt(d2));
  return [f * dx, f * dy];
}

type Vector = ArrayLike<number> & { [n: number]: number };

/** Each needle's field, T, into `bx` and `by`: the Earth's, the magnet's,
 *  every other needle's, in the engine's order. */
export function fillFields(
  p: Pairs,
  east: ArrayLike<number>,
  north: ArrayLike<number>,
  magnet: Magnet | null,
  bx: Vector,
  by: Vector,
): void {
  for (let n = 0; n < p.count; n++) {
    bx[n] = FIELD_EAST_T;
    by[n] = FIELD_NORTH_T;
  }
  if (magnet !== null) {
    for (let n = 0; n < p.count; n++) {
      const [fx, fy] = magnetFieldT(p.x[n], p.y[n], magnet);
      bx[n] += fx;
      by[n] += fy;
    }
  }
  const { i, j, ux, uy, k } = p;
  for (let s = 0; s < k.length; s++) {
    const a = i[s];
    const b = j[s];
    const ea = east[a];
    const na = north[a];
    const eb = east[b];
    const nb = north[b];
    const x = ux[s];
    const y = uy[s];
    const da = 3 * (ea * x + na * y);
    const db = 3 * (eb * x + nb * y);
    bx[a] += k[s] * (db * x - eb);
    by[a] += k[s] * (db * y - nb);
    bx[b] += k[s] * (da * x - ea);
    by[b] += k[s] * (da * y - na);
  }
}

/** Working arrays for `stepNeedles`, sized for a disc. */
export interface Buffers {
  bx: Float64Array;
  by: Float64Array;
}

export const buffers = (count: number): Buffers => ({ bx: new Float64Array(count), by: new Float64Array(count) });

/** The needles `dtS` later, in place: the frame cut into equal steps of at
 *  most `STEP_S`, each the leapfrog step of the engine's `advance`. */
export function stepNeedles(
  p: Pairs,
  east: Vector,
  north: Vector,
  spin: Vector,
  dtS: number,
  magnet: Magnet | null,
  work: Buffers,
): void {
  if (!(0 <= dtS && dtS <= MAX_FRAME_S)) throw new Error("a frame lasts 0 to 1 s");
  if (dtS === 0) return;
  const steps = Math.ceil(dtS / STEP_S);
  const h = dtS / steps;
  const push = h / NEEDLE_INERTIA_KG_M2;
  const half = (h * DAMPING_N_M_S) / (2 * NEEDLE_INERTIA_KG_M2);
  const kept = 1 - half;
  const brake = 1 + half;
  const m = NEEDLE_MOMENT_A_M2;
  const { bx, by } = work;
  for (let step = 0; step < steps; step++) {
    fillFields(p, east, north, magnet, bx, by);
    for (let n = 0; n < p.count; n++) {
      const e = east[n];
      const q = north[n];
      const w = (kept * spin[n] + push * (m * (e * by[n] - q * bx[n]))) / brake;
      const t = (w * h) / 2;
      const t2 = t * t;
      const d = 1 + t2;
      east[n] = ((1 - t2) * e - 2 * t * q) / d;
      north[n] = (2 * t * e + (1 - t2) * q) / d;
      spin[n] = w;
    }
  }
}

/** The needles' energy among themselves per needle, in ε. */
export function mutualEps(p: Pairs, east: ArrayLike<number>, north: ArrayLike<number>, spacingM: number): number {
  const { i, j, ux, uy, k } = p;
  let total = 0.0;
  for (let s = 0; s < k.length; s++) {
    const a = i[s];
    const b = j[s];
    const ea = east[a];
    const na = north[a];
    const eb = east[b];
    const nb = north[b];
    total += k[s] * (ea * eb + na * nb - 3 * (ea * ux[s] + na * uy[s]) * (eb * ux[s] + nb * uy[s]));
  }
  return (total * NEEDLE_MOMENT_A_M2) / (unitJ(spacingM) * p.count);
}

/** The needles' energy in the Earth's field per needle, in ε. */
export function earthEps(p: Pairs, east: ArrayLike<number>, north: ArrayLike<number>, spacingM: number): number {
  let total = 0.0;
  for (let n = 0; n < east.length; n++) total -= east[n] * FIELD_EAST_T + north[n] * FIELD_NORTH_T;
  return (total * NEEDLE_MOMENT_A_M2) / (unitJ(spacingM) * p.count);
}

/** The share of needles within 45° of where a lone one points. */
export function northShare(east: ArrayLike<number>, north: ArrayLike<number>): number {
  const [ex, ny] = northUnit();
  let count = 0;
  for (let n = 0; n < east.length; n++) if (east[n] * ex + north[n] * ny >= NORTH_COS) count++;
  return count / east.length;
}

/** The fastest needle's spin, rad/s. */
export function fastestSpin(spin: ArrayLike<number>): number {
  let most = 0;
  for (let n = 0; n < spin.length; n++) most = Math.max(most, Math.abs(spin[n]));
  return most;
}

// ── the endless lattices ──────────────────────────────────────────────────────

export const sitesPerArea = (lattice: Lattice) => (lattice === "square" ? 1.0 : 2 / Math.sqrt(3));

/** One needle's energy per needle on the endless lattice, in ε. */
export function latticeEnergyEps(lattice: Lattice, arrangement: Endless, radius = LATTICE_SUM_RADIUS): number {
  if (arrangement !== "rows" && arrangement !== "parallel")
    throw new Error("the endless lattice is summed in rows or parallel");
  if (!(radius >= 2)) throw new Error("the endless lattice is summed two spacings out at least");
  const rowHeight = lattice === "square" ? 1.0 : Math.sqrt(3) / 2;
  let total = 0.0;
  for (const [x, y] of sites(lattice, radius)) {
    const r2 = x * x + y * y;
    if (r2 === 0) continue;
    const r = Math.sqrt(r2);
    const ux = x / r;
    const along = arrangement === "parallel" || pyMod(roundHalfEven(y / rowHeight), 2) === 0 ? 1.0 : -1.0;
    total += (along * (1 - 3 * ux * ux)) / (r2 * r);
  }
  total /= 2;
  if (arrangement === "parallel") total -= (Math.PI * sitesPerArea(lattice)) / (2 * radius);
  return total;
}

export const groundEps = (lattice: Lattice) => latticeEnergyEps(lattice, GROUND[lattice]);

/** A lone needle's swing in the Earth's field, s. */
export function swingS(): number {
  const w0Squared = (NEEDLE_MOMENT_A_M2 * earthT()) / NEEDLE_INERTIA_KG_M2;
  const decay = DAMPING_N_M_S / (2 * NEEDLE_INERTIA_KG_M2);
  return (2 * Math.PI) / Math.sqrt(w0Squared - decay * decay);
}

// ── the disc's arrangements against the Earth ────────────────────────────────

export interface Arranged {
  mutual_eps: number;
  earth_j: number;
}

export function arrangementEnergy(lattice: Lattice, arrangement: Arrangement): Arranged {
  const points = sites(lattice);
  const p = place(points, SPACING_M);
  const needles = arranged(lattice, points, arrangement);
  const unit = unitJ(SPACING_M);
  return {
    mutual_eps: mutualEps(p, needles.east, needles.north, SPACING_M),
    earth_j: earthEps(p, needles.east, needles.north, SPACING_M) * unit,
  };
}

/** The spacing above which all north has less energy than `arrangement`, m. */
export function takeoverM(lattice: Lattice, arrangement: Arrangement): number | null {
  const north = arrangementEnergy(lattice, "north");
  const other = arrangementEnergy(lattice, arrangement);
  const gain = north.mutual_eps - other.mutual_eps;
  const cost = other.earth_j - north.earth_j;
  if (gain <= 0 || cost <= 0) return null;
  const unit = cost / gain;
  return ((MU0_OVER_4PI * NEEDLE_MOMENT_A_M2 * NEEDLE_MOMENT_A_M2) / unit) ** (1 / 3);
}

// ── what the page shows of a disc ────────────────────────────────────────────

export interface CompassFigures {
  needles: number;
  neighbour_ut: number;
  earth_ut: number;
  earth_share: number;
  unit_uj: number;
  swing_s: number;
  ground_eps: number;
  north_eps: number;
  rows_eps: number;
  whirl_eps: number;
  rows_takeover_cm: number | null;
  whirl_takeover_cm: number | null;
}

export function figures(disc: Disc): CompassFigures {
  checkDisc(disc);
  const neighbour = neighbourFieldT(disc.spacing_m);
  const rows = takeoverM(disc.lattice, "rows");
  const whirl = takeoverM(disc.lattice, "whirl");
  return {
    needles: sites(disc.lattice).length,
    neighbour_ut: neighbour * 1e6,
    earth_ut: earthT() * 1e6,
    earth_share: earthT() / neighbour,
    unit_uj: unitJ(disc.spacing_m) * 1e6,
    swing_s: swingS(),
    ground_eps: groundEps(disc.lattice),
    north_eps: arrangementEnergy(disc.lattice, "north").mutual_eps,
    rows_eps: arrangementEnergy(disc.lattice, "rows").mutual_eps,
    whirl_eps: arrangementEnergy(disc.lattice, "whirl").mutual_eps,
    rows_takeover_cm: rows === null ? null : rows * 100,
    whirl_takeover_cm: whirl === null ? null : whirl * 100,
  };
}
