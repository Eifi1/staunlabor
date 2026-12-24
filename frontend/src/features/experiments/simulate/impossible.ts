/**
 * The triangle that cannot be, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/impossible_figure.py` — the three beams, the eye
 * round them, the gap its picture shows and the faces in the order they cover each other —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the view with a hand, and the drawing follows at 60 frames a
 * second. A change to the model is made in Python first.
 */

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
export const BEAM_M = 1.0;
export const HALF_M = (Math.sqrt(3) * BEAM_M) / 2;
export const TURN_MOST_DEG = 180.0;
export const TILT_MOST_DEG = 45.0;
export const THICK_CM = [6.0, 20.0] as const;
export const DISTANCE_M = [4.0, 60.0] as const;
export const ON_LINE_DEG = 0.25;
const HALVINGS = 60;

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];

const [R2, R3, R6] = [Math.sqrt(2), Math.sqrt(3), Math.sqrt(6)];
const SPOT: Vec3 = [1 / R3, 1 / R3, 1 / R3];
const RIGHT: Vec3 = [-1 / R6, 2 / R6, -1 / R6];
const UP: Vec3 = [-1 / R2, 0, 1 / R2];
export const MIDDLE: Vec3 = [BEAM_M / 2, BEAM_M / 2, BEAM_M / 2];
export const CORNERS: readonly Vec3[] = [
  [0, 0, 0],
  [BEAM_M, 0, 0],
  [BEAM_M, BEAM_M, 0],
  [BEAM_M, BEAM_M, BEAM_M],
];

/** The engine's `View`. */
export interface View {
  turn_deg: number;
  tilt_deg: number;
  thick_cm: number;
  distance_m: number;
}

/** The engine's `ImpossibleFigures`. */
export interface ImpossibleFigures {
  off_deg: number;
  gap_m: number;
  apart_m: number;
  thicker: number;
  room_m: number;
  corner_deg: number;
}

export type Tone = "x" | "y" | "z" | "cut";

/** The engine's `Face`: a visible face in the picture, its outline and those of its sides that are edges. */
export interface Face {
  tone: Tone;
  outline: Vec2[];
  edges: [Vec2, Vec2][];
}

/** The engine's `View.__post_init__`: the same bounds, the same refusals. */
export function checkView(v: View): void {
  const bounds = [
    ["turn_deg", v.turn_deg, -TURN_MOST_DEG, TURN_MOST_DEG],
    ["tilt_deg", v.tilt_deg, -TILT_MOST_DEG, TILT_MOST_DEG],
    ["thick_cm", v.thick_cm, ...THICK_CM],
    ["distance_m", v.distance_m, ...DISTANCE_M],
  ] as const;
  for (const [name, value, low, high] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is from ${low} to ${high}`);
  }
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const mix = (a: number, p: Vec3, b: number, q: Vec3): Vec3 => [
  a * p[0] + b * q[0],
  a * p[1] + b * q[1],
  a * p[2] + b * q[2],
];

/** The picture's right and up, and the way to the eye. */
export function frame(view: View): [Vec3, Vec3, Vec3] {
  const [turn, tilt] = [view.turn_deg * RAD, view.tilt_deg * RAD];
  const level = mix(Math.cos(turn), SPOT, Math.sin(turn), RIGHT);
  const right = mix(Math.cos(turn), RIGHT, -Math.sin(turn), SPOT);
  return [right, mix(Math.cos(tilt), UP, -Math.sin(tilt), level), mix(Math.cos(tilt), level, Math.sin(tilt), UP)];
}

/** Where a point is seen on the plane through the middle of the two ends, m right and up of it. */
export function project(view: View, p: Vec3): Vec2 {
  const [right, up, eye] = frame(view);
  const r = mix(1, p, -1, MIDDLE);
  const k = view.distance_m / (view.distance_m - dot(r, eye));
  return [k * dot(r, right), k * dot(r, up)];
}

function offRad(view: View): number {
  const c = Math.cos(view.tilt_deg * RAD) * Math.cos(view.turn_deg * RAD);
  return Math.acos(Math.max(-1, Math.min(1, c)));
}

/** How far apart the two ends look from `distanceM` away, `theta` (rad) off their line. */
export function gapM(theta: number, distanceM: number): number {
  const along = HALF_M * Math.cos(theta);
  return (2 * HALF_M * Math.sin(theta) * distanceM ** 2) / (distanceM ** 2 - along ** 2);
}

/** How far beside the line the eye may stand until the gap is a beam's thickness. */
function roomM(view: View): number {
  let [low, high] = [0, Math.PI / 2];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (gapM(mid, view.distance_m) < view.thick_cm / 100) low = mid;
    else high = mid;
  }
  return view.distance_m * Math.sin(low);
}

function cornerDeg(view: View): number {
  const [a, b, c] = CORNERS.slice(0, 3).map((p) => project(view, p));
  const [one, two] = [
    [a[0] - b[0], a[1] - b[1]],
    [c[0] - b[0], c[1] - b[1]],
  ];
  return Math.abs(Math.atan2(one[0] * two[1] - one[1] * two[0], one[0] * two[0] + one[1] * two[1])) * DEG;
}

export function figures(view: View): ImpossibleFigures {
  checkView(view);
  const theta = offRad(view);
  const along = Math.abs(HALF_M * Math.cos(theta));
  return {
    off_deg: theta * DEG,
    gap_m: gapM(theta, view.distance_m),
    apart_m: 2 * HALF_M,
    thicker: (view.distance_m + along) / (view.distance_m - along) - 1,
    room_m: roomM(view),
    corner_deg: cornerDeg(view),
  };
}

/** A face in space: its tone, the way it looks, its corners in turn, and for the side from each corner to the
 *  next a 1 where it is an edge of the body, a 0 where it is a seam between two blocks. */
type Solid = readonly [Tone, Vec3, readonly Vec3[], string];

/** The body in four convex blocks, `t` half a beam's thickness; the third beam in two, parted at `x = y`. */
function blocks(t: number): [Solid[], Solid[], Solid[], Solid[]] {
  const [a, b, low] = [BEAM_M - t, BEAM_M + t, BEAM_M - 3 * t];
  const level = (z: number): Vec3[] => [
    [-t, -t, z],
    [b, -t, z],
    [b, t, z],
    [a, t, z],
    [-t, t, z],
  ];
  // prettier-ignore
  const first: Solid[] = [
    ["x", [-1, 0, 0], [[-t, -t, -t], [-t, t, -t], [-t, t, t], [-t, -t, t]], "1111"],
    ["x", [1, 0, 0], [[b, -t, -t], [b, t, -t], [b, t, t], [b, -t, t]], "1011"],
    ["y", [0, -1, 0], [[-t, -t, -t], [b, -t, -t], [b, -t, t], [-t, -t, t]], "1111"],
    ["y", [0, 1, 0], [[-t, t, -t], [a, t, -t], [b, t, -t], [b, t, t], [a, t, t], [-t, t, t]], "100011"],
    ["z", [0, 0, -1], level(-t), "11011"],
    ["z", [0, 0, 1], level(t), "11011"],
  ];
  // prettier-ignore
  const second: Solid[] = [
    ["x", [-1, 0, 0], [[a, t, -t], [a, b, -t], [a, b, t], [a, a, t], [a, t, t]], "11011"],
    ["x", [1, 0, 0], [[b, t, -t], [b, b, -t], [b, b, t], [b, a, t], [b, t, t]], "11010"],
    ["y", [0, 1, 0], [[a, b, -t], [b, b, -t], [b, b, t], [a, b, t]], "1101"],
    ["z", [0, 0, -1], [[a, t, -t], [b, t, -t], [b, b, -t], [a, b, -t]], "0111"],
    ["z", [0, 0, 1], [[a, t, t], [b, t, t], [b, a, t], [b, b, t], [a, b, t], [a, a, t]], "010001"],
  ];
  // prettier-ignore
  const thirdX: Solid[] = [
    ["y", [0, -1, 0], [[a, a, t], [b, a, t], [b, a, a], [a, a, low]], "1111"],
    ["x", [1, 0, 0], [[b, a, t], [b, b, t], [b, b, a], [b, a, a]], "0111"],
    ["cut", [-1, 0, 1], [[a, a, low], [b, a, a], [b, b, a]], "111"],
  ];
  // prettier-ignore
  const thirdY: Solid[] = [
    ["y", [0, 1, 0], [[a, b, t], [b, b, t], [b, b, a], [a, b, a]], "0111"],
    ["x", [-1, 0, 0], [[a, a, t], [a, b, t], [a, b, a], [a, a, low]], "0111"],
    ["cut", [0, -1, 1], [[a, a, low], [b, b, a], [a, b, a]], "111"],
  ];
  return [first, second, thirdX, thirdY];
}

/** The faces the eye sees, the farthest block's first, as they are to be drawn one over the other. */
export function scene(view: View): Face[] {
  const t = view.thick_cm / 200;
  const eye = mix(1, MIDDLE, view.distance_m, frame(view)[2]);
  const [first, second, thirdX, thirdY] = blocks(t);
  const lower = eye[1] > t ? [first, second] : [second, first];
  const upper = eye[0] > eye[1] ? [thirdY, thirdX] : [thirdX, thirdY];
  const order = eye[2] > t ? [...lower, ...upper] : [...upper, ...lower];
  return order
    .flat()
    .filter(([, normal, corners]) => dot(mix(1, eye, -1, corners[0]), normal) > 0)
    .map(([tone, , corners, sides]) => {
      const outline = corners.map((p) => project(view, p));
      const pairs = outline.map((p, i): [Vec2, Vec2] => [p, outline[(i + 1) % outline.length]]);
      return { tone, outline, edges: pairs.filter((_, i) => sides[i] === "1") };
    });
}
