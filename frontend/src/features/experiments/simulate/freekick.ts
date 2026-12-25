/**
 * The free kick round the wall, in the browser: a line-for-line port of the engine's `curved_kick.py`, held to it
 * by `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route: every slider step is two whole
 * flights, with the ball's spin and without, stepped in a few milliseconds. What the model is, where its
 * coefficients come from and what it leaves out stands in the engine's docstring.
 */
import { G } from "./constants";
import { rk4 } from "./numerics";
import { copysign, radians } from "./python";

export const BALL_KG = 0.43;
export const RADIUS_M = 0.11;
export const AIR_KG_M3 = 1.225;
export const AIR_M2_S = 1.46e-5;

export const DRAG_SLOW = 0.5452;
export const CRISIS_M_S = 12.86;
export const CRISIS_WIDTH_M_S = 1.304;
export const DRAG_LEAST = 0.1657;
export const DRAG_FAST = 0.1953;
export const RISE_FROM_M_S = 16.22;
export const RISE_TO_M_S = 35;
export const DRAG_SPIN = 0.533;
export const DRAG_SPIN_TO = 0.4;

export const LIFT_MOST = 0.35;
export const LIFT_CLIMB = 0.0000239;
export const LIFT_FROM = 170_000;
export const LIFT_TO = 290_000;
export const LIFT_SPIN_TO = 0.5;

export const WALL_M = 9.15;
export const GOAL_HALF_M = 3.66;
export const GOAL_HIGH_M = 2.44;
export const FRAME_M = 0.12;
export const PLAYER_WIDE_M = 0.5;
export const PLAYER_HIGH_M = 1.8;

export const SPEED_M_S = [15, 35] as const;
export const SPIN_REV_S = [-12, 12] as const;
export const DIRECTION_DEG = [-30, 30] as const;
export const ELEVATION_DEG = [5, 35] as const;
export const DISTANCE_M = [17, 35] as const;
export const PLAYERS = [0, 8] as const;

export const STEP_S = 0.01;
export const CUT_HALVINGS = 40;
export const LONGEST_S = 6;

export type Outcome = "goal" | "wall" | "frame" | "wide" | "over" | "short";

/** The engine's `Kick`: `x` runs to the right, `y` towards the goal, `z` up; a positive spin turns the ball
 *  anticlockwise as seen from above. */
export interface Kick {
  speed_m_s: number;
  spin_rev_s: number;
  direction_deg: number;
  elevation_deg: number;
  distance_m: number;
  players: number;
}

export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  z_m: number;
  speed_m_s: number;
}

/** One flight, as if no wall stood there. */
export interface Flight {
  moments: Moment[];
  wall: Moment | null;
  reached: boolean;
}

/** The engine's `KickFigures`. */
export interface KickFigures {
  outcome: Outcome;
  plain_outcome: Outcome;
  spin_factor: number;
  drag_coefficient: number;
  lift_coefficient: number;
  lift_n: number;
  lift_weights: number;
  circle_m: number | null;
  aim_m: number;
  aim_beyond_m: number;
  shade_m: number;
  gap_m: number | null;
  bend_m: number | null;
  end_x_m: number;
  end_y_m: number;
  end_z_m: number;
  end_s: number;
  end_m_s: number;
  slowest_m_s: number;
}

/** The engine's `Kick.__post_init__`: the same bounds, the same refusals. */
function check(kick: Kick): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(low <= value && value <= high)) throw new Error(what.replace("{}", `${low}`).replace("{}", `${high}`));
  };
  const players = "{} to {} whole players stand in the wall";
  within(kick.speed_m_s, SPEED_M_S, "the ball leaves the foot at {} to {} m/s");
  within(kick.spin_rev_s, SPIN_REV_S, "the ball turns {} to {} times a second");
  within(kick.direction_deg, DIRECTION_DEG, "the ball sets off {} to {} degrees to the right");
  within(kick.elevation_deg, ELEVATION_DEG, "the ball sets off {} to {} degrees up");
  within(kick.distance_m, DISTANCE_M, "the goal line is {} to {} m away");
  within(kick.players, PLAYERS, players);
  if (!Number.isInteger(kick.players)) within(Number.NaN, PLAYERS, players);
}

function spinFactor(speed: number, spin: number): number {
  return (RADIUS_M * 2 * Math.PI * Math.abs(spin)) / speed;
}

function reynolds(speed: number): number {
  return (2 * RADIUS_M * speed) / AIR_M2_S;
}

export function dragCoefficient(speed: number, spin: number): number {
  const slow = (DRAG_SLOW - DRAG_LEAST) / (1 + Math.exp((speed - CRISIS_M_S) / CRISIS_WIDTH_M_S));
  const gate = 1 / (1 + Math.exp(-(speed - RISE_FROM_M_S) / CRISIS_WIDTH_M_S));
  const rise = ((gate * (speed - RISE_FROM_M_S)) / (RISE_TO_M_S - RISE_FROM_M_S)) * (DRAG_FAST - DRAG_LEAST);
  return slow + DRAG_LEAST + rise + DRAG_SPIN * Math.min(spinFactor(speed, spin), DRAG_SPIN_TO);
}

export function liftCoefficient(speed: number, spin: number): number {
  const held = Math.min(Math.max(reynolds(speed), LIFT_FROM), LIFT_TO);
  return LIFT_MOST * (1 - Math.exp(-LIFT_CLIMB * held * Math.min(spinFactor(speed, spin), LIFT_SPIN_TO)));
}

function pushN(speed: number): number {
  return (AIR_KG_M3 * Math.PI * RADIUS_M ** 2 * speed ** 2) / 2;
}

/** `(ṙ, v̇)` of `(x, y, z, vx, vy, vz)`: drag, the Magnus force across the flight, gravity. */
function rates(state: readonly number[], spin: number): number[] {
  const [, , , vx, vy, vz] = state;
  const v = Math.sqrt(vx * vx + vy * vy + vz * vz);
  const unit = pushN(v) / (BALL_KG * v);
  const drag = dragCoefficient(v, spin) * unit;
  const lift = copysign(liftCoefficient(v, spin), spin) * unit;
  return [vx, vy, vz, -drag * vx - lift * vy, -drag * vy + lift * vx, -drag * vz - G];
}

const momentOf = (t: number, y: readonly number[]): Moment => ({
  t_s: t,
  x_m: y[0],
  y_m: y[1],
  z_m: y[2],
  speed_m_s: Math.sqrt(y[3] ** 2 + y[4] ** 2 + y[5] ** 2),
});

/** The kick's ball turning `spin` times a second: the kick's own spin, or none to compare. */
export function fly(kick: Kick, spin: number): Flight {
  check(kick);
  const step = (y: readonly number[], h: number) => rk4((_t, s) => rates(s, spin), 0, y, h);
  /** The part of a step from `y` after which `done` holds, by halving, and the state then. */
  const cut = (y: readonly number[], done: (s: readonly number[]) => boolean): [number, number[]] => {
    let low = 0;
    let high = STEP_S;
    for (let k = 0; k < CUT_HALVINGS; k++) {
      const mid = (low + high) / 2;
      if (done(step(y, mid))) high = mid;
      else low = mid;
    }
    return [high, step(y, high)];
  };
  const across = radians(kick.direction_deg);
  const up = radians(kick.elevation_deg);
  const level = kick.speed_m_s * Math.cos(up);
  let y = [0, 0, RADIUS_M, level * Math.sin(across), level * Math.cos(across), kick.speed_m_s * Math.sin(up)];
  const moments = [momentOf(0, y)];
  let wall: Moment | null = null;
  let reached = false;
  const ended = (s: readonly number[]) => s[1] >= kick.distance_m || s[2] < RADIUS_M;
  for (let i = 0; i < Math.round(LONGEST_S / STEP_S); i++) {
    const t = i * STEP_S;
    let h = STEP_S;
    let after = step(y, h);
    const over = ended(after);
    if (over) {
      [h, after] = cut(y, ended);
      reached = after[1] >= kick.distance_m;
    }
    if (y[1] < WALL_M && WALL_M <= after[1]) {
      const [at, there] = cut(y, (s) => s[1] >= WALL_M);
      wall = momentOf(t + at, there);
    }
    y = after;
    moments.push(momentOf(t + h, y));
    if (over) break;
  }
  return { moments, wall, reached };
}

export function wallHalfM(kick: Kick): number {
  return (kick.players * PLAYER_WIDE_M) / 2;
}

function shadeM(kick: Kick): number {
  return kick.players ? ((wallHalfM(kick) + RADIUS_M) * kick.distance_m) / WALL_M : 0;
}

function gapM(kick: Kick, flight: Flight): number | null {
  if (flight.wall === null || kick.players === 0) return null;
  return Math.abs(flight.wall.x_m) - wallHalfM(kick) - RADIUS_M;
}

function outcomeOf(kick: Kick, flight: Flight): Outcome {
  const gap = gapM(kick, flight);
  if (gap !== null && gap < 0 && flight.wall !== null && flight.wall.z_m < PLAYER_HIGH_M + RADIUS_M) return "wall";
  if (!flight.reached) return "short";
  const end = flight.moments[flight.moments.length - 1];
  const x = Math.abs(end.x_m);
  if (x < GOAL_HALF_M - RADIUS_M && end.z_m < GOAL_HIGH_M - RADIUS_M) return "goal";
  if (x < GOAL_HALF_M + FRAME_M + RADIUS_M && end.z_m < GOAL_HIGH_M + FRAME_M + RADIUS_M) return "frame";
  return x < GOAL_HALF_M ? "over" : "wide";
}

/** The page's numbers, from the kick's flight and the one without spin. A ball in the wall ends there. */
export function figures(kick: Kick, flight: Flight, plain: Flight): KickFigures {
  check(kick);
  const { speed_m_s: v, spin_rev_s: n } = kick;
  const lift = liftCoefficient(v, n) * pushN(v);
  const outcome = outcomeOf(kick, flight);
  const last = flight.moments[flight.moments.length - 1];
  const end = outcome === "wall" && flight.wall !== null ? flight.wall : last;
  const aim = kick.distance_m * Math.tan(radians(kick.direction_deg));
  return {
    outcome,
    plain_outcome: outcomeOf(kick, plain),
    spin_factor: spinFactor(v, n),
    drag_coefficient: dragCoefficient(v, n),
    lift_coefficient: liftCoefficient(v, n),
    lift_n: lift,
    lift_weights: lift / (BALL_KG * G),
    circle_m: lift > 0 ? (BALL_KG * v * v) / lift : null,
    aim_m: aim,
    aim_beyond_m: Math.abs(aim) - GOAL_HALF_M,
    shade_m: shadeM(kick),
    gap_m: gapM(kick, flight),
    bend_m: flight.reached && plain.reached ? plain.moments[plain.moments.length - 1].x_m - last.x_m : null,
    end_x_m: end.x_m,
    end_y_m: end.y_m,
    end_z_m: end.z_m,
    end_s: end.t_s,
    end_m_s: end.speed_m_s,
    slowest_m_s: Math.min(end.speed_m_s, ...flight.moments.filter((m) => m.t_s <= end.t_s).map((m) => m.speed_m_s)),
  };
}
