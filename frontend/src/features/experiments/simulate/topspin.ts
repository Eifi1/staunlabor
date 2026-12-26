/**
 * The ball that drops into the court, in the browser: a line-for-line port of the engine's `topspin_drop.py`, held to it
 * by `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route: every slider step is a few flights, and
 * the angles that land in are looked for by halving, for each spin of the chart. What the model is, where its numbers come
 * from and what it leaves out stands in the engine's docstring.
 */
import { G } from "./constants";
import { rk4 } from "./numerics";
import { copysign, radians } from "./python";

export const BALL_KG = 0.057;
export const RADIUS_M = 0.033;
export const AIR_KG_M3 = 1.21;
export const NET_M = 11.887;
export const COURT_M = 23.77;
export const NET_HIGH_M = 0.9144;
export const DRAG_PLAIN = 0.55;
export const GRIP = 0.2;
export const SHARE = 2 / 3;
export const STEP_S = 0.01;
export const SOUGHT_DEG = [-10, 30] as const;
export const HALVINGS = 24;
export const SPEED_M_S = [25, 45] as const;
export const SPIN_REV_S = [-20, 50] as const;
export const ANGLE_DEG = [-5, 25] as const;
export const HEIGHT_M = [0.3, 2] as const;

export type Court = "clay" | "grass";
export type Outcome = "in" | "net" | "long";
/** The engine's `COURTS`: how much of the speed downwards comes back up, and the friction of a sliding ball. */
const COURTS: Record<Court, readonly [number, number]> = { clay: [0.85, 0.9], grass: [0.675, 0.55] };

/** The engine's `Stroke`: topspin is a positive spin, turns a second; the angle is above the horizontal. */
export interface Stroke {
  speed_m_s: number;
  spin_rev_s: number;
  angle_deg: number;
  height_m: number;
  court: Court;
}

/** The engine's `Moment`: `x` from the baseline towards the net, `y` up. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
}

interface Bounce {
  along_m_s: number;
  up_m_s: number;
  edge_m_s: number;
  grips: boolean;
}

/** From the least angle that lands in to the largest, degrees. */
export type Angles = readonly [number, number];

/** The engine's `TopspinFigures`. */
export interface TopspinFigures {
  outcome: Outcome;
  lands_m: number;
  over_net_m: number | null;
  flight_s: number;
  landing_deg: number;
  plain_outcome: Outcome;
  plain_lands_m: number;
  lift_n: number;
  lift_weights: number;
  lift_coefficient: number;
  drag_coefficient: number;
  window: Angles | null;
  plain_window: Angles | null;
  before_m_s: number;
  after_m_s: number;
  after_plain_m_s: number;
  grips: boolean;
  kick_m: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Stroke.__post_init__`: the same bounds, the same refusals. */
function checkStroke(s: Stroke): void {
  if (!within(s.speed_m_s, SPEED_M_S)) throw new Error("the ball is hit at 25 to 45 m/s");
  if (!within(s.spin_rev_s, SPIN_REV_S)) throw new Error("the ball turns -20 to 50 times a second");
  if (!within(s.angle_deg, ANGLE_DEG)) throw new Error("the ball leaves at -5 to 25 degrees");
  if (!within(s.height_m, HEIGHT_M)) throw new Error("the ball is hit 0.3 to 2 m up");
  if (!(s.court in COURTS)) throw new Error("the court is clay or grass");
}

export function edgeMs(spinRevS: number): number {
  return 2 * Math.PI * RADIUS_M * spinRevS;
}

export function liftCoefficient(speed: number, edge: number): number {
  return edge === 0 ? 0 : copysign(1 / (2 + speed / Math.abs(edge)), edge);
}

function dragCoefficient(speed: number, edge: number): number {
  if (edge === 0) return DRAG_PLAIN;
  return DRAG_PLAIN + 1 / (22.5 + 4.2 * (speed / Math.abs(edge)) ** 2.5) ** 0.4;
}

function pushN(speed: number): number {
  return 0.5 * AIR_KG_M3 * Math.PI * RADIUS_M ** 2 * speed ** 2;
}

function rates(edge: number, vx: number, vy: number): [number, number] {
  const speed = Math.hypot(vx, vy);
  if (speed === 0) return [0, -G];
  const k = pushN(speed) / (BALL_KG * speed);
  const [lift, drag] = [liftCoefficient(speed, edge), dragCoefficient(speed, edge)];
  return [k * (lift * vy - drag * vx), -k * (lift * vx + drag * vy) - G];
}

export function fly(start: Moment, edge: number): Moment[] {
  const f = (_t: number, s: readonly number[]) => [s[2], s[3], ...rates(edge, s[2], s[3])];
  const way = [start];
  let state: readonly number[] = [start.x_m, start.y_m, start.vx_m_s, start.vy_m_s];
  for (;;) {
    const after = rk4(f, 0, state, STEP_S);
    const t = start.t_s + STEP_S * way.length;
    if (after[1] <= 0) {
      const share = state[1] / (state[1] - after[1]);
      const [x, , vx, vy] = state.map((a, i) => a + share * (after[i] - a));
      way.push({ t_s: t - (1 - share) * STEP_S, x_m: x, y_m: 0, vx_m_s: vx, vy_m_s: vy });
      return way;
    }
    way.push({ t_s: t, x_m: after[0], y_m: after[1], vx_m_s: after[2], vy_m_s: after[3] });
    state = after;
  }
}

export function struck(speed: number, angleDeg: number, heightM: number): Moment {
  const a = radians(angleDeg);
  return { t_s: 0, x_m: 0, y_m: heightM, vx_m_s: speed * Math.cos(a), vy_m_s: speed * Math.sin(a) };
}

function overNetM(way: readonly Moment[]): number | null {
  for (let i = 1; i < way.length; i += 1) {
    const [a, b] = [way[i - 1], way[i]];
    if (b.x_m >= NET_M) return a.y_m + ((NET_M - a.x_m) / (b.x_m - a.x_m)) * (b.y_m - a.y_m);
  }
  return null;
}

function outcomeOf(way: readonly Moment[]): Outcome {
  const height = overNetM(way);
  if (height === null || height <= NET_HIGH_M) return "net";
  return way[way.length - 1].x_m <= COURT_M ? "in" : "long";
}

/** `halvings` is the page's: the chart's many spins ask for less than the engine's 24, which every number shown gets. */
export function windowOf(speed: number, spinRevS: number, heightM: number, halvings = HALVINGS): Angles | null {
  const ends = (angle: number) => outcomeOf(fly(struck(speed, angle, heightM), edgeMs(spinRevS)));
  const halved = (from: number, past: readonly Outcome[]) => {
    let [low, high] = [from, SOUGHT_DEG[1] as number];
    for (let i = 0; i < halvings; i += 1) {
      const middle = (low + high) / 2;
      if (past.includes(ends(middle))) high = middle;
      else low = middle;
    }
    return high;
  };
  const least = halved(SOUGHT_DEG[0], ["in", "long"]);
  return ends(least) === "long" ? null : [least, halved(least, ["long"])];
}

function bounce(along: number, down: number, edge: number, court: Court): Bounce {
  const [back, friction] = COURTS[court];
  const asked = (SHARE / (1 + SHARE)) * (1 + GRIP) * (along - edge);
  const most = friction * (1 + back) * down;
  const grips = Math.abs(asked) <= most;
  const lost = grips ? asked : copysign(most, asked);
  return { along_m_s: along - lost, up_m_s: back * down, edge_m_s: edge + lost / SHARE, grips };
}

export function rebound(stroke: Stroke, landing: Moment): Moment[] {
  const b = bounce(landing.vx_m_s, -landing.vy_m_s, edgeMs(stroke.spin_rev_s), stroke.court);
  return fly({ ...landing, y_m: 0, vx_m_s: b.along_m_s, vy_m_s: b.up_m_s }, b.edge_m_s);
}

export function figures(stroke: Stroke): TopspinFigures {
  checkStroke(stroke);
  const edge = edgeMs(stroke.spin_rev_s);
  const start = struck(stroke.speed_m_s, stroke.angle_deg, stroke.height_m);
  const [way, plain] = [fly(start, edge), fly(start, 0)];
  const end = way[way.length - 1];
  const after = bounce(end.vx_m_s, -end.vy_m_s, edge, stroke.court);
  const lift = liftCoefficient(stroke.speed_m_s, edge);
  const liftN = pushN(stroke.speed_m_s) * lift;
  return {
    outcome: outcomeOf(way),
    lands_m: end.x_m,
    over_net_m: overNetM(way),
    flight_s: end.t_s,
    landing_deg: Math.atan2(-end.vy_m_s, end.vx_m_s) / radians(1),
    plain_outcome: outcomeOf(plain),
    plain_lands_m: plain[plain.length - 1].x_m,
    lift_n: liftN,
    lift_weights: liftN / (BALL_KG * G),
    lift_coefficient: lift,
    drag_coefficient: dragCoefficient(stroke.speed_m_s, edge),
    window: windowOf(stroke.speed_m_s, stroke.spin_rev_s, stroke.height_m),
    plain_window: windowOf(stroke.speed_m_s, 0, stroke.height_m),
    before_m_s: end.vx_m_s,
    after_m_s: after.along_m_s,
    after_plain_m_s: bounce(end.vx_m_s, -end.vy_m_s, 0, stroke.court).along_m_s,
    grips: after.grips,
    kick_m: Math.max(...rebound(stroke, end).map((moment) => moment.y_m)),
  };
}
