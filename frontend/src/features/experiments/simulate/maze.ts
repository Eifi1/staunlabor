/**
 * A hand on the wall, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/maze_solving.py` — the seeded mazes of three
 * sorts and their islands, the five ways through them, the drunkard's mean, and the fifty
 * mazes compared — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor walks himself and draws a new maze at a press. Every step is a
 * whole number (`Math.imul`, `>>>`, a product below 2⁵³), so a seed draws the same maze
 * and the same drunkard here as in the engine. There is no route; a change is made in
 * Python first. Not ported: the page's own seed, which comes with the defaults.
 */

export const KINDS = ["long", "short", "even"] as const;
export const WAYS = ["out", "in", "through"] as const;
export const METHODS = ["hand", "pledge", "marks", "drunk", "water"] as const;
export type Kind = (typeof KINDS)[number];
export type Way = (typeof WAYS)[number];
export type Method = (typeof METHODS)[number];

export const LEAST_SIDE = 4;
export const MOST_SIDE = 20;
export const MOST_ISLANDS = 8;
export const COMPARED = 50;
export const MOST_STEPS = 1_000_000;
export const ENDLESS_DEAD_ENDS = (8 / Math.PI ** 2) * (1 - 2 / Math.PI);

const STEP = 0x6d2b79f5;
const TWO_32 = 4294967296;
const ROWS = [-1, 0, 1, 0];
const COLUMNS = [0, 1, 0, -1];
const SIDES = [0, 1, 2, 3] as const;

/** The engine's `Plan`. */
export interface Plan {
  way: Way;
  kind: Kind;
  side: number;
  islands: number;
  seed: number;
}

/** The engine's `Maze`: the open sides as bits, 1 north, 2 east, 4 south, 8 west. */
export interface Maze {
  side: number;
  open: readonly number[];
  door: number;
  far_door: number;
}

/** The engine's `Walk`. */
export interface Walk {
  cells: readonly number[];
  turns: readonly number[];
  arrived: boolean;
}

/** The engine's `Facts`. */
export interface Facts {
  cells: number;
  passages: number;
  islands: number;
  dead_ends: number;
  shortest: number;
  lap_steps: number;
  lap_turns: number;
  drunk_mean: number | null;
  drunk_back: number | null;
  log10_mazes: number;
}

/** The engine's `Tally`. */
export interface Tally {
  arrived: number;
  median: number | null;
}

class Draws {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  below(n: number): number {
    this.state = (this.state + STEP) >>> 0;
    const s = this.state;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) * n) / TWO_32);
  }

  shuffled(items: number[]): number[] {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.below(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
}

export function mostIslands(side: number): number {
  return Math.min(MOST_ISLANDS, Math.floor(side / 2) - 1);
}

const whole = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;

function checkPlan(plan: Plan): void {
  if (!WAYS.includes(plan.way) || !KINDS.includes(plan.kind)) {
    throw new Error(`the way is one of ${WAYS.join()}, the maze one of ${KINDS.join()}`);
  }
  if (!whole(plan.side, LEAST_SIDE, MOST_SIDE)) {
    throw new Error(`the maze is ${LEAST_SIDE} to ${MOST_SIDE} cells wide`);
  }
  if (!whole(plan.islands, 0, mostIslands(plan.side))) throw new Error("so many islands do not fit into the maze");
  if (!whole(plan.seed, 0, TWO_32 - 1)) throw new Error("a seed is a whole number from 0 to 2³² − 1");
}

/** The neighbour that way, or −1 beyond the edge. */
export function beside(side: number, cell: number, way: number): number {
  const row = Math.floor(cell / side) + ROWS[way];
  const column = (cell % side) + COLUMNS[way];
  return row >= 0 && row < side && column >= 0 && column < side ? row * side + column : -1;
}

function join(side: number, sides: number[], cell: number, way: number): void {
  sides[cell] |= 1 << way;
  sides[beside(side, cell, way)] |= 1 << ((way + 2) % 4);
}

const empty = (side: number) => Array<number>(side * side).fill(0);

function longWays(side: number, draws: Draws): number[] {
  const sides = empty(side);
  const trail = [draws.below(side * side)];
  const reached = new Set(trail);
  while (trail.length > 0) {
    const at = trail[trail.length - 1];
    const fresh = SIDES.filter((w) => {
      const n = beside(side, at, w);
      return n >= 0 && !reached.has(n);
    });
    if (fresh.length === 0) {
      trail.pop();
      continue;
    }
    const way = fresh[draws.below(fresh.length)];
    join(side, sides, at, way);
    trail.push(beside(side, at, way));
    reached.add(trail[trail.length - 1]);
  }
  return sides;
}

/** The root of an item in a forest of parents, the path halved on the way. */
function rootOf(parents: number[], item: number): number {
  let at = item;
  while (parents[at] !== at) {
    parents[at] = parents[parents[at]];
    at = parents[at];
  }
  return at;
}

/** Every place between two neighbours, as `4·cell + way` with the way east or south. */
function between(side: number): number[] {
  return empty(side).flatMap((_, c) => [1, 2].filter((w) => beside(side, c, w) >= 0).map((w) => 4 * c + w));
}

function shortWays(side: number, draws: Draws): number[] {
  const sides = empty(side);
  const region = sides.map((_, i) => i);
  for (const wall of draws.shuffled(between(side))) {
    const cell = Math.floor(wall / 4);
    const way = wall % 4;
    const one = rootOf(region, cell);
    const other = rootOf(region, beside(side, cell, way));
    if (one !== other) {
      region[one] = other;
      join(side, sides, cell, way);
    }
  }
  return sides;
}

function evenWays(side: number, draws: Draws): number[] {
  const sides = empty(side);
  const inside = sides.map(() => false);
  inside[draws.below(side * side)] = true;
  const last = empty(side);
  for (let start = 0; start < side * side; start++) {
    let cell = start;
    while (!inside[cell]) {
      const at = cell;
      const ways = SIDES.filter((w) => beside(side, at, w) >= 0);
      last[at] = ways[draws.below(ways.length)];
      cell = beside(side, at, last[at]);
    }
    cell = start;
    while (!inside[cell]) {
      inside[cell] = true;
      join(side, sides, cell, last[cell]);
      cell = beside(side, cell, last[cell]);
    }
  }
  return sides;
}

/** The two posts a wall stands between, of the `side + 1` by `side + 1`. */
export function postsOf(side: number, wall: number): [number, number] {
  const cell = Math.floor(wall / 4);
  const far = (Math.floor(cell / side) + 1) * (side + 1) + (cell % side) + 1;
  return wall % 4 === 1 ? [far - side - 1, far] : [far - 1, far];
}

/** The walls inside the maze, as `4·cell + way` with the way east or south. */
export function wallsOf(side: number, open: readonly number[]): number[] {
  return between(side).filter((wall) => ((open[Math.floor(wall / 4)] >> (wall % 4)) & 1) === 0);
}

function breakWalls(side: number, sides: number[], islands: number, draws: Draws): void {
  const standing = wallsOf(side, sides);
  const wide = side + 1;
  // The outer wall holds its own posts.
  const held = Array.from({ length: wide * wide }, (_, post) =>
    post < wide || post >= side * wide || post % wide === 0 || post % wide === side ? 2 : 0,
  );
  for (const wall of standing) for (const post of postsOf(side, wall)) held[post] += 1;
  let left = islands;
  for (const wall of draws.shuffled(standing)) {
    if (left === 0) return;
    const [one, other] = postsOf(side, wall);
    if (held[one] > 1 && held[other] > 1) {
      held[one] -= 1;
      held[other] -= 1;
      left -= 1;
      join(side, sides, Math.floor(wall / 4), wall % 4);
    }
  }
}

const GROWN = { long: longWays, short: shortWays, even: evenWays };

export function maze(plan: Plan): Maze {
  checkPlan(plan);
  const { side } = plan;
  const draws = new Draws(plan.seed);
  const open = GROWN[plan.kind](side, draws);
  breakWalls(side, open, plan.islands, draws);
  return { side, open, door: draws.below(side), far_door: draws.below(side) };
}

/** The first and the last cell of a way: the heart, the door below, the door above. */
export function ends(m: Maze, way: Way): [number, number] {
  const heart = Math.floor(m.side / 2) * (m.side + 1);
  const door = (m.side - 1) * m.side + m.door;
  if (way === "out") return [heart, door];
  return way === "in" ? [door, heart] : [door, m.far_door];
}

/** For every post the lowest post its walls hang together with: 0 is the outer wall. */
export function wallGroups(m: Maze): number[] {
  const { side } = m;
  const wide = side + 1;
  const group = Array.from({ length: wide * wide }, (_, i) => i);
  const tie = (one: number, other: number) => {
    const a = rootOf(group, one);
    const b = rootOf(group, other);
    group[Math.max(a, b)] = Math.min(a, b);
  };
  for (let k = 0; k < side; k++) {
    tie(k, k + 1);
    tie(side * wide + k, side * wide + k + 1);
    tie(k * wide, (k + 1) * wide);
    tie(k * wide + side, (k + 1) * wide + side);
  }
  for (const wall of wallsOf(side, m.open)) tie(...postsOf(side, wall));
  return group.map((_, post) => rootOf(group, post));
}

export function isOpen(m: Maze, cell: number, way: number): boolean {
  return ((m.open[cell] >> way) & 1) === 1;
}

/** One step with the right hand on the wall: the next cell, the heading there, the turn (left counted up). */
function along(m: Maze, cell: number, heading: number): [number, number, number] {
  for (const turn of [-1, 0, 1, 2]) {
    const way = (heading - turn + 4) % 4;
    if (isOpen(m, cell, way)) return [beside(m.side, cell, way), way, turn];
  }
  throw new Error("a cell without a way out");
}

function hand(m: Maze, start: number, goal: number): Walk {
  if (start === goal) return { cells: [start], turns: [0], arrived: true };
  const [second, first, turned] = along(m, start, 0);
  let cell = second;
  let heading = first;
  let count = turned;
  const cells = [start, cell];
  const turns = [0, count];
  while (cell !== goal) {
    const at = cell;
    const [next, way, turn] = along(m, at, heading);
    if (at === start && way === first) {
      turns[turns.length - 1] += turn - turned;
      return { cells, turns, arrived: false };
    }
    cell = next;
    heading = way;
    count += turn;
    cells.push(cell);
    turns.push(count);
  }
  return { cells, turns, arrived: true };
}

function pledge(m: Maze, start: number, goal: number): Walk {
  let cell = start;
  let heading = 0;
  let count = 0;
  const cells = [start];
  const turns = [0];
  const since = new Set<number>();
  while (cell !== goal) {
    if (count === 0) since.clear();
    if (count === 0 && isOpen(m, cell, 0)) {
      heading = 0;
    } else {
      if (count === 0) {
        heading = 3;
        count = 1;
      }
      if (since.has(4 * cell + heading)) return { cells, turns, arrived: false };
      since.add(4 * cell + heading);
      const [, way, turn] = along(m, cell, heading);
      heading = way;
      count += turn;
    }
    cell = beside(m.side, cell, heading);
    cells.push(cell);
    turns.push(count);
  }
  return { cells, turns, arrived: true };
}

function marks(m: Maze, start: number, goal: number): Walk {
  const walked = new Set<number>();
  const first = new Map<number, number | null>([[start, null]]);
  let cell = start;
  let heading = 0;
  let turnBack = false;
  const cells = [start];
  while (cell !== goal) {
    const at = cell;
    const unmarked = [1, 0, 3, 2]
      .map((t) => (heading + t) % 4)
      .filter(
        (w) => isOpen(m, at, w) && !walked.has(4 * at + w) && !walked.has(4 * beside(m.side, at, w) + ((w + 2) % 4)),
      );
    const way: number | null | undefined = turnBack ? (heading + 2) % 4 : (unmarked[0] ?? first.get(at));
    if (way == null) return { cells, turns: [], arrived: false };
    walked.add(4 * at + way);
    cell = beside(m.side, at, way);
    heading = way;
    const back: number = (way + 2) % 4;
    turnBack = first.has(cell) && !walked.has(4 * cell + back);
    if (!first.has(cell)) first.set(cell, back);
    cells.push(cell);
  }
  return { cells, turns: [], arrived: true };
}

function drunk(m: Maze, start: number, goal: number, seed: number): Walk {
  const draws = new Draws(seed);
  const ways = m.open.map((bits) => SIDES.filter((w) => (bits >> w) & 1));
  const cells = [start];
  let cell = start;
  while (cell !== goal && cells.length <= MOST_STEPS) {
    cell = beside(m.side, cell, ways[cell][draws.below(ways[cell].length)]);
    cells.push(cell);
  }
  return { cells, turns: [], arrived: cell === goal };
}

/** How many steps every cell is from the start: water that goes one cell a step, everywhere at once. */
export function flood(m: Maze, start: number): number[] {
  const far = m.open.map(() => -1);
  far[start] = 0;
  const queue = [start];
  for (const cell of queue) {
    for (const way of SIDES) {
      if (!isOpen(m, cell, way)) continue;
      const n = beside(m.side, cell, way);
      if (far[n] >= 0) continue;
      far[n] = far[cell] + 1;
      queue.push(n);
    }
  }
  return far;
}

function water(m: Maze, start: number, goal: number): Walk {
  const far = flood(m, start);
  const cells = [goal];
  let at = goal;
  while (at !== start) {
    const here = at;
    const way = SIDES.find((w) => isOpen(m, here, w) && far[beside(m.side, here, w)] === far[here] - 1);
    if (way === undefined) throw new Error("no way back to the start");
    at = beside(m.side, here, way);
    cells.push(at);
  }
  return { cells: cells.reverse(), turns: [], arrived: true };
}

/** A maze by one of the ways; the drunkard draws from the seed. */
export function walk(m: Maze, way: Way, method: Method, seed: number): Walk {
  const [start, goal] = ends(m, way);
  if (method === "drunk") return drunk(m, start, goal, seed);
  return { hand, pledge, marks, water }[method](m, start, goal);
}

/** The drunkard's mean steps in a maze without a loop. */
function drunkMean(m: Maze, start: number, goal: number): number {
  const path = water(m, start, goal).cells;
  const seen = new Set(path);
  let total = 0;
  let behind = 0;
  for (const here of path.slice(0, -1)) {
    const branch = [here];
    for (const cell of branch) {
      for (const way of SIDES) {
        const n = beside(m.side, cell, way);
        if (!isOpen(m, cell, way) || seen.has(n)) continue;
        seen.add(n);
        branch.push(n);
        behind += 1;
      }
    }
    total += 2 * behind + 1;
    behind += 1;
  }
  return total;
}

function log10Mazes(side: number): number {
  let total = -2 * Math.log10(side);
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) {
      if (i || j) {
        total += Math.log10(4 - 2 * Math.cos((Math.PI * i) / side) - 2 * Math.cos((Math.PI * j) / side));
      }
    }
  }
  return total;
}

const deadEnds = (m: Maze) => m.open.filter((bits) => bits === 1 || bits === 2 || bits === 4 || bits === 8).length;

export function facts(plan: Plan): Facts {
  const m = maze(plan);
  const [start, goal] = ends(m, plan.way);
  const passages = m.open.reduce((sum, bits) => sum + SIDES.filter((w) => (bits >> w) & 1).length, 0) / 2;
  const lap = hand(m, start, -1);
  const out = passages === m.side ** 2 - 1 ? drunkMean(m, start, goal) : null;
  return {
    cells: m.side ** 2,
    passages,
    islands: passages - m.side ** 2 + 1,
    dead_ends: deadEnds(m),
    shortest: flood(m, start)[goal],
    lap_steps: lap.cells.length - 1,
    lap_turns: lap.turns[lap.turns.length - 1],
    drunk_mean: out,
    drunk_back: out === null ? null : out + drunkMean(m, goal, start),
    log10_mazes: log10Mazes(m.side),
  };
}

/** The mazes compared: the same plan from the seeds 0 to 49. */
const others = (plan: Plan): Plan[] => Array.from({ length: COMPARED }, (_, seed) => ({ ...plan, seed }));

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const half = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[half] : (ordered[half - 1] + ordered[half]) / 2;
}

/** Every way through the same fifty mazes of the plan's sort, whatever its own seed. */
export function tally(plan: Plan): Record<Method, Tally> {
  checkPlan(plan);
  const steps: Record<Method, number[]> = { hand: [], pledge: [], marks: [], drunk: [], water: [] };
  for (const other of others(plan)) {
    const m = maze(other);
    for (const method of METHODS) {
      const { cells, arrived } = walk(m, plan.way, method, other.seed);
      if (arrived) steps[method].push(cells.length - 1);
    }
  }
  const of = (found: number[]): Tally => ({ arrived: found.length, median: median(found) });
  return {
    hand: of(steps.hand),
    pledge: of(steps.pledge),
    marks: of(steps.marks),
    drunk: of(steps.drunk),
    water: of(steps.water),
  };
}

/** The share of the fifty mazes in which the hand gets there: with no island, with one and so on. */
export function handShare(plan: Plan): number[] {
  return Array.from({ length: mostIslands(plan.side) + 1 }, (_, islands) => {
    const arrived = others({ ...plan, islands }).filter((p) => walk(maze(p), p.way, "hand", 0).arrived);
    return arrived.length / COMPARED;
  });
}

/** The share of dead ends among the cells of the fifty mazes. */
export function deadEndShare(plan: Plan): number {
  checkPlan(plan);
  return others(plan).reduce((sum, p) => sum + deadEnds(maze(p)), 0) / (COMPARED * plan.side ** 2);
}

/** The number of perfect mazes itself, where it stays below a million million. */
export function mazesOf(side: number): number | null {
  const exponent = log10Mazes(side);
  return exponent < 12 ? Math.round(10 ** exponent) : null;
}
