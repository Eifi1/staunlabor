/**
 * The ball that turns back, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/superball_bounce.py`
 * — a bounce off floor or tabletop, the flight between them, where the ball is at any moment and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader throws again and again and moves the sliders, and the drawing follows at once. Closed forms, no time
 * loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const GRAVITY = 9.81;
export const GAP_M = 0.7;
export const TABLE_M = 1.6;
export const RADIUS_M = 0.025;
export const HAND_M = 0.45;
export const SHARE = 2 / 5;
export const SPEED_M_S: readonly [number, number] = [4, 12];
export const ANGLE_DEG: readonly [number, number] = [30, 70];
export const SPIN_S: readonly [number, number] = [-20, 20];
export const GRIP: readonly [number, number] = [-1, 1];
export const LIFT: readonly [number, number] = [0.6, 1];
export const MOST_BOUNCES = 12;

export type Surface = "floor" | "table";

/** The engine's `Throw`: speed, angle below the horizontal, spin (turns a second, topspin plus), e_x and e_y. */
export interface Throw {
  speed_m_s: number;
  angle_deg: number;
  spin_s: number;
  grip: number;
  lift: number;
}

/** The engine's `Leg`: one flight, where it starts and with which speeds. */
export interface Leg {
  start: "hand" | Surface;
  t_s: number;
  x_m: number;
  y_m: number;
  v_m_s: number;
  up_m_s: number;
  edge_m_s: number;
}

/** The engine's `Place`. */
export interface Place {
  x_m: number;
  y_m: number;
  turn_rad: number;
  bounces: number;
}

/** The engine's `SuperballFigures`. */
export interface SuperballFigures {
  outcome: "back" | "through" | "stays";
  bounces: number;
  end_s: number;
  end_height_m: number;
  deepest_m: number;
  along: number;
  end_spin_s: number;
  kept: number;
  friction: number;
}

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(ball: Throw): void {
  const bounds: [number, readonly [number, number], string][] = [
    [ball.speed_m_s, SPEED_M_S, "the ball is thrown at 4 to 12 m/s"],
    [ball.angle_deg, ANGLE_DEG, "the throw points 30 to 70 degrees down"],
    [ball.spin_s, SPIN_S, "the ball spins at most 20 times a second"],
    [ball.grip, GRIP, "the grip is from -1 to 1"],
    [ball.lift, LIFT, "the lift is from 0.6 to 1"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(message);
  }
}

/** The speed along the surface and the edge's speed after a bounce. */
export function bounce(v: number, edge: number, grip: number, surface: Surface): [number, number] {
  const side = surface === "floor" ? 1 : -1;
  const slip = v - side * edge;
  const turned = ((1 + grip) * slip) / (1 + SHARE);
  return [v - SHARE * turned, edge + side * turned];
}

function nextHit(y: number, up: number): [number, Surface] {
  const ceiling = GAP_M - RADIUS_M;
  const floor = RADIUS_M;
  const reach = up * up - 2 * GRAVITY * (ceiling - y);
  if (up > 0 && reach >= 0) return [(up - Math.sqrt(reach)) / GRAVITY, "table"];
  return [(up + Math.sqrt(Math.max(0, up * up + 2 * GRAVITY * (y - floor)))) / GRAVITY, "floor"];
}

/** Every leg from the hand on, and when the ball leaves by an edge or is followed no more. */
export function flight(ball: Throw): { legs: Leg[]; end_s: number } {
  checkThrow(ball);
  const angle = (ball.angle_deg * Math.PI) / 180;
  const along = ball.speed_m_s * Math.cos(angle);
  const down = ball.speed_m_s * Math.sin(angle);
  const edge0 = 2 * Math.PI * RADIUS_M * ball.spin_s;
  const legs: Leg[] = [{ start: "hand", t_s: 0, x_m: 0, y_m: HAND_M, v_m_s: along, up_m_s: -down, edge_m_s: edge0 }];
  for (;;) {
    const leg = legs[legs.length - 1];
    const [wait, surface] = nextHit(leg.y_m, leg.up_m_s);
    const x = leg.x_m + leg.v_m_s * wait;
    if (!(x >= 0 && x <= TABLE_M)) {
      const edge = x > TABLE_M ? TABLE_M : 0;
      return { legs, end_s: leg.t_s + (edge - leg.x_m) / leg.v_m_s };
    }
    if (legs.length > MOST_BOUNCES) return { legs, end_s: leg.t_s + wait };
    const [v, spin] = bounce(leg.v_m_s, leg.edge_m_s, ball.grip, surface);
    legs.push({
      start: surface,
      t_s: leg.t_s + wait,
      x_m: x,
      y_m: surface === "floor" ? RADIUS_M : GAP_M - RADIUS_M,
      v_m_s: v,
      up_m_s: -ball.lift * (leg.up_m_s - GRAVITY * wait),
      edge_m_s: spin,
    });
  }
}

function height(leg: Leg, t_s: number): number {
  const since = t_s - leg.t_s;
  return leg.y_m + leg.up_m_s * since - (GRAVITY * since * since) / 2;
}

/** Where the ball is `t_s` after the throw; before it in the hand, after the end where it was followed to. */
export function place(ball: Throw, t_s: number): Place {
  if (!Number.isFinite(t_s)) throw new Error("the time is a number");
  const { legs, end_s } = flight(ball);
  const now = Math.min(Math.max(t_s, 0), end_s);
  let turn = 0;
  let at = 0;
  while (at + 1 < legs.length && legs[at + 1].t_s <= now) {
    turn += (legs[at].edge_m_s / RADIUS_M) * (legs[at + 1].t_s - legs[at].t_s);
    at += 1;
  }
  const leg = legs[at];
  const since = now - leg.t_s;
  return {
    x_m: leg.x_m + leg.v_m_s * since,
    y_m: height(leg, now),
    turn_rad: turn + (leg.edge_m_s / RADIUS_M) * since,
    bounces: at,
  };
}

function energy(leg: Leg): number {
  return (leg.v_m_s ** 2 + leg.up_m_s ** 2 + SHARE * leg.edge_m_s ** 2) / 2 + GRAVITY * leg.y_m;
}

export function figures(ball: Throw): SuperballFigures {
  const { legs, end_s } = flight(ball);
  const first = legs[0];
  const last = legs[legs.length - 1];
  const endX = last.x_m + last.v_m_s * (end_s - last.t_s);
  const asked = legs.slice(1).map((after, i) => {
    const before = legs[i];
    const arriving = Math.abs(before.up_m_s - GRAVITY * (after.t_s - before.t_s));
    return Math.abs(after.v_m_s - before.v_m_s) / (arriving + Math.abs(after.up_m_s));
  });
  return {
    outcome: legs.length > MOST_BOUNCES ? "stays" : last.v_m_s < 0 ? "back" : "through",
    bounces: legs.length - 1,
    end_s,
    end_height_m: height(last, end_s),
    deepest_m: Math.max(endX, ...legs.map((leg) => leg.x_m)),
    along: last.v_m_s / first.v_m_s,
    end_spin_s: last.edge_m_s / (2 * Math.PI * RADIUS_M),
    kept: energy(last) / energy(first),
    friction: Math.max(0, ...asked.slice(0, 3)),
  };
}
