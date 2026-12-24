/**
 * The shower, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/delayed_control.py`: the tap turned by
 * what is felt at the head, the water that comes a delay later, the hand that
 * remembers what is under way, and the figures of a run from cold. Held to the
 * engine by `simulate.test.ts`.
 *
 * Why here: the water moves frame by frame under the visitor's own hand. The
 * page's start comes with the defaults. A change to the model is made in Python
 * first.
 */

export const BORE_MM = 13;
export const COLD_C = 10;
export const HOT_C = 60;
export const WANTED_C = 38;
export const COMFORT_C = 1;
export const STEP_S = 0.05;
export const KEEP_S = 180;
export const HORIZON_S = 600;
export const HANDS = ["own", "reacts", "remembers"] as const;
export type Hand = (typeof HANDS)[number];

/** The engine's `Shower`: the pipe, the flow, who turns, how eagerly (1/s), the visitor's own tap. */
export interface Shower {
  pipe_m: number;
  flow_l_min: number;
  hand: Hand;
  eager: number;
  own_c: number;
}

type Regime = "creeps" | "swings" | "grows";

/** The engine's `ShowerFigures`. */
export interface ShowerFigures {
  litres: number;
  delay_s: number;
  patient: number;
  product: number | null;
  regime: Regime | null;
  hottest_c: number | null;
  coldest_c: number | null;
  settled_s: number | null;
  period_s: number | null;
  next_swing: number | null;
}

const within = (x: number, least: number, most: number) => Number.isFinite(x) && x >= least && x <= most;

/** The engine's `Shower.__post_init__`: the same bounds, the same refusals. */
function check(s: Shower): void {
  if (!within(s.pipe_m, 1, 30)) throw new Error("the pipe is 1 to 30 m long");
  if (!within(s.flow_l_min, 4, 20)) throw new Error("4 to 20 litres flow a minute");
  if (!HANDS.includes(s.hand)) throw new Error(`the hand is one of ${HANDS.join(", ")}`);
  if (!within(s.eager, 0.001, 1)) throw new Error("the hand turns 0.001 to 1 of what is missing a second");
  if (!within(s.own_c, COLD_C, HOT_C)) throw new Error(`the tap mixes ${COLD_C} to ${HOT_C} °C`);
}

function litres(s: Shower): number {
  return (Math.PI * (BORE_MM / 2) ** 2 * s.pipe_m) / 1000;
}

/** How long the water is under way. */
export function delayS(s: Shower): number {
  return litres(s) / (s.flow_l_min / 60);
}

/** What the tap mixed `backS` ago; before its first position the pipe held what that one mixed. */
export function mixedAt(taps: readonly number[], backS: number): number {
  const last = taps.length - 1;
  const at = last - backS / STEP_S;
  if (at <= 0) return taps[0];
  const low = Math.min(Math.floor(at), last);
  return taps[low] + (at - low) * (taps[Math.min(low + 1, last)] - taps[low]);
}

/** The tap's position one step on, `tau` being the shower's delay. */
function turned(s: Shower, taps: readonly number[], tau: number): number {
  if (s.hand === "own") return s.own_c;
  const now = taps[taps.length - 1];
  const felt = mixedAt(taps, tau);
  let next: number;
  if (s.hand === "remembers") {
    const expected = felt + now - mixedAt(taps, tau);
    next = now + (WANTED_C - expected) * (1 - Math.exp(-s.eager * STEP_S));
  } else {
    next = now + s.eager * STEP_S * (WANTED_C - (felt + mixedAt(taps, tau - STEP_S)) / 2);
  }
  return Math.min(HOT_C, Math.max(COLD_C, next));
}

/** The tap's past `steps` steps later, no longer than `KEEP_S`. */
export function later(s: Shower, taps: readonly number[], steps: number): number[] {
  const out = [...taps];
  const tau = delayS(s);
  for (let i = 0; i < steps; i++) out.push(turned(s, out, tau));
  return out.slice(-(Math.round(KEEP_S / STEP_S) + 1));
}

/** The water at the head, step by step, from a tap fully cold. */
export function feltC(s: Shower, seconds: number): number[] {
  const taps = [COLD_C];
  const tau = delayS(s);
  const steps = Math.round(seconds / STEP_S);
  for (let i = 0; i < steps; i++) taps.push(turned(s, taps, tau));
  const back = tau / STEP_S;
  return taps.map((_, n) => {
    const at = n - back;
    const low = Math.max(0, Math.floor(at));
    return at <= 0 ? taps[0] : taps[low] + (at - low) * (taps[low + 1] - taps[low]);
  });
}

/** The product `k·τ` whose slowest root turns by `turn` a delay. */
const leading = (turn: number) => (turn / Math.sin(turn)) * Math.exp(-turn / Math.tan(turn));

/** A full swing in delays, and how many times as large the next one is; null where nothing swings. */
export function swing(product: number): [number, number] | null {
  if (product <= 1 / Math.E) return null;
  let low = 1e-9;
  let high = Math.PI - 1e-3;
  let turn = low;
  for (let i = 0; i < 100; i++) {
    turn = (low + high) / 2;
    if (leading(turn) < product) low = turn;
    else high = turn;
  }
  const period = (2 * Math.PI) / turn;
  return [period, Math.exp((-turn / Math.tan(turn)) * period)];
}

function regime(s: Shower): Regime | null {
  if (s.hand === "own") return null;
  const product = s.eager * delayS(s);
  if (s.hand === "remembers" || product <= 1 / Math.E) return "creeps";
  return product < Math.PI / 2 ? "swings" : "grows";
}

export function figures(s: Shower): ShowerFigures {
  check(s);
  const tau = delayS(s);
  const way = regime(s);
  const known = { litres: litres(s), delay_s: tau, patient: 1 / (Math.E * tau) };
  if (way === null) {
    const none = { hottest_c: null, coldest_c: null, settled_s: null, period_s: null, next_swing: null };
    return { ...known, product: null, regime: null, ...none };
  }
  const felt = feltC(s, HORIZON_S);
  let top = 0;
  let wrong = 0;
  felt.forEach((c, n) => {
    if (c > felt[top]) top = n;
    if (Math.abs(c - WANTED_C) > COMFORT_C) wrong = n;
  });
  const waves = way === "creeps" ? null : swing(s.eager * tau);
  return {
    ...known,
    product: s.eager * tau,
    regime: way,
    hottest_c: felt[top],
    coldest_c: waves && felt.slice(top).reduce((least, c) => Math.min(least, c)),
    settled_s: wrong * STEP_S < HORIZON_S - 3 * tau ? wrong * STEP_S : null,
    period_s: waves && waves[0] * tau,
    next_swing: waves && waves[1],
  };
}
