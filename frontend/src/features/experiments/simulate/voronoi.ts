/**
 * Whose field is this, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/voronoi_cells.py`: where the wells start,
 * every well's cell, the rounds of centring, the land's figures and whose the house is; held to it by `simulate.test.ts`.
 *
 * Why here: the cells follow the finger and the centring at every frame. A change to the model is made in Python first.
 */

export type Point = readonly [number, number];
export type Start = "scattered" | "grid" | "london";

export const SIDE_M = 1500;
export const STARTS: readonly Start[] = ["scattered", "grid", "london"];
export const WELLS = [2, 30] as const;
const GRID_ROW = 4;
export const MOST_SEED = 4_294_967_295;
export const MOST_ROUNDS = 60;
/** No two wells are nearer than this, m: neither by lot nor by the reader's hand. */
export const APART_M = 90;
const TIE_M = 1;
/** The pumps of Snow's map, 100 m each unit; the seventh is the one in Broad Street. */
const LONDON: readonly Point[] = [
  [8.6512012, 17.8915997],
  [10.9847803, 18.5178509],
  [13.37819, 17.3945408],
  [14.8798304, 17.8099194],
  [8.694768, 14.9054699],
  [8.8644161, 12.75354],
  [12.5713596, 11.72717],
  [10.6609697, 7.428647],
  [13.5214596, 7.95825],
  [16.4348907, 9.2521296],
  [18.9143906, 9.7378187],
  [16.0051098, 5.0468378],
  [8.9994402, 5.1010232],
];
const LONDON_CORNER: Point = [6, 4.3];
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

/** The engine's `Setup`. */
export interface Setup {
  start: Start;
  count: number;
  seed: number;
  rounds: number;
  house_x: number;
  house_y: number;
}

/** The engine's `LandFigures`. */
export interface LandFigures {
  areas_ha: number[];
  largest_ha: number;
  smallest_ha: number;
  typical_m: number;
  farthest_m: number;
  hexagon_m: number;
}

/** The engine's `Household`. */
export interface Household {
  well: number;
  near_m: number;
  second: number;
  far_m: number;
  ties: number;
}

const onLand = (m: number) => m >= 0 && m <= SIDE_M;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!STARTS.includes(s.start)) throw new Error(`the wells start as one of ${STARTS.join(", ")}`);
  if (!Number.isInteger(s.count) || s.count < WELLS[0] || s.count > WELLS[1]) {
    throw new Error("2 to 30 wells are scattered, a whole number");
  }
  if (!Number.isInteger(s.seed) || s.seed < 0 || s.seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
  if (!(s.rounds >= 0 && s.rounds <= MOST_ROUNDS)) {
    throw new Error(`the wells are centred for 0 to ${MOST_ROUNDS} rounds`);
  }
  if (!onLand(s.house_x) || !onLand(s.house_y)) throw new Error("the house stands on the land");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How far it is from one point to the other, m. */
export function wayBetween(a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return Math.sqrt(dx * dx + dy * dy);
}

const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);

/** Where the wells stand before the first round. */
export function wells(s: Setup): Point[] {
  checkSetup(s);
  if (s.start === "london") return LONDON.map(([x, y]) => [100 * (x - LONDON_CORNER[0]), 100 * (y - LONDON_CORNER[1])]);
  if (s.start === "grid") {
    const pitch = SIDE_M / GRID_ROW;
    return Array.from({ length: GRID_ROW * GRID_ROW }, (_, i) => [
      ((i % GRID_ROW) + 0.5) * pitch,
      (Math.floor(i / GRID_ROW) + 0.5) * pitch,
    ]);
  }
  const points: Point[] = [];
  for (let index = 0; points.length < s.count; index += 2) {
    const at: Point = [SIDE_M * draw(s.seed, index), SIDE_M * draw(s.seed, index + 1)];
    if (points.every((other) => wayBetween(at, other) >= APART_M)) points.push(at);
  }
  return points;
}

/** What of the polygon is nearer to `p` than to `q`, less half a seam. */
function cut(polygon: readonly Point[], p: Point, q: Point, seam: number): Point[] {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const edge = (dx * (p[0] + q[0]) + dy * (p[1] + q[1])) / 2 - (seam / 2) * Math.sqrt(dx * dx + dy * dy);
  const beyond = polygon.map(([x, y]) => x * dx + y * dy - edge);
  const kept: Point[] = [];
  polygon.forEach((a, k) => {
    const m = (k + 1) % polygon.length;
    const b = polygon[m];
    if (beyond[k] <= 0) kept.push(a);
    if (beyond[k] * beyond[m] < 0) {
      const t = beyond[k] / (beyond[k] - beyond[m]);
      kept.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  });
  return kept;
}

const LAND: readonly Point[] = [
  [0, 0],
  [SIDE_M, 0],
  [SIDE_M, SIDE_M],
  [0, SIDE_M],
];

/** Every well's cell, its corners counterclockwise, with a seam so wide left between two cells. */
export function cells(points: readonly Point[], seam: number): Point[][] {
  return points.map((p, i) =>
    points.reduce<Point[]>((polygon, q, j) => (j === i ? polygon : cut(polygon, p, q, seam)), [...LAND]),
  );
}

/** The polygon's area, how far its centroid lies from `p` in both directions, and the sum of the squared distances from `p`. */
function moments(polygon: readonly Point[], p: Point) {
  let [area, east, north, square] = [0, 0, 0, 0];
  polygon.forEach((a, k) => {
    const b = polygon[(k + 1) % polygon.length];
    const [ax, ay, bx, by] = [a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1]];
    const cross = ax * by - bx * ay;
    area += cross / 2;
    east += (cross * (ax + bx)) / 6;
    north += (cross * (ay + by)) / 6;
    square += (cross * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by)) / 12;
  });
  return { area, east: east / area, north: north / area, square };
}

/** The middle of every well's cell. */
export function centres(points: readonly Point[]): Point[] {
  const land = cells(points, 0);
  return points.map((p, i) => {
    const { east, north } = moments(land[i], p);
    return [p[0] + east, p[1] + north];
  });
}

/** Where the wells stand at the start and after every round of centring. */
export function course(points: readonly Point[]): (readonly Point[])[] {
  const out: (readonly Point[])[] = [points];
  for (let k = 0; k < MOST_ROUNDS; k += 1) out.push(centres(out[k]));
  return out;
}

/** Where the wells are so many rounds along their course; between two rounds they glide straight on. */
export function after(way: readonly (readonly Point[])[], rounds: number): Point[] {
  const whole = Math.min(Math.floor(rounds), MOST_ROUNDS - 1);
  const share = rounds - whole;
  const next = way[whole + 1];
  return way[whole].map((a, i) => [a[0] + share * (next[i][0] - a[0]), a[1] + share * (next[i][1] - a[1])]);
}

/** The land as these wells share it out. */
export function figures(points: readonly Point[]): LandFigures {
  const land = cells(points, 0);
  const all = land.map((polygon, i) => moments(polygon, points[i]));
  const areas = all.map((m) => m.area / 10_000);
  const share = (SIDE_M * SIDE_M) / points.length;
  return {
    areas_ha: areas,
    largest_ha: Math.max(...areas),
    smallest_ha: Math.min(...areas),
    typical_m: Math.sqrt(total(all.map((m) => m.square)) / (SIDE_M * SIDE_M)),
    farthest_m: Math.max(...land.flatMap((polygon, i) => polygon.map((corner) => wayBetween(points[i], corner)))),
    hexagon_m: Math.sqrt((5 * share) / (18 * Math.sqrt(3))),
  };
}

/** Whose the house is, and how nearly it is another's. */
export function household(points: readonly Point[], house: Point): Household {
  const ways = points.map((p) => wayBetween(house, p));
  const order = points.map((_, i) => i).sort((a, b) => ways[a] - ways[b]);
  const [well, second] = order;
  const ties = ways.filter((way) => way - ways[well] < TIE_M).length;
  return { well, near_m: ways[well], second, far_m: ways[second], ties };
}
