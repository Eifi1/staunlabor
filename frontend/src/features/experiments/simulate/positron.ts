/**
 * Two flashes, one place, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/positron_tomography.py` — the hidden
 * sources and the pairs of flashes from a seed, their shadows, the picture from
 * smeared lines, from sharpened ones or from timed pieces of line, and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the picture grows sixty times a second under the reader's eyes, some
 * 450 000 additions each time. The generator is 32-bit integer steps
 * (`Math.imul`, `>>>`), so a seed gives the engine's pairs. Not ported: the
 * blur by the pairs' bend and the positron's own way, which the page only quotes.
 * A change to the model is made in Python first.
 */

export const ELECTRON_KG = 9.1093837139e-31;
export const LIGHT_M_S = 299792458.0;
export const CHARGE_C = 1.602176634e-19;
export const RING_MM = 800.0;
export const BODY_MM = 160.0;
export const SPOT_MM = 10.0;
export const INNER_MM = 32.0;
export const OUTER_MM = 64.0;
export const SPOT_OUT_MM = 120.0;
export const RING_OUT_MM = 60.0;
export const APART_MM = 70.0;
export const SIDE = 81;
export const BINS = 81;
export const BIN_MM = 4.0;
export const DIRECTIONS = 90;
export const MOST_PAIRS = 20000;
export const FEW_PAIRS = 10;
export const CLOCK_PS = [20.0, 600.0] as const;
export const FWHM = 2 * Math.sqrt(2 * Math.log(2));
export const MOST_SEED = 0xffffffff;

const STEP = 0x6d2b79f5;
const DRAWS = 6;
const PLACES = 0x9e3779b9;

export type Scene = "spot" | "three" | "ring";
export type Way = "lines" | "sharp" | "timed";

/** The engine's `Setup`: which sources, where, how many pairs, the way to a picture, the clock. */
export interface Setup {
  scene: Scene;
  seed: number;
  pairs: number;
  way: Way;
  clock_ps: number;
}

/** The engine's `Source`: its middle from the ring's, its inner and outer radius, mm. */
export interface Source {
  x: number;
  y: number;
  inner: number;
  outer: number;
}

/** The engine's `Pair`: where it arose, mm, its line's direction, and the clock's error in standard deviations. */
export interface Pair {
  x: number;
  y: number;
  angle: number;
  error: number;
}

/** The engine's `Figures`. */
export interface PositronFigures {
  late_ps: number | null;
  off_mm: number | null;
  piece_mm: number;
  peak_x: number | null;
  peak_y: number | null;
  miss_mm: number | null;
  hole_share: number | null;
  inside_share: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ scene, seed, pairs, way, clock_ps }: Setup): void {
  if (!["spot", "three", "ring"].includes(scene)) throw new Error("the sources are one spot, three or a ring");
  if (!["lines", "sharp", "timed"].includes(way)) {
    throw new Error("the picture is made of lines, of sharpened lines or of timed pieces");
  }
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED)) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
  if (!(Number.isInteger(pairs) && pairs >= 0 && pairs <= MOST_PAIRS)) {
    throw new Error(`naught to ${MOST_PAIRS} pairs`);
  }
  if (!(clock_ps >= CLOCK_PS[0] && clock_ps <= CLOCK_PS[1])) {
    throw new Error(`the clock is good to ${CLOCK_PS[0]} to ${CLOCK_PS[1]} ps`);
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** What one flash carries: an electron's rest energy, keV. */
export function flashKev(): number {
  return (ELECTRON_KG * LIGHT_M_S ** 2) / CHARGE_C / 1000;
}

/** The piece of a line that a clock good to `clockPs` leaves, mm. */
export function pieceMm(clockPs: number): number {
  return (LIGHT_M_S * 1000 * clockPs * 1e-12) / 2;
}

/** How much later the farther detector sees its flash, ps. */
function latePs(offMm: number): number {
  return ((2 * offMm) / (LIGHT_M_S * 1000)) * 1e12;
}

/** The sources from `seed`: drawn evenly over the disc they may lie in, the three apart. */
export function sourcesOf(scene: Scene, seed: number): Source[] {
  const places = (seed ^ PLACES) >>> 0;
  if (scene === "ring") {
    const out = RING_OUT_MM * Math.sqrt(draw(places, 0));
    const angle = 2 * Math.PI * draw(places, 1);
    return [{ x: out * Math.cos(angle), y: out * Math.sin(angle), inner: INNER_MM, outer: OUTER_MM }];
  }
  const found: Source[] = [];
  for (let index = 0; found.length < (scene === "spot" ? 1 : 3); index += 2) {
    const out = SPOT_OUT_MM * Math.sqrt(draw(places, index));
    const angle = 2 * Math.PI * draw(places, index + 1);
    const [x, y] = [out * Math.cos(angle), out * Math.sin(angle)];
    if (found.every((s) => Math.hypot(x - s.x, y - s.y) >= APART_MM)) found.push({ x, y, inner: 0, outer: SPOT_MM });
  }
  return found;
}

/** The first `count` pairs of the run: every source as likely, every place in it, every direction. */
export function pairsOf(scene: Scene, seed: number, count: number): Pair[] {
  const sources = sourcesOf(scene, seed);
  return Array.from({ length: count }, (_, n) => {
    const u = (j: number) => draw(seed, n * DRAWS + j);
    const s = sources[Math.floor(u(0) * sources.length)];
    const r = Math.sqrt(s.inner ** 2 + u(1) * (s.outer ** 2 - s.inner ** 2));
    const turn = 2 * Math.PI * u(2);
    const error = Math.sqrt(-2 * Math.log(1 - u(4))) * Math.cos(2 * Math.PI * u(5));
    return { x: s.x + r * Math.cos(turn), y: s.y + r * Math.sin(turn), angle: Math.PI * u(3), error };
  });
}

/** The middle direction of row `k` of `count` over half a turn, radians. */
const rowAngle = (k: number, count: number) => ((k + 0.5) * Math.PI) / count;

/** The pairs counted by the direction of their line and its distance from the ring's middle. */
function shadowsOf(pairs: readonly Pair[]): number[][] {
  const rows = Array.from({ length: DIRECTIONS }, () => new Array<number>(BINS).fill(0));
  const turns = rows.map((_, k) => [Math.cos(rowAngle(k, DIRECTIONS)), Math.sin(rowAngle(k, DIRECTIONS))]);
  for (const pair of pairs) {
    const k = Math.min(DIRECTIONS - 1, Math.floor((pair.angle / Math.PI) * DIRECTIONS));
    const side = pair.y * turns[k][0] - pair.x * turns[k][1];
    const b = Math.floor(side / BIN_MM + BINS / 2);
    if (b >= 0 && b < BINS) rows[k][b] += DIRECTIONS / BIN_MM;
  }
  return rows;
}

/** The area, mm², of a disc's part at less than `side` from its middle. */
function under(side: number, radius: number): number {
  const s = Math.max(-radius, Math.min(radius, side));
  return s * Math.sqrt(radius ** 2 - s ** 2) + radius ** 2 * Math.asin(s / radius) + (Math.PI * radius ** 2) / 2;
}

/** The shadows of one source in the middle without any chance, per pair: what infinitely many show. */
export function idealShadows(inner: number, outer: number, directions: number): number[][] {
  const area = Math.PI * (outer ** 2 - inner ** 2);
  const row = Array.from({ length: BINS }, (_, b) => {
    const [low, high] = [(b - BINS / 2) * BIN_MM, (b + 1 - BINS / 2) * BIN_MM];
    let part = under(high, outer) - under(low, outer);
    if (inner > 0) part -= under(high, inner) - under(low, inner);
    return part / area / BIN_MM;
  });
  return Array.from({ length: directions }, () => [...row]);
}

/** One shadow through the ramp filter, then smoothed with ¼, ½, ¼; beyond its ends lies nothing. */
function sharpened(row: readonly number[]): number[] {
  const n = row.length;
  const raw = row.map((value, i) => {
    let total = value / 4;
    for (let j = (i + 1) % 2; j < n; j += 2) total -= row[j] / ((i - j) ** 2 * Math.PI ** 2);
    return total / BIN_MM;
  });
  return raw.map((value, i) => (raw[i - 1] ?? value) / 4 + value / 2 + (raw[i + 1] ?? value) / 4);
}

/** A column's or a bin's middle, mm from the picture's. */
const placeOf = (cell: number) => (cell + 0.5 - SIDE / 2) * BIN_MM;

/** Every shadow smeared back along its lines and added; first sharpened or not. */
export function picture(shadows: readonly number[][], sharp: boolean): number[] {
  const count = shadows.length;
  const weight = sharp ? Math.PI / count : 1 / count;
  const ways = shadows.map((row, k) => ({
    cos: Math.cos(rowAngle(k, count)) / BIN_MM,
    sin: Math.sin(rowAngle(k, count)) / BIN_MM,
    row: sharp ? sharpened(row) : row,
  }));
  const values = new Array<number>(SIDE * SIDE).fill(0);
  for (let i = 0; i < values.length; i++) {
    const [x, y] = [placeOf(i % SIDE), -placeOf(Math.floor(i / SIDE))];
    if (x * x + y * y > BODY_MM ** 2) continue;
    let total = 0;
    for (const { cos, sin, row } of ways) {
      const at = y * cos - x * sin + BINS / 2 - 0.5;
      const b = Math.min(BINS - 2, Math.max(0, Math.floor(at)));
      total += row[b] + (at - b) * (row[b + 1] - row[b]);
    }
    values[i] = total * weight;
  }
  return values;
}

/** Every pair laid down as a piece of its line, where the clock says and as long as it may err. */
function timedPicture(pairs: readonly Pair[], clockPs: number): number[] {
  const sigma = pieceMm(clockPs) / FWHM;
  const reach = Math.ceil((3 * sigma) / BIN_MM);
  const shares = Array.from({ length: 2 * reach + 1 }, (_, i) =>
    Math.exp(-((((i - reach) * BIN_MM) / sigma) ** 2) / 2),
  );
  const whole = shares.reduce((sum, share) => sum + share, 0) * BIN_MM ** 2;
  const values = new Array<number>(SIDE * SIDE).fill(0);
  for (const pair of pairs) {
    const cos = Math.cos(pair.angle);
    const sin = Math.sin(pair.angle);
    for (let i = 0; i < shares.length; i++) {
      const along = pair.error * sigma + (i - reach) * BIN_MM;
      const x = pair.x + along * cos;
      const y = pair.y + along * sin;
      if (x * x + y * y > BODY_MM ** 2) continue;
      const column = Math.floor(x / BIN_MM + SIDE / 2);
      values[Math.floor(SIDE / 2 - y / BIN_MM) * SIDE + column] += shares[i] / whole;
    }
  }
  return values;
}

/** The light in the picture, what of it lies in the sources, and how bright a ring's middle is against it. */
function lightOf(shown: readonly number[], sources: readonly Source[]) {
  let [total, inside, hole, cells, holes] = [0, 0, 0, 0, 0];
  shown.forEach((value, i) => {
    const light = Math.max(0, value);
    const [x, y] = [placeOf(i % SIDE), -placeOf(Math.floor(i / SIDE))];
    total += light;
    const far = sources.map((s) => Math.hypot(x - s.x, y - s.y));
    if (sources.some((s, k) => s.inner <= far[k] && far[k] <= s.outer)) {
      inside += light;
      cells += 1;
    } else if (far[0] <= sources[0].inner / 2) {
      hole += light;
      holes += 1;
    }
  });
  return { total, inside, hole: holes > 0 && inside > 0 ? hole / holes / (inside / cells) : null };
}

/** What the page shows at `setup`: the picture and its numbers. `run` holds the seed's pairs, at least as
 *  many as `setup` has seen, so that they are not drawn anew sixty times a second. */
export function look(setup: Setup, run: readonly Pair[]): { shown: number[]; figures: PositronFigures } {
  checkSetup(setup);
  const pairs = run.slice(0, setup.pairs);
  const last = pairs.at(-1);
  const off = last ? Math.abs(last.x * Math.cos(last.angle) + last.y * Math.sin(last.angle)) : null;
  const shown =
    setup.way === "timed" ? timedPicture(pairs, setup.clock_ps) : picture(shadowsOf(pairs), setup.way === "sharp");
  const figures: PositronFigures = {
    late_ps: off === null ? null : latePs(off),
    off_mm: off,
    piece_mm: pieceMm(setup.clock_ps),
    peak_x: null,
    peak_y: null,
    miss_mm: null,
    hole_share: null,
    inside_share: null,
  };
  if (setup.pairs < FEW_PAIRS) return { shown, figures };
  const best = shown.reduce((most, value, i) => (value > shown[most] ? i : most), 0);
  const [x, y] = [placeOf(best % SIDE), -placeOf(Math.floor(best / SIDE))];
  const sources = sourcesOf(setup.scene, setup.seed);
  const { total, inside, hole } = lightOf(shown, sources);
  return {
    shown,
    figures: {
      ...figures,
      peak_x: x,
      peak_y: y,
      miss_mm: setup.scene === "ring" ? null : Math.min(...sources.map((s) => Math.hypot(x - s.x, y - s.y))),
      hole_share: hole,
      inside_share: inside / total,
    },
  };
}
