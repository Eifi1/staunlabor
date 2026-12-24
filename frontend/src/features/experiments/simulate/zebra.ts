/**
 * How the zebra gets its stripes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/turing_patterns.py` — Schnakenberg's
 * reaction in a skin of 1,610 cells (a body and a tapering tail), each cell
 * trading its two substances with its four neighbours, stepped by Euler's
 * rule from the seed's noise; Turing's growth of a wave, the band, the
 * chemical wave-length and the widest strip that only rings grow on; what the
 * skin shows; Turing's ring of cells beside it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the pattern grows step by step while the reader watches, some
 * thousand steps of 1,610 cells for the cheetah's spots and nearly four for
 * the zebra's stripes, and every slider starts it again. The steps use only
 * sums and products, so the browser's numbers are the engine's to the last
 * bit. Not ported: the page's start and its seed, which come with the
 * defaults, and the growth of one wave, which only the checks measure. A
 * change to the model is made in Python first.
 */

export const SUPPLY_A = 0.05;
export const ZEBRA_B = 1.55;
export const CHEETAH_B = 1.0;
export const START_DU = 0.25;
export const START_DV = 5.0;
export const TURING_CELLS = 20;
export const NOISE = 0.01;
export const STEP_SHARE = 0.2;
export const STEP_MOST = 0.05;
export const GOLDEN_STEPS = 100;
export const LEAST_D = 0.05;
export const MOST_DU = 1.0;
export const MOST_DV = 10.0;
export const LEAST_B = 0.9;
export const MOST_B = 2.0;
export const LEAST_RING = 8;
export const MOST_RING = 120;
export const MOST_SEED = 2 ** 32 - 1;
export const MOST_CELL_STEPS = 2_000_000;
export const SKIN_W = 96;
export const SKIN_H = 34;
export const BODY = [1.0, 47.0, 1.0, 33.0, 9.0] as const;
export const TAIL_FROM = 44.0;
export const TAIL_TO = 95.0;
export const TAIL_MID = 17.0;
export const TAIL_BASE = 5.0;
export const TAIL_TIP = 1.0;
export const FLAT = 0.05;
export const SPOT_SHARE = 0.75;
export const STRIPE_SHARE = 0.25;
export const KINDS = ["flat", "spots", "stripes", "mixed", "holes"] as const;
export type Kind = (typeof KINDS)[number];

const STEP = 0x6d2b79f5;
const RING_SALT = 0x9e3779b9;

/** The engine's `Coat`: the two rates cell to cell, the inhibitor's supply,
 *  the noise's seed and the cells of Turing's ring. */
export interface Coat {
  d_u: number;
  d_v: number;
  supply_b: number;
  seed: number;
  ring_cells: number;
}

/** The engine's bounds on a coat, with its words. */
export function checkCoat(coat: Coat): void {
  const rates: [string, number, number][] = [
    ["d_u", coat.d_u, MOST_DU],
    ["d_v", coat.d_v, MOST_DV],
  ];
  for (const [name, value, most] of rates) {
    if (!(Number.isFinite(value) && LEAST_D <= value && value <= most)) {
      throw new Error(`${name} is ${LEAST_D} to ${most} a time unit`);
    }
  }
  if (!(Number.isFinite(coat.supply_b) && LEAST_B <= coat.supply_b && coat.supply_b <= MOST_B)) {
    throw new Error(`the supply B is ${LEAST_B} to ${MOST_B}`);
  }
  if (!(Number.isInteger(coat.seed) && 0 <= coat.seed && coat.seed <= MOST_SEED)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  if (!(Number.isInteger(coat.ring_cells) && LEAST_RING <= coat.ring_cells && coat.ring_cells <= MOST_RING)) {
    throw new Error(`the ring has ${LEAST_RING} to ${MOST_RING} cells`);
  }
}

// ── the reaction and its waves ───────────────────────────────────────────────

/** `u* = A + B` and `v* = B/(A + B)²`. */
export function steady(supplyB: number): [number, number] {
  const u = SUPPLY_A + supplyB;
  return [u, supplyB / (u * u)];
}

/** `f_u, f_v, g_u, g_v` at the even state. */
export function jacobian(supplyB: number): [number, number, number, number] {
  const [u, v] = steady(supplyB);
  return [-1 + 2 * u * v, u * u, -2 * u * v, -u * u];
}

/** The rate a wave with `q` grows at: the larger root of Turing's (6.8). */
export function growth(coat: Coat, q: number): number {
  const [fu, fv, gu, gv] = jacobian(coat.supply_b);
  const a = fu - coat.d_u * q;
  const d = gv - coat.d_v * q;
  const trace = a + d;
  const disc = trace * trace - 4 * (a * d - fv * gu);
  return disc >= 0 ? (trace + Math.sqrt(disc)) / 2 : trace / 2;
}

/** The `q` between which waves grow; null where none does. */
export function band(coat: Coat): [number, number] | null {
  const [fu, fv, gu, gv] = jacobian(coat.supply_b);
  const p = coat.d_v * fu + coat.d_u * gv;
  const disc = p * p - 4 * coat.d_u * coat.d_v * (fu * gv - fv * gu);
  if (p <= 0 || disc <= 0) return null;
  const root = Math.sqrt(disc);
  const both = 2 * coat.d_u * coat.d_v;
  return [(p - root) / both, (p + root) / both];
}

/** The least `D_v/D_u` at which a wave grows. */
export function criticalRatio(supplyB: number): number {
  const [fu, fv, gu, gv] = jacobian(supplyB);
  const root = (Math.sqrt(fu * gv - fv * gu) + Math.sqrt(-fv * gu)) / fu;
  return root * root;
}

/** The fastest wave's `q` and rate, by the golden section over the band. */
export function fastest(coat: Coat): [number, number] | null {
  const edges = band(coat);
  if (edges === null) return null;
  let [lo, hi] = edges;
  const shrink = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < GOLDEN_STEPS; k++) {
    const left = hi - shrink * (hi - lo);
    const right = lo + shrink * (hi - lo);
    if (growth(coat, left) < growth(coat, right)) lo = left;
    else hi = right;
  }
  const q = (lo + hi) / 2;
  return [q, growth(coat, q)];
}

/** The wave along a row of cells with `q = 4·sin²(π/λ)`, in cells. */
export function wavelength(q: number): number {
  if (!(Number.isFinite(q) && q > 0)) throw new Error("a wave's q is more than naught");
  return q >= 4 ? 2.0 : Math.PI / Math.asin(Math.sqrt(q) / 2);
}

/** The widest strip with closed edges on which no wave across it grows, cells. */
export function ringWidth(coat: Coat): number | null {
  const edges = band(coat);
  if (edges === null) return null;
  const top = edges[1];
  return top >= 4 ? 1.0 : Math.PI / (2 * Math.asin(Math.sqrt(top) / 2));
}

/** Euler's step: a fifth of `1/D` of the faster rate, at most 0.05. */
export function stepOf(coat: Coat): number {
  return Math.min(STEP_MOST, STEP_SHARE / Math.max(coat.d_u, coat.d_v));
}

/** The engine's `CoatFigures`. */
export interface CoatFigures {
  u_even: number;
  v_even: number;
  ratio: number;
  critical: number;
  wavelength: number | null;
  rate: number | null;
  shortest: number | null;
  longest: number | null;
  ring_width: number | null;
  step: number;
}

export function figures(coat: Coat): CoatFigures {
  checkCoat(coat);
  const [u, v] = steady(coat.supply_b);
  const edges = band(coat);
  const top = fastest(coat);
  return {
    u_even: u,
    v_even: v,
    ratio: coat.d_v / coat.d_u,
    critical: criticalRatio(coat.supply_b),
    wavelength: top === null ? null : wavelength(top[0]),
    rate: top === null ? null : top[1],
    shortest: edges === null ? null : wavelength(edges[1]),
    longest: edges === null || edges[0] <= 0 ? null : wavelength(edges[0]),
    ring_width: ringWidth(coat),
    step: stepOf(coat),
  };
}

// ── the noise and the step ───────────────────────────────────────────────────

/** Mulberry32's draw `index` (from 0) from `seed`, in `[0, 1)`. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A field of cells: the two substances, and the buffers a step writes into. */
export interface Field {
  u: Float64Array;
  v: Float64Array;
  nu: Float64Array;
  nv: Float64Array;
}

function stirred(coat: Coat, seed: number, count: number): Field {
  const [u0, v0] = steady(coat.supply_b);
  const u = new Float64Array(count);
  const v = new Float64Array(count);
  for (let k = 0; k < count; k++) {
    u[k] = u0 * (1 + NOISE * (2 * draw(seed, 2 * k) - 1));
    v[k] = v0 * (1 + NOISE * (2 * draw(seed, 2 * k + 1) - 1));
  }
  return { u, v, nu: new Float64Array(count), nv: new Float64Array(count) };
}

/** One step of Euler's rule over every cell; `nb` holds four neighbours a
 *  cell, the cell itself where one is missing. The new values are written
 *  into the spare buffers, which then change places with the old. */
function step(nb: Int32Array, f: Field, coat: Coat, dt: number): void {
  const { u, v, nu, nv } = f;
  const du = coat.d_u;
  const dv = coat.d_v;
  const b = coat.supply_b;
  for (let i = 0; i < u.length; i++) {
    const e = nb[4 * i];
    const w = nb[4 * i + 1];
    const n = nb[4 * i + 2];
    const s = nb[4 * i + 3];
    const ui = u[i];
    const vi = v[i];
    const r = ui * ui * vi;
    nu[i] = ui + dt * (SUPPLY_A - ui + r + du * (u[e] + u[w] + u[n] + u[s] - 4.0 * ui));
    nv[i] = vi + dt * (b - r + dv * (v[e] + v[w] + v[n] + v[s] - 4.0 * vi));
  }
  f.u = nu;
  f.v = nv;
  f.nu = u;
  f.nv = v;
}

function checkSteps(count: number, steps: number): void {
  if (!(Number.isInteger(steps) && steps >= 0 && steps * count <= MOST_CELL_STEPS)) {
    throw new Error("a call steps 0 to 2,000,000 cell updates");
  }
}

// ── the skin ─────────────────────────────────────────────────────────────────

/** The engine's `Skin`: every cell's column and row, whether it is the body's,
 *  its four neighbours, and the tail's columns from the body to the tip. */
export interface Skin {
  xs: number[];
  ys: number[];
  body: boolean[];
  neighbours: number[][];
  columns: number[][];
  /** The neighbours four a cell in one array, for the steps. */
  flat: Int32Array;
}

function inBody(x: number, y: number): boolean {
  const [left, right, top, bottom, corner] = BODY;
  if (!(left <= x && x <= right && top <= y && y <= bottom)) return false;
  const cx = Math.min(Math.max(x, left + corner), right - corner);
  const cy = Math.min(Math.max(y, top + corner), bottom - corner);
  return (x - cx) ** 2 + (y - cy) ** 2 <= corner * corner;
}

function inTail(x: number, y: number): boolean {
  if (!(TAIL_FROM <= x && x <= TAIL_TO)) return false;
  const rest = 1 - (x - TAIL_FROM) / (TAIL_TO - TAIL_FROM);
  return Math.abs(y - TAIL_MID) <= TAIL_TIP + (TAIL_BASE - TAIL_TIP) * rest * rest;
}

let builtSkin: Skin | null = null;

/** The skin's cells, by their centres: the body and its tail. */
export function skin(): Skin {
  if (builtSkin) return builtSkin;
  const index = new Map<number, number>();
  const xs: number[] = [];
  const ys: number[] = [];
  const body: boolean[] = [];
  for (let y = 0; y < SKIN_H; y++) {
    for (let x = 0; x < SKIN_W; x++) {
      const inside = inBody(x + 0.5, y + 0.5);
      if (inside || inTail(x + 0.5, y + 0.5)) {
        index.set(y * SKIN_W + x, xs.length);
        xs.push(x);
        ys.push(y);
        body.push(inside);
      }
    }
  }
  const at = (x: number, y: number, k: number) =>
    x < 0 || x >= SKIN_W || y < 0 || y >= SKIN_H ? k : (index.get(y * SKIN_W + x) ?? k);
  const neighbours = xs.map((x, k) => [
    at(x + 1, ys[k], k),
    at(x - 1, ys[k], k),
    at(x, ys[k] + 1, k),
    at(x, ys[k] - 1, k),
  ]);
  const first = 1 + Math.max(...xs.filter((_, k) => body[k]));
  const columns: number[][] = [];
  for (let x = first; x <= Math.max(...xs); x++) columns.push(xs.flatMap((cx, k) => (cx === x ? [k] : [])));
  builtSkin = { xs, ys, body, neighbours, columns, flat: Int32Array.from(neighbours.flat()) };
  return builtSkin;
}

/** The skin at the start: even, stirred by the seed's noise. */
export function start(coat: Coat): Field {
  checkCoat(coat);
  return stirred(coat, coat.seed, skin().xs.length);
}

/** `steps` steps of `stepOf` over the skin, in place. */
export function advance(coat: Coat, f: Field, steps: number): Field {
  const sk = skin();
  checkSteps(sk.xs.length, steps);
  const dt = stepOf(coat);
  for (let k = 0; k < steps; k++) step(sk.flat, f, coat, dt);
  return f;
}

/** The engine's `PatternFigures`. */
export interface PatternFigures {
  kind: Kind;
  amplitude: number;
  spots: number;
  dark_share: number;
  light_share: number;
  rings: number;
  ringed_width: number;
}

/** The sizes of the body's dark (or light) patches, neighbours by sides. */
function patches(sk: Skin, u: ArrayLike<number>, level: number, dark: boolean): number[] {
  const seen = new Uint8Array(u.length);
  const sizes: number[] = [];
  for (let i = 0; i < u.length; i++) {
    if (seen[i] || !sk.body[i] || u[i] > level !== dark) continue;
    seen[i] = 1;
    const stack = [i];
    let size = 0;
    while (stack.length > 0) {
      const j = stack.pop() as number;
      size += 1;
      for (const k of sk.neighbours[j]) {
        if (!seen[k] && sk.body[k] && u[k] > level === dark) {
          seen[k] = 1;
          stack.push(k);
        }
      }
    }
    sizes.push(size);
  }
  return sizes;
}

function smallShare(sizes: number[], area: number): number {
  const total = sizes.reduce((sum, s) => sum + s, 0);
  return total ? sizes.reduce((sum, s) => sum + (s <= area ? s : 0), 0) / total : 0.0;
}

/** Runs of dark columns from the tip back to the first mixed one. */
function ringsOf(sk: Skin, u: ArrayLike<number>, level: number): [number, number] {
  let rings = 0;
  let widest = 0;
  let before = false;
  for (let c = sk.columns.length - 1; c >= 0; c--) {
    const dark = sk.columns[c].map((k) => u[k] > level);
    if (dark.some(Boolean) && !dark.every(Boolean)) break;
    widest = dark.length;
    if (dark[0] && !before) rings += 1;
    before = dark[0];
  }
  return [rings, widest];
}

/** What the skin shows: even, spots, stripes, a mix, or light spots. */
export function pattern(coat: Coat, u: ArrayLike<number>): PatternFigures {
  const sk = skin();
  const level = steady(coat.supply_b)[0];
  let amplitude = 0;
  for (let k = 0; k < u.length; k++) amplitude = Math.max(amplitude, Math.abs(u[k] - level));
  amplitude /= level;
  const top = fastest(coat);
  if (amplitude < FLAT || top === null) {
    return { kind: "flat", amplitude, spots: 0, dark_share: 0.0, light_share: 0.0, rings: 0, ringed_width: 0 };
  }
  const area = wavelength(top[0]) ** 2;
  const darkSizes = patches(sk, u, level, true);
  const dark = smallShare(darkSizes, area);
  const light = smallShare(patches(sk, u, level, false), area);
  let kind: Kind = "mixed";
  if (dark >= SPOT_SHARE) kind = "spots";
  else if (light >= SPOT_SHARE) kind = "holes";
  else if (dark <= STRIPE_SHARE && light <= STRIPE_SHARE) kind = "stripes";
  const [rings, widest] = ringsOf(sk, u, level);
  const spots = darkSizes.filter((s) => s <= area).length;
  return { kind, amplitude, spots, dark_share: dark, light_share: light, rings, ringed_width: widest };
}

// ── Turing's ring ────────────────────────────────────────────────────────────

const rings = new Map<number, Int32Array>();

function ringNeighbours(cells: number): Int32Array {
  let nb = rings.get(cells);
  if (!nb) {
    nb = new Int32Array(4 * cells);
    for (let r = 0; r < cells; r++) nb.set([(r + 1) % cells, (r - 1 + cells) % cells, r, r], 4 * r);
    rings.set(cells, nb);
  }
  return nb;
}

/** The ring at the start, its noise apart from the skin's. */
export function ringStart(coat: Coat): Field {
  checkCoat(coat);
  return stirred(coat, (coat.seed + RING_SALT) >>> 0, coat.ring_cells);
}

/** `steps` steps of `stepOf` round the ring, in place. */
export function ringAdvance(coat: Coat, f: Field, steps: number): Field {
  checkSteps(coat.ring_cells, steps);
  const dt = stepOf(coat);
  const nb = ringNeighbours(coat.ring_cells);
  for (let k = 0; k < steps; k++) step(nb, f, coat, dt);
  return f;
}

/** The ring's peaks: its arcs above `u*`; none while it is even or all on one side. */
export function peaks(coat: Coat, u: ArrayLike<number>): number {
  const level = steady(coat.supply_b)[0];
  const above = Array.from(u, (x) => x > level);
  const even = Array.from(u).every((x) => Math.abs(x - level) < FLAT * level);
  if (even || above.every(Boolean) || !above.some(Boolean)) return 0;
  return above.filter((on, r) => on && !above[(r - 1 + above.length) % above.length]).length;
}
