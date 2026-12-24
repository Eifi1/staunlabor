/**
 * How the page of the bent water looks at its molecule: a frame laid through the pairs at
 * rest, so that the smallest angle between two bonds stands in the picture's plane, opening
 * downwards, and the reader's turn of it.
 *
 * Only the drawing's own: no number on the page comes from here. Without it a molecule would
 * come to rest however it was thrown, and water could stand edge-on, its bend unseen.
 */

import type { Vec3 } from "./simulate/molecules";

/** The picture's right, up and towards-the-reader, as directions of the model's. */
export type Frame = readonly [Vec3, Vec3, Vec3];

export interface Turn {
  yaw: number;
  pitch: number;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** `a` and so much of `b`. */
const plus = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const long = (a: Vec3) => Math.sqrt(dot(a, a));
const scaled = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

/** The frame whose up is nearest `up` and whose right is nearest `right`; any where the two are one. */
function frameOf(up: Vec3, right: Vec3): Frame {
  const y = scaled(up, 1 / long(up));
  let x = plus(right, y, -dot(right, y));
  if (long(x) < 1e-6) x = cross(y, Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
  x = scaled(x, 1 / long(x));
  return [x, y, cross(x, y)];
}

/** The two bonds with the smallest angle between them, the first such two. */
export function closest(places: readonly Vec3[], bonds: number): readonly [number, number] {
  let best: readonly [number, number] = [0, 1];
  let most = -Infinity;
  for (let i = 0; i < bonds; i += 1) {
    for (let j = i + 1; j < bonds; j += 1) {
      const near = dot(places[i], places[j]);
      if (near > most + 1e-6) [best, most] = [[i, j], near];
    }
  }
  return best;
}

/** The frame that shows the pairs at rest best. */
export function posed(rest: readonly Vec3[], bonds: number): Frame {
  const [i, j] = closest(rest, bonds);
  const middle = plus(rest[i], rest[j]);
  const right = plus(rest[j], rest[i], -1);
  // Two bonds in one line have no middle: up is where a third pair stands, if there is one.
  if (long(middle) > 1e-3) return frameOf(scaled(middle, -1), right);
  const third = rest.find((_, k) => k !== i && k !== j);
  return frameOf(
    third ? plus(third, right, -dot(third, right) / dot(right, right)) : cross(right, [0.3, 0.5, 0.8]),
    right,
  );
}

/** Between two frames, `share` of the way from the first to the second. */
export function between(from: Frame, to: Frame, share: number): Frame {
  const mix = (k: 1 | 0) => plus(scaled(from[k], 1 - share), to[k], share);
  const up = mix(1);
  return long(up) < 1e-3 ? to : frameOf(up, mix(0));
}

/** A direction as the reader sees it: right, up, towards. */
export function seen(p: Vec3, [x, y, z]: Frame, { yaw, pitch }: Turn): Vec3 {
  const [a, b, c] = [dot(p, x), dot(p, y), dot(p, z)];
  const [cy, sy] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)];
  const [cp, sp] = [Math.cos((pitch * Math.PI) / 180), Math.sin((pitch * Math.PI) / 180)];
  const depth = c * cy - a * sy;
  return [a * cy + c * sy, b * cp - depth * sp, b * sp + depth * cp];
}

/** Points along the shortest arc from one direction to the other, for the drawing of an angle;
 *  between opposite ones it goes by `by`. */
export function arc(a: Vec3, b: Vec3, by: Vec3): Vec3[] {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  let side = plus(b, a, -dot(a, b));
  if (long(side) < 0.02) side = plus(by, a, -dot(a, by));
  side = scaled(side, 1 / long(side));
  return Array.from({ length: 17 }, (_, k) => {
    const at = (angle * k) / 16;
    return plus(scaled(a, Math.cos(at)), side, Math.sin(at));
  });
}
