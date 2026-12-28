/**
 * The hit that turns, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/offcentre_hit.py`, held to it by
 * `simulate.test.ts`: a body on an air cushion struck by a hammer in or beside its middle, how fast it flies and turns, and where the
 * hammer's energy goes.
 *
 * Why here: the page follows the reader's hand and the flight frame by frame. The sources and what the model leaves out stand in the
 * engine's docstring. A change to the model is made in Python first.
 */

export const SHAPES = ["disc", "bar"] as const;
export const WAYS = ["push", "swing"] as const;
const MASS_G = 50;
export const WIDE_MM = 90;
export const TRACK_MM = 600;

export type Shape = (typeof SHAPES)[number];
export type Way = (typeof WAYS)[number];

/** The engine's `Setup`: the body, what is the same for both, the second blow's place, and the hammer. */
export interface Setup {
  shape: Shape;
  way: Way;
  offset_mm: number;
  hammer_g: number;
  speed_cm_s: number;
  bounce: number;
}

/** The engine's `Blow`: one body after its blow. Energies in mJ, the impulse in mN·s; `turns` on the way of `TRACK_MM`. */
export interface Blow {
  hammer_cm_s: number;
  push_mns: number;
  answers_g: number;
  flight_cm_s: number;
  spot_cm_s: number;
  track_s: number;
  turns: number;
  flight_mj: number;
  spin_mj: number;
  kept_mj: number;
  heat_mj: number;
}

function within(name: string, v: number, lowest: number, highest: number) {
  if (!(v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

function checked(s: Setup) {
  if (!SHAPES.includes(s.shape)) throw new Error(`shape must be one of ${SHAPES.join(", ")}`);
  if (!WAYS.includes(s.way)) throw new Error(`way must be one of ${WAYS.join(", ")}`);
  within("offset_mm", s.offset_mm, 0, WIDE_MM / 2);
  within("hammer_g", s.hammer_g, 2, 500);
  within("speed_cm_s", s.speed_cm_s, 20, 200);
  within("bounce", s.bounce, 0, 1);
}

/** The body of `s` struck `offsetMm` beside its centre. */
export function blow(s: Setup, offsetMm: number): Blow {
  checked(s);
  within("offset_mm", offsetMm, 0, WIDE_MM / 2);
  const m = MASS_G;
  const hammer = s.hammer_g;
  const b = offsetMm / 1000;
  const wide = WIDE_MM / 1000;
  const inertia = (m * wide ** 2) / (s.shape === "disc" ? 8 : 12);
  const answers = 1 / (1 / m + (b * b) / inertia);
  const middle = s.speed_cm_s / 100;
  const u = s.way === "swing" ? middle : (middle * (1 / hammer + 1 / answers)) / (1 / hammer + 1 / m);
  const push = ((1 + s.bounce) * u) / (1 / hammer + 1 / answers);
  const v = push / m;
  const omega = (push * b) / inertia;
  return {
    hammer_cm_s: 100 * u,
    push_mns: push,
    answers_g: answers,
    flight_cm_s: 100 * v,
    spot_cm_s: 100 * (v + omega * b),
    track_s: TRACK_MM / 1000 / v,
    turns: (omega * TRACK_MM) / 1000 / v / (2 * Math.PI),
    flight_mj: (m * v * v) / 2,
    spin_mj: (inertia * omega ** 2) / 2,
    kept_mj: (hammer * (u - push / hammer) ** 2) / 2,
    heat_mj: ((1 - s.bounce ** 2) * u * u) / (1 / hammer + 1 / answers) / 2,
  };
}
