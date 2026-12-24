/**
 * The pendulum with a free disc, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/clutch_pendulum.py` — the moments of
 * inertia, free and clamped; the swing stepped by Runge–Kutta every
 * millisecond, the disc's mark turned with the rod or at its own rate; the
 * clutch thrown at once or waiting for the bottom or a turning point, found
 * within a step by halving it, the angular momentum about the pivot kept;
 * the turning points; a run, its periods and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader throws the clutch at any moment, so the two pendulums
 * are stepped frame by frame in the browser, as the engine steps them. Not
 * ported: the page's start, which the page takes from the defaults, and the
 * engine's `energy_j`, which only its tests read. A change to the model is
 * made in Python first.
 */

import { G } from "./constants";
import { periodFactor } from "./pendulum";
import { degrees, radians, roundHalfEven } from "./python";

export const STEP_S = 0.001;
export const HALVINGS = 40;
export const SAMPLES_PER_S = 50;
export const MOST_S = 300.0;
export const LEAST_ROD_M = 0.1;
export const MOST_ROD_M = 5.0;
export const MOST_KG = 100.0;
export const LEAST_DISC_KG = 0.01;
export const LEAST_RADIUS_M = 0.01;
export const MOST_RADIUS_M = 1.0;
export const MOST_START_DEG = 90.0;
export const SHAPES = { disc: 0.5, ring: 1.0 } as const;
export const WAITS = ["now", "bottom", "turn"] as const;

export type Shape = keyof typeof SHAPES;
export type Wait = (typeof WAITS)[number];

/** The engine's `Rig`: the rod and its mass, the disc's mass, radius and place, its shape, the start. */
export interface Rig {
  rod_m: number;
  rod_kg: number;
  disc_kg: number;
  radius_m: number;
  at_m: number;
  shape: Shape;
  start_deg: number;
}

/** The engine's `State`: the time, the rod's angle and rate, the disc's mark and rate, the clutch, the heat. */
export interface State {
  t_s: number;
  theta_rad: number;
  omega_rad_s: number;
  phi_rad: number;
  spin_rad_s: number;
  clamped: boolean;
  waiting: boolean;
  lost_j: number;
}

export type EventKind = "turn" | "clamp" | "release";
/** The engine's `Event`: when, what, and the angle at a turning point (°) or the swing's energy a throw kept. */
export type ClutchEvent = [number, EventKind, number];

/** The engine's `ClutchRun`. */
export interface ClutchRun {
  t_s: number[];
  angle_deg: number[];
  disc_deg: number[];
  events: ClutchEvent[];
  end: State;
}

/** The engine's `ClutchFigures`. */
export interface ClutchFigures {
  rod_kg_m2: number;
  own_kg_m2: number;
  free_kg_m2: number;
  clamped_kg_m2: number;
  weight_kg_m: number;
  free_length_m: number;
  clamped_length_m: number;
  free_small_s: number;
  clamped_small_s: number;
  free_period_s: number;
  clamped_period_s: number;
  ratio: number;
  own_share: number;
  kept: number;
  after_deg: number;
  spin_rpm: number;
  fastest_free_m: number;
  fastest_clamped_m: number;
}

const within = (v: number, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && lo <= v && v <= hi;

/** The engine's `Rig.__post_init__`: the same bounds, the same refusals. */
export function checkRig(r: Rig): void {
  if (!within(r.rod_m, LEAST_ROD_M, MOST_ROD_M)) throw new Error(`the rod is ${LEAST_ROD_M} to ${MOST_ROD_M} m long`);
  if (!within(r.rod_kg, 0, MOST_KG)) throw new Error(`the rod weighs naught to ${MOST_KG} kg`);
  if (!within(r.disc_kg, LEAST_DISC_KG, MOST_KG)) throw new Error(`the disc weighs ${LEAST_DISC_KG} to ${MOST_KG} kg`);
  if (!within(r.radius_m, LEAST_RADIUS_M, MOST_RADIUS_M)) {
    throw new Error(`the disc's radius is ${LEAST_RADIUS_M} to ${MOST_RADIUS_M} m`);
  }
  if (!within(r.at_m, 0, r.rod_m)) throw new Error("the disc sits on the rod, from the pivot to its end");
  if (!(r.shape in SHAPES)) throw new Error("the disc is a solid disc or a ring");
  if (!within(r.start_deg, 0, MOST_START_DEG)) throw new Error(`the pendulum starts naught to ${MOST_START_DEG}° out`);
  if (!(r.rod_kg * r.rod_m + r.disc_kg * r.at_m > 0)) throw new Error("a pendulum needs weight below its pivot");
}

export const rodInertia = (r: Rig) => (r.rod_kg * r.rod_m * r.rod_m) / 3;
export const ownInertia = (r: Rig) => SHAPES[r.shape] * r.disc_kg * r.radius_m * r.radius_m;
export const freeInertia = (r: Rig) => rodInertia(r) + r.disc_kg * r.at_m * r.at_m;
export const clampedInertia = (r: Rig) => freeInertia(r) + ownInertia(r);
export const inertiaOf = (r: Rig, clamped: boolean) => (clamped ? clampedInertia(r) : freeInertia(r));
export const weightMoment = (r: Rig) => (r.rod_kg * r.rod_m) / 2 + r.disc_kg * r.at_m;
export const equivalentM = (r: Rig, clamped: boolean) => inertiaOf(r, clamped) / weightMoment(r);
export const smallPeriodS = (r: Rig, clamped: boolean) => 2 * Math.PI * Math.sqrt(equivalentM(r, clamped) / G);
export const periodS = (r: Rig, clamped: boolean, amplitudeDeg: number) =>
  smallPeriodS(r, clamped) * periodFactor(amplitudeDeg);

/** The engine's `fastest_m`: where on the rod the period is shortest (derived), or the rod's end. */
export function fastestM(r: Rig, clamped: boolean): number {
  const a = rodInertia(r) + (clamped ? ownInertia(r) : 0.0);
  const b = (r.rod_kg * r.rod_m) / 2;
  const m = r.disc_kg;
  return Math.min((Math.sqrt(b * b + m * a) - b) / m, r.rod_m);
}

/** `½·I·θ'² + S·g·(1 − cos θ)`, `I` as the clutch stands, J. */
export function swingJ(r: Rig, s: State): number {
  return 0.5 * inertiaOf(r, s.clamped) * s.omega_rad_s ** 2 + weightMoment(r) * G * (1 - Math.cos(s.theta_rad));
}

/** `1 − cos A = E/(S·g)`: how far this swing goes each side, °. */
export function amplitudeDeg(r: Rig, s: State): number {
  const c = 1 - swingJ(r, s) / (weightMoment(r) * G);
  return degrees(Math.acos(Math.max(-1.0, Math.min(1.0, c))));
}

export function start(r: Rig, clamped: boolean): State {
  checkRig(r);
  return {
    t_s: 0.0,
    theta_rad: radians(r.start_deg),
    omega_rad_s: 0.0,
    phi_rad: 0.0,
    spin_rad_s: 0.0,
    clamped,
    waiting: false,
    lost_j: 0.0,
  };
}

/** The clutch closes: `I_f·θ' + I_s·Ω` kept, the two turning as one. */
export function clamp(r: Rig, s: State): State {
  if (s.clamped) return { ...s, waiting: false };
  const iF = freeInertia(r);
  const iS = ownInertia(r);
  const iK = clampedInertia(r);
  const w = (iF * s.omega_rad_s + iS * s.spin_rad_s) / iK;
  const lost = ((0.5 * iF * iS) / iK) * (s.omega_rad_s - s.spin_rad_s) ** 2;
  return { ...s, omega_rad_s: w, spin_rad_s: w, clamped: true, waiting: false, lost_j: s.lost_j + lost };
}

/** The clutch opens: the disc spins on at the rate it had. */
export const release = (_r: Rig, s: State): State => ({ ...s, clamped: false, waiting: false });
export const throwClutch = (r: Rig, s: State) => (s.clamped ? release(r, s) : clamp(r, s));

/** The hand on the lever: thrown at once, or set to wait for `wait`'s moment; again while waiting takes it back. */
export function request(r: Rig, s: State, wait: Wait): State {
  if (!WAITS.includes(wait)) throw new Error("the clutch acts at once, at the bottom or at a turning point");
  if (wait === "now") return throwClutch(r, s);
  return { ...s, waiting: !s.waiting };
}

function rk4(r: Rig, s: State, h: number): State {
  const w2 = (weightMoment(r) * G) / inertiaOf(r, s.clamped);
  const th = s.theta_rad;
  const om = s.omega_rad_s;
  const k1t = om;
  const k1o = -w2 * Math.sin(th);
  const t2 = th + (h / 2) * k1t;
  const o2 = om + (h / 2) * k1o;
  const k2t = o2;
  const k2o = -w2 * Math.sin(t2);
  const t3 = th + (h / 2) * k2t;
  const o3 = om + (h / 2) * k2o;
  const k3t = o3;
  const k3o = -w2 * Math.sin(t3);
  const t4 = th + h * k3t;
  const o4 = om + h * k3o;
  const k4t = o4;
  const k4o = -w2 * Math.sin(t4);
  const theta = th + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
  const omega = om + (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
  const [phi, spin] = s.clamped ? [s.phi_rad + theta - th, omega] : [s.phi_rad + s.spin_rad_s * h, s.spin_rad_s];
  return { ...s, t_s: s.t_s + h, theta_rad: theta, omega_rad_s: omega, phi_rad: phi, spin_rad_s: spin };
}

const crossed = (before: number, after: number) => before !== 0 && (after === 0 || before < 0 !== after < 0);
const watched = (s: State, what: Wait) => (what === "bottom" ? s.theta_rad : s.omega_rad_s);

function within_(r: Rig, s: State, h: number, what: Wait): number {
  const before = watched(s, what);
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (crossed(before, watched(rk4(r, s, h * mid), what))) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** The engine's `advance`: `s` stepped on by `h`, a waiting throw made at its moment, the turning points placed. */
export function advance(r: Rig, s: State, h: number, wait: Wait = "now"): [State, ClutchEvent[]] {
  if (!(Number.isFinite(h) && h > 0 && h <= STEP_S)) {
    throw new Error(`a step lasts more than nothing and at most ${STEP_S * 1000} ms`);
  }
  const events: ClutchEvent[] = [];
  let left = h;
  let now = s;
  while (left > 0) {
    let next = rk4(r, now, left);
    let used = left;
    const due = now.waiting && wait !== "now" && crossed(watched(now, wait), watched(next, wait));
    if (due) {
      used = left * within_(r, now, left, wait);
      next = rk4(r, now, used);
      // The turning point itself, where the rod is at rest (the engine says why).
      if (wait === "turn") next = { ...next, omega_rad_s: 0.0, spin_rad_s: next.clamped ? 0.0 : next.spin_rad_s };
    }
    if (crossed(now.omega_rad_s, next.omega_rad_s)) {
      const at = due && wait === "turn" ? next : rk4(r, now, used * within_(r, now, used, "turn"));
      events.push([at.t_s, "turn", degrees(at.theta_rad)]);
    }
    if (due) {
      const thrown = throwClutch(r, next);
      const kept = swingJ(r, next) > 0 ? swingJ(r, thrown) / swingJ(r, next) : 1.0;
      events.push([next.t_s, thrown.clamped ? "clamp" : "release", kept]);
      next = thrown;
    }
    now = next;
    left -= used;
  }
  return [now, events];
}

/** The engine's `run`: let go with the clutch `clamped` or not, the lever moved at each of `requests`. */
export function run(
  r: Rig,
  clamped: boolean,
  durationS: number,
  requests: number[] = [],
  wait: Wait = "now",
): ClutchRun {
  if (!(Number.isFinite(durationS) && durationS > 0 && durationS <= MOST_S)) {
    throw new Error(`a run lasts more than nothing and at most ${MOST_S} s`);
  }
  const rising = [...requests, Infinity];
  if (requests.some((a, i) => !(Number.isFinite(a) && a >= 0 && a < rising[i + 1]))) {
    throw new Error("the hand moves the lever at rising moments from the start on");
  }
  let s = start(r, clamped);
  const every = roundHalfEven(1 / (SAMPLES_PER_S * STEP_S));
  const steps = roundHalfEven(durationS / STEP_S);
  const out: ClutchRun = { t_s: [], angle_deg: [], disc_deg: [], events: [], end: s };
  const pending = [...requests];
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) {
      out.t_s.push(s.t_s);
      out.angle_deg.push(degrees(s.theta_rad));
      out.disc_deg.push(degrees(s.phi_rad));
    }
    if (i === steps) break;
    let left = STEP_S;
    while (pending.length && pending[0] < s.t_s + left) {
      const part = pending.shift()! - s.t_s;
      if (part > 0) {
        const [next, happened] = advance(r, s, part, wait);
        s = next;
        out.events.push(...happened);
        left -= part;
      }
      s = request(r, s, wait);
    }
    const [next, happened] = advance(r, s, left, wait);
    s = next;
    out.events.push(...happened);
  }
  return { ...out, end: s };
}

/** The engine's `turns`: the turning points among `events`, when and the angle there, °. */
export const turns = (events: readonly ClutchEvent[]): [number, number][] =>
  events.filter(([, kind]) => kind === "turn").map(([t, , v]) => [t, v]);

/** The engine's `periods`: each from a turning point to the next but one. */
export function periods(events: readonly ClutchEvent[]): number[] {
  const at = turns(events).map(([t]) => t);
  return at.slice(0, Math.max(0, at.length - 2)).map((t, i) => at[i + 2] - t);
}

/** The engine's `figures`. */
export function figures(r: Rig): ClutchFigures {
  checkRig(r);
  const iF = freeInertia(r);
  const iK = clampedInertia(r);
  const kept = iF / iK;
  const drop = 1 - Math.cos(radians(r.start_deg));
  return {
    rod_kg_m2: rodInertia(r),
    own_kg_m2: ownInertia(r),
    free_kg_m2: iF,
    clamped_kg_m2: iK,
    weight_kg_m: weightMoment(r),
    free_length_m: equivalentM(r, false),
    clamped_length_m: equivalentM(r, true),
    free_small_s: smallPeriodS(r, false),
    clamped_small_s: smallPeriodS(r, true),
    free_period_s: periodS(r, false, r.start_deg),
    clamped_period_s: periodS(r, true, r.start_deg),
    ratio: Math.sqrt(iK / iF),
    own_share: ownInertia(r) / iK,
    kept,
    after_deg: degrees(Math.acos(1 - kept * drop)),
    spin_rpm: (Math.sqrt((2 * weightMoment(r) * G * drop) / iK) * 60) / (2 * Math.PI),
    fastest_free_m: fastestM(r, false),
    fastest_clamped_m: fastestM(r, true),
  };
}
