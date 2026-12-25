/**
 * Why a hurricane has an eye, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hurricane_eye.py`: a ring of air at rest over the turning earth, drawn into a
 * deep low by Runge–Kutta until it comes no nearer, the nearest point without friction by halving, and Emanuel's bound
 * on the wind over a warm sea, held to it by `simulate.test.ts`. The earth's turning is the lows' port (`./lows`), the
 * vapour the mountain's (`./mountain`), as in the engine.
 *
 * Why here: the ring's way is drawn at 60 frames a second and answers every slider. A change to the model is made in
 * Python first.
 */

import { coriolis } from "./lows";
import { KELVIN, L_V, mixingRatio, saturationPa } from "./mountain";

export const LATITUDE_RANGE = [0.0, 30.0] as const;
export const LOW_RANGE = [30.0, 120.0] as const;
export const DRAG_RANGE = [0.0, 4.0] as const;
export const START_RANGE = [300.0, 700.0] as const;
export const SEA_RANGE = [20.0, 32.0] as const;
export const AIR_KG_M3 = 1.15;
export const WIDTH_M = 100_000.0;
export const LAYER_M = 550.0;
export const MIDDLE_M = 5000.0;
export const STEP_S = 20.0;
export const HALVINGS = 60;
export const OUTFLOW_K = 200.0;
export const EXCHANGE = 1.0;
export const HUMIDITY = 0.75;
export const SEA_PA = 101_500.0;

/** The engine's `State`: distance, m; speed outwards and round, m/s; the angle gone round, rad. */
export type State = readonly [number, number, number, number];

/** The engine's `Storm`: the latitude, degrees; the low's depth, hPa; the drag coefficient, thousandths; how far out
 *  the ring starts, km; the sea, °C. */
export interface Storm {
  latitude_deg: number;
  low_hpa: number;
  drag: number;
  start_km: number;
  sea_c: number;
}

/** The engine's `Way`: a state every `STEP_S` and one at the end, and whether the ring reached the middle. */
export interface Way {
  times: number[];
  states: State[];
  middle: boolean;
}

/** The engine's `HurricaneFigures`. */
export interface HurricaneFigures {
  earth_ms: number;
  closest_km: number | null;
  eye_km: number | null;
  hours: number;
  round_ms: number;
  top_ms: number;
  kept_pct: number | null;
  bare_km: number | null;
  bare_ms: number | null;
  bound_ms: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!Number.isFinite(value) || value < low || value > high) throw new Error(message);
}

/** The engine's `Storm.__post_init__`: its refusals, word for word. */
function checkStorm(s: Storm): void {
  within(s.latitude_deg, LATITUDE_RANGE, "the latitude is 0 to 30 degrees");
  within(s.low_hpa, LOW_RANGE, "the low is 30 to 120 hPa deep");
  within(s.drag, DRAG_RANGE, "the drag coefficient is 0 to 4 thousandths");
  within(s.start_km, START_RANGE, "the ring starts 300 to 700 km out");
  within(s.sea_c, SEA_RANGE, "the sea is 20 to 32 °C");
}

function slope(s: Storm, [r, u, v]: State): State {
  const f = coriolis(s.latitude_deg);
  const push = (s.low_hpa * 100 * WIDTH_M) / (AIR_KG_M3 * (WIDTH_M + r) ** 2);
  const rub = (s.drag / 1000 / LAYER_M) * Math.hypot(u, v);
  return [u, (v * v) / r + f * v - push - rub * u, (-u * v) / r - f * u - rub * v, v / r];
}

const along = (a: State, b: State, h: number): State => [
  a[0] + h * b[0],
  a[1] + h * b[1],
  a[2] + h * b[2],
  a[3] + h * b[3],
];

function step(s: Storm, state: State, h: number): State {
  const k1 = slope(s, state);
  const k2 = slope(s, along(state, k1, h / 2));
  const k3 = slope(s, along(state, k2, h / 2));
  const k4 = slope(s, along(state, k3, h));
  const mean = (i: 0 | 1 | 2 | 3) => (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
  return along(state, [mean(0), mean(1), mean(2), mean(3)], h);
}

/** In the middle, or coming no nearer. */
const ended = (state: State) => state[0] <= MIDDLE_M || state[1] >= 0;

/** The ring from rest until it comes no nearer or has reached the middle; the last step is as long as it takes. */
export function way(s: Storm): Way {
  checkStorm(s);
  const times = [0];
  const states: State[] = [[s.start_km * 1000, 0, 0, 0]];
  let last = states[0];
  let t = 0;
  for (let next = step(s, last, STEP_S); !ended(next); next = step(s, last, STEP_S)) {
    t += STEP_S;
    times.push(t);
    states.push(next);
    last = next;
  }
  let low = 0;
  let high = STEP_S;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (ended(step(s, last, mid))) high = mid;
    else low = mid;
  }
  const end = step(s, last, high);
  times.push(t + high);
  states.push(end);
  return { times, states, middle: end[0] <= MIDDLE_M };
}

/** Where the ring is `seconds` after it was let go, between two states on the straight line. */
export function stateAt(w: Way, seconds: number): State {
  const last = w.states.length - 1;
  const i = Math.min(last - 1, Math.max(0, Math.floor(seconds / STEP_S)));
  const span = w.times[i + 1] - w.times[i];
  const share = Math.min(1, Math.max(0, (seconds - w.times[i]) / span));
  const [a, b] = [w.states[i], w.states[i + 1]];
  const mix = (k: 0 | 1 | 2 | 3) => a[k] + share * (b[k] - a[k]);
  return [mix(0), mix(1), mix(2), mix(3)];
}

/** `v = (f/2)·(R²/r − r)`: how fast a ring that lost nothing goes round at `r` m. */
export function spunMs(s: Storm, r: number): number {
  return (coriolis(s.latitude_deg) / 2) * ((s.start_km * 1000) ** 2 / r - r);
}

/** The speed the pressure has given a ring from rest by `r` m, without friction. */
export function givenMs(s: Storm, r: number): number {
  const start = s.start_km * 1000;
  const fall = s.low_hpa * 100 * (1 / (1 + r / WIDTH_M) - 1 / (1 + start / WIDTH_M));
  return Math.sqrt(Math.max(0, (2 * fall) / AIR_KG_M3));
}

/** How near the ring gets without friction, km; null if as far as the middle. */
function bareKm(s: Storm): number | null {
  let low = MIDDLE_M;
  let high = s.start_km * 1000;
  if (spunMs(s, low) <= givenMs(s, low)) return null;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (spunMs(s, mid) > givenMs(s, mid)) low = mid;
    else high = mid;
  }
  return high / 1000;
}

/** Emanuel's bound on the wind a sea this warm can keep up, m/s. */
function boundMs(seaC: number): number {
  const full = mixingRatio(saturationPa(seaC), SEA_PA);
  const held = mixingRatio(HUMIDITY * saturationPa(seaC), SEA_PA);
  return Math.sqrt(((EXCHANGE * (seaC + KELVIN - OUTFLOW_K)) / OUTFLOW_K) * L_V * (full - held));
}

/** The page's numbers for `s` and its `way`. */
export function figures(s: Storm, w: Way): HurricaneFigures {
  const f = coriolis(s.latitude_deg);
  const start = s.start_km * 1000;
  const [r, , v] = w.states[w.states.length - 1];
  const bare = bareKm(s);
  let top = 0;
  for (const [, u, round] of w.states) top = Math.max(top, Math.hypot(u, round));
  return {
    earth_ms: (f * start) / 2,
    closest_km: w.middle ? null : r / 1000,
    eye_km: w.middle ? null : (2 * r) / 1000,
    hours: w.times[w.times.length - 1] / 3600,
    round_ms: v,
    top_ms: top,
    kept_pct: f === 0 ? null : (100 * (r * v + (f * r * r) / 2)) / ((f * start * start) / 2),
    bare_km: bare,
    bare_ms: bare === null ? null : spunMs(s, bare * 1000),
    bound_ms: boundMs(s.sea_c),
  };
}
