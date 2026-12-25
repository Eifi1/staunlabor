/**
 * How small the gap may be, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/parallel_parking.py`
 * — the circles a car runs on with its wheel at the stop, the least gap it can back into in one go, the two arcs of the way in,
 * and how that way ends — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the sliders and the drive at once. A change to the model is made in Python first.
 */

export const BESIDE_M = 0.5;
export const KERB_M = 0.2;
export const PARKED_LONG_M = 4.3;
const CENTRE_M = 1.0;
const STEPS = 800;
const TOUCH_M = 0.001;

type Bounds = readonly [number, number];
export const GAP_M: Bounds = [3.0, 10.0];
export const ANGLE_DEG: Bounds = [20.0, 80.0];
export const AHEAD_M: Bounds = [-3.0, 2.0];
export const CIRCLE_M: Bounds = [6.5, 13.0];
export const WHEELBASE_M: Bounds = [1.8, 3.2];
export const FRONT_M: Bounds = [0.4, 1.4];
const REAR_M: Bounds = [0.3, 1.4];
const WIDTH_M: Bounds = [1.4, 2.1];
export const PARKED_M: Bounds = [1.4, 2.2];

/** The engine's `Parking`: the gap, the turn before the wheel goes over, the start, the car, the parked cars' width. */
export interface Parking {
  gap_m: number;
  angle_deg: number;
  ahead_m: number;
  circle_m: number;
  wheelbase_m: number;
  front_m: number;
  rear_m: number;
  width_m: number;
  parked_m: number;
}

/** The engine's `ParkingFigures`. */
export interface ParkingFigures {
  wheel_m: number;
  corner_m: number;
  middle_m: number;
  long_m: number;
  extra_m: number;
  least_m: number;
  fit_deg: number;
  fit_ahead_m: number;
  swing_m: number;
  nose_m: number;
}

/** The middle of the rear axle, from the car behind and from the parked cars' kerb sides, metres, and the turn, radians. */
export type Pose = [number, number, number];
type Corner = [number, number];

/** The engine's `Drive`. */
export interface Drive {
  ends: "front" | "behind" | "kerb" | "through";
  share: number;
  kerb_m: number;
  ahead_m: number;
  behind_m: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `least_circle_m`. */
export function leastCircleM(wheelbaseM: number, widthM: number): number {
  return 2 * Math.hypot(wheelbaseM, widthM + CENTRE_M);
}

/** The engine's `Parking.__post_init__`: the same bounds, the same refusals. */
function checkParking(p: Parking): void {
  const bounds: Record<keyof Parking, Bounds> = {
    gap_m: GAP_M,
    angle_deg: ANGLE_DEG,
    ahead_m: AHEAD_M,
    circle_m: CIRCLE_M,
    wheelbase_m: WHEELBASE_M,
    front_m: FRONT_M,
    rear_m: REAR_M,
    width_m: WIDTH_M,
    parked_m: PARKED_M,
  };
  for (const name of Object.keys(bounds) as (keyof Parking)[]) {
    const [lo, hi] = bounds[name];
    if (!(p[name] >= lo && p[name] <= hi)) throw new Error(`${name} is ${lo} to ${hi}`);
  }
  if (p.circle_m < leastCircleM(p.wheelbase_m, p.width_m)) {
    throw new Error("so tight a circle has its centre too near the car");
  }
}

/** The engine's `figures`. */
export function figures(p: Parking): ParkingFigures {
  checkParking(p);
  const r = p.circle_m / 2;
  const wheel = Math.sqrt(r ** 2 - p.wheelbase_m ** 2);
  const reach = p.wheelbase_m + p.front_m;
  const corner = Math.hypot(wheel, reach);
  const middle = wheel - p.width_m / 2;
  const extra = Math.sqrt(corner ** 2 - (wheel - p.parked_m) ** 2) - reach;
  const long = reach + p.rear_m;
  const least = long + extra;
  const fit = Math.acos(1 - (p.parked_m + BESIDE_M) / (2 * middle));
  const back = 2 * middle * Math.sin(fit) - p.gap_m;
  const noseAngle = Math.atan2(reach, wheel);
  return {
    wheel_m: wheel,
    corner_m: corner,
    middle_m: middle,
    long_m: long,
    extra_m: extra,
    least_m: least,
    fit_deg: (fit * 180) / Math.PI,
    fit_ahead_m: back + Math.max(0, p.gap_m - least) / 2,
    swing_m: corner * Math.cos(Math.max(0, noseAngle - rad(p.angle_deg))) - wheel,
    nose_m: r - wheel,
  };
}

/** The engine's `pose`: where the car stands after `share` of the way. */
export function pose(p: Parking, share: number): Pose {
  if (!(share >= 0 && share <= 1)) throw new Error("a share of the way is naught to one");
  const m = figures(p).middle_m;
  const turn = rad(p.angle_deg);
  const x0 = p.gap_m + p.ahead_m + p.rear_m;
  const y0 = p.parked_m + BESIDE_M + p.width_m / 2;
  if (share <= 0.5) {
    const now = 2 * share * turn;
    return [x0 - m * Math.sin(now), y0 - m * (1 - Math.cos(now)), now];
  }
  const now = 2 * (1 - share) * turn;
  const x = x0 - 2 * m * Math.sin(turn) + m * Math.sin(now);
  return [x, y0 - 2 * m * (1 - Math.cos(turn)) + m * (1 - Math.cos(now)), now];
}

/** The engine's `outline`: the car's corners, kerb side rear and front, street side front and rear. */
export function outline(p: Parking, [x, y, turn]: Pose): Corner[] {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const reach = p.wheelbase_m + p.front_m;
  const half = p.width_m / 2;
  const points: Corner[] = [
    [-p.rear_m, -half],
    [reach, -half],
    [reach, half],
    [-p.rear_m, half],
  ];
  return points.map(([u, v]): Corner => [x + u * c - v * s, y + u * s + v * c]);
}

/** The engine's `_between`: the widest strip between the car and a parked one; below naught they overlap. */
function between(car: Corner[], turn: number, x0: number, wide: number): number {
  const parked: Corner[] = [
    [x0, 0],
    [x0 + PARKED_LONG_M, 0],
    [x0 + PARKED_LONG_M, wide],
    [x0, wide],
  ];
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const axes: Corner[] = [
    [1, 0],
    [0, 1],
    [c, s],
    [-s, c],
  ];
  return Math.max(
    ...axes.map(([ux, uy]) => {
      const a = car.map(([x, y]) => x * ux + y * uy);
      const b = parked.map(([x, y]) => x * ux + y * uy);
      return Math.max(Math.min(...a) - Math.max(...b), Math.min(...b) - Math.max(...a));
    }),
  );
}

/** The engine's `drive`: the way in, looked at step by step up to the first touch. */
export function drive(p: Parking): Drive {
  const [x, y] = pose(p, 1);
  const rooms = {
    kerb_m: y - p.width_m / 2 + KERB_M,
    ahead_m: p.gap_m - x - (p.wheelbase_m + p.front_m),
    behind_m: x - p.rear_m,
  };
  for (let step = 0; step <= STEPS; step++) {
    const share = step / STEPS;
    const at = pose(p, share);
    const car = outline(p, at);
    const turn = at[2];
    if (between(car, turn, p.gap_m, p.parked_m) < -TOUCH_M) return { ends: "front", share, ...rooms };
    if (between(car, turn, -PARKED_LONG_M, p.parked_m) < -TOUCH_M) return { ends: "behind", share, ...rooms };
    if (at[1] - (p.width_m / 2) * Math.cos(turn) < -KERB_M - TOUCH_M) return { ends: "kerb", share, ...rooms };
  }
  return { ends: "through", share: 1, ...rooms };
}
