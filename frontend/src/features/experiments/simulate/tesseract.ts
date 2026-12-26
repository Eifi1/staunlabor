/**
 * The shadow of a four-dimensional cube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hypercube.py`, the turned corners, their shadows and the volumes of the cells' shadows,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the body turns at sixty frames a second. Closed forms, no time loop. Lengths are in edges, volumes in cubed edges. A
 * change to the model is made in Python first.
 */

type Range = readonly [number, number];
export type Light = "lamp" | "sun";
export type Pose = "cell" | "face" | "edge" | "corner";
export type Point3 = readonly [number, number, number];
type Point4 = readonly [number, number, number, number];

export const TURN_DEG: Range = [0, 360];
export const TILT_DEG: Range = [0, 90];
export const LAMP: Range = [1.5, 4];
/** The three turns, degrees, that bring a cell, a face, an edge or a corner under the lamp. */
export const POSES: Record<Pose, Point3> = {
  cell: [0, 0, 0],
  face: [45, 0, 0],
  edge: [45, (180 / Math.PI) * Math.asin(1 / Math.sqrt(3)), 0],
  corner: [45, (180 / Math.PI) * Math.asin(1 / Math.sqrt(3)), 30],
};

const AXES = [0, 1, 2, 3] as const;
const bit = (n: number, axis: number) => ((n >> axis) & 1) - 0.5;
/** The corners; bit 0 of a corner's number is x, bit 1 y, bit 2 z, bit 3 w. A has the numbers from 8 on, B those below. */
export const CORNERS: readonly Point4[] = Array.from({ length: 16 }, (_, n): Point4 => [
  bit(n, 0),
  bit(n, 1),
  bit(n, 2),
  bit(n, 3),
]);
/** The edges: two corners whose numbers differ in one bit. */
export const EDGES: readonly (readonly [number, number])[] = AXES.flatMap((axis) =>
  CORNERS.flatMap((_, n) => ((n >> axis) & 1 ? [] : [[n, n | (1 << axis)] as const])),
);
/** A cube cut into six tetrahedra along its diagonal: the order in which each walks the three directions, and its sense. */
const WALKS: readonly (readonly [Point3, number])[] = [
  [[0, 1, 2], 1],
  [[0, 2, 1], -1],
  [[1, 0, 2], -1],
  [[1, 2, 0], 1],
  [[2, 0, 1], 1],
  [[2, 1, 0], -1],
];
const EDGE_ON = 1e-9;

/** The engine's `Setup`: the three turns, degrees, in the planes x–w, y–w and z–w; the lamp's height, in edges; the light. */
export interface Setup {
  turn_deg: number;
  second_deg: number;
  third_deg: number;
  lamp: number;
  light: Light;
}

/** The engine's `Figures`: the volumes of the shadows of A and B, negative where turned away from the lamp, and of the whole; how many
 *  cells face the lamp; how high A's middle is, as a share of what it can be; the first turn at which A's shadow is flat. */
export interface TesseractFigures {
  cell_a: number;
  cell_b: number;
  whole: number;
  facing: number;
  height_a: number;
  flat_deg: number | null;
}

const outside = (value: number, [low, high]: Range) => !(value >= low && value <= high);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (s.light !== "lamp" && s.light !== "sun") throw new Error("the light is a lamp or the sun");
  if (outside(s.turn_deg, TURN_DEG)) throw new Error("the first turn is 0 to 360 degrees");
  if (outside(s.second_deg, TILT_DEG) || outside(s.third_deg, TILT_DEG)) {
    throw new Error("the second and the third turn are 0 to 90 degrees");
  }
  if (outside(s.lamp, LAMP)) throw new Error("the lamp is 1.5 to 4 edges above the centre");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function spun(u: number, w: number, deg: number): readonly [number, number] {
  const angle = radians(deg);
  return [u * Math.cos(angle) - w * Math.sin(angle), u * Math.sin(angle) + w * Math.cos(angle)];
}

function turn(s: Setup, point: Point4): Point4 {
  const [x, afterFirst] = spun(point[0], point[3], s.turn_deg);
  const [y, afterSecond] = spun(point[1], afterFirst, s.second_deg);
  const [z, w] = spun(point[2], afterSecond, s.third_deg);
  return [x, y, z, w];
}

/** How many times as far from the middle the shadow of a point at height `w` lies. */
const spread = (s: Setup, w: number) => (s.light === "sun" ? 1 : s.lamp / (s.lamp - w));

/** The shadows of the sixteen corners, in the space through the body's centre. */
export function shadow(s: Setup): Point3[] {
  check(s);
  return CORNERS.map((corner) => {
    const [x, y, z, w] = turn(s, corner);
    const by = spread(s, w);
    return [x * by, y * by, z * by];
  });
}

/** A common cube under the same light with the first two turns: its corners (x, y, height; bit 2 of the number is the height) and
 *  their shadows on a sheet through its centre. */
export function cube(s: Setup): { body: Point3[]; flat: (readonly [number, number])[] } {
  check(s);
  const body = Array.from({ length: 8 }, (_, n): Point3 => {
    const [x, afterFirst] = spun(bit(n, 0), bit(n, 2), s.turn_deg);
    const [y, w] = spun(bit(n, 1), afterFirst, s.second_deg);
    return [x, y, w];
  });
  return { body, flat: body.map(([x, y, w]) => [x * spread(s, w), y * spread(s, w)] as const) };
}

/** A tetrahedron's volume, positive if the ways from a to b, c and d are a right-handed system in this order. */
function tetrahedron(a: Point3, b: Point3, c: Point3, d: Point3): number {
  const [u, v, w] = [b, c, d].map((p) => [p[0] - a[0], p[1] - a[1], p[2] - a[2]]);
  const across = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
  return (u[0] * across[0] + u[1] * across[1] + u[2] * across[2]) / 6;
}

/** The signed volume of a cell's shadow: the cell at the end `side` (0 or 1) of the direction `axis`. */
function cell(places: readonly Point3[], axis: number, side: number): number {
  const others = AXES.filter((other) => other !== axis).map((other) => 1 << other);
  let total = 0;
  for (const [walk, sense] of WALKS) {
    const first = side << axis;
    const second = first + others[walk[0]];
    const third = second + others[walk[1]];
    const last = third + others[walk[2]];
    total += sense * tetrahedron(places[first], places[second], places[third], places[last]);
  }
  // The three directions left over are a right- or a left-handed system by turns, and the two ends look opposite ways.
  return (axis + side) % 2 === 0 ? total : -total;
}

/** The first turn at which the lamp lies in A's own space. */
function flatDeg(s: Setup): number | null {
  const lean = Math.cos(radians(s.second_deg)) * Math.cos(radians(s.third_deg));
  const needed = s.light === "sun" ? 0 : 1 / (2 * s.lamp);
  return needed < lean && lean > EDGE_ON ? (180 / Math.PI) * Math.acos(needed / lean) : null;
}

/** The page's numbers. */
export function figures(s: Setup): TesseractFigures {
  const places = shadow(s);
  const cells = AXES.flatMap((axis) => [cell(places, axis, 0), cell(places, axis, 1)]);
  const facing = cells.filter((volume) => volume > EDGE_ON);
  return {
    cell_a: cells[7],
    cell_b: cells[6],
    whole: facing.reduce((sum, volume) => sum + volume, 0),
    facing: facing.length,
    height_a: 2 * turn(s, [0, 0, 0, 0.5])[3],
    flat_deg: flatDeg(s),
  };
}
