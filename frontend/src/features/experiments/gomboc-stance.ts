/**
 * How the shape lies on the drawn table: the point it touches at (`simulate/gomboc.ts`
 * moves it), which way of the body points to the right, and how far the point of
 * contact has gone along the table.
 *
 * Apart from the page and its drawings since both use it. The drawing's own: the engine
 * knows the normal's way over the body, and a body that rolls without spinning on its
 * point of contact carries its right-hand direction along that way.
 */

import {
  RADIUS_MM,
  STEP_S,
  along,
  cross,
  dot,
  skin,
  step,
  tangents,
  unit,
  type Shape,
  type Vec,
} from "./simulate/gomboc";

export interface Stance {
  /** The point of contact, a direction from the middle, in the body's frame. */
  at: Vec;
  /** The body's direction that points to the reader's right. */
  right: Vec;
  /** How far the point of contact has gone to the right, mm. */
  gone: number;
}

/** The slice is always seen from the same side, so its right follows from its normal. */
const sliceRight = (n: Vec): Vec => [-n[1], n[0], 0];

/** `right` made square to the normal again. */
const squared = (right: Vec, n: Vec): Vec => unit(along(right, -dot(right, n), n));

/** Laid down on `at`; a solid so that its fall starts to the right. */
export function lay(s: Shape, at: Vec, off: number): Stance {
  const { r, n } = skin(s, at);
  if (s.figure === "slice") return { at, right: sliceRight(n), gone: 0 };
  const away: Vec = [r * at[0] - off, r * at[1], r * at[2]];
  const fall = along(away, -dot(away, n), n);
  // The contact lies on the `fall` side of the centre of mass, and the body tips to the other: that is the right.
  return { at, right: dot(fall, fall) > 1e-12 ? unit([-fall[0], -fall[1], -fall[2]]) : tangents(n)[0], gone: 0 };
}

/** The skin's point in the direction `u`, mm from the middle. */
export function pointOf(s: Shape, u: Vec): Vec {
  const r = skin(s, u).r * RADIUS_MM;
  return [r * u[0], r * u[1], r * u[2]];
}

/** The centre of mass's way from the point of contact along the table and above it, mm: right, away, up. */
export function centreFrom(s: Shape, stance: Stance, off: number): Vec {
  const { n } = skin(s, stance.at);
  const p = pointOf(s, stance.at);
  const c: Vec = [off * RADIUS_MM - p[0], -p[1], -p[2]];
  return [dot(c, stance.right), dot(c, cross(stance.right, n)), -dot(c, n)];
}

/** How far the contact lies beside the centre of mass, mm: naught at a rest. */
export function beside(s: Shape, stance: Stance, off: number): number {
  const [x, y] = centreFrom(s, stance, off);
  return Math.hypot(x, y);
}

/** The stance `seconds` later. */
export function roll(s: Shape, stance: Stance, off: number, drop: number, seconds: number): Stance {
  let { at, right, gone } = stance;
  for (let i = Math.round(seconds / STEP_S); i > 0; i--) {
    const next = step(s, at, off, drop);
    const { n } = skin(s, next);
    right = s.figure === "slice" ? sliceRight(n) : squared(right, n);
    gone += dot(along(pointOf(s, next), -1, pointOf(s, at)), right);
    at = next;
  }
  return { at, right, gone };
}
