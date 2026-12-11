/**
 * The balancing forks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/balance_forks.py` — the parts in the
 * body's frame, the common centre of mass `Σ mᵢrᵢ / Σ mᵢ`, the moment of
 * inertia about the rim, the tilt at rest, the small swing in closed form and
 * the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the forks' handles and the joint, and the forks
 * must hang at their new rest at once; a nudge swings them sixty times a
 * second. There is no route; a change to the physics is made in Python first.
 */

import { G } from "./constants";
import { degrees, radians } from "./python";

/** The forks' angle below the toothpick the page offers, degrees. */
export const ANGLE_DEG: readonly [number, number] = [-30.0, 100.0];
/** The nearest the forks' joint comes to the rim, m. */
export const NEAREST_M = 0.01;

/** The engine's `TableFork`. */
export interface TableFork {
  length_m: number;
  mass_kg: number;
  head_m: number;
  head_height_m: number;
}

/** The engine's `Toothpick`. */
export interface Toothpick {
  length_m: number;
  mass_kg: number;
}

/** The engine's `ForkBalance`. */
export interface ForkBalance {
  fork: TableFork;
  toothpick: Toothpick;
  crossing_m: number;
  angle_deg: number;
  burnt: boolean;
}

export type Point = readonly [number, number];

interface Part {
  mass_kg: number;
  x_m: number;
  z_m: number;
  own_kg_m2: number;
}

/** The engine's `ForkFigures`. */
export interface ForkFigures {
  mass_kg: number;
  centre_x_m: number;
  centre_z_m: number;
  distance_m: number;
  inertia_kg_m2: number;
  hangs: boolean;
  tilt_deg: number | null;
  period_s: number | null;
  reach_m: number | null;
  back_m: number | null;
  friction: number | null;
  inside_m: number;
}

/** A build the engine takes, or the engine's refusal: the fork's, the
 *  toothpick's and the balance's own bounds (their `__post_init__`). */
export function makeBalance(b: ForkBalance): ForkBalance {
  const f = b.fork;
  if (!(f.length_m >= 0.05 && f.length_m <= 0.5)) throw new Error("a fork is 5 to 50 cm long");
  if (!(f.mass_kg >= 0.001 && f.mass_kg <= 0.5)) throw new Error("a fork weighs 1 g to 500 g");
  if (!(f.head_m > 0 && f.head_m < f.length_m)) throw new Error("a fork's head is part of it");
  if (!(f.head_height_m >= 0 && f.head_height_m <= 0.05)) throw new Error("a fork's head is at most 5 cm high");
  const t = b.toothpick;
  if (!(t.length_m >= 0.02 && t.length_m <= 0.3)) throw new Error("a toothpick is 2 to 30 cm long");
  if (!(t.mass_kg >= 0 && t.mass_kg <= 0.01)) throw new Error("a toothpick weighs at most 10 g");
  if (!(b.crossing_m >= NEAREST_M && b.crossing_m <= t.length_m)) {
    throw new Error("the forks hold the toothpick 1 cm to its length out from the rim");
  }
  if (!(b.angle_deg >= ANGLE_DEG[0] && b.angle_deg <= ANGLE_DEG[1])) {
    throw new Error("the forks leave the toothpick at -30° to 100° below it");
  }
  return b;
}

function direction(b: ForkBalance): Point {
  const a = radians(b.angle_deg);
  return [-Math.cos(a), -Math.sin(a)];
}

/** Where the forks hold the toothpick, in the body's frame. */
export function joint(b: ForkBalance): Point {
  return [b.crossing_m, 0.0];
}

/** The handles' ends, in the body's frame. */
export function handleEnd(b: ForkBalance): Point {
  const [ux, uz] = direction(b);
  return [b.crossing_m + b.fork.length_m * ux, b.fork.length_m * uz];
}

/** The toothpick's inner end (over the glass, or at the rim once burnt) and
 *  its outer end at the joint, in the body's frame. */
export function toothpickEnds(b: ForkBalance): [Point, Point] {
  const inner = b.burnt ? 0.0 : b.crossing_m - b.toothpick.length_m;
  return [
    [inner, 0.0],
    [b.crossing_m, 0.0],
  ];
}

function parts(b: ForkBalance): Part[] {
  const f = b.fork;
  const [ux, uz] = direction(b);
  const headKg = (f.mass_kg * f.head_m) / f.length_m;
  const handleKg = f.mass_kg - headKg;
  const handleM = f.length_m - f.head_m;
  const headAt = f.head_m / 2;
  const handleAt = f.head_m + handleM / 2;
  const head: Part = {
    mass_kg: headKg,
    x_m: b.crossing_m + headAt * ux,
    z_m: headAt * uz,
    own_kg_m2: (headKg * (f.head_m ** 2 + f.head_height_m ** 2)) / 12,
  };
  const handle: Part = {
    mass_kg: handleKg,
    x_m: b.crossing_m + handleAt * ux,
    z_m: handleAt * uz,
    own_kg_m2: (handleKg * handleM ** 2) / 12,
  };
  const [[inner], [outer]] = toothpickEnds(b);
  const stickM = outer - inner;
  const stickKg = (b.toothpick.mass_kg * stickM) / b.toothpick.length_m;
  const stick: Part = { mass_kg: stickKg, x_m: (inner + outer) / 2, z_m: 0.0, own_kg_m2: (stickKg * stickM ** 2) / 12 };
  return [head, handle, head, handle, stick];
}

const total = (ps: Part[], of: (p: Part) => number) => ps.reduce((sum, p) => sum + of(p), 0);

export function massKg(b: ForkBalance): number {
  return total(parts(b), (p) => p.mass_kg);
}

/** The common centre of mass, `Σ mᵢ·rᵢ / Σ mᵢ`, in the body's frame. */
export function centreM(b: ForkBalance): Point {
  const ps = parts(b);
  const m = total(ps, (p) => p.mass_kg);
  return [total(ps, (p) => p.mass_kg * p.x_m) / m, total(ps, (p) => p.mass_kg * p.z_m) / m];
}

/** About the rim's point: each part's own, moved there by Steiner. */
function inertiaKgM2(b: ForkBalance): number {
  return total(parts(b), (p) => p.own_kg_m2 + p.mass_kg * (p.x_m ** 2 + p.z_m ** 2));
}

function hangs(b: ForkBalance): boolean {
  return centreM(b)[1] < 0;
}

/** A point of the body's frame in the glass's, the toothpick tilted by `tilt` (outer end down). */
export function placed(point: Point, tilt: number): Point {
  const [x, z] = point;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return [x * c + z * s, -x * s + z * c];
}

/** How high the centre of mass lies above the rim at the tilt `tilt`. */
export function centreHeightM(b: ForkBalance, tilt: number): number {
  return placed(centreM(b), tilt)[1];
}

/** The tilt at which the centre hangs straight below the rim; null where it cannot hang. */
export function restTiltRad(b: ForkBalance): number | null {
  const [x, z] = centreM(b);
  return z < 0 ? Math.atan2(x, -z) : null;
}

function periodS(b: ForkBalance): number | null {
  if (!hangs(b)) return null;
  return 2 * Math.PI * Math.sqrt(inertiaKgM2(b) / (massKg(b) * G * Math.hypot(...centreM(b))));
}

/** The tilt `t` seconds after a nudge of `amplitude` either side of the rest, undamped. */
export function swingRad(b: ForkBalance, amplitude: number, t: number): number {
  const rest = restTiltRad(b);
  const period = periodS(b);
  if (rest === null || period === null) throw new Error("only forks that hang from the rim swing");
  if (!(amplitude >= 0 && amplitude <= radians(15))) throw new Error("a small swing is at most 15° either side");
  return rest + amplitude * Math.cos((2 * Math.PI * t) / period);
}

export function figures(b: ForkBalance): ForkFigures {
  const [x, z] = centreM(b);
  const tilt = restTiltRad(b);
  let reach: number | null = null;
  let back: number | null = null;
  let friction: number | null = null;
  if (tilt !== null) {
    const [jx] = placed(joint(b), tilt);
    const [ex] = placed(handleEnd(b), tilt);
    [reach, back, friction] = [jx, -ex, Math.abs(Math.tan(tilt))];
  }
  return {
    mass_kg: massKg(b),
    centre_x_m: x,
    centre_z_m: z,
    distance_m: Math.hypot(x, z),
    inertia_kg_m2: inertiaKgM2(b),
    hangs: tilt !== null,
    tilt_deg: tilt === null ? null : degrees(tilt),
    period_s: periodS(b),
    reach_m: reach,
    back_m: back,
    friction,
    inside_m: b.burnt ? 0.0 : b.toothpick.length_m - b.crossing_m,
  };
}
