/**
 * Catching a high ball, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/catching_fly_ball.py` — the ball's
 * flight with the air's drag, the four runners, what they see, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and picks a runner, and the drawing and the charts follow at once. A change to the model is made
 * in Python first.
 */

const G = 9.81;
export const START_M = 45.0;
const LEGS_M_S2 = 4.0;
const REACH_M = 1.0;
export const STEPS_PER_S = 240;
const BEFORE_S = 0.24;
export const RUNNERS = ["rule", "angle", "parabola", "stand"] as const;

export type Runner = (typeof RUNNERS)[number];

/** The engine's `Throw`: the ball's speed, m/s, how steeply it goes up, °, the drag, 1/m; the runner's highest speed, m/s, how long he only
 *  looks, s, and what he goes by. */
export interface Throw {
  speed_m_s: number;
  angle_deg: number;
  drag_per_m: number;
  top_m_s: number;
  wait_s: number;
  runner: Runner;
}

/** The engine's `Ball`: its way from the thrower, m, its height over the eyes, m, its velocity, m/s. */
export interface Ball {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** The engine's `Step`: where the runner is, m, his speed, away from the thrower positive, m/s, `tan α` and its rate, 1/s; null once the ball
 *  is no longer in front of him. */
export interface Step {
  z: number;
  u: number;
  image: number | null;
  rate: number | null;
}

/** The engine's `CatchFigures`. */
export interface CatchFigures {
  land_m: number;
  flight_s: number;
  height_m: number;
  vacuum_m: number;
  miss_m: number;
  caught: boolean;
  end_m_s: number;
  most_m_s: number;
  rate_start: number | null;
  rate_end: number | null;
}

function within(name: string, value: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(value) && value >= lowest && value <= highest)) {
    throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
}

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(w: Throw): void {
  within("speed_m_s", w.speed_m_s, 18, 30);
  within("angle_deg", w.angle_deg, 30, 75);
  within("drag_per_m", w.drag_per_m, 0, 0.02);
  within("top_m_s", w.top_m_s, 2, 10);
  within("wait_s", w.wait_s, 0.2, 1.5);
  if (!RUNNERS.includes(w.runner)) throw new Error(`runner must be one of ${RUNNERS.join(", ")}`);
}

function drag(k: number, vx: number, vy: number): [number, number] {
  const v = Math.hypot(vx, vy);
  return [-k * v * vx, -G - k * v * vy];
}

/** One step of the classical Runge–Kutta method. */
function next(k: number, b: Ball, dt: number): Ball {
  const [ax1, ay1] = drag(k, b.vx, b.vy);
  const [ax2, ay2] = drag(k, b.vx + (dt / 2) * ax1, b.vy + (dt / 2) * ay1);
  const [ax3, ay3] = drag(k, b.vx + (dt / 2) * ax2, b.vy + (dt / 2) * ay2);
  const [ax4, ay4] = drag(k, b.vx + dt * ax3, b.vy + dt * ay3);
  return {
    t: b.t + dt,
    x: b.x + dt * (b.vx + (dt / 6) * (ax1 + ax2 + ax3)),
    y: b.y + dt * (b.vy + (dt / 6) * (ay1 + ay2 + ay3)),
    vx: b.vx + (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4),
    vy: b.vy + (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4),
  };
}

/** The ball every 240th of a second, the last moment the landing: back at the height of the eyes. */
export function flight(w: Throw): Ball[] {
  checkThrow(w);
  const dt = 1 / STEPS_PER_S;
  const a = (w.angle_deg * Math.PI) / 180;
  const balls: Ball[] = [{ t: 0, x: 0, y: 0, vx: w.speed_m_s * Math.cos(a), vy: w.speed_m_s * Math.sin(a) }];
  for (;;) {
    const b = balls[balls.length - 1];
    const after = next(w.drag_per_m, b, dt);
    if (after.y > 0) {
      balls.push(after);
      continue;
    }
    balls.push(next(w.drag_per_m, b, (b.y / (b.y - after.y)) * dt));
    return balls;
  }
}

/** `x + v_x·(v_y + √(v_y² + 2·g·y))/g`: where the ball would come down from here on without air. */
function parabolaM(b: Ball): number {
  return b.x + (b.vx * (b.vy + Math.sqrt(b.vy * b.vy + 2 * G * b.y))) / G;
}

/** The acceleration the runner would like, before his legs have their say. */
function wanted(w: Throw, b: Ball, z: number, u: number, aim: number, dt: number): number {
  const r = z - b.x;
  const closing = u - b.vx;
  if (w.runner === "parabola") {
    const gap = aim - z;
    const speed = Math.min(w.top_m_s, Math.sqrt(2 * LEGS_M_S2 * Math.abs(gap)));
    return ((gap < 0 ? -speed : speed) - u) / dt;
  }
  if (r <= 0) return LEGS_M_S2;
  if (w.runner === "angle") return (b.vx + (b.vy * r) / b.y - u) / dt;
  const [ax, ay] = drag(w.drag_per_m, b.vx, b.vy);
  return ax + (r * ay - 2 * b.vy * closing) / b.y + (2 * closing * closing) / r;
}

function seen(b: Ball, z: number, u: number): Step {
  const r = z - b.x;
  if (r <= 0) return { z, u, image: null, rate: null };
  return { z, u, image: b.y / r, rate: (b.vy * r - b.y * (u - b.vx)) / (r * r) };
}

/** The runner at each of `balls`' moments. */
export function run(w: Throw, balls: readonly Ball[]): Step[] {
  let z = START_M;
  let u = 0;
  let aim: number | null = null;
  const steps = [seen(balls[0], z, u)];
  for (let i = 0; i + 1 < balls.length; i++) {
    const b = balls[i];
    const dt = balls[i + 1].t - b.t;
    let faster = u;
    if (w.runner !== "stand" && b.t >= w.wait_s - 1e-9 && dt > 1e-9) {
      aim ??= parabolaM(b);
      const a = Math.max(-LEGS_M_S2, Math.min(LEGS_M_S2, wanted(w, b, z, u, aim, dt)));
      faster = Math.max(-w.top_m_s, Math.min(w.top_m_s, u + a * dt));
    }
    z += (dt * (u + faster)) / 2;
    u = faster;
    steps.push(seen(balls[i + 1], z, u));
  }
  return steps;
}

/** The page's numbers for `w`, its flight and its run. */
export function figures(w: Throw, balls: readonly Ball[], steps: readonly Step[]): CatchFigures {
  const last = balls[balls.length - 1];
  const end = steps[steps.length - 1];
  const miss = end.z - last.x;
  return {
    land_m: last.x,
    flight_s: last.t,
    height_m: Math.max(...balls.map((b) => b.y)),
    vacuum_m: parabolaM(balls[0]),
    miss_m: miss,
    caught: Math.abs(miss) <= REACH_M,
    end_m_s: end.u,
    most_m_s: Math.max(...steps.map((s) => Math.abs(s.u))),
    rate_start: steps[balls.findIndex((b) => b.t >= w.wait_s - 1e-9)].rate,
    rate_end: steps[balls.findIndex((b) => b.t >= last.t - BEFORE_S)].rate,
  };
}
