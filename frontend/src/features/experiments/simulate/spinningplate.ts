/**
 * The plate on a stick in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/plate_spinning.py`, held to it by
 * `simulate/cases/spinningplate.json` (`simulate.test.ts`). A round, stiff body turns about the stick's point; its turning wears away
 * where it rubs, and it is off once it leans too far. The equations, the sources and what is left out stand in the engine's docstring.
 *
 * Why here: the plate moves at 60 frames a second under the reader's hand. A change to the model is made in Python first.
 */

import { G } from "./constants";

export type Shape = "disc" | "hoop";

/** How the mass lies: the inertia about the axis as a share of m·R². */
const SHAPES: Record<Shape, number> = { disc: 0.5, hoop: 1 };
/** Wood on wood, sliding and at rest. */
const SLIDING = 0.3;
export const STICKING = 0.5;
/** The step, and the turning, rad/s, below which the rubbing fades in. */
export const STEP_S = 0.001;
const SOFT_RAD_S = 0.5;

/** The engine's `Plate`. */
export interface Plate {
  turns_s: number;
  /** The centre of mass over the stick's point; under it if negative. */
  height_m: number;
  radius_m: number;
  shape: Shape;
  /** The radius of the stick's point, on which the plate rubs. */
  point_m: number;
  lean_deg: number;
}

type Vector = readonly [number, number, number];

/** The plate's axis, and the angular momentum per kilogram about the stick's point. */
export interface Motion {
  axis: Vector;
  momentum: Vector;
  off: boolean;
}

/** The engine's `PlateFigures`. */
export interface PlateFigures {
  needed_turns_s: number;
  loss_turns_s2: number;
  left_s: number | null;
  round_s: number | null;
}

const BOUNDS = {
  turns_s: [0, 30],
  height_m: [-0.1, 0.2],
  radius_m: [0.03, 0.5],
  point_m: [0, 0.02],
  lean_deg: [0.01, 20],
} as const;

/** The engine's refusals. */
function checkPlate(plate: Plate): void {
  for (const name of ["turns_s", "height_m", "radius_m", "point_m", "lean_deg"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(plate[name] >= least && plate[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Object.hasOwn(SHAPES, plate.shape)) throw new Error("the plate is one of: disc, hoop");
}

/** About the axis, and across it through the stick's point, per kilogram. */
function inertias(plate: Plate): readonly [number, number] {
  const along = SHAPES[plate.shape] * plate.radius_m ** 2;
  return [along, along / 2 + plate.height_m ** 2];
}

const lossRadS2 = (plate: Plate) => ((2 / 3) * SLIDING * G * plate.point_m) / inertias(plate)[0];

/** The page's numbers for `plate` while it makes `turnsS` turns a second. */
export function figures(plate: Plate, turnsS: number): PlateFigures {
  checkPlate(plate);
  if (!(turnsS >= 0 && turnsS <= BOUNDS.turns_s[1])) throw new Error("the plate makes 0 to 30 turns a second");
  const [along, across] = inertias(plate);
  const pull = G * plate.height_m;
  const needed = Math.sqrt(4 * across * Math.max(0, pull)) / along / (2 * Math.PI);
  const loss = lossRadS2(plate) / (2 * Math.PI);
  const enough = turnsS >= needed;
  const above = needed === 0 || loss === 0 ? null : (turnsS - needed) / loss;
  const spin = along * 2 * Math.PI * turnsS;
  const root = spin + Math.sqrt(Math.max(0, spin ** 2 - 4 * across * pull));
  return {
    needed_turns_s: needed,
    loss_turns_s2: loss,
    left_s: enough ? above : 0,
    round_s: enough && pull !== 0 ? (2 * Math.PI * root) / (2 * Math.abs(pull)) : null,
  };
}

const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a: Vector, b: Vector, k: number): Vector => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];

/** The plate brought back to `plate.turns_s` about its own axis, its staggering as it was. */
export function spun(plate: Plate, motion: Motion): Motion {
  const missing = inertias(plate)[0] * 2 * Math.PI * plate.turns_s - dot(motion.momentum, motion.axis);
  return { ...motion, momentum: plus(motion.momentum, motion.axis, missing) };
}

/** The plate as it is let go: leaning, turning about its own axis only. */
export function start(plate: Plate): Motion {
  checkPlate(plate);
  const lean = (plate.lean_deg * Math.PI) / 180;
  return spun(plate, { axis: [Math.sin(lean), 0, Math.cos(lean)], momentum: [0, 0, 0], off: false });
}

/** Turns a second about the plate's own axis. */
export const turning = (plate: Plate, motion: Motion): number =>
  Math.max(0, dot(motion.momentum, motion.axis) / inertias(plate)[0] / (2 * Math.PI));

/** The lean of the plate's axis from the upright, in degrees. */
export const tiltDeg = ({ axis: [x, y, z] }: Motion): number =>
  (Math.atan2(Math.sqrt(x * x + y * y), z) * 180) / Math.PI;

/** `steps` milliseconds on; a plate that slides off on the way stays as it was at that moment. */
export function advance(plate: Plate, motion: Motion, steps: number): Motion {
  const [along, across] = inertias(plate);
  const pull = G * plate.height_m;
  const loss = lossRadS2(plate) * along;
  const rates = (e: Vector, m: Vector): readonly [Vector, Vector] => {
    const spin = dot(m, e) / along;
    const rub = -loss * Math.max(-1, Math.min(1, spin / SOFT_RAD_S));
    const turn = cross(m, e);
    return [
      [turn[0] / across, turn[1] / across, turn[2] / across],
      [-pull * e[1] + rub * e[0], pull * e[0] + rub * e[1], rub * e[2]],
    ];
  };
  const h = STEP_S;
  const sum = (y: Vector, k1: Vector, k2: Vector, k3: Vector, k4: Vector) =>
    plus(plus(plus(plus(y, k1, h / 6), k2, h / 3), k3, h / 3), k4, h / 6);
  let { axis: e, momentum: m } = motion;
  for (let i = 0; i < (motion.off ? 0 : steps); i++) {
    const [a1, b1] = rates(e, m);
    const [a2, b2] = rates(plus(e, a1, h / 2), plus(m, b1, h / 2));
    const [a3, b3] = rates(plus(e, a2, h / 2), plus(m, b2, h / 2));
    const [a4, b4] = rates(plus(e, a3, h), plus(m, b3, h));
    e = sum(e, a1, a2, a3, a4);
    m = sum(m, b1, b2, b3, b4);
    if (Math.sqrt(e[0] * e[0] + e[1] * e[1]) >= STICKING * e[2]) return { axis: e, momentum: m, off: true };
  }
  return { axis: e, momentum: m, off: motion.off };
}
