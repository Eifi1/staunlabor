/**
 * The golf ball with dents against a smooth one, in the browser: a line-for-line port of the engine's
 * `golf_ball_drag.py`, held to it by `engine-cases.json` (`simulate.test.ts`). The page asks this file,
 * not a route: every slider step is two whole flights, stepped in a few milliseconds. What the model
 * is, where it comes from and what it leaves out stands in the engine's docstring.
 */
import { G } from "./constants";
import { rk4 } from "./numerics";

export const BALL_KG = 0.04593;
export const BALL_M = 0.04267;
export const AIR_KG_M3 = 1.225;
export const AIR_M2_S = 1.46e-5;

export const SMOOTH_CRITICAL = 370_000;
export const DIMPLED_CRITICAL = 50_000;
export const BEFORE = 0.5;
export const SMOOTH_AFTER = 0.2;

export const DRAG_BASE = 0.24;
export const DRAG_SPIN = 0.18;
export const DRAG_WAVE = 0.06;
export const WAVE_FROM = 90_000;
export const WAVE_LONG = 200_000;
export const LIFT = 0.54;
export const LIFT_POWER = 0.4;
export const SPIN_DECAY = 0.00002;
export const FIT_FROM = 70_000;
export const FIT_TO = 210_000;

export const SMOOTH_LEAVES_DEG = 87;
export const DIMPLED_LEAVES_DEG = 107.5;

export const SPEED_M_S = [40, 80] as const;
export const LAUNCH_DEG = [5, 20] as const;
export const SPIN_RPM = [0, 4000] as const;

export const STEP_S = 0.01;
export const CUT_HALVINGS = 40;
export const LONGEST_S = 20;

export type Skin = "smooth" | "dimpled";
export type SmoothLift = "none" | "same";

/** The engine's `Shot`: how the ball leaves the club, and what lift the smooth one gets. */
export interface Shot {
  speed_m_s: number;
  launch_deg: number;
  spin_rpm: number;
  smooth_lift: SmoothLift;
}

export interface Moment {
  t_s: number;
  x_m: number;
  z_m: number;
  speed_m_s: number;
  spin_rad_s: number;
}

export interface Flight {
  moments: Moment[];
  carry_m: number;
  top_m: number;
  land_deg: number;
  slowest_m_s: number;
}

export interface GolfballFigures {
  reynolds: number;
  spin_factor: number;
  smooth_drag: number;
  dimpled_drag: number;
  smooth_drag_weights: number;
  dimpled_drag_weights: number;
  dimpled_lift: number;
  dimpled_lift_weights: number;
  smooth_carry_m: number;
  dimpled_carry_m: number;
  share: number;
}

/** Throws what the engine's `Shot` refuses. */
function check(shot: Shot): void {
  const bounds = [
    [shot.speed_m_s, SPEED_M_S, "the ball leaves the club at 40 to 80 m/s"],
    [shot.launch_deg, LAUNCH_DEG, "the ball leaves the club at 5 to 20 degrees"],
    [shot.spin_rpm, SPIN_RPM, "the ball spins at 0 to 4000 turns a minute"],
  ] as const;
  for (const [value, [low, high], words] of bounds) {
    if (!(value >= low && value <= high)) throw new RangeError(words);
  }
  if (shot.smooth_lift !== "none" && shot.smooth_lift !== "same") {
    throw new RangeError("the smooth ball has no lift or the dimpled ball's");
  }
}

const reynolds = (speed: number) => (speed * BALL_M) / AIR_M2_S;

/** How fast a golf ball must fly for its drag to fall. */
export const criticalSpeedMS = (skin: Skin) =>
  ((skin === "smooth" ? SMOOTH_CRITICAL : DIMPLED_CRITICAL) * AIR_M2_S) / BALL_M;

const spinFactor = (speed: number, spin: number) => ((BALL_M / 2) * spin) / speed;

export function dragCoefficient(skin: Skin, speed: number, spin: number): number {
  if (speed < criticalSpeedMS(skin)) return BEFORE;
  if (skin === "smooth") return SMOOTH_AFTER;
  const held = Math.min(Math.max(reynolds(speed), FIT_FROM), FIT_TO);
  const wave = DRAG_WAVE * Math.sin((Math.PI * (held - WAVE_FROM)) / WAVE_LONG);
  return DRAG_BASE + DRAG_SPIN * spinFactor(speed, spin) + wave;
}

export function liftCoefficient(skin: Skin, speed: number, spin: number, smoothLift: SmoothLift): number {
  if (skin === "smooth" && smoothLift === "none") return 0;
  return LIFT * spinFactor(speed, spin) ** LIFT_POWER;
}

const push = (speed: number) => ((AIR_KG_M3 * Math.PI * BALL_M ** 2) / 8) * speed ** 2;

/** Drag and lift at a moment of a flight, in the ball's own weights. */
export function forcesInWeights(skin: Skin, m: Pick<Moment, "speed_m_s" | "spin_rad_s">, smoothLift: SmoothLift) {
  const unit = push(m.speed_m_s) / (BALL_KG * G);
  return {
    drag: dragCoefficient(skin, m.speed_m_s, m.spin_rad_s) * unit,
    lift: liftCoefficient(skin, m.speed_m_s, m.spin_rad_s, smoothLift) * unit,
  };
}

/** The state `(x, z, vx, vz, ω)`'s rates. */
function rates(shot: Shot, skin: Skin, y: readonly number[]): number[] {
  const [, , vx, vz, spin] = y;
  const v = Math.hypot(vx, vz);
  const unit = push(v) / (BALL_KG * v);
  const drag = dragCoefficient(skin, v, spin) * unit;
  const lift = liftCoefficient(skin, v, spin, shot.smooth_lift) * unit;
  return [vx, vz, -drag * vx - lift * vz, -drag * vz + lift * vx - G, (-SPIN_DECAY * spin * v) / (BALL_M / 2)];
}

/** One ball from the club to the ground: a moment every step, the last the landing. */
export function fly(shot: Shot, skin: Skin): Flight {
  check(shot);
  const step = (y: readonly number[], h: number) => rk4((_t, s) => rates(shot, skin, s), 0, y, h);
  const a = (shot.launch_deg * Math.PI) / 180;
  const spin = (shot.spin_rpm * Math.PI) / 30;
  let y = [0, 0, shot.speed_m_s * Math.cos(a), shot.speed_m_s * Math.sin(a), spin];
  const moments: Moment[] = [{ t_s: 0, x_m: 0, z_m: 0, speed_m_s: shot.speed_m_s, spin_rad_s: spin }];
  for (let i = 0; i < Math.round(LONGEST_S / STEP_S); i++) {
    let h = STEP_S;
    let after = step(y, h);
    const down = after[1] < 0;
    if (down) {
      let low = 0;
      for (let k = 0; k < CUT_HALVINGS; k++) {
        const mid = (low + h) / 2;
        if (step(y, mid)[1] < 0) h = mid;
        else low = mid;
      }
      // On the ground, not a rounding's width under it.
      after = step(y, h);
      after[1] = 0;
    }
    y = after;
    moments.push({ t_s: i * STEP_S + h, x_m: y[0], z_m: y[1], speed_m_s: Math.hypot(y[2], y[3]), spin_rad_s: y[4] });
    if (down) break;
  }
  return {
    moments,
    carry_m: y[0],
    top_m: Math.max(...moments.map((m) => m.z_m)),
    land_deg: (Math.atan2(-y[3], y[2]) * 180) / Math.PI,
    slowest_m_s: Math.min(...moments.map((m) => m.speed_m_s)),
  };
}

/** The figures of a stroke from its two flights, which the page has already. */
export function figures(shot: Shot, smooth = fly(shot, "smooth"), dimpled = fly(shot, "dimpled")): GolfballFigures {
  check(shot);
  const start = dimpled.moments[0];
  const [v, spin] = [start.speed_m_s, start.spin_rad_s];
  const rough = forcesInWeights("dimpled", start, shot.smooth_lift);
  return {
    reynolds: reynolds(v),
    spin_factor: spinFactor(v, spin),
    smooth_drag: dragCoefficient("smooth", v, spin),
    dimpled_drag: dragCoefficient("dimpled", v, spin),
    smooth_drag_weights: forcesInWeights("smooth", start, shot.smooth_lift).drag,
    dimpled_drag_weights: rough.drag,
    dimpled_lift: liftCoefficient("dimpled", v, spin, shot.smooth_lift),
    dimpled_lift_weights: rough.lift,
    smooth_carry_m: smooth.carry_m,
    dimpled_carry_m: dimpled.carry_m,
    share: smooth.carry_m / dimpled.carry_m,
  };
}
