/**
 * The flying buttress, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/flying_buttress.py` — the line of
 * thrust in a pier or a wall, the crack behind it, and the push at which the stone topples or slides — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the push and the stone, and the line follows at once. Closed forms and halvings, no time loop. A change to
 * the model is made in Python first.
 */

export type Way = "arm" | "wall";
type Outcome = "whole" | "cracked" | "topples" | "slides";

const STONE_KN_M3 = 18;
export const ARM_KN = 408;
export const ARM_SPAN_M = 9;
const FRICTION = 0.75;
export const ARM_FALL_M = 5;
export const TOP_M = 2;
const PIER_WIDE_M = 1.5;
const BAY_M = 8;
const VAULT_RATIO = 64 / 39;

const HALVINGS = 60;
const MOST_KN = 1e5;
const LEVELS = 40;
/** The depths, m, over which one and the same stone is spread. */
export const TURNED_M: readonly number[] = Array.from({ length: 13 }, (_, k) => (k + 2) / 2);

/** The engine's `Setup`: the push, the arm's foot, the pier's depth, the pinnacle, the wall's thickness, and what takes the push. */
export interface Setup {
  thrust_kn: number;
  foot_m: number;
  depth_m: number;
  pinnacle_kn: number;
  wall_m: number;
  way: Way;
}

/** The engine's `Block`. */
interface Block {
  depth: number;
  height: number;
  top: number;
  stone: number;
  middle: number;
  edge: number;
  share: number;
}

/** The engine's `Crack`: how far below the block's top it begins, and how much bearing depth is lost a metre. */
interface Crack {
  below: number;
  rate: number;
}

/** The engine's `ButtressFigures`. */
export interface ButtressFigures {
  outcome: Outcome;
  bears_kn: number;
  solid_kn: number;
  slide_kn: number | null;
  least_m: number | null;
  crack_m: number | null;
  leaves_m: number | null;
  bearing_m: number;
  top_deg: number;
  ground_deg: number;
  ground_kn: number;
  line: [number, number][];
  turned_kn: number[];
}

const BOUNDS = {
  thrust_kn: [250, 800],
  foot_m: [8, 25],
  depth_m: [2, 8],
  pinnacle_kn: [0, 600],
  wall_m: [0.5, 6],
} as const;

/** The engine's refusals. */
function checkSetup(setup: Setup): void {
  for (const name of ["thrust_kn", "foot_m", "depth_m", "pinnacle_kn", "wall_m"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(setup[name] >= least && setup[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (setup.way !== "arm" && setup.way !== "wall") throw new Error("the push is taken by one of these: arm, wall");
}

const weight = (block: Block, thrust: number, below: number) =>
  block.stone * block.depth * below + block.middle + block.edge + block.share * thrust;

/** Where the line of thrust comes within a third of the outer edge, if above the ground. */
function crackOf(block: Block, thrust: number): Crack | null {
  const b = block.depth;
  const narrowing = thrust - (block.stone * b ** 2) / 6;
  if (narrowing <= 0) return null;
  const edge = block.edge + block.share * thrust;
  const below = ((block.middle * b) / 6 + (2 * edge * b) / 3 + thrust * block.top) / narrowing;
  if (below >= block.top + block.height) return null;
  return { below, rate: (3 * thrust - (block.stone * b ** 2) / 2) / weight(block, thrust, below) };
}

/** The depth that still bears at a level; naught or less where the line of thrust has left the stone. */
function bearingAt(block: Block, crack: Crack | null, below: number): number {
  if (crack === null || below <= crack.below) return block.depth;
  return block.depth - crack.rate * (below - crack.below);
}

const stands = (block: Block, thrust: number) => bearingAt(block, crackOf(block, thrust), block.top + block.height) > 0;

/** Halves the span from `low` to `high` as often as the engine; `lower` says whether the middle becomes its lower end. */
function halve(low: number, high: number, lower: (middle: number) => boolean): [number, number] {
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (lower(middle)) low = middle;
    else high = middle;
  }
  return [low, high];
}

/** The push at which the cracking block topples. */
const topplesAt = (block: Block) => halve(0, MOST_KN, (thrust) => stands(block, thrust))[0];

/** The push that would topple the block if it held together. */
function solidTopplesAt(block: Block): number {
  const b = block.depth;
  const stone = block.stone * b * (block.top + block.height);
  return (((stone + block.middle) * b) / 2 + block.edge * b) / (block.height - block.share * b);
}

/** The push at which the stone above slides; none if the push brings enough weight of its own. */
function slidesAt(block: Block): number | null {
  const grip = 1 - FRICTION * block.share;
  return grip <= 0 ? null : (FRICTION * weight(block, 0, block.top)) / grip;
}

const pier = (setup: Setup, depth: number, wide: number): Block => ({
  depth,
  height: setup.foot_m,
  top: TOP_M,
  stone: STONE_KN_M3 * wide,
  middle: setup.pinnacle_kn,
  edge: ARM_KN / 2,
  share: ARM_FALL_M / ARM_SPAN_M,
});

const wall = (setup: Setup, depth: number): Block => ({
  depth,
  height: setup.foot_m + ARM_FALL_M,
  top: TOP_M,
  stone: STONE_KN_M3 * BAY_M,
  middle: 0,
  edge: 0,
  share: VAULT_RATIO,
});

/** The largest push, whichever comes first: toppling or sliding. */
const bears = (block: Block) => Math.min(topplesAt(block), slidesAt(block) ?? Number.POSITIVE_INFINITY);

const taker = (setup: Setup, depth: number) =>
  setup.way === "arm" ? pier(setup, depth, PIER_WIDE_M) : wall(setup, depth);

/** The least depth up to 8 m at which the push is borne. */
function leastDepth(setup: Setup): number | null {
  const high = BOUNDS.depth_m[1];
  const holds = (depth: number) => {
    const block = taker(setup, depth);
    return stands(block, setup.thrust_kn) && setup.thrust_kn < (slidesAt(block) ?? Number.POSITIVE_INFINITY);
  };
  return holds(high) ? halve(0, high, (depth) => !holds(depth))[1] : null;
}

/** The line of thrust from the push down to `end` below the top: height above the ground, distance from the outer edge. */
function lineOf(block: Block, thrust: number, crack: Crack | null, end: number): [number, number][] {
  const b = block.depth;
  const edge = block.edge + block.share * thrust;
  return Array.from({ length: LEVELS + 1 }, (_, k) => {
    const below = block.top + ((end - block.top) * k) / LEVELS;
    const above = block.top + block.height - below;
    if (crack !== null && below > crack.below) return [above, Math.max(0, bearingAt(block, crack, below)) / 3];
    const middle = ((block.stone * b * below + block.middle) * b) / 2;
    return [above, (middle + edge * b - thrust * (below - block.top)) / weight(block, thrust, below)];
  });
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): ButtressFigures {
  checkSetup(setup);
  const push = setup.thrust_kn;
  const block = taker(setup, setup.way === "arm" ? setup.depth_m : setup.wall_m);
  const whole = block.top + block.height;
  const crack = crackOf(block, push);
  const bearing = bearingAt(block, crack, whole);
  const slide = slidesAt(block);
  let outcome: Outcome = crack === null ? "whole" : "cracked";
  let leaves: number | null = null;
  if (slide !== null && push >= slide) outcome = "slides";
  if (crack !== null && bearing <= 0) {
    outcome = "topples";
    leaves = whole - crack.below - block.depth / crack.rate;
  }
  const ground = weight(block, push, whole);
  const area = PIER_WIDE_M * setup.depth_m;
  const degrees = (down: number) => (Math.atan2(push, down) * 180) / Math.PI;
  return {
    outcome,
    bears_kn: bears(block),
    solid_kn: solidTopplesAt(block),
    slide_kn: slide,
    least_m: leastDepth(setup),
    crack_m: crack === null ? null : whole - crack.below,
    leaves_m: leaves,
    bearing_m: Math.max(0, bearing),
    top_deg: degrees(weight(block, push, block.top)),
    ground_deg: degrees(ground),
    ground_kn: ground,
    line: lineOf(block, push, crack, leaves === null ? whole : whole - leaves),
    turned_kn: TURNED_M.map((depth) => bears(pier(setup, depth, area / depth))),
  };
}
