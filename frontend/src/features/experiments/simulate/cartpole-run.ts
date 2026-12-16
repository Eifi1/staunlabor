/**
 * The inverted pendulum's time loop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cart_pole_run.py` — the controller's
 * modes at each sample, the commands in flight, the drive's limits, the plant
 * stepped between samples and stopped at the rail's end, and the verdict
 * whether the links survive the nudge — held to it by `simulate.test.ts`.
 */

import {
  ACCEL_MAX,
  command,
  delay,
  design,
  fallen,
  LATENCY_MAX_S,
  period,
  pushed,
  RAIL_M,
  RATE_MAX_HZ,
  RATE_MIN_HZ,
  rhs,
  size,
  SPEED_MAX,
  stopped,
  wrapped,
  type Chain,
  type Controller,
  type Design,
} from "./cartpole";
import { cos, dot, matvec } from "./cartpole-matrix";
import { CATCH_RAD, energyLaw, hanging, tracking, type SwingPath, type Tracking } from "./cartpole-swing";
import { rk4, STEP_S } from "./numerics";
import { degrees, roundHalfEven } from "./python";

/** The engine's `NUDGE_N_S`, `VERDICT_S` and `LOST_RAD`. */
export const NUDGE_N_S = 0.005;
export const VERDICT_S = 5.0;
const LOST_RAD = 0.6;
/** The engine's `HALVINGS`. */
const HALVINGS = 12;

export type Mode = "balance" | "energy" | "track" | "off";
export type Failure = "" | "fell" | "lost" | "rail";

/** The engine's `Twin`. */
export interface Twin {
  y: number[];
  mode: Mode;
  inFlight: number[];
  sample: number;
  index: number;
  failed: Failure;
}

/** The plant's step and the steps per sample, as the engine's `plant_step`. */
export function plantStep(ctrl: Controller): [number, number] {
  const steps = Math.max(1, Math.ceil(period(ctrl) / STEP_S - 1e-9));
  return [period(ctrl) / steps, steps];
}

const fresh = (y: number[], mode: Mode, ctrl: Controller): Twin => ({
  y,
  mode,
  inFlight: new Array<number>(delay(ctrl)).fill(0),
  sample: 0,
  index: 0,
  failed: "",
});

export const upright = (chain: Chain, ctrl: Controller) =>
  fresh(new Array<number>(size(chain)).fill(0), "balance", ctrl);

/** Hanging at rest in the middle, the controller off. */
export function hung(chain: Chain, ctrl: Controller): Twin {
  const n = chain.links;
  const links = hanging(chain);
  return fresh([0, ...links.slice(0, n), 0, ...links.slice(n)], "off", ctrl);
}

/** Hanging at rest in the middle, the swing-up started. */
export const swung = (chain: Chain, ctrl: Controller): Twin => ({
  ...hung(chain, ctrl),
  mode: chain.links === 1 ? "energy" : "track",
});

export const nudged = (chain: Chain, twin: Twin, impulseNs = NUDGE_N_S): Twin => ({
  ...twin,
  y: pushed(chain, twin.y, impulseNs),
});

function wrappedState(chain: Chain, y: readonly number[]): number[] {
  const n = chain.links;
  return [y[0], ...y.slice(1, n + 1).map(wrapped), ...y.slice(n + 1)];
}

function tracked(chain: Chain, twin: Twin, track: Tracking, dz: Design): number {
  const n = chain.links;
  const last = track.states.length - 1;
  const j = twin.index;
  const ref = track.states[Math.min(Math.max(0, j - dz.delay), last)];
  let dev = [
    twin.y[0] - ref[0],
    ...twin.y.slice(1, n + 1).map((a, i) => wrapped(a - ref[1 + i])),
    ...twin.y.slice(n + 1).map((a, i) => a - ref[n + 1 + i]),
  ];
  twin.inFlight.forEach((u, i) => {
    const at = Math.min(Math.max(0, j - dz.delay + i), last);
    const moved = matvec(track.phis[at], dev);
    dev = moved.map((m, r) => m + track.gammas[at][r] * (u - track.inputs[at]));
  });
  const at = Math.min(j, last);
  return Math.max(-ACCEL_MAX, Math.min(ACCEL_MAX, track.inputs[at] - dot(track.gains[at], dev)));
}

function lost(chain: Chain, twin: Twin, track: Tracking, d: number): boolean {
  const n = chain.links;
  const ref = track.states[Math.min(Math.max(0, twin.index - d), track.states.length - 1)];
  return twin.y.slice(1, n + 1).some((a, i) => Math.abs(wrapped(a - ref[1 + i])) > LOST_RAD);
}

function modeAfter(chain: Chain, twin: Twin, track: Tracking | null, d: number): Twin {
  if (twin.mode === "energy" && cos(twin.y[1]) > cos(CATCH_RAD)) return { ...twin, mode: "balance" };
  if (twin.mode === "track" && track) {
    if (lost(chain, twin, track, d)) return { ...twin, mode: "off", failed: "lost" };
    if (twin.index > track.states.length - 1) return { ...twin, mode: "balance" };
  }
  if (twin.mode === "balance" && fallen(chain, twin.y)) return { ...twin, mode: "off", failed: "fell" };
  return twin;
}

function commandOf(chain: Chain, twin: Twin, dz: Design, track: Tracking | null): number {
  if (twin.mode === "balance") return command(dz, wrappedState(chain, twin.y), twin.inFlight);
  if (twin.mode === "energy") return energyLaw(chain, twin.y);
  if (twin.mode === "track" && track) return tracked(chain, twin, track, dz);
  return 0;
}

function driven(chain: Chain, twin: Twin, u: number, ts: number): [Twin, number] {
  const v = twin.y[chain.links + 1];
  if (twin.mode === "off")
    return [
      { ...twin, inFlight: new Array<number>(twin.inFlight.length).fill(0) },
      Math.max(-ACCEL_MAX, Math.min(ACCEL_MAX, -v / ts)),
    ];
  let applied = u;
  let flight: number[] = [];
  if (twin.inFlight.length > 0) {
    applied = twin.inFlight[0];
    flight = [...twin.inFlight.slice(1), u];
  }
  applied = Math.max((-SPEED_MAX - v) / ts, Math.min((SPEED_MAX - v) / ts, applied));
  return [{ ...twin, inFlight: flight }, applied];
}

/** One sample, as the engine's `at_sample`: the twin and the acceleration held until the next. */
export function atSample(
  chain: Chain,
  ctrl: Controller,
  start: Twin,
  dz: Design,
  track: Tracking | null = null,
): [Twin, number] {
  const twin = modeAfter(chain, start, track, dz.delay);
  const u = commandOf(chain, twin, dz, track);
  const [next, applied] = driven(chain, twin, u, period(ctrl));
  return [{ ...next, sample: next.sample + 1, index: next.index + (next.mode === "track" ? 1 : 0) }, applied];
}

/** A force on the top weight, N: fixed, or the page's finger, which pulls
 *  on the weight where it is at each step. */
export type Force = readonly [number, number] | ((y: readonly number[]) => readonly [number, number]);

/** The plant from one sample to the next, as the engine's `between`. */
export function between(chain: Chain, ctrl: Controller, twin: Twin, applied: number, force: Force = [0, 0]): Twin {
  const [h, steps] = plantStep(ctrl);
  const fixed = typeof force === "function" ? null : rhs(chain, applied, force);
  let y = twin.y;
  for (let i = 0; i < steps; i++) {
    const f = fixed ?? rhs(chain, applied, (force as (y: readonly number[]) => readonly [number, number])(y));
    y = rk4(f, 0, y, h);
    if (Math.abs(y[0]) >= RAIL_M)
      return {
        ...twin,
        y: stopped(chain, y),
        mode: "off",
        failed: "rail",
        inFlight: new Array<number>(twin.inFlight.length).fill(0),
      };
  }
  return { ...twin, y };
}

/** The engine's `CartPoleRun`. */
export interface CartPoleRun {
  t: number[];
  x_m: number[];
  angles_deg: number[][];
  accel: number[];
  modes: Mode[];
  failed: Failure;
}

/** The loop from upright (nudged), hanging or swinging up, as the engine's `run`. */
export function run(
  chain: Chain,
  ctrl: Controller,
  start: "upright" | "hanging" | "swing",
  durationS: number,
  path: SwingPath | null = null,
  every = 1,
): CartPoleRun {
  const dz = design(chain, ctrl);
  const track = start === "swing" && chain.links > 1 && path ? tracking(chain, path, ctrl) : null;
  let twin =
    start === "upright"
      ? nudged(chain, upright(chain, ctrl))
      : start === "hanging"
        ? hung(chain, ctrl)
        : swung(chain, ctrl);
  const out: CartPoleRun = { t: [], x_m: [], angles_deg: [], accel: [], modes: [], failed: "" };
  const samples = roundHalfEven(durationS * ctrl.rate_hz);
  for (let k = 0; k < samples; k++) {
    const [next, applied] = atSample(chain, ctrl, twin, dz, track);
    if (k % every === 0) {
      out.t.push(k * period(ctrl));
      out.x_m.push(next.y[0]);
      out.angles_deg.push(next.y.slice(1, chain.links + 1).map((a) => degrees(wrapped(a))));
      out.accel.push(applied);
      out.modes.push(next.mode);
    }
    twin = between(chain, ctrl, next, applied);
  }
  return { ...out, failed: twin.failed };
}

/** Whether the controller keeps the links up after the nudge, as the engine's `holds`. */
export function holds(chain: Chain, ctrl: Controller): boolean {
  const dz = design(chain, ctrl);
  let twin = nudged(chain, upright(chain, ctrl));
  const samples = roundHalfEven(VERDICT_S * ctrl.rate_hz);
  for (let k = 0; k < samples; k++) {
    const [next, applied] = atSample(chain, ctrl, twin, dz);
    if (next.mode !== "balance") return false;
    twin = between(chain, ctrl, next, applied);
  }
  return twin.mode === "balance" && !fallen(chain, twin.y);
}

/** The lowest sample rate at which the links hold the nudge, Hz, as the
 *  engine's `least_rate_hz`; `null` where even the fastest fails. */
export function leastRateHz(chain: Chain, latencyS = 0): number | null {
  if (!holds(chain, { rate_hz: RATE_MAX_HZ, latency_s: latencyS })) return null;
  let lo = RATE_MIN_HZ;
  let hi = RATE_MAX_HZ;
  if (holds(chain, { rate_hz: lo, latency_s: latencyS })) return lo;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = Math.sqrt(lo * hi);
    if (holds(chain, { rate_hz: mid, latency_s: latencyS })) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** The largest latency in whole samples at which the links hold the nudge,
 *  s, as the engine's `most_latency_s`; `null` where even none fails. */
export function mostLatencyS(chain: Chain, rateHz: number): number | null {
  if (!holds(chain, { rate_hz: rateHz, latency_s: 0 })) return null;
  let lo = 0;
  let hi = Math.floor(LATENCY_MAX_S * rateHz + 1e-9);
  if (holds(chain, { rate_hz: rateHz, latency_s: hi / rateHz })) return hi / rateHz;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (holds(chain, { rate_hz: rateHz, latency_s: mid / rateHz })) lo = mid;
    else hi = mid;
  }
  return lo / rateHz;
}
