/**
 * The finger in the field, as `domain/experiments/touchscreen.py` reckons it: a grid of
 * crossing wires under glass, what a finger takes from each crossing, and the place read back.
 *
 * The page asks this port, never a route. It is held to the engine by `simulate.test.ts` over
 * `engine-cases.json`; the physics and its sources are explained there, not here.
 */

import { uniforms } from "./wander";

export const EPS0_PF_MM = 8.8541878128e-3;
export const GLASS_ER = 4.0;
export const GLOVE_ER = 2.0;
export const FINGER_MM = 8.0;
export const DROP_MM = 4.0;
export const CROSSING_PF = 1.0;
export const BODY_PF = 100.0;
export const PHONE_PF = 100.0;
export const NEXT_MM = 5.0;
export const NEXT_SHARE = 0.1;
export const SPREAD_MM = NEXT_MM / Math.sqrt(-2 * Math.log(NEXT_SHARE));
export const WIDTH_MM = 60.0;
export const HEIGHT_MM = 45.0;
export const LINE_MS = 0.4;
export const CROSSING_MS = 1.0;
export const OWN_MM = 4.0;

export type Read = "crossings" | "lines";
export type Place = readonly [number, number];

/** The page's start: one finger, a second and a drop waiting beside. */
export const START_FINGERS: readonly [Place, Place] = [
  [21, 24],
  [43, 13],
];
export const START_DROP: Place = [41, 32];

/** The glass, the glove, the wires and how they are read. */
export interface Setup {
  cover_mm: number;
  glove_mm: number;
  pitch_mm: number;
  noise_ff: number;
  threshold_pct: number;
  seed: number;
  read: Read;
}

/** A place found, its strength against a bare finger's reading, and the noise's shift. */
export interface Touch {
  x_mm: number;
  y_mm: number;
  share: number;
  jitter_mm: number;
}

/** What the page shows; readings in fF, positive where field is taken away. */
export interface TouchFigures {
  columns_mm: number[];
  rows_mm: number[];
  crossings_ff: number[][];
  column_ff: number[];
  row_ff: number[];
  touches: Touch[];
  misses_mm: (number | null)[];
  extra: number;
  contact_pf: number;
  share: number;
  readings: number;
  scan_ms: number;
}

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);

function checkSetup(at: Setup): void {
  const within = (v: number, low: number, high: number) => v >= low && v <= high;
  if (!within(at.cover_mm, 0.3, 3)) throw new Error("the glass is 0.3 to 3 mm thick");
  if (!within(at.glove_mm, 0, 3)) throw new Error("a glove is at most 3 mm thick");
  if (!within(at.pitch_mm, 4, 10)) throw new Error("the wires lie 4 to 10 mm apart");
  if (!within(at.noise_ff, 0, 50)) throw new Error("the noise is at most 50 fF");
  if (!within(at.threshold_pct, 10, 90)) throw new Error("the threshold is 10 to 90 % of a bare finger");
  if (!Number.isInteger(at.seed) || !within(at.seed, 0, 2 ** 32 - 1))
    throw new Error("a seed is a whole number of 32 bits");
}

const series = (...parts: number[]) => 1 / sum(parts.map((c) => 1 / c));
const EARTH_PF = series(BODY_PF, PHONE_PF);

function contactPf(acrossMm: number, coverMm: number, gloveMm: number): number {
  const area = (Math.PI * acrossMm * acrossMm) / 4;
  return (EPS0_PF_MM * area) / (coverMm / GLASS_ER + gloveMm / GLOVE_ER);
}

/** The wires' places along a side: as many as fit, centred. */
function wires(pitch: number, length: number): number[] {
  const count = Math.floor(length / pitch + 1e-9);
  const start = (length - count * pitch) / 2;
  return Array.from({ length: count }, (_, k) => start + (k + 0.5) * pitch);
}

/** Where a finger may lie: left, right, top, bottom. */
export function reach(pitch: number): [number, number, number, number] {
  const xs = wires(pitch, WIDTH_MM);
  const ys = wires(pitch, HEIGHT_MM);
  const half = pitch / 2;
  return [xs[1] - half, xs[xs.length - 2] + half, ys[1] - half, ys[ys.length - 2] + half];
}

function spread(pitch: number, off: number): number {
  const s = SPREAD_MM;
  return (pitch / (s * Math.sqrt(2 * Math.PI))) * Math.exp((-off * off) / (2 * s * s));
}

/** What one conductor takes from a crossing, fF; a rise is negative. */
function stolenFf(contact: number, overX: number, overY: number, earthed: boolean): number {
  const here = contact * overX * overY;
  if (here <= 0) return 0;
  const earth = earthed ? EARTH_PF : 0;
  const taken = earthed ? series(here, earth) : 0;
  const bridge = (((contact * overX) / 2) * ((contact * overY) / 2)) / (contact + earth);
  const left = (4 * CROSSING_PF * CROSSING_PF) / (4 * CROSSING_PF + taken) + bridge;
  return 1000 * (CROSSING_PF - left);
}

/** What a wire's capacitance to earth gains, fF. */
function lineFf(contact: number, over: number, earthed: boolean): number {
  const part = (contact * over) / 2;
  const earth = earthed ? EARTH_PF : 0;
  return (1000 * part * (contact - part + earth)) / (contact + earth);
}

/** Normal draws (Box and Muller) from Mulberry32. */
function noises(seed: number, count: number): number[] {
  const u = uniforms(seed, 2 * count);
  return Array.from(
    { length: count },
    (_, k) => Math.sqrt(-2 * Math.log(1 - u[2 * k])) * Math.cos(2 * Math.PI * u[2 * k + 1]),
  );
}

/** What a finger on a crossing gives in the nine crossings (or three wires) round it. */
function fingerFf(contact: number, pitch: number, read: Read): number {
  const near = [-1, 0, 1].map((k) => spread(pitch, k * pitch));
  if (read === "lines") return sum(near.map((s) => lineFf(contact, s, true)));
  return sum(near.flatMap((b) => near.map((a) => stolenFf(contact, a, b, true))));
}

/** A gloved finger's reading over a bare one's, both on a crossing, without noise. */
export function gloveShare(cover: number, glove: number, pitch: number, read: Read): number {
  return (
    fingerFf(contactPf(FINGER_MM, cover, glove), pitch, read) / fingerFf(contactPf(FINGER_MM, cover, 0), pitch, read)
  );
}

type Peak = [place: number, total: number, jitter: number];

/** Along one row of wires: each inner peak whose three readings pass `least`. */
function peaks(values: readonly number[], places: readonly number[], least: number, noise: number): Peak[] {
  const out: Peak[] = [];
  for (let k = 1; k < values.length - 1; k += 1) {
    const three = values.slice(k - 1, k + 2);
    const total = sum(three);
    if (three[1] <= three[0] || three[1] < three[2] || total < least) continue;
    const at = places.slice(k - 1, k + 2);
    const x = sum(three.map((v, i) => v * at[i])) / total;
    out.push([x, total, (noise * Math.sqrt(sum(at.map((p) => (p - x) ** 2)))) / total]);
  }
  return out;
}

const EARLIER = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
] as const;

/** More than every earlier neighbour, no less than every later one: a tie counts once. */
const isPeak = (grid: number[][], r: number, c: number) =>
  EARLIER.every(([dr, dc]) => grid[r][c] > grid[r + dr][c + dc] && grid[r][c] >= grid[r - dr][c - dc]);

function touchesIn(grid: number[][], xs: number[], ys: number[], bare: number, at: Setup): Touch[] {
  const out: Touch[] = [];
  for (let r = 1; r < ys.length - 1; r += 1) {
    for (let c = 1; c < xs.length - 1; c += 1) {
      if (!isPeak(grid, r, c)) continue;
      const nine = [r - 1, r, r + 1].flatMap((j) => [c - 1, c, c + 1].map((i) => [grid[j][i], xs[i], ys[j]]));
      const total = sum(nine.map(([v]) => v));
      if (total < (bare * at.threshold_pct) / 100) continue;
      const x = sum(nine.map(([v, p]) => v * p)) / total;
      const y = sum(nine.map(([v, , q]) => v * q)) / total;
      const wide = sum(nine.map(([, p, q]) => (p - x) ** 2 + (q - y) ** 2)) / 2;
      out.push({ x_mm: x, y_mm: y, share: total / bare, jitter_mm: (at.noise_ff * Math.sqrt(wide)) / total });
    }
  }
  return out;
}

/** Every column found with every row found: with two of each, two are ghosts. */
const crossingsOf = (columns: Peak[], rows: Peak[], bare: number): Touch[] =>
  rows.flatMap(([y, sy, jy]) =>
    columns.map(([x, sx, jx]) => ({
      x_mm: x,
      y_mm: y,
      share: (sx + sy) / (2 * bare),
      jitter_mm: Math.sqrt((jx * jx + jy * jy) / 2),
    })),
  );

/** For each finger how far its own place found is, `null` where there is none; and the places left over. */
function matched(found: Touch[], fingers: readonly Place[]): [(number | null)[], number] {
  const free = [...found];
  const misses = fingers.map(([x, y]) => {
    const away = free.map((t) => Math.hypot(t.x_mm - x, t.y_mm - y));
    const near = away.indexOf(Math.min(...away));
    if (near < 0 || away[near] > OWN_MM) return null;
    free.splice(near, 1);
    return away[near];
  });
  return [misses, free.length];
}

interface Thing {
  contact: number;
  sx: number[];
  sy: number[];
  earthed: boolean;
}

/** One picture of the glass: every reading with its noise, and the places found in it. */
export function figures(at: Setup, fingers: readonly Place[], drop: Place | null): TouchFigures {
  checkSetup(at);
  const { pitch_mm: p, noise_ff: noise, read } = at;
  const [x0, x1, y0, y1] = reach(p);
  for (const [x, y] of drop ? [...fingers, drop] : fingers)
    if (!(x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9))
      throw new Error("a finger or a drop lies at least a mesh off the edge");
  const xs = wires(p, WIDTH_MM);
  const ys = wires(p, HEIGHT_MM);
  const thing = (contact: number, [x, y]: Place, earthed: boolean): Thing => ({
    contact,
    sx: xs.map((w) => spread(p, w - x)),
    sy: ys.map((w) => spread(p, w - y)),
    earthed,
  });
  const contact = contactPf(FINGER_MM, at.cover_mm, at.glove_mm);
  const things = fingers.map((place) => thing(contact, place, true));
  if (drop) things.push(thing(contactPf(DROP_MM, at.cover_mm, 0), drop, false));
  const first = xs.length * ys.length;
  const n = noises(at.seed, first + xs.length + ys.length);
  const grid = ys.map((_, j) =>
    xs.map(
      (_x, i) =>
        sum(things.map((q) => stolenFf(q.contact, q.sx[i], q.sy[j], q.earthed))) + noise * n[j * xs.length + i],
    ),
  );
  const line = (shares: (q: Thing) => number[], from: number) => (_: number, k: number) =>
    sum(things.map((q) => lineFf(q.contact, shares(q)[k], q.earthed))) + noise * n[from + k];
  const columns = xs.map(line((q) => q.sx, first));
  const rows = ys.map(line((q) => q.sy, first + xs.length));
  const bare = fingerFf(contactPf(FINGER_MM, at.cover_mm, 0), p, read);
  const least = (bare * at.threshold_pct) / 100;
  const found =
    read === "lines"
      ? crossingsOf(peaks(columns, xs, least, noise), peaks(rows, ys, least, noise), bare)
      : touchesIn(grid, xs, ys, bare, at);
  const [misses, extra] = matched(found, fingers);
  const readings = read === "lines" ? xs.length + ys.length : first;
  return {
    columns_mm: xs,
    rows_mm: ys,
    crossings_ff: grid,
    column_ff: columns,
    row_ff: rows,
    touches: found,
    misses_mm: misses,
    extra,
    contact_pf: contact,
    share: gloveShare(at.cover_mm, at.glove_mm, p, read),
    readings,
    scan_ms: readings * (read === "lines" ? LINE_MS : CROSSING_MS),
  };
}
