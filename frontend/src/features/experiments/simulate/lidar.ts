/**
 * The room felt out with light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/time_of_flight.py` — one
 * turn of the scanner flash by flash, the share of the walls it knows, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the scanner is dragged through the room and its beam turns before the reader's eyes. A change to the model is made in Python
 * first.
 */

const C_M_NS = 0.299792458;
/** One flash in each degree, in the middle of it. */
export const BEAMS = 360;
/** What white and black throw back. */
export const WHITE = 0.9;
export const BLACK = 0.1;
const PANE = 0.92;
const OWN_DEG = 1;
/** Where the scanner may stand, m. */
export const X_M = [0.3, 7.7] as const;
export const Y_M = [0.3, 3.8] as const;
const PIECE_M = 0.25;

export type Pane = "white" | "black" | "glass" | "mirror";
export const PANES: readonly Pane[] = ["white", "black", "glass", "mirror"];
type Kind = "wall" | "pane" | "behind" | "ghost";
export type Point = readonly [number, number];

/** What can be hit, each from one point to the other: the partition first, then the walls, then the two cupboards. */
export const SEGMENTS: readonly (readonly [Point, Point])[] = [
  [
    [5.05, 0],
    [5.05, 2.7],
  ],
  [
    [0, 0],
    [8, 0],
  ],
  [
    [8, 0],
    [8, 5],
  ],
  [
    [8, 5],
    [7.3, 5],
  ],
  [
    [6.3, 5],
    [3, 5],
  ],
  [
    [1.6, 5],
    [0, 5],
  ],
  [
    [0, 5],
    [0, 0],
  ],
  [
    [1.6, 5],
    [1.6, 4.2],
  ],
  [
    [1.6, 4.2],
    [3, 4.2],
  ],
  [
    [3, 4.2],
    [3, 5],
  ],
  [
    [6.3, 5],
    [6.3, 4.3],
  ],
  [
    [6.3, 4.3],
    [7.3, 4.3],
  ],
  [
    [7.3, 4.3],
    [7.3, 5],
  ],
];

/** The engine's `Setup`: where the scanner stands, m; what the partition is made of; the clock's error, ns; how far it sees white, m. */
export interface Setup {
  x_m: number;
  y_m: number;
  pane: Pane;
  error_ns: number;
  reach_m: number;
}

/** The engine's `Echo`. */
export interface Echo {
  angle_deg: number;
  kind: Kind;
  way: Point[];
  segment: number;
  time_ns: number;
  dot: Point | null;
}

/** The engine's `Figures`. */
interface Figures {
  dots: number;
  ghosts: number;
  own: number;
  lost: number;
  longest_ns: number;
  error_m: number;
  black_m: number;
  known: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("x_m", s.x_m, ...X_M);
  within("y_m", s.y_m, ...Y_M);
  if (!PANES.includes(s.pane)) throw new Error("pane must be white, black, glass or mirror");
  within("error_ns", s.error_ns, 0, 2);
  within("reach_m", s.reach_m, 3, 30);
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** How long light takes for `wayM` and back, ns. */
export function flightNs(wayM: number): number {
  return (2 * wayM) / C_M_NS;
}

/** How far a scanner that sees white from `onWhiteM` sees a surface that throws back `share`, met at a slant. */
export function reachM(onWhiteM: number, share: number, cosine = 1): number {
  return onWhiteM * Math.sqrt((share * cosine) / WHITE);
}

/** How far from `at` the ray meets something, and what, leaving out the segment `skip`. */
function nearest(at: Point, along: Point, skip: number | null): [number, number] {
  let [best, which] = [Infinity, -1];
  SEGMENTS.forEach(([[x1, y1], [x2, y2]], k) => {
    const [sx, sy] = [x2 - x1, y2 - y1];
    const cross = along[0] * sy - along[1] * sx;
    if (k === skip || cross === 0) return;
    const [ox, oy] = [x1 - at[0], y1 - at[1]];
    const far = (ox * sy - oy * sx) / cross;
    const part = (ox * along[1] - oy * along[0]) / cross;
    if (part >= -1e-9 && part <= 1 + 1e-9 && far > 0 && far < best) [best, which] = [far, k];
  });
  return [best, which];
}

/** The cosine of the angle between a ray and straight on: everything stands along the room or across it. */
function cosineOf(along: Point, segment: number): number {
  const [[x1], [x2]] = SEGMENTS[segment];
  return Math.abs(x1 === x2 ? along[0] : along[1]);
}

/** Mulberry32's draw number `k` (from 1) from `seed`, in [0, 1). */
function draw(seed: number, k: number): number {
  const state = (seed + Math.imul(k, 0x6d2b79f5)) | 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A number from the standard normal distribution, by Box and Muller. */
function bell(seed: number, index: number): number {
  const spread = Math.sqrt(-2 * Math.log(1 - draw(seed, 2 * index + 1)));
  return spread * Math.cos(2 * Math.PI * draw(seed, 2 * index + 2));
}

/** What the partition makes of a flash that meets it: where the light goes on, and what throws it back. */
function atPartition(s: Setup, here: Point, along: Point, far: number, way: Point[]) {
  if (cosineOf(along, 0) >= Math.cos(radians(OWN_DEG))) return { kind: "pane" as const, far, hit: 0, way };
  if (s.pane === "glass") {
    const [through, hit] = nearest(here, along, 0);
    const end: Point = [here[0] + through * along[0], here[1] + through * along[1]];
    return { kind: "behind" as const, far: through, hit, way: [here, end] };
  }
  const back: Point = [-along[0], along[1]];
  const turn = way[1];
  const [more, hit] = nearest(turn, back, 0);
  const end: Point = [turn[0] + more * back[0], turn[1] + more * back[1]];
  return { kind: "ghost" as const, far: far + more, hit, way: [...way, end] };
}

/** The flash in direction `beam` of the scanner's turn number `turn`. */
function flash(s: Setup, beam: number, turn: number): Echo {
  const angle = beam + 0.5;
  const along: Point = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  const here: Point = [s.x_m, s.y_m];
  const [first, struck] = nearest(here, along, null);
  const straight: Point[] = [here, [here[0] + first * along[0], here[1] + first * along[1]]];
  const seenThrough = struck === 0 && (s.pane === "glass" || s.pane === "mirror");
  const { kind, far, hit, way } = seenThrough
    ? atPartition(s, here, along, first, straight)
    : { kind: "wall" as const, far: first, hit: struck, way: straight };
  const share = hit === 0 && s.pane === "black" ? BLACK : WHITE;
  const strength =
    kind === "pane"
      ? Infinity
      : (reachM(s.reach_m, share, cosineOf(along, hit)) / far) ** 2 * (kind === "behind" ? PANE ** 2 : 1);
  const time = flightNs(far);
  const read = (Math.max(0, time + s.error_ns * bell(turn, beam)) * C_M_NS) / 2;
  const dot: Point | null = strength >= 1 ? [here[0] + read * along[0], here[1] + read * along[1]] : null;
  return { angle_deg: angle, kind, way, segment: hit, time_ns: time, dot };
}

/** One whole turn, flash by flash; another `turn`, other errors of the clock. */
export function scan(s: Setup, turn = 1): Echo[] {
  checkSetup(s);
  return Array.from({ length: BEAMS }, (_, beam) => flash(s, beam, turn));
}

/** The share of walls, partition and cupboards that have at least one dot, scanned from all these places. */
export function mapped(places: readonly Setup[]): number {
  const known = new Set<string>();
  const long = SEGMENTS.map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]));
  const pieces = long.map((m) => Math.round(m / PIECE_M));
  for (const s of places) {
    for (const { dot, kind, segment, way } of scan(s)) {
      if (!dot || kind === "ghost") continue;
      const [a] = SEGMENTS[segment];
      const end = way[way.length - 1];
      const part = Math.hypot(a[0] - end[0], a[1] - end[1]) / long[segment];
      known.add(`${segment} ${Math.min(pieces[segment] - 1, Math.floor(part * pieces[segment]))}`);
    }
  }
  return known.size / pieces.reduce((sum, n) => sum + n, 0);
}

/** The page's numbers of one turn at `s`. */
export function figures(s: Setup): Figures {
  const seen = scan(s).filter((e) => e.dot !== null);
  return {
    dots: seen.length,
    ghosts: seen.filter((e) => e.kind === "ghost").length,
    own: seen.filter((e) => e.kind === "pane").length,
    lost: BEAMS - seen.length,
    longest_ns: Math.max(...seen.map((e) => e.time_ns)),
    error_m: (s.error_ns * C_M_NS) / 2,
    black_m: reachM(s.reach_m, BLACK),
    known: mapped([s]),
  };
}
