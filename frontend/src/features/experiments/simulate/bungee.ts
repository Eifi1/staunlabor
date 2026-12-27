/**
 * The bungee jump, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bungee.py` — the rope of military
 * shock cords, the fall while it is slack with its own mass (Heck, Uylings and
 * Kędzierska's eq. 7), stepped by Runge–Kutta every millisecond with the rope's
 * first moment straight and the turning points placed by halving, the stretch
 * and the bounces, a run's samples and a moment between them, the closed forms
 * the page states — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the jumper falls, and a jump is
 * stepped anew for each setting. Not ported: the page's start, which comes with
 * the defaults. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { roundHalfEven } from "./python";

export const LB_KG = 0.45359237;
export const FOOT_M = 0.3048;
export const CORD_KL_N = 800.0;
export const CORD_KG_M = (14 * LB_KG) / (100 * FOOT_M);
export const HEAD_M = 1.8;
export const DAMPING = 0.1;
export const STEP_S = 1e-3;
export const HALVINGS = 40;
export const SAMPLES_PER_S = 50;
export const MOST_S = 300.0;
export const RUN_S = 60.0;
export const SIMPSON_N = 200;
export const LEAST_JUMPER_KG = 20.0;
export const MOST_JUMPER_KG = 200.0;
export const LEAST_ROPE_M = 2.0;
export const MOST_ROPE_M = 100.0;
export const MOST_CORDS = 12;
export const LEAST_HEIGHT_M = 5.0;
export const MOST_HEIGHT_M = 500.0;

/** The engine's `Jump`: the jumper, the rope's length, its cords, whether its mass counts, the bridge. */
export interface Jump {
  jumper_kg: number;
  rope_m: number;
  cords: number;
  rope_mass: boolean;
  height_m: number;
}

/** The engine's `State`: the time, the depth and speed (downwards), whether the rope has been straight. */
export interface State {
  t_s: number;
  depth_m: number;
  speed_m_s: number;
  taut: boolean;
}

export type EventKind = "taut" | "low" | "high";
/** The engine's `Event`: when, what, and the speed (taut) or the depth (a turning point). */
export type BungeeEvent = [number, EventKind, number];

/** The engine's `BungeeRun`. */
export interface BungeeRun {
  t_s: number[];
  depth_m: number[];
  speed_m_s: number[];
  accel_g: number[];
  pull: number[];
  events: BungeeEvent[];
  end: State;
  taut_s: number | null;
  taut_speed_m_s: number | null;
  taut_g: number | null;
  lowest_m: number | null;
  peak_pull_n: number | null;
  rebound_m: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  depth_m: number;
  speed_m_s: number;
  accel_g: number;
  pull: number;
}

/** The engine's `BungeeFigures`. */
export interface BungeeFigures {
  stiffness_n: number;
  spring_n_m: number;
  rope_kg: number;
  ratio: number;
  damping_n_s_m: number;
  free_s: number;
  taut_s: number;
  earlier_s: number;
  free_speed_m_s: number;
  end_speed_m_s: number;
  end_g: number;
  stretch_m: number;
  lowest_m: number;
  stretched: number;
  clearance_m: number;
  head_m: number;
  head_clearance_m: number;
  pull_n: number;
  pull_weights: number;
  hang_m: number;
  period_s: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Jump.__post_init__`: the same bounds, the same refusals. */
export function checkJump(j: Jump): void {
  if (!(finite(j.jumper_kg) && LEAST_JUMPER_KG <= j.jumper_kg && j.jumper_kg <= MOST_JUMPER_KG)) {
    throw new Error(`the jumper weighs ${LEAST_JUMPER_KG} to ${MOST_JUMPER_KG} kg`);
  }
  if (!(finite(j.rope_m) && LEAST_ROPE_M <= j.rope_m && j.rope_m <= MOST_ROPE_M)) {
    throw new Error(`the rope is ${LEAST_ROPE_M} to ${MOST_ROPE_M} m long`);
  }
  if (!(Number.isInteger(j.cords) && j.cords >= 1 && j.cords <= MOST_CORDS)) {
    throw new Error(`the rope is 1 to ${MOST_CORDS} whole cords`);
  }
  if (typeof j.rope_mass !== "boolean") throw new Error("the rope's mass is counted or not");
  if (!(finite(j.height_m) && LEAST_HEIGHT_M <= j.height_m && j.height_m <= MOST_HEIGHT_M)) {
    throw new Error(`the bridge is ${LEAST_HEIGHT_M} to ${MOST_HEIGHT_M} m high`);
  }
}

export const stiffnessN = (j: Jump) => j.cords * CORD_KL_N;
export const springNM = (j: Jump) => stiffnessN(j) / j.rope_m;
export const ropeKg = (j: Jump) => (j.rope_mass ? j.cords * j.rope_m * CORD_KG_M : 0.0);
export const ratio = (j: Jump) => ropeKg(j) / j.jumper_kg;
export const dampingNSM = (j: Jump) => 2 * DAMPING * Math.sqrt(springNM(j) * j.jumper_kg);

/** `v² = g·y·(4L + μ·(2L − y))/(2L + μ·(L − y))` (Heck et al., eq. 10). */
export function slackSpeedSq(j: Jump, depthM: number): number {
  const length = j.rope_m;
  if (!(finite(depthM) && depthM >= 0 && depthM <= length)) {
    throw new Error("the rope is slack from the bridge down to its length");
  }
  const mu = ratio(j);
  return (G * depthM * (4 * length + mu * (2 * length - depthM))) / (2 * length + mu * (length - depthM));
}

/** `a = g + ½·μ·v²/(μ·(L − y) + 2L)` (Heck et al., eq. 7). */
export function slackAcceleration(j: Jump, depthM: number, speedMS: number): number {
  const mu = ratio(j);
  return G + (0.5 * mu * speedMS * speedMS) / (mu * (j.rope_m - depthM) + 2 * j.rope_m);
}

/** `T = k·x + c·min(v, 0)`, never below naught; naught while slack. */
export function tensionN(j: Jump, s: State): number {
  const x = s.depth_m - j.rope_m;
  if (x <= 0) return 0.0;
  let pull = springNM(j) * x;
  if (s.speed_m_s < 0) pull += dampingNSM(j) * s.speed_m_s;
  return Math.max(pull, 0.0);
}

/** Eq. 7 while the rope has not yet been straight, then `g − T/M`. */
export function acceleration(j: Jump, s: State): number {
  if (!s.taut) return slackAcceleration(j, s.depth_m, s.speed_m_s);
  return G - tensionN(j, s) / j.jumper_kg;
}

function rk4(j: Jump, s: State, h: number): State {
  const y = s.depth_m;
  const v = s.speed_m_s;
  const a1 = acceleration(j, s);
  const y2 = y + (h / 2) * v;
  const v2 = v + (h / 2) * a1;
  const a2 = acceleration(j, { ...s, depth_m: y2, speed_m_s: v2 });
  const y3 = y + (h / 2) * v2;
  const v3 = v + (h / 2) * a2;
  const a3 = acceleration(j, { ...s, depth_m: y3, speed_m_s: v3 });
  const y4 = y + h * v3;
  const v4 = v + h * a3;
  const a4 = acceleration(j, { ...s, depth_m: y4, speed_m_s: v4 });
  return {
    ...s,
    t_s: s.t_s + h,
    depth_m: y + (h / 6) * (v + 2 * v2 + 2 * v3 + v4),
    speed_m_s: v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4),
  };
}

const pastTaut = (j: Jump, s: State) => !s.taut && s.depth_m >= j.rope_m;

function turned(before: State, after: State): boolean {
  const a = before.speed_m_s;
  const b = after.speed_m_s;
  return a !== 0 && (b === 0 || a < 0 !== b < 0);
}

function locate(passed: (share: number) => boolean): number {
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (passed(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** The engine's `advance`: `s` stepped on by `h`, split where the rope is first straight, the turning points placed. */
export function advance(j: Jump, s: State, h: number): [State, BungeeEvent[]] {
  if (!(finite(h) && h > 0 && h <= STEP_S)) {
    throw new Error(`a step lasts more than nothing and at most ${STEP_S * 1000} ms`);
  }
  const events: BungeeEvent[] = [];
  const next = rk4(j, s, h);
  if (pastTaut(j, next)) {
    const share = locate((u) => pastTaut(j, rk4(j, s, h * u)));
    const at = { ...rk4(j, s, h * share), taut: true };
    events.push([at.t_s, "taut", at.speed_m_s]);
    if (share < 1) {
      const [after, rest] = advance(j, at, h * (1 - share));
      return [after, [...events, ...rest]];
    }
    return [at, events];
  }
  if (turned(s, next)) {
    const share = locate((u) => turned(s, rk4(j, s, h * u)));
    const at = rk4(j, s, h * share);
    events.push([at.t_s, s.speed_m_s > 0 ? "low" : "high", at.depth_m]);
  }
  return [next, events];
}

const first = (events: BungeeEvent[], kind: EventKind) => events.find((e) => e[1] === kind) ?? null;

/** The engine's `run`: the jumper let go from the bridge at rest, for `durationS`. */
export function run(j: Jump, durationS: number = RUN_S): BungeeRun {
  checkJump(j);
  if (!(finite(durationS) && durationS > 0 && durationS <= MOST_S)) {
    throw new Error(`a run lasts more than nothing and at most ${MOST_S} s`);
  }
  let s: State = { t_s: 0.0, depth_m: 0.0, speed_m_s: 0.0, taut: false };
  const every = roundHalfEven(1 / (SAMPLES_PER_S * STEP_S));
  const steps = roundHalfEven(durationS / STEP_S);
  const weight = j.jumper_kg * G;
  const out = { t: [] as number[], depth: [] as number[], speed: [] as number[], accel: [] as number[] };
  const pull: number[] = [];
  const events: BungeeEvent[] = [];
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) {
      out.t.push(s.t_s);
      out.depth.push(s.depth_m);
      out.speed.push(s.speed_m_s);
      out.accel.push(acceleration(j, s) / G);
      pull.push(tensionN(j, s) / weight);
    }
    if (i === steps) break;
    const [next, happened] = advance(j, s, STEP_S);
    s = next;
    events.push(...happened);
  }
  const taut = first(events, "taut");
  const low = first(events, "low");
  const high = first(events, "high");
  return {
    t_s: out.t,
    depth_m: out.depth,
    speed_m_s: out.speed,
    accel_g: out.accel,
    pull,
    events,
    end: s,
    taut_s: taut === null ? null : taut[0],
    taut_speed_m_s: taut === null ? null : taut[2],
    taut_g: taut === null ? null : slackAcceleration(j, j.rope_m, taut[2]) / G,
    lowest_m: low === null ? null : low[2],
    peak_pull_n: low === null ? null : springNM(j) * (low[2] - j.rope_m),
    rebound_m: high === null ? null : high[2],
  };
}

/** The engine's `moment`: the run at `tS`, between its samples by a straight line. */
export function moment(r: BungeeRun, tS: number): Moment {
  if (!finite(tS)) throw new Error("a moment is a finite time");
  const times = r.t_s;
  let i: number;
  let u: number;
  if (tS <= times[0]) {
    i = 0;
    u = 0.0;
  } else if (tS >= times[times.length - 1]) {
    i = times.length - 1;
    u = 0.0;
  } else {
    i = Math.min(times.length - 2, Math.trunc(tS * SAMPLES_PER_S));
    while (i > 0 && times[i] > tS) i -= 1;
    while (times[i + 1] < tS) i += 1;
    u = (tS - times[i]) / (times[i + 1] - times[i]);
  }
  const at = (values: number[]) => (u === 0 ? values[i] : values[i] + (values[i + 1] - values[i]) * u);
  return { depth_m: at(r.depth_m), speed_m_s: at(r.speed_m_s), accel_g: at(r.accel_g), pull: at(r.pull) };
}

export const freeS = (j: Jump) => Math.sqrt((2 * j.rope_m) / G);

/** `∫dy/v` to the rope's length, after `y = L·s²`, by Simpson's rule. */
export function tautS(j: Jump): number {
  const mu = ratio(j);
  const scale = 2 * Math.sqrt(j.rope_m / G);
  const f = (s: number) => {
    const q = 1 - s * s;
    return scale * Math.sqrt((2 + mu * q) / (4 + mu * (1 + q)));
  };
  const h = 1 / SIMPSON_N;
  let total = f(0.0) + f(1.0);
  for (let i = 1; i < SIMPSON_N; i++) total += (i % 2 ? 4 : 2) * f(i * h);
  return (total * h) / 3;
}

/** Eq. 10 at the rope's length, `√(2g·L·(1 + μ/4))`. */
export const endSpeedMS = (j: Jump) => Math.sqrt(slackSpeedSq(j, j.rope_m));

export function endG(j: Jump): number {
  const mu = ratio(j);
  return 1 + (mu * (4 + mu)) / 8;
}

/** `x`: the root of `½·k·x² = M·g·(L·(1 + μ/4) + x)`. */
export function stretchM(j: Jump): number {
  const k = springNM(j);
  const w = j.jumper_kg * G;
  const drop = j.rope_m * (1 + ratio(j) / 4);
  return (w + Math.sqrt(w * w + 2 * k * w * drop)) / k;
}

/** `2·(1 + μ/4 + ε)/ε`, `ε = stretched − 1`: the pull in weights from the stretch alone. */
export function pullWeightsAt(stretched: number, mu: number): number {
  if (!(finite(stretched) && stretched > 1)) {
    throw new Error("a rope stretched at the lowest point is longer than it was");
  }
  if (!(finite(mu) && mu >= 0)) throw new Error("the rope's mass over the jumper's is naught or more");
  const e = stretched - 1;
  return (2 * (1 + mu / 4 + e)) / e;
}

export const hangM = (j: Jump) => j.rope_m + (j.jumper_kg * G) / springNM(j);
export const periodS = (j: Jump) => 2 * Math.PI * Math.sqrt(j.jumper_kg / springNM(j));

/** The engine's `figures`: the page's numbers that need no run. */
export function figures(j: Jump): BungeeFigures {
  checkJump(j);
  const x = stretchM(j);
  const k = springNM(j);
  const free = freeS(j);
  const taut = tautS(j);
  const lowest = j.rope_m + x;
  return {
    stiffness_n: stiffnessN(j),
    spring_n_m: k,
    rope_kg: ropeKg(j),
    ratio: ratio(j),
    damping_n_s_m: dampingNSM(j),
    free_s: free,
    taut_s: taut,
    earlier_s: free - taut,
    free_speed_m_s: Math.sqrt(2 * G * j.rope_m),
    end_speed_m_s: endSpeedMS(j),
    end_g: endG(j),
    stretch_m: x,
    lowest_m: lowest,
    stretched: lowest / j.rope_m,
    clearance_m: j.height_m - lowest,
    head_m: lowest + HEAD_M,
    head_clearance_m: j.height_m - (lowest + HEAD_M),
    pull_n: k * x,
    pull_weights: pullWeightsAt(lowest / j.rope_m, ratio(j)),
    hang_m: hangM(j),
    period_s: periodS(j),
  };
}
