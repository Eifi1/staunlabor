/**
 * The finger made of points, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ridge_matching.py`, held to it by `simulate.test.ts`: the drawn fingers and the phase of
 * their lines, a finger's landing on the sensor, the comparison, the two mistakes, and the paper's chance for one position.
 *
 * Why here: a run compares ten fingers every half second, and the slider answers at once. The draws are the engine's, so both
 * see the same fingers. A change to the model is made in Python first.
 */

const PERIOD_MM = 0.463;
export const HALF_WIDTH_MM = 6.1;
export const HALF_HEIGHT_MM = 7.65;
export const POINTS = 36;
const AREA_MM2 = Math.PI * HALF_WIDTH_MM * HALF_HEIGHT_MM;
const APART_MM = 1;
const EDGE_SHARE = 0.94;
export const REACH_MM = (15 * 25.4) / 500;
const REACH_DEG = 22.5;
const SCATTER_MM = REACH_MM / Math.sqrt(2 * Math.log(40));
const SCATTER_DEG = REACH_DEG / 2.241402727604947;
const SAME_DIRECTION = 0.267;
const TURN_DEG = 20;
const SHIFT_MM = 1;
const TURN_TRIED_DEG = 30;
export const NEEDED = [4, 30] as const;
export const READ = [0.3, 1] as const;
export const TRIES = 100;
export const MOST_SEED = 4_294_967_295;
/** Mulberry32's step, and how many draws each finger and each try has to itself. */
const STEP = 0x6d2b79f5;
const BLOCK = 4096;

/** The engine's `Setup`: the points needed, the share of them that is read, the draw. */
export interface Setup {
  needed: number;
  read: number;
  seed: number;
}

/** The engine's `Point`: a line's end or its fork, and the way the added line (or groove) runs from it. */
export interface Point {
  x_mm: number;
  y_mm: number;
  deg: number;
  polarity: number;
  fork: boolean;
}

/** The engine's `Finger`: the stroke round which the lines run, and the points. */
export interface Finger {
  core_x_mm: number;
  core_y_mm: number;
  core_deg: number;
  core_mm: number;
  points: Point[];
}

/** A read point: x, y, mm, and direction, degrees. */
type Seen = readonly [number, number, number];

/** The engine's `Placed`: how the finger lies, which of its points were read, and where. */
interface Placed {
  turn_deg: number;
  x_mm: number;
  y_mm: number;
  which: number[];
  seen: Seen[];
}

/** The engine's `Match`: the pairs that agree, and how the stored points were laid on the read ones. */
interface Match {
  pairs: [number, number][];
  turn_deg: number;
  x_mm: number;
  y_mm: number;
}

/** The engine's `Attempt`. */
export interface Attempt {
  finger: Finger;
  placed: Placed;
  match: Match;
}

type Core = readonly [number, number, number, number];
type Spiral = readonly [number, number, number];
/** A turn, degrees, and a shift, mm. */
type Lie = readonly [number, number, number];

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
/** Python's `%`, never negative. */
const mod = (value: number, by: number) => ((value % by) + by) % by;

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ needed, read, seed }: Setup): void {
  if (!(Number.isInteger(needed) && needed >= NEEDED[0] && needed <= NEEDED[1])) {
    throw new Error("4 to 30 points are needed");
  }
  if (!(read >= READ[0] && read <= READ[1])) throw new Error("a share of 0.3 to 1 of the points is read");
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED)) {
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

/** The way from the nearest place of the stroke to a place, mm. */
function fromCore([cx, cy, deg, long]: Core, x: number, y: number): [number, number] {
  const [ux, uy] = [Math.cos(radians(deg)), Math.sin(radians(deg))];
  const along = Math.min(long, Math.max(0, (x - cx) * ux + (y - cy) * uy));
  return [x - cx - along * ux, y - cy - along * uy];
}

function phaseOf(core: Core, spirals: readonly Spiral[], x: number, y: number): number {
  let whole = (2 * Math.PI * Math.hypot(...fromCore(core, x, y))) / PERIOD_MM;
  for (const [px, py, polarity] of spirals) whole += polarity * Math.atan2(y - py, x - px);
  return whole;
}

/** `ψ` over a finger, mm from its middle: a line where its cosine is positive. */
export function phase(finger: Finger): (x: number, y: number) => number {
  const core: Core = [finger.core_x_mm, finger.core_y_mm, finger.core_deg, finger.core_mm];
  const spirals = finger.points.map((p): Spiral => [p.x_mm, p.y_mm, p.polarity]);
  return (x, y) => phaseOf(core, spirals, x, y);
}

/** Finger `number` of a draw: 0 is the owner's, the strangers' count from 1. */
function makeFinger(seed: number, number: number): Finger {
  let index = number * BLOCK;
  const next = () => draw(seed, index++);
  const loop = next() < 2 / 3;
  const side = next() < 0.5 ? 1 : -1;
  const [x0, y0] = [2 * next() - 1, -1.5 + 2 * next() - 1];
  const core: Core = [x0, y0, loop ? 90 + side * (20 + 25 * next()) : 90, loop ? 30 : 1.5 * next()];
  const places: [number, number][] = [];
  while (places.length < POINTS) {
    const [x, y] = [HALF_WIDTH_MM * (2 * next() - 1), HALF_HEIGHT_MM * (2 * next() - 1)];
    if (Math.hypot(x / HALF_WIDTH_MM, y / HALF_HEIGHT_MM) > EDGE_SHARE) continue;
    if (Math.hypot(...fromCore(core, x, y)) < APART_MM) continue;
    if (places.every(([px, py]) => Math.hypot(x - px, y - py) >= APART_MM)) places.push([x, y]);
  }
  const spirals = places.map(([x, y], k): Spiral => [x, y, k % 2 === 0 ? 1 : -1]);
  const points = spirals.map(([x, y, polarity], k): Point => {
    const [acrossX, acrossY] = fromCore(core, x, y);
    const way = Math.atan2(acrossY, acrossX) - (polarity * Math.PI) / 2;
    const others = phaseOf(
      core,
      spirals.filter((_, i) => i !== k),
      x,
      y,
    );
    const fork = Math.cos(others + polarity * way) < 0;
    return { x_mm: x, y_mm: y, deg: mod(degrees(way), 360), polarity, fork };
  });
  return { core_x_mm: core[0], core_y_mm: core[1], core_deg: core[2], core_mm: core[3], points };
}

/** Try `number` with a finger: how it lands, and what is read of it. */
function place(finger: Finger, { read, seed }: Setup, number: number): Placed {
  const base = -(number + 1) * BLOCK;
  const turn = TURN_DEG * (2 * draw(seed, base) - 1);
  const [dx, dy] = [1, 2].map((i) => SHIFT_MM * (2 * draw(seed, base + i) - 1));
  const [cos, sin] = [Math.cos(radians(turn)), Math.sin(radians(turn))];
  const placed: Placed = { turn_deg: turn, x_mm: dx, y_mm: dy, which: [], seen: [] };
  finger.points.forEach((p, k) => {
    const [luck, far, way, deg, deg2] = [0, 1, 2, 3, 4].map((i) => draw(seed, base + 3 + 5 * k + i));
    if (luck >= read) return;
    const out = SCATTER_MM * Math.sqrt(-2 * Math.log(1 - far));
    const off = SCATTER_DEG * Math.sqrt(-2 * Math.log(1 - deg)) * Math.cos(2 * Math.PI * deg2);
    const x = p.x_mm * cos - p.y_mm * sin + dx + out * Math.cos(2 * Math.PI * way);
    const y = p.x_mm * sin + p.y_mm * cos + dy + out * Math.sin(2 * Math.PI * way);
    placed.which.push(k);
    placed.seen.push([x, y, mod(p.deg + turn + off, 360)]);
  });
  return placed;
}

/** From direction `b` to `a`, −180 to 180 degrees. */
const betweenDeg = (a: number, b: number) => mod(a - b + 540, 360) - 180;

/** The pairs that agree with the stored points turned and shifted so: each stored point takes the nearest one left. */
function agree(stored: readonly Point[], seen: readonly Seen[], [turn, dx, dy]: Lie): [number, number][] {
  const [cos, sin] = [Math.cos(radians(turn)), Math.sin(radians(turn))];
  const free = seen.map(() => true);
  const pairs: [number, number][] = [];
  for (let i = 0; i < stored.length; i += 1) {
    const p = stored[i];
    const x = p.x_mm * cos - p.y_mm * sin + dx;
    const y = p.x_mm * sin + p.y_mm * cos + dy;
    let best = REACH_MM * REACH_MM;
    let nearest = -1;
    for (let j = 0; j < seen.length; j += 1) {
      const s = seen[j];
      const far = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y);
      if (far <= best && free[j] && Math.abs(betweenDeg(s[2], p.deg + turn)) <= REACH_DEG) {
        best = far;
        nearest = j;
      }
    }
    if (nearest >= 0) {
      free[nearest] = false;
      pairs.push([i, nearest]);
    }
  }
  return pairs;
}

/** The turn and shift that lay the paired stored points on the read ones with the least squares. */
function fit(stored: readonly Point[], seen: readonly Seen[], pairs: readonly [number, number][]): Lie {
  const mean = (of: (pair: [number, number]) => number) => {
    let sum = 0;
    for (const pair of pairs) sum += of(pair);
    return sum / pairs.length;
  };
  const [ax, ay] = [mean(([i]) => stored[i].x_mm), mean(([i]) => stored[i].y_mm)];
  const [bx, by] = [mean(([, j]) => seen[j][0]), mean(([, j]) => seen[j][1])];
  let dot = 0;
  let cross = 0;
  for (const [i, j] of pairs) {
    const [px, py, qx, qy] = [stored[i].x_mm - ax, stored[i].y_mm - ay, seen[j][0] - bx, seen[j][1] - by];
    dot += px * qx + py * qy;
    cross += px * qy - py * qx;
  }
  const turn = Math.atan2(cross, dot);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [degrees(turn), bx - ax * cos + ay * sin, by - ax * sin - ay * cos];
}

/** The position in which most stored points agree with a read one, the first of equals. */
function match(stored: readonly Point[], seen: readonly Seen[]): Match {
  let best: [number, number][] = [];
  let lie: Lie = [0, 0, 0];
  for (const p of stored) {
    for (const [x, y, deg] of seen) {
      const turn = betweenDeg(deg, p.deg);
      if (Math.abs(turn) > TURN_TRIED_DEG) continue;
      const [cos, sin] = [Math.cos(radians(turn)), Math.sin(radians(turn))];
      const here: Lie = [turn, x - p.x_mm * cos + p.y_mm * sin, y - p.x_mm * sin - p.y_mm * cos];
      const pairs = agree(stored, seen, here);
      if (pairs.length > best.length) [best, lie] = [pairs, here];
    }
  }
  while (best.length > 1) {
    const here = fit(stored, seen, best);
    const pairs = agree(stored, seen, here);
    if (Math.abs(here[0]) > TURN_TRIED_DEG || pairs.length <= best.length) break;
    [best, lie] = [pairs, here];
  }
  return { pairs: best, turn_deg: lie[0], x_mm: lie[1], y_mm: lie[2] };
}

/** The owner's finger, whose points are what is stored. */
export function ownersFinger(setup: Setup): Finger {
  checkSetup(setup);
  return makeFinger(setup.seed, 0);
}

/** Try `number` (from 0) of the owner's finger, or of a stranger's, a new one each time. */
export function attempt(setup: Setup, stranger: boolean, number: number): Attempt {
  if (!(Number.isInteger(number) && number >= 0 && number < TRIES)) throw new Error("the tries count from 0 to 99");
  const owner = ownersFinger(setup);
  const finger = stranger ? makeFinger(setup.seed, number + 1) : owner;
  const placed = place(finger, setup, 2 * number + (stranger ? 1 : 0));
  return { finger, placed, match: match(owner.points, placed.seen) };
}

/** The points that agreed, try by try, of the setups asked for last: a run goes on where it was. */
const kept = new Map<string, number[]>();

/** How many points agreed in each of the first tries of a sort. */
export function scores(setup: Setup, stranger: boolean, tries: number): number[] {
  const key = `${setup.seed} ${setup.read} ${stranger}`;
  const known = kept.get(key) ?? [];
  while (known.length < tries) known.push(attempt(setup, stranger, known.length).match.pairs.length);
  if (!kept.has(key) && kept.size >= 8) kept.clear();
  kept.set(key, known);
  return known.slice(0, tries);
}

/** How often the lock was wrong, from the points that agreed in each try: the strangers let in, the owner turned away. */
export function errors(needed: number, owner: readonly number[], strangers: readonly number[]): [number, number] {
  return [strangers.filter((n) => n >= needed).length, owner.filter((n) => n < needed).length];
}

/** Into how many places the paper divides a print: the lines' whole length by twice the reach. */
const cells = (area: number) => area / PERIOD_MM / (2 * REACH_MM);

/** `n` over `k`. */
function choose(n: number, k: number): number {
  let ways = 1;
  for (let i = 1; i <= k; i += 1) ways = (ways * (n - k + i)) / i;
  return ways;
}

/** Equation 19: the chance that exactly `agreeing` points of two different fingers agree, laid down once. */
function chanceOf(places: number, stored: number, seen: number, agreeing: number): number {
  let sum = 0;
  for (let near = agreeing; near <= Math.min(stored, seen); near += 1) {
    const inPlace = (choose(stored, near) * choose(places - stored, seen - near)) / choose(places, seen);
    const alike = choose(near, agreeing) * SAME_DIRECTION ** agreeing * (1 - SAME_DIRECTION) ** (near - agreeing);
    sum += inPlace * alike;
  }
  return sum;
}

/** The chance of each count, from naught on, for a stranger's finger laid down once on this page's oval. */
export function fixedChances(read: number): number[] {
  const seen = Math.round(POINTS * read);
  const places = Math.round(cells(AREA_MM2));
  return Array.from({ length: seen + 1 }, (_, agreeing) => chanceOf(places, POINTS, seen, agreeing));
}
