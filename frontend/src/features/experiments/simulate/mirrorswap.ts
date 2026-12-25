/**
 * What a mirror swaps, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/mirror_reversal.py`: where
 * the image's hand, head and nose point, where yours do once you have turned, and the direction that stays reversed, held to it
 * by `simulate.test.ts`.
 *
 * Why here: the figures answer every slider and the running turn. A change to the model is made in Python first.
 */

export type Mirror = "wall" | "floor" | "side" | "corner";
export type Turn = "round" | "over";
export const MIRRORS = ["wall", "floor", "side", "corner"] as const;
export const TURNS = ["round", "over"] as const;
/** `x` to your right, `y` up, `z` the way you look. */
export type Vector = readonly [number, number, number];
/** Its columns are where the hand, the head and the nose point. */
export type Matrix = readonly [Vector, Vector, Vector];

export const JOINT_DEG = [0, 90] as const;
export const ANGLE_DEG = [0, 180] as const;

/** Where single mirrors reverse: the direction at right angles to them. */
const NORMALS: Record<Exclude<Mirror, "corner">, Vector> = { wall: [0, 0, 1], floor: [0, 1, 0], side: [1, 0, 0] };

/** The engine's `Pose`: the mirror, the two mirrors' joint from upright, degrees, how you turn and by how much, degrees. */
export interface Pose {
  mirror: Mirror;
  joint_deg: number;
  turn: Turn;
  angle_deg: number;
}

/** The engine's `PoseFigures`. */
export interface PoseFigures {
  image: Matrix;
  turned: Matrix;
  head_deg: number;
  nose_deg: number;
  hand_deg: number;
  determinant: number;
  swapped: Vector | null;
  sight_deg: number | null;
}

/** The engine's `Pose.__post_init__`. */
function check(pose: Pose): void {
  if (!MIRRORS.includes(pose.mirror))
    throw new Error("the mirror is on the wall, on the floor, at the side or a corner of two");
  if (!TURNS.includes(pose.turn)) throw new Error("you walk round or go over");
  const bounds: [number, readonly [number, number], string][] = [
    [pose.joint_deg, JOINT_DEG, "the joint is 0 to 90 degrees from upright"],
    [pose.angle_deg, ANGLE_DEG, "you turn by 0 to 180 degrees"],
  ];
  for (const [value, [low, high], says] of bounds) if (!(value >= low && value <= high)) throw new Error(says);
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (angle: number) => (angle * 180) / Math.PI;
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const columns = (m: Matrix): Matrix => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];

function times(a: Matrix, b: Matrix): Matrix {
  const c = columns(b);
  const row = (r: Vector): Vector => [dot(r, c[0]), dot(r, c[1]), dot(r, c[2])];
  return [row(a[0]), row(a[1]), row(a[2])];
}

/** The engine's `_reflection`. */
const reflection = ([x, y, z]: Vector): Matrix => [
  [1 - 2 * x * x, -2 * x * y, -2 * x * z],
  [-2 * y * x, 1 - 2 * y * y, -2 * y * z],
  [-2 * z * x, -2 * z * y, 1 - 2 * z * z],
];

/** The engine's `_image`. */
function imageOf(pose: Pose): Matrix {
  if (pose.mirror !== "corner") return reflection(NORMALS[pose.mirror]);
  const joint = radians(pose.joint_deg);
  const half = Math.SQRT1_2;
  const across = half * Math.cos(joint);
  const up = -half * Math.sin(joint);
  return times(reflection([-across, -up, half]), reflection([across, up, half]));
}

/** The engine's `_turned`. */
function turnedBy(pose: Pose): Matrix {
  const c = Math.cos(radians(pose.angle_deg));
  const s = Math.sin(radians(pose.angle_deg));
  if (pose.turn === "round")
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  return [
    [1, 0, 0],
    [0, c, s],
    [0, -s, c],
  ];
}

/** The engine's `_between_deg`. */
function betweenDeg(a: Vector, b: Vector): number {
  const across = cross(a, b);
  return degrees(Math.atan2(Math.sqrt(dot(across, across)), dot(a, b)));
}

/** The engine's `_reversed_line`. */
function reversedLine(a: Matrix): Vector | null {
  if (dot(a[0], cross(a[1], a[2])) > 0) return null;
  const cosine = (a[0][0] + a[1][1] + a[2][2] + 1) / 2;
  if (1 + cosine < 1e-9) return null;
  const square = times(a, a);
  const row = ([0, 1, 2] as const)
    .map((i): Vector => {
      const at = (j: 0 | 1 | 2) => square[i][j] - 2 * cosine * a[i][j] + (i === j ? 1 : 0);
      return [at(0), at(1), at(2)];
    })
    .reduce((longest, next) => (dot(next, next) > dot(longest, longest) ? next : longest));
  let long = Math.sqrt(dot(row, row));
  if ((row.find((value) => Math.abs(value) > 1e-9 * long) ?? 0) < 0) long = -long;
  return [row[0] / long, row[1] / long, row[2] / long];
}

/** The engine's `figures`. */
export function figures(pose: Pose): PoseFigures {
  check(pose);
  const image = imageOf(pose);
  const turned = turnedBy(pose);
  const seen = columns(image);
  const own = columns(turned);
  const swapped = reversedLine(times(image, own));
  return {
    image,
    turned,
    head_deg: betweenDeg(seen[1], own[1]),
    nose_deg: betweenDeg(seen[2], own[2]),
    hand_deg: betweenDeg(seen[0], own[0]),
    determinant: dot(image[0], cross(image[1], image[2])),
    swapped,
    sight_deg: swapped === null ? null : degrees(Math.atan2(Math.hypot(swapped[0], swapped[1]), Math.abs(swapped[2]))),
  };
}
