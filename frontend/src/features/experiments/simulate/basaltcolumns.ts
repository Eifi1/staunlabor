/**
 * Why lava cracks into columns with about six corners, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/columnar_jointing.py`: how the ground first breaks, where every junction of the cracks is after each
 * advance, the pieces counted and measured, and how fast the cracks climb; held to it by `simulate.test.ts`.
 *
 * Why here: the pattern is drawn anew at every advance. A change to the model is made in Python first.
 */

export type Point = readonly [number, number];
export type Material = "lava" | "starch";

export const MATERIALS: readonly Material[] = ["lava", "starch"];
/** How wide the columns may be, m. */
export const WIDTHS_M: Readonly<Record<Material, readonly [number, number]>> = {
  lava: [0.1, 2],
  starch: [0.001, 0.01],
};
const DIFFUSIVITY: Readonly<Record<Material, number>> = { lava: 6.5e-7, starch: 1e-9 };
const PECLET: Readonly<Record<Material, number>> = { lava: 0.3, starch: 0.2 };
const STRIA = 0.14;
/** The most advances the page goes. */
export const MOST_STRIAE = 130;
export const MOST_SEED = 4_294_967_295;
export const PIECES = 48;
/** The square's side, in units in which the mean piece has the area one. */
export const SIDE = Math.sqrt(PIECES);
const ROWS = 6;
const ROW_PIECES = 4;
const PLACE = [0.35, 0.65] as const;
const TRIES = 8;
const PULL = 0.005;
const EVEN = 0.5;
const SHORT = 0.05;
/** A junction is a piece's corner if its angle there is below this, degrees. */
const CORNER_DEG = 150;
const Y_DEG = [105, 135] as const;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;
const DAY_S = 86_400;

/** The engine's `Setup`. */
export interface Setup {
  material: Material;
  width_m: number;
  striae: number;
  seed: number;
}

/** The engine's `Course`: the junctions around every piece, and where every junction is after each advance. */
export interface Course {
  pieces: readonly (readonly number[])[];
  steps: readonly (readonly Point[])[];
}

/** The engine's `Piece`. */
export interface Piece {
  outline: Point[];
  area: number;
  angles: number[];
}

/** The engine's `Pattern`. */
export interface Pattern {
  corners: number[];
  neighbours: number[];
  mean_corners: number;
  mean_neighbours: number;
  six_share: number;
  y_share: number;
}

/** The engine's `Front`. */
export interface Front {
  speed_m_s: number;
  stria_m: number;
  height_m: number;
  days: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!MATERIALS.includes(s.material)) throw new Error(`the material is one of ${MATERIALS.join(", ")}`);
  const [least, most] = WIDTHS_M[s.material];
  if (!(s.width_m >= least && s.width_m <= most)) {
    throw new Error(`columns of ${s.material} are ${least} to ${most} m wide`);
  }
  if (!Number.isInteger(s.striae) || s.striae < 0 || s.striae > MOST_STRIAE) {
    throw new Error(`the cracks advance 0 to ${MOST_STRIAE} times, a whole number`);
  }
  checkSeed(s.seed);
}

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);
/** The shortest way from one coordinate to another on the ground without an edge. */
const across = (d: number) => d - SIDE * Math.floor(d / SIDE + 0.5);

/** The junctions of one piece in one place, though the piece may lie across the square's edge. */
function outlineOf(at: readonly Point[], ring: readonly number[]): Point[] {
  const out: Point[] = [at[ring[0]]];
  for (let k = 1; k < ring.length; k += 1) {
    const [a, b, last] = [at[ring[k - 1]], at[ring[k]], out[k - 1]];
    out.push([last[0] + across(b[0] - a[0]), last[1] + across(b[1] - a[1])]);
  }
  return out;
}

function areaOf(outline: readonly Point[]): number {
  return total(
    outline.map((a, k) => {
      const b = outline[(k + 1) % outline.length];
      return (a[0] * b[1] - b[0] * a[1]) / 2;
    }),
  );
}

/** Cracks that run through the whole ground, and the second ones that end on them: a wall of bricks. */
function firstCracks(seed: number): { at: Point[]; pieces: number[][] } {
  const at: Point[] = [];
  const heights = Array.from({ length: ROWS }, (_, row) => ((row + 0.5 * (draw(seed, row) - 0.5)) * SIDE) / ROWS);
  const along: number[][] = heights.map(() => []);
  const stems = heights.map((height, row) =>
    Array.from({ length: ROW_PIECES }, (_, k) => {
      const shift = 0.5 * (draw(seed, ROWS + row * ROW_PIECES + k) - 0.5) + 0.5 * (row % 2);
      const x = ((k + shift) * SIDE) / ROW_PIECES;
      const above = (row + 1) % ROWS;
      const foot = at.length;
      along[row].push(foot);
      along[above].push(foot + 1);
      at.push([x, height], [x, heights[above]]);
      return [foot, foot + 1] as const;
    }),
  );
  /** The junctions on a crack from `a` rightwards to `b`, both with them. */
  const between = (line: readonly number[], a: number, b: number) => {
    const rightOf = (v: number) => {
      const d = at[v][0] - at[a][0];
      return d - SIDE * Math.floor(d / SIDE);
    };
    return line.filter((v) => rightOf(v) <= rightOf(b)).sort((v, u) => rightOf(v) - rightOf(u));
  };
  const pieces = stems.flatMap((row, i) =>
    row.map(([a, b], k) => {
      const [c, d] = row[(k + 1) % ROW_PIECES];
      return [...between(along[i], a, c), ...between(along[(i + 1) % ROWS], b, d).reverse()];
    }),
  );
  return { at, pieces };
}

interface Crossing {
  after: number;
  point: Point;
  clear: number;
}

/** Where a crack straight across a piece meets its outline. */
function crossings(outline: readonly Point[], axis: 0 | 1, place: number): Crossing[] {
  return outline.flatMap((a, k) => {
    const b = outline[(k + 1) % outline.length];
    if ((a[axis] - place) * (b[axis] - place) >= 0) return [];
    const point: Point = axis === 0 ? [place, a[1]] : [a[0], place];
    return [{ after: k, point, clear: Math.min(Math.abs(a[axis] - place), Math.abs(b[axis] - place)) }];
  });
}

const clearOf = (found: readonly Crossing[]) => Math.min(...found.map((c) => c.clear));

/** The clearest of some cracks straight through a piece, across its longer side. */
function bestCrack(outline: readonly Point[], drawn: number): Crossing[] {
  const low = (axis: 0 | 1) => Math.min(...outline.map((p) => p[axis]));
  const span = (axis: 0 | 1) => Math.max(...outline.map((p) => p[axis])) - low(axis);
  const axis = span(0) >= span(1) ? 0 : 1;
  let best: Crossing[] = [];
  for (let k = 0; k < TRIES; k += 1) {
    const share = PLACE[0] + ((PLACE[1] - PLACE[0]) * (k + drawn)) / TRIES;
    const found = crossings(outline, axis, low(axis) + share * span(axis));
    if (best.length === 0 || clearOf(found) > clearOf(best)) best = found;
  }
  return best;
}

/** One more crack, through the largest piece and into the neighbours' outlines. */
function breakLargest(at: Point[], pieces: number[][], drawn: number): void {
  const outlines = pieces.map((ring) => outlineOf(at, ring));
  const areas = outlines.map(areaOf);
  const j = areas.indexOf(Math.max(...areas));
  const ring = pieces[j];
  const [first, second] = bestCrack(outlines[j], drawn);
  const [u, v] = [at.length, at.length + 1];
  at.push(first.point, second.point);
  const into = (junction: number, { after }: Crossing) => {
    const [before, next] = [ring[after], ring[(after + 1) % ring.length]];
    for (const other of pieces) {
      const m = other.findIndex((w, i) => w === next && other[(i + 1) % other.length] === before);
      if (other !== ring && m >= 0) other.splice(m + 1, 0, junction);
    }
  };
  into(u, first);
  into(v, second);
  pieces[j] = [u, ...ring.slice(first.after + 1, second.after + 1), v];
  pieces.push([v, ...ring.slice(second.after + 1), ...ring.slice(0, first.after + 1), u]);
}

/** Every junction after one more advance of the cracks. */
function advance(at: readonly Point[], pieces: Course["pieces"]): Point[] {
  const pull = at.map(() => [0, 0]);
  for (const ring of pieces) {
    const outline = outlineOf(at, ring);
    const excess = EVEN * (areaOf(outline) - 1);
    ring.forEach((v, k) => {
      const here = outline[k];
      const after = outline[(k + 1) % ring.length];
      const before = outline[(k + ring.length - 1) % ring.length];
      const [dx, dy] = [after[0] - here[0], after[1] - here[1]];
      const length = Math.max(SHORT, Math.sqrt(dx * dx + dy * dy));
      pull[v][0] += dx / length - (excess * (after[1] - before[1])) / 2;
      pull[v][1] += dy / length + (excess * (after[0] - before[0])) / 2;
    });
  }
  return at.map(([x, y], v) => [x + PULL * pull[v][0], y + PULL * pull[v][1]]);
}

/** The ground as it first breaks, and the junctions after every advance. */
export function course(seed: number): Course {
  checkSeed(seed);
  const { at, pieces } = firstCracks(seed);
  for (let draws = ROWS + ROWS * ROW_PIECES; pieces.length < PIECES; draws += 1) {
    breakLargest(at, pieces, draw(seed, draws));
  }
  const steps: (readonly Point[])[] = [at];
  for (let k = 0; k < MOST_STRIAE; k += 1) steps.push(advance(steps[k], pieces));
  return { pieces, steps };
}

/** One piece after so many advances. */
export function pieceAt(way: Course, piece: number, striae: number): Piece {
  const outline = outlineOf(way.steps[striae], way.pieces[piece]);
  const n = outline.length;
  const angles = outline.map((p, k) => {
    const [a, b] = [outline[(k + 1) % n], outline[(k + n - 1) % n]];
    const [ax, ay, bx, by] = [a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1]];
    const degrees = (Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI;
    return degrees < 0 ? degrees + 360 : degrees;
  });
  return { outline, area: areaOf(outline), angles };
}

/** The pieces after so many advances: the cut one would stand on. */
export function piecesAt(way: Course, striae: number): Piece[] {
  return way.pieces.map((_, piece) => pieceAt(way, piece, striae));
}

/** How many junctions are corners of the piece: where a crack only ends on its side, it runs straight on. */
export function corners(piece: Piece): number {
  return piece.angles.filter((angle) => angle < CORNER_DEG).length;
}

/** The pieces counted and measured. */
export function pattern(pieces: readonly Piece[]): Pattern {
  const counted = pieces.map(corners);
  const neighbours = pieces.map((piece) => piece.angles.length);
  const angles = pieces.flatMap((piece) => piece.angles);
  const n = pieces.length;
  return {
    corners: counted,
    neighbours,
    mean_corners: total(counted) / n,
    mean_neighbours: total(neighbours) / n,
    six_share: counted.filter((count) => count === 6).length / n,
    y_share: angles.filter((angle) => angle >= Y_DEG[0] && angle <= Y_DEG[1]).length / angles.length,
  };
}

/** How the cracks climb for columns this wide. */
export function front(s: Setup): Front {
  checkSetup(s);
  const radius = s.width_m / 2;
  const speed = (PECLET[s.material] * DIFFUSIVITY[s.material]) / radius;
  const side = radius * Math.sqrt((2 * Math.PI) / (3 * Math.sqrt(3)));
  const stria = STRIA * side;
  const height = s.striae * stria;
  return { speed_m_s: speed, stria_m: stria, height_m: height, days: height / speed / DAY_S };
}
