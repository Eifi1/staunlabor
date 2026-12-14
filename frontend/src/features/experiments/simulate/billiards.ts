/**
 * Coriolis at the billiard table, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/billiards.py` — the smooth hit of two
 * equal balls, the spin from the cue's height, each ball's slide on the cloth
 * (a constant acceleration, so a parabola) and its roll straight on at
 * `(5/7)·v₀ + (2/7)·w₀`, and the shot's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the twin draws both balls sixty times a second while they run, the
 * reader drags the aim and picks the cue's height, and the chart sweeps every
 * cut. Closed forms, no time loop; there is no route, and a change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { degrees, radians } from "./python";

export const BALL_DIAMETER_M = 0.05715;
export const CLOTH_FRICTION = 0.2;
export const ROLLING_TIP = 0.4;
export const TIP_LIMIT = 0.5;
export const SPIN_PER_TIP = 2.5;
export const CUT_MAX_DEG = 85.0;

/** The engine's `Shot`. */
export interface Shot {
  cut_deg: number;
  tip: number;
  speed_m_s: number;
  friction: number;
}

export function makeShot(cut_deg: number, tip: number, speed_m_s: number, friction: number): Shot {
  if (!(cut_deg >= 0.0 && cut_deg <= CUT_MAX_DEG)) throw new Error("the cut angle is between 0° (full) and 85°");
  if (!(tip >= -TIP_LIMIT && tip <= TIP_LIMIT))
    throw new Error("the cue strikes at most half the radius above or below the centre");
  if (!(speed_m_s >= 0.1 && speed_m_s <= 6.0)) throw new Error("the cue ball runs at between 0.1 and 6 m/s");
  if (!(friction >= 0.05 && friction <= 0.6)) throw new Error("the cloth's friction is between 0.05 and 0.6");
  return { cut_deg, tip, speed_m_s, friction };
}

/** `R·ω/v = (5/2)·h/R`. */
export const spinRatio = (tip: number) => SPIN_PER_TIP * tip;

/** The engine's `Run`: one ball from the hit on, `y` along the cue ball's line, `x` across it. */
export interface Run {
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
  ax_m_s2: number;
  ay_m_s2: number;
  slide_s: number;
  fx_m_s: number;
  fy_m_s: number;
}

export function run(start: [number, number], v: [number, number], w: [number, number], friction: number): Run {
  const ux = v[0] - w[0];
  const uy = v[1] - w[1];
  const slip = Math.hypot(ux, uy);
  if (slip === 0.0) {
    return {
      x_m: start[0],
      y_m: start[1],
      vx_m_s: v[0],
      vy_m_s: v[1],
      ax_m_s2: 0.0,
      ay_m_s2: 0.0,
      slide_s: 0.0,
      fx_m_s: v[0],
      fy_m_s: v[1],
    };
  }
  const a = friction * G;
  return {
    x_m: start[0],
    y_m: start[1],
    vx_m_s: v[0],
    vy_m_s: v[1],
    ax_m_s2: (-a * ux) / slip,
    ay_m_s2: (-a * uy) / slip,
    slide_s: (2 * slip) / (7 * a),
    fx_m_s: v[0] - (2 * ux) / 7,
    fy_m_s: v[1] - (2 * uy) / 7,
  };
}

/** Where the ball's centre is `t` seconds after the hit. */
export function position(r: Run, t: number): [number, number] {
  if (t < 0) throw new Error("the run starts at the hit");
  const s = Math.min(t, r.slide_s);
  const x = r.x_m + r.vx_m_s * s + (r.ax_m_s2 * s * s) / 2;
  const y = r.y_m + r.vy_m_s * s + (r.ay_m_s2 * s * s) / 2;
  const rolled = t - s;
  return [x + r.fx_m_s * rolled, y + r.fy_m_s * rolled];
}

/** The engine's `Hit`. */
export interface Hit {
  cue: Run;
  target: Run;
}

export function hit(shot: Shot): Hit {
  const phi = radians(shot.cut_deg);
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const v = shot.speed_m_s;
  const d = BALL_DIAMETER_M;
  const spin: [number, number] = [0.0, spinRatio(shot.tip) * v];
  const cue = run([d * s, -d * c], [v * s * c, v * s * s], spin, shot.friction);
  const target = run([0.0, 0.0], [-v * c * s, v * c * c], [0.0, 0.0], shot.friction);
  return { cue, target };
}

/** The direction `(vx, vy)` points, degrees from the cue ball's line towards its side. */
export const headingDeg = (vx: number, vy: number) => degrees(Math.atan2(vx, vy));

/** The engine's `BilliardsFigures`. */
export interface BilliardsFigures {
  spin: number;
  fraction: number;
  cue_deg: number;
  target_deg: number;
  between_deg: number;
  bend_deg: number;
  stopped: boolean;
  cue_slide_s: number;
  cue_roll_m: number;
  cue_speed_m_s: number;
  target_slide_s: number;
  target_roll_m: number;
  target_speed_m_s: number;
}

function rollsAtM(r: Run): number {
  const [x, y] = position(r, r.slide_s);
  return Math.hypot(x - r.x_m, y - r.y_m);
}

export function figures(shot: Shot): BilliardsFigures {
  const h = hit(shot);
  const cueSpeed = Math.hypot(h.cue.fx_m_s, h.cue.fy_m_s);
  const cueDeg = headingDeg(h.cue.fx_m_s, h.cue.fy_m_s);
  const targetDeg = -headingDeg(h.target.fx_m_s, h.target.fy_m_s);
  return {
    spin: spinRatio(shot.tip),
    fraction: 1 - Math.sin(radians(shot.cut_deg)),
    cue_deg: cueDeg,
    target_deg: targetDeg,
    between_deg: cueDeg + targetDeg,
    bend_deg: shot.cut_deg === 0.0 ? 0.0 : 90.0 - shot.cut_deg - cueDeg,
    stopped: cueSpeed === 0.0,
    cue_slide_s: h.cue.slide_s,
    cue_roll_m: rollsAtM(h.cue),
    cue_speed_m_s: cueSpeed,
    target_slide_s: h.target.slide_s,
    target_roll_m: rollsAtM(h.target),
    target_speed_m_s: Math.hypot(h.target.fx_m_s, h.target.fy_m_s),
  };
}
