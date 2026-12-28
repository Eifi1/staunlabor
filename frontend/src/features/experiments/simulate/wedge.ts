/**
 * The wedge that splits, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/wedge_split.py` — the push on each half of the
 * log, with friction and without, the angle up to which a wedge stays in by itself, what pulls it out, the gap and the share of the work that opens
 * it — held to it by `simulate.test.ts`.
 *
 * Why here: the wedge and its arrows follow the sliders at once. Closed forms, no time loop: how the wedge goes in and comes out is the drawing's.
 * A change to the model is made in Python first.
 */

export const ANGLE: readonly [number, number] = [5, 60];
export const FRICTION: readonly [number, number] = [0, 0.9];
export const PUSH: readonly [number, number] = [500, 10_000];
export const DEPTH: readonly [number, number] = [10, 80];
export const THIN_DEG = 15;
export const MAUL_DEG = 35;

/** The engine's `Setup`: the full angle, degrees, the friction coefficient, the push, N, and the depth, mm. */
export interface Setup {
  angle_deg: number;
  friction: number;
  push_n: number;
  depth_mm: number;
}

/** The engine's `WedgeFigures`. */
export interface WedgeFigures {
  normal_n: number;
  side_n: number;
  smooth_side_n: number;
  stick_deg: number;
  holds: boolean;
  pull_n: number;
  opening_mm: number;
  opens: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(value >= low && value <= high)) throw new Error(`${what} ${low} to ${high}`);
  };
  within(s.angle_deg, ANGLE, "the wedge's angle in degrees is");
  within(s.friction, FRICTION, "the friction coefficient is");
  within(s.push_n, PUSH, "the push in N is");
  within(s.depth_mm, DEPTH, "the wedge's depth in mm is");
}

export function sideShare(angleDeg: number, friction: number): number {
  return 1 / (2 * Math.tan(radians(angleDeg) / 2 + Math.atan(friction)));
}

export function figures(s: Setup): WedgeFigures {
  checkSetup(s);
  const half = radians(s.angle_deg) / 2;
  const phi = Math.atan(s.friction);
  const side = s.push_n * sideShare(s.angle_deg, s.friction);
  return {
    normal_n: s.push_n / (2 * (Math.sin(half) + s.friction * Math.cos(half))),
    side_n: side,
    smooth_side_n: s.push_n * sideShare(s.angle_deg, 0),
    stick_deg: (2 * phi * 180) / Math.PI,
    holds: half < phi,
    pull_n: 2 * side * Math.tan(phi - half),
    opening_mm: 2 * s.depth_mm * Math.tan(half),
    opens: Math.tan(half) / Math.tan(half + phi),
  };
}
