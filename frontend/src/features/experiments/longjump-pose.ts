/**
 * The long jumper's body on `/longjump`, joint by joint: a drawing, not a measurement. What it is held to is the model's:
 * at the take-off the toe stands on the line, at the landing the heels break the sand where the jump is measured, and the
 * centre of mass flies the port's parabola. How he holds himself in between is this page's own.
 *
 * Apart from `longjump-views.tsx` so that the geometry can be drawn and looked at without the page.
 */

import { G_M_S2, type JumpFigures } from "./simulate/longjump";

export type Spot = readonly [number, number];

/** The body from the side, metres: from the line, and above the ground. */
export interface Pose {
  mass: Spot;
  head: Spot;
  shoulder: Spot;
  hip: Spot;
  /** Knee and foot, elbow and hand; the side that pushed off first. */
  legs: readonly [readonly [Spot, Spot], readonly [Spot, Spot]];
  arms: readonly [readonly [Spot, Spot], readonly [Spot, Spot]];
}

/** Shares of the body's height. */
const LEG = 0.29;
const ARM = 0.165;
const TRUNK = 0.28;
const NECK = 0.115;
const HIP_BELOW = 0.1;
/** When in the flight he hangs with both legs under him. */
const HANGS = 0.45;

const ease = (s: number) => s * s * (3 - 2 * s);
/** Between three spots: at the take-off, hanging, at the landing. */
function between(share: number, [a, b, c]: readonly [Spot, Spot, Spot]): Spot {
  const [from, to, s] = share < HANGS ? [a, b, share / HANGS] : [b, c, (share - HANGS) / (1 - HANGS)];
  const k = ease(s);
  return [from[0] + k * (to[0] - from[0]), from[1] + k * (to[1] - from[1])];
}

/** The joint between two limbs of one length; `side` 1 bends it ahead of a leg that hangs, -1 behind. */
function joint([x, y]: Spot, [u, v]: Spot, limb: number, side: 1 | -1): Spot {
  const [dx, dy] = [u - x, v - y];
  const far = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, limb * limb - (far * far) / 4)) * side;
  return [x + dx / 2 - (out * dy) / far, y + dy / 2 + (out * dx) / far];
}

/** The centre of mass `t` seconds after the take-off, up to the landing. */
export function massAt(f: JumpFigures, t: number, ahead = f.ahead_m_s, up = f.up_m_s): Spot {
  return [f.ahead_of_line_m + ahead * t, f.takeoff_height_m + up * t - (G_M_S2 / 2) * t * t];
}

/** The body `t` seconds after the take-off; past the landing it stays as it landed. */
export function poseAt(f: JumpFigures, height: number, t: number): Pose {
  const share = Math.min(1, Math.max(0, t / f.time_s));
  const mass = massAt(f, share * f.time_s);
  const from = ([x, y]: Spot, dx: number, dy: number): Spot => [x + height * dx, y + height * dy];
  const own = (x: number, y: number): Spot => [x * height, y * height];
  const above = ([x, y]: Spot): Spot => [mass[0] + x, Math.max(0, mass[1] + y)];
  const lean = between(share, [
    [0.02, 0],
    [-0.05, 0],
    [0.55, 0],
  ])[0];
  const hip = from(mass, -0.02 - 0.05 * Math.max(0, lean), -HIP_BELOW);
  const shoulder = from(hip, TRUNK * Math.sin(lean), TRUNK * Math.cos(lean));
  const head = from(shoulder, NECK * Math.sin(lean), NECK * Math.cos(lean));
  const landed: Spot = [f.lands_ahead_m, -f.landing_height_m];
  const feet = [
    above(between(share, [[-f.ahead_of_line_m, -f.takeoff_height_m], own(-0.2, -0.5), landed])),
    above(between(share, [own(0.17, -0.36), own(0.02, -0.58), [landed[0] - 0.04 * height, landed[1]]])),
  ] as const;
  const hands = [
    between(share, [own(0.24, 0.02), own(0.12, 0.29), own(0.3, -0.06)]),
    between(share, [own(-0.2, -0.17), own(0.02, 0.31), own(0.27, -0.1)]),
  ].map(([x, y]): Spot => [shoulder[0] + x, shoulder[1] + y]);
  const leg = (foot: Spot) => [joint(hip, foot, LEG * height, 1), foot] as const;
  const arm = (hand: Spot) => [joint(shoulder, hand, ARM * height, -1), hand] as const;
  return { mass, head, shoulder, hip, legs: [leg(feet[0]), leg(feet[1])], arms: [arm(hands[0]), arm(hands[1])] };
}
