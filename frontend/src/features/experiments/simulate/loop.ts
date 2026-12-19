/**
 * The ball in the loop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/loop_the_loop.py` — the least start
 * `ρ·(5 + κ)/2`, the circle's push, where the ball leaves and lands, the track
 * and the run stepped a millisecond, split at the track's joints — held to it by
 * `simulate.test.ts`.
 *
 * The page runs the ball as the reader watches and sets the loop with sliders,
 * so there is no route. A change to the physics is made in Python first.
 */

import { G, HOLLOW_BALL_INERTIA, SOLID_BALL_INERTIA } from "./constants";
import { pyMod, TO_DEG, TO_RAD } from "./python";

export type Body = "solid" | "hollow" | "block";
export type Outcome = "through" | "falls" | "back";
export type End = "through" | "landed" | "back";
type Event = "leave" | "through" | "back";

/** The bodies: a solid ball, a thin hollow one, a block that slides without friction. */
export const BODIES: readonly Body[] = ["solid", "hollow", "block"];
/** I/(m·r²) of each. */
export const INERTIA: Readonly<Record<Body, number>> = {
  solid: SOLID_BALL_INERTIA,
  hollow: HOLLOW_BALL_INERTIA,
  block: 0.0,
};
/** The ramp's slope, °. */
export const RAMP_DEG = 60.0;
/** The bend at the ramp's foot and the two flats, in the loop's radii (the track's). */
export const BEND = 0.25;
export const ENTRY = 1.0;
export const EXIT = 1.2;
/** The run's step, the halvings that find an event within it, the longest run. */
export const STEP_S = 1e-3;
export const HALVINGS = 40;
export const MOST_S = 30.0;
/** The largest ball against the loop's radius, the widest rails against the ball. */
export const MOST_BALL = 0.4;
export const MOST_GAP = 0.9;
/** The highest start, m. */
export const MOST_START_M = 2.0;
/** A start within a millionth of the least start counts as through, within a
 *  millionth of the loop's middle as rolling back. */
export const NEAR = 1e-6;

/** The engine's `Loop`: the loop's radius where the ball runs, the ball across,
 *  the rails' gap, the body, and the centre's start above its lowest point, m. */
export interface Loop {
  loop_m: number;
  ball_m: number;
  gap_m: number;
  body: Body;
  start_m: number;
}

const finite = Number.isFinite;

/** The engine's refusals, in its words. */
export function checkLoop(loop: Loop): void {
  if (!(finite(loop.loop_m) && loop.loop_m >= 0.05 && loop.loop_m <= 1.0))
    throw new RangeError("the loop's radius is 5 cm to 1 m");
  if (!(finite(loop.ball_m) && loop.ball_m >= 0.005 && loop.ball_m <= MOST_BALL * loop.loop_m))
    throw new RangeError("the ball is 5 mm across to four tenths of the loop's radius");
  if (!(finite(loop.gap_m) && loop.gap_m >= 0 && loop.gap_m <= MOST_GAP * loop.ball_m))
    throw new RangeError("the rails touch the ball naught to nine tenths of its width apart");
  if (!BODIES.includes(loop.body)) throw new RangeError(`the body is one of ${BODIES.join(", ")}`);
  if (!(finite(loop.start_m) && bendTopM(loop) < loop.start_m && loop.start_m <= MOST_START_M))
    throw new RangeError(`the ball starts on the ramp, above its bend, at most ${MOST_START_M} m up`);
}

/** `r_c`: the centre's distance from the line it rolls on, `√(r² − (w/2)²)`; the block's half height. */
export function liftM(loop: Loop): number {
  const r = loop.ball_m / 2;
  if (loop.body === "block") return r;
  return Math.sqrt(r * r - (loop.gap_m / 2) ** 2);
}

/** `ρ = R − r_c`: the radius of the circle the centre runs on. */
export const pathM = (loop: Loop) => loop.loop_m - liftM(loop);

/** `κ = k/(1 − (w/d)²)`: the spin's energy over `½·m·v²`; naught for the block. */
function kappaOf(body: Body, gapShare: number): number {
  if (!BODIES.includes(body)) throw new RangeError(`the body is one of ${BODIES.join(", ")}`);
  if (!(finite(gapShare) && gapShare >= 0 && gapShare <= MOST_GAP))
    throw new RangeError("the rails touch the ball naught to nine tenths of its width apart");
  return body === "block" ? 0.0 : INERTIA[body] / (1 - gapShare * gapShare);
}

const spinFactor = (loop: Loop) => kappaOf(loop.body, loop.gap_m / loop.ball_m);

/** `(5 + κ)/2`: the least start in the centre circle's radii. */
export const leastRatio = (body: Body, gapShare: number) => (5 + kappaOf(body, gapShare)) / 2;

const leastStartM = (loop: Loop) => pathM(loop) * leastRatio(loop.body, loop.gap_m / loop.ball_m);

/** Where the centre's ramp meets the bend: `b·(1 − cos α)`, `b = R/4 − r_c`. */
export function bendTopM(loop: Loop): number {
  return (BEND * loop.loop_m - liftM(loop)) * (1 - Math.cos(RAMP_DEG * TO_RAD));
}

function outcome(loop: Loop): Outcome {
  if (loop.start_m >= leastStartM(loop) * (1 - NEAR)) return "through";
  return loop.start_m <= pathM(loop) * (1 + NEAR) ? "back" : "falls";
}

function speedMS(loop: Loop, heightM: number): number {
  return Math.sqrt(Math.max(0.0, (2 * G * (loop.start_m - heightM)) / (1 + spinFactor(loop))));
}

/** `N/(m·g) = 2·(h − ρ·(1 − cos φ))/((1 + κ)·ρ) + cos φ`: the circle's push in
 *  weights, `φ` round from its foot, as if the ball were held to it. */
export function normalG(loop: Loop, phiDeg: number): number {
  const rho = pathM(loop);
  const c = Math.cos(phiDeg * TO_RAD);
  return (2 * (loop.start_m - rho * (1 - c))) / ((1 + spinFactor(loop)) * rho) + c;
}

function leaveDeg(loop: Loop): number | null {
  if (outcome(loop) !== "falls") return null;
  const rho = pathM(loop);
  return Math.acos((-2 * (loop.start_m - rho)) / ((3 + spinFactor(loop)) * rho)) * TO_DEG;
}

function turnDeg(loop: Loop): number | null {
  if (outcome(loop) !== "back") return null;
  return Math.acos(1 - loop.start_m / pathM(loop)) * TO_DEG;
}

interface Flight {
  time_s: number;
  land_deg: number;
}

function land(rho: number, phi: number, v: number, c2: number): Flight {
  const vx = v * Math.cos(phi);
  const vy = v * Math.sin(phi);
  // The flight's distance from the centre, squared, less ρ², over τ²: c2 − g·vy·τ + g²τ²/4.
  const tau = (2 * (vy + Math.sqrt(Math.max(0.0, vy * vy - c2)))) / G;
  const x = rho * Math.sin(phi) + vx * tau;
  const y = rho * (1 - Math.cos(phi)) + vy * tau - (G * tau * tau) / 2;
  return { time_s: tau, land_deg: pyMod(Math.atan2(x, rho - y) * TO_DEG, 360) };
}

function flight(loop: Loop): Flight | null {
  const phiDeg = leaveDeg(loop);
  if (phiDeg === null) return null;
  const rho = pathM(loop);
  const phi = phiDeg * TO_RAD;
  return land(rho, phi, Math.sqrt(-G * rho * Math.cos(phi)), 0.0);
}

/** The engine's `LoopFigures`, its names kept. */
export interface LoopFigures {
  lift_m: number;
  path_m: number;
  spin: number;
  spin_share: number;
  least_m: number;
  least_ratio: number;
  start_ratio: number;
  outcome: Outcome;
  foot_m_s: number;
  top_m_s: number | null;
  foot_g: number;
  side_g: number | null;
  top_g: number | null;
  least_foot_g: number;
  leave_deg: number | null;
  leave_m: number | null;
  flight_s: number | null;
  land_deg: number | null;
  turn_deg: number | null;
}

/** The page's numbers for `loop`, every one a closed form. */
export function figures(loop: Loop): LoopFigures {
  checkLoop(loop);
  const rho = pathM(loop);
  const kappa = spinFactor(loop);
  const ending = outcome(loop);
  const least = leastStartM(loop);
  const leave = leaveDeg(loop);
  const fly = flight(loop);
  const through = ending === "through";
  return {
    lift_m: liftM(loop),
    path_m: rho,
    spin: kappa,
    spin_share: kappa / (1 + kappa),
    least_m: least,
    least_ratio: least / rho,
    start_ratio: loop.start_m / rho,
    outcome: ending,
    foot_m_s: speedMS(loop, 0.0),
    top_m_s: through ? speedMS(loop, 2 * rho) : null,
    foot_g: normalG(loop, 0.0),
    side_g: loop.start_m >= rho ? normalG(loop, 90.0) : null,
    top_g: through ? normalG(loop, 180.0) : null,
    least_foot_g: 2 + 4 / (1 + kappa),
    leave_deg: leave,
    leave_m: leave === null ? null : rho * (1 - Math.cos(leave * TO_RAD)),
    flight_s: fly === null ? null : fly.time_s,
    land_deg: fly === null ? null : fly.land_deg,
    turn_deg: turnDeg(loop),
  };
}

// ── the track ────────────────────────────────────────────────────────────────

/** A stretch of the centre's path: where it begins along it, how long it is,
 *  its first point and slope (rad), and its curvature (1/m, to the left). */
export interface Piece {
  from_m: number;
  length_m: number;
  x_m: number;
  y_m: number;
  slope: number;
  curvature: number;
}

/** The ramp, the bend, the flat in, the circle and the flat out, the origin at
 *  the centre's lowest point in the loop, `x` along the flat, `y` up. */
export function pieces(loop: Loop): Piece[] {
  const alpha = RAMP_DEG * TO_RAD;
  const rho = pathM(loop);
  const bend = BEND * loop.loop_m - liftM(loop);
  const footX = -ENTRY * loop.loop_m - bend * Math.sin(alpha);
  const footY = bend * (1 - Math.cos(alpha));
  const ramp = (loop.start_m - footY) / Math.sin(alpha);
  const shape: [number, number, number, number, number][] = [
    [ramp, footX - ramp * Math.cos(alpha), loop.start_m, -alpha, 0.0],
    [bend * alpha, footX, footY, -alpha, 1 / bend],
    [ENTRY * loop.loop_m, -ENTRY * loop.loop_m, 0.0, 0.0, 0.0],
    [2 * Math.PI * rho, 0.0, 0.0, 0.0, 1 / rho],
    [EXIT * loop.loop_m, 0.0, 0.0, 0.0, 0.0],
  ];
  const out: Piece[] = [];
  let at = 0.0;
  for (const [length, x, y, slope, curvature] of shape) {
    out.push({ from_m: at, length_m: length, x_m: x, y_m: y, slope, curvature });
    at += length;
  }
  return out;
}

function pieceAt(track: readonly Piece[], s: number): Piece {
  for (let i = 1; i < track.length; i++) if (s < track[i].from_m) return track[i - 1];
  return track[track.length - 1];
}

/** The centre `s` along the path: `x`, `y`, the slope (rad) and the curvature. */
export function point(track: readonly Piece[], s: number): [number, number, number, number] {
  const p = pieceAt(track, s);
  const u = s - p.from_m;
  if (p.curvature === 0) return [p.x_m + u * Math.cos(p.slope), p.y_m + u * Math.sin(p.slope), p.slope, 0.0];
  const r = 1 / p.curvature;
  const cx = p.x_m - r * Math.sin(p.slope);
  const cy = p.y_m + r * Math.cos(p.slope);
  const theta = p.slope + p.curvature * u;
  return [cx + r * Math.sin(theta), cy - r * Math.cos(theta), theta, p.curvature];
}

// ── the run ──────────────────────────────────────────────────────────────────

const accel = (track: readonly Piece[], kappa: number, s: number) => (-G * Math.sin(point(track, s)[2])) / (1 + kappa);

/** `(v²·c + g·cos θ)/g`: the track's push on the body, in weights. */
function pushG(track: readonly Piece[], s: number, v: number): number {
  const [, , slope, curvature] = point(track, s);
  return (v * v * curvature + G * Math.cos(slope)) / G;
}

function step(track: readonly Piece[], kappa: number, s: number, v: number, h: number): [number, number] {
  const a1 = accel(track, kappa, s);
  const s2 = s + (h / 2) * v;
  const v2 = v + (h / 2) * a1;
  const a2 = accel(track, kappa, s2);
  const s3 = s + (h / 2) * v2;
  const v3 = v + (h / 2) * a2;
  const a3 = accel(track, kappa, s3);
  const s4 = s + h * v3;
  const v4 = v + h * a3;
  const a4 = accel(track, kappa, s4);
  return [s + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

function edgeBetween(track: readonly Piece[], s: number, s1: number): number | null {
  const edges = track.slice(1).map((p) => p.from_m);
  if (s1 > s) {
    const ahead = edges.filter((e) => s < e && e <= s1);
    return ahead.length ? Math.min(...ahead) : null;
  }
  const behind = edges.filter((e) => s1 < e && e < s);
  return behind.length ? Math.max(...behind) : null;
}

/** A step of `h`, split where it crosses a joint (found by halving). */
function advance(track: readonly Piece[], kappa: number, s: number, v: number, h: number): [number, number] {
  const [s1, v1] = step(track, kappa, s, v, h);
  const edge = edgeBetween(track, s, s1);
  if (edge === null) return [s1, v1];
  let lo = 0.0;
  let hi = h;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const sm = step(track, kappa, s, v, mid)[0];
    if (s1 > s ? sm >= edge : sm <= edge) hi = mid;
    else lo = mid;
  }
  const [sa, va] = step(track, kappa, s, v, hi);
  return advance(track, kappa, sa, va, h - hi);
}

/** The engine's `LoopRun`. */
export interface LoopRun {
  t_s: number[];
  s_m: number[];
  v_m_s: number[];
  end: End;
  end_s: number;
  leave_s: number | null;
}

/** How far along the path the ball leaves the track; `null` unless it falls. */
function leaveAtM(loop: Loop): number | null {
  const phi = leaveDeg(loop);
  return phi === null ? null : pieces(loop)[3].from_m + pathM(loop) * (phi * TO_RAD);
}

/** The leave's point and the far flat's end. */
type Marks = [number | null, number];

function happened(event: Event, s: number, v: number, marks: Marks): boolean {
  if (event === "leave") return marks[0] !== null && (s >= marks[0] || v < 0);
  if (event === "through") return s >= marks[1];
  return v >= 0;
}

function when(track: readonly Piece[], kappa: number, event: Event, s: number, v: number, marks: Marks): number {
  let lo = 0.0;
  let hi = STEP_S;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const [sm, vm] = advance(track, kappa, s, v, mid);
    if (happened(event, sm, vm, marks)) hi = mid;
    else lo = mid;
  }
  return hi;
}

function flightS(loop: Loop, s: number, v: number): number {
  const rho = pathM(loop);
  const phi = point(pieces(loop), s)[2];
  const c2 = v * v + G * rho * Math.cos(phi);
  return land(rho, phi, v, Math.min(0.0, c2)).time_s;
}

/** The ball from its start, a step a millisecond, until it leaves the track,
 *  is through the far flat, or is back at rest at the start. */
export function run(loop: Loop): LoopRun {
  checkLoop(loop);
  const track = pieces(loop);
  const kappa = spinFactor(loop);
  const last = track[track.length - 1];
  const marks: Marks = [leaveAtM(loop), last.from_m + last.length_m];
  const ts = [0.0];
  const ss = [0.0];
  const vs = [0.0];
  while (ts[ts.length - 1] < MOST_S) {
    const s = ss[ss.length - 1];
    const v = vs[vs.length - 1];
    const [s1, v1] = advance(track, kappa, s, v, STEP_S);
    const events: Event[] = (["leave", "through"] as const).filter((e) => happened(e, s1, v1, marks));
    if (v < 0 && 0 <= v1) events.push("back");
    if (events.length) {
      const at = new Map(events.map((e) => [e, when(track, kappa, e, s, v, marks)]));
      const first = events.reduce((a, b) => (at.get(b)! < at.get(a)! ? b : a));
      const [se, ve] = advance(track, kappa, s, v, at.get(first)!);
      ts.push(ts[ts.length - 1] + at.get(first)!);
      ss.push(se);
      vs.push(ve);
      const now = ts[ts.length - 1];
      if (first === "leave")
        return { t_s: ts, s_m: ss, v_m_s: vs, end: "landed", end_s: now + flightS(loop, se, ve), leave_s: now };
      return { t_s: ts, s_m: ss, v_m_s: vs, end: first, end_s: now, leave_s: null };
    }
    ts.push(ts[ts.length - 1] + STEP_S);
    ss.push(s1);
    vs.push(v1);
  }
  throw new RangeError(`the ball is still going after ${MOST_S} s`);
}

/** The engine's `Moment`. */
export interface Moment {
  x_m: number;
  y_m: number;
  speed_m_s: number;
  turn_rad: number;
  push_g: number | null;
  slope_rad: number | null;
  phase: "track" | "flight" | "landed";
}

const spinOf = (loop: Loop, slope: number, s: number) => (loop.body === "block" ? slope : -s / liftM(loop));

function flying(loop: Loop, course: LoopRun, dt: number, landed: boolean): Moment {
  const s = course.s_m[course.s_m.length - 1];
  const v = course.v_m_s[course.v_m_s.length - 1];
  const [x0, y0, phi, curvature] = point(pieces(loop), s);
  const vx = v * Math.cos(phi);
  const vy = v * Math.sin(phi);
  const rate = loop.body === "block" ? v * curvature : -v / liftM(loop);
  return {
    x_m: x0 + vx * dt,
    y_m: y0 + vy * dt - (G * dt * dt) / 2,
    speed_m_s: Math.hypot(vx, vy - G * dt),
    turn_rad: spinOf(loop, phi, s) + rate * dt,
    push_g: null,
    slope_rad: null,
    phase: landed ? "landed" : "flight",
  };
}

/** Where the body is `t` into the run: on the track between two steps, in
 *  flight from where it left, or landed. */
export function moment(loop: Loop, course: LoopRun, t: number): Moment {
  const at = Math.min(Math.max(t, 0.0), course.end_s);
  if (course.leave_s !== null && at > course.leave_s)
    return flying(loop, course, at - course.leave_s, at >= course.end_s);
  const track = pieces(loop);
  const i = Math.min(Math.trunc(at / STEP_S), course.t_s.length - 2);
  const t0 = course.t_s[i];
  const t1 = course.t_s[i + 1];
  const k = Math.min(1.0, (at - t0) / (t1 - t0));
  const s = course.s_m[i] + k * (course.s_m[i + 1] - course.s_m[i]);
  const v = course.v_m_s[i] + k * (course.v_m_s[i + 1] - course.v_m_s[i]);
  const [x, y, slope] = point(track, s);
  return {
    x_m: x,
    y_m: y,
    speed_m_s: Math.abs(v),
    turn_rad: spinOf(loop, slope, s),
    push_g: pushG(track, s, v),
    slope_rad: slope,
    phase: "track",
  };
}
