/**
 * Caraway and mint, mirrored, in the browser: a port of
 * `backend/staunlabor/domain/experiments/mirror_molecules.py` — four neighbours round a carbon
 * atom, their image in the mirror, how much of it lies on the original as it is turned — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the picture follows the reader's finger at sixty frames a second. A change to the
 * model is made in Python first.
 */

export type Vec3 = readonly [number, number, number];
export type MoleculeName = "carvone" | "alanine" | "glycine";
export type RightOne = "mirror" | "copy";

/** How the right molecule is turned, °: about its upright axis, towards the reader, in the picture's plane. */
export interface Pose {
  turn_deg: number;
  tilt_deg: number;
  roll_deg: number;
}

export interface Setup extends Pose {
  molecule: MoleculeName;
  right: RightOne;
}

interface MirrorFigures {
  /** Whether each ball of the right molecule lies on a like one of the left, and how many do. */
  fitting: boolean[];
  fits: number;
  /** The root mean square of the ways to the like places, in bond lengths. */
  apart: number;
  /** The triple products; none where two neighbours are alike. */
  left_hand: number | null;
  right_hand: number | null;
}

const WIDE = (2 * Math.sqrt(2)) / 3;
/** The corners, right, up and towards the reader: up, to the front, back left, back right. */
export const CORNERS: readonly Vec3[] = [
  [0, 1, 0],
  [0, -1 / 3, WIDE],
  [(-WIDE * Math.sqrt(3)) / 2, -1 / 3, -WIDE / 2],
  [(WIDE * Math.sqrt(3)) / 2, -1 / 3, -WIDE / 2],
];
/** The neighbours' ranks at the four corners, in the left molecule; alike neighbours share a rank. */
export const MOLECULES: Readonly<Record<MoleculeName, readonly number[]>> = {
  carvone: [4, 1, 2, 3],
  alanine: [4, 1, 2, 3],
  glycine: [3, 1, 2, 3],
};
/** A ball counts as lying on its like within this angle, °. */
export const NEAR_DEG = 20;
export const MOST_TURN_DEG = 180;
export const MOST_TILT_DEG = 90;

const FOUR = [0, 1, 2, 3];
/** Every order of the four corners, as Python's `permutations` has them. */
const EVERY_ORDER: readonly number[][] = FOUR.flatMap((a) =>
  FOUR.flatMap((b) => FOUR.flatMap((c) => FOUR.map((d) => [a, b, c, d]))),
).filter((order) => new Set(order).size === 4);

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function check({ molecule, right, turn_deg, tilt_deg, roll_deg }: Setup): void {
  if (!(molecule in MOLECULES)) throw new Error(`the molecule is one of ${Object.keys(MOLECULES).join(", ")}`);
  if (right !== "mirror" && right !== "copy") throw new Error("on the right stands the mirror image or a copy");
  if (![turn_deg, roll_deg].every((angle) => Math.abs(angle) <= MOST_TURN_DEG))
    throw new Error("turn and roll by at most 180° either way");
  if (!(Math.abs(tilt_deg) <= MOST_TILT_DEG)) throw new Error("tilt by at most 90° either way");
}

/** Where the right molecule's four neighbours stand before it is turned. */
export function image(right: RightOne): Vec3[] {
  return CORNERS.map(([x, y, z]) => [right === "mirror" ? -x : x, y, z]);
}

/** A direction after the turn about the upright axis, the tilt towards the reader and the roll. */
export function turned([x0, y0, z0]: Vec3, { turn_deg, tilt_deg, roll_deg }: Pose): Vec3 {
  const [a, b, c] = [radians(turn_deg), radians(tilt_deg), radians(roll_deg)];
  const x = x0 * Math.cos(a) + z0 * Math.sin(a);
  const z1 = z0 * Math.cos(a) - x0 * Math.sin(a);
  const y = y0 * Math.cos(b) - z1 * Math.sin(b);
  const z = z1 * Math.cos(b) + y0 * Math.sin(b);
  return [x * Math.cos(c) - y * Math.sin(c), y * Math.cos(c) + x * Math.sin(c), z];
}

/** The pose that takes each corner `i` to the corner `order[i]`. */
function grip(order: readonly number[]): Pose {
  const entry = (row: number, column: number) => {
    const sum = order.reduce((total, to, i) => total + CORNERS[to][row] * CORNERS[i][column], 0);
    return Math.abs(0.75 * sum) < 1e-12 ? 0 : 0.75 * sum;
  };
  return {
    // `0 −`, not a minus sign: −0 would come out as −180° where 180° is meant.
    turn_deg: degrees(Math.atan2(0 - entry(2, 0), entry(2, 2))),
    tilt_deg: degrees(Math.asin(Math.max(-1, Math.min(1, entry(2, 1))))),
    roll_deg: degrees(Math.atan2(0 - entry(0, 1), entry(1, 1))),
  };
}

const even = (order: readonly number[]) =>
  order.flatMap((a, i) => order.slice(i + 1).filter((b) => a > b)).length % 2 === 0;

/** The twelve rotations that lay a tetrahedron on itself; the first is none. */
export const GRIPS: readonly Pose[] = EVERY_ORDER.filter(even).map(grip);

/** The triple product of the directions to the neighbours 1, 2 and 3; none if two are alike. */
function hand(ranks: readonly number[], places: readonly Vec3[]): number | null {
  if (new Set(ranks).size < 4) return null;
  const [a, b, c] = [1, 2, 3].map((rank) => places[ranks.indexOf(rank)]);
  return dot(a, [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]]);
}

/** What of the right molecule, turned so, lies on the left one. */
export function figures(setup: Setup): MirrorFigures {
  check(setup);
  const ranks = MOLECULES[setup.molecule];
  const places = image(setup.right).map((p) => turned(p, setup));
  const near = Math.cos(radians(NEAR_DEG));
  const fitting = places.map((place, i) =>
    CORNERS.some((corner, j) => ranks[i] === ranks[j] && dot(place, corner) >= near),
  );
  const squares = EVERY_ORDER.filter((order) => order.every((j, i) => ranks[i] === ranks[j])).map((order) =>
    order.reduce((sum, j, i) => sum + places[i].reduce((way, v, axis) => way + (v - CORNERS[j][axis]) ** 2, 0), 0),
  );
  return {
    fitting,
    fits: fitting.filter(Boolean).length,
    apart: Math.sqrt(Math.min(...squares) / 4),
    left_hand: hand(ranks, CORNERS),
    right_hand: hand(ranks, places),
  };
}

/** In how many of the twelve grips none, one, two, three and four neighbours fit. */
export function tally(molecule: MoleculeName, right: RightOne): number[] {
  const fits = GRIPS.map((pose) => figures({ molecule, right, ...pose }).fits);
  return [0, 1, 2, 3, 4].map((number) => fits.filter((n) => n === number).length);
}
