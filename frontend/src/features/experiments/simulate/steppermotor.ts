/**
 * The motor that counts, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stepper_motor.py` — the resting place the windings pull to in whole, half and
 * sixteenth steps, their pull with the sine of the way off it, the head dragged after it tick by tick (Runge–Kutta), the
 * order carried out at a rate or on a ramp, the steps the head is short of the count, the page's figures and the
 * trick's traces — held to it by `simulate.test.ts`.
 *
 * Why here: the reader gives orders and moves the sliders while the head runs. The page's start comes with the
 * defaults. A change to the model is made in Python first.
 */

export const STEPS = 200;
export const PERIOD = 4;
export const HOLD_NM = 0.43;
export const ROTOR_KGM2 = 5.4e-6;
export const INDUCTANCE_H = 2.8e-3;
export const CURRENT_A = 1.7;
export const SUPPLY_V = 24.0;
export const TEETH = 20;
export const PITCH_MM = 2.0;
export const TURN_MM = TEETH * PITCH_MM;
export const STEP_MM = TURN_MM / STEPS;
export const RADIUS_M = TURN_MM / 1000 / (2 * Math.PI);
export const BRAKE_NMS = 0.002;
export const RAMP = 10_000.0;
export const TICK_S = 5e-5;
export const PARTS: Record<Drive, number> = { full: 1, half: 2, micro: 16 };
export const MOST_COUNT = 600;
export const RAIL_LOW = -200.0;
export const RAIL_HIGH = 800.0;
export const LEAST_RATE = 50.0;
export const MOST_RATE = 1500.0;
export const LEAST_MASS_KG = 0.1;
export const MOST_MASS_KG = 1.0;
export const MOST_PULL_N = 60.0;
export const NEAR = 1e-5;
export const SLOW = 1e-2;
export const MOST_TICKS = 400_000;

export type Drive = "full" | "half" | "micro";

/** The engine's `Setup`. */
export interface Setup {
  drive: Drive;
  rate: number;
  ramp: boolean;
  mass_kg: number;
  pull_n: number;
}

/** The engine's `State`: the head's place and speed, the steps asked for, how far the order is carried out and how fast. */
export interface State {
  q: number;
  v: number;
  count: number;
  done: number;
  speed: number;
}

/** The engine's `StepperFigures`. */
export interface StepperFigures {
  part_mm: number;
  hold_n: number;
  slow_n: number;
  lag_mm: number | null;
  beat_hz: number;
  speed_mm_s: number;
  rise_ms: number;
}

export const START: State = { q: 0, v: 0, count: 0, done: 0, speed: 0 };

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
export function checkSetup(s: Setup): void {
  if (!(s.drive in PARTS)) throw new Error("the drive is full, half or micro");
  if (!within(s.rate, LEAST_RATE, MOST_RATE)) {
    throw new Error(`the rate is ${LEAST_RATE} to ${MOST_RATE} steps a second`);
  }
  if (!within(s.mass_kg, LEAST_MASS_KG, MOST_MASS_KG)) {
    throw new Error(`the head weighs ${LEAST_MASS_KG} to ${MOST_MASS_KG} kg`);
  }
  if (!within(s.pull_n, 0, MOST_PULL_N)) throw new Error(`the pull is naught to ${MOST_PULL_N} N`);
}

export function field(setup: Setup, state: State): number {
  const parts = PARTS[setup.drive];
  if (state.done < state.count) return Math.min(state.count, (Math.floor(state.done * parts + 1e-9) + 1) / parts);
  if (state.done > state.count) return Math.max(state.count, (Math.ceil(state.done * parts - 1e-9) - 1) / parts);
  return state.count;
}

function strength(setup: Setup, n: number): number {
  return setup.drive === "micro" || (setup.drive === "half" && n % 1 !== 0) ? Math.sqrt(0.5) : 1;
}

export function currents(setup: Setup, n: number): [number, number] {
  const phase = (Math.PI / 2) * n + Math.PI / 4;
  const size = Math.sqrt(2) * strength(setup, n);
  return [size * Math.cos(phase), size * Math.sin(phase)];
}

export function pushN(setup: Setup, n: number, q: number): number {
  return (HOLD_NM / RADIUS_M) * strength(setup, n) * Math.sin((Math.PI / 2) * (n - q));
}

function movingKg(setup: Setup): number {
  return setup.mass_kg + ROTOR_KGM2 / (RADIUS_M * RADIUS_M);
}

function command(setup: Setup, state: State): [number, number] {
  const left = Math.abs(state.count - state.done);
  let speed = setup.rate;
  if (setup.ramp) speed = Math.min(speed, state.speed + RAMP * TICK_S, Math.sqrt(2 * RAMP * left));
  if (speed * TICK_S >= left - 1e-9) return [state.count, 0];
  return [state.done + Math.sign(state.count - state.done) * (speed * TICK_S), speed];
}

function tick(setup: Setup, state: State): State {
  const n = field(setup, state);
  const [done, speed] = state.done === state.count ? [state.done, 0] : command(setup, state);
  const peak = (HOLD_NM / RADIUS_M) * strength(setup, n);
  const kgStep = (movingKg(setup) * STEP_MM) / 1000;
  const brake = ((BRAKE_NMS / (RADIUS_M * RADIUS_M)) * STEP_MM) / 1000;
  const rate = (q: number, v: number) => (peak * Math.sin((Math.PI / 2) * (n - q)) - brake * v - setup.pull_n) / kgStep;

  const h = TICK_S;
  let { q, v } = state;
  const a1 = rate(q, v);
  const v2 = v + (h / 2) * a1;
  const a2 = rate(q + (h / 2) * v, v2);
  const v3 = v + (h / 2) * a2;
  const a3 = rate(q + (h / 2) * v2, v3);
  const v4 = v + h * a3;
  const a4 = rate(q + h * v3, v4);
  q += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
  v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
  if (q <= RAIL_LOW || q >= RAIL_HIGH) {
    q = Math.min(Math.max(q, RAIL_LOW), RAIL_HIGH);
    v = 0;
  }
  return { q, v, count: state.count, done, speed };
}

export function advance(setup: Setup, state: State, ticks: number): State {
  if (!(Number.isInteger(ticks) && ticks >= 0 && ticks <= MOST_TICKS)) {
    throw new Error(`a run is naught to ${MOST_TICKS} ticks`);
  }
  let now = state;
  for (let i = 0; i < ticks; i += 1) now = tick(setup, now);
  return now;
}

export function order(state: State, steps: number): State {
  if (!Number.isInteger(steps)) throw new Error("an order is a whole number of steps");
  return { ...state, count: Math.min(MOST_COUNT, Math.max(0, state.count + steps)) };
}

export function lag(setup: Setup): number | null {
  const share = setup.pull_n / ((HOLD_NM / RADIUS_M) * strength(setup, 0));
  return share < 1 ? (2 / Math.PI) * Math.asin(share) : null;
}

export function missing(setup: Setup, state: State): number {
  return Math.floor(state.count - (lag(setup) ?? 0) - state.q + 0.5);
}

export function settled(setup: Setup, state: State): boolean {
  if (state.done !== state.count || Math.abs(state.v) > SLOW) return false;
  const force = pushN(setup, state.count, state.q) - setup.pull_n;
  if ((state.q === RAIL_LOW && force <= 0) || (state.q === RAIL_HIGH && force >= 0)) return true;
  const behind = lag(setup);
  if (behind === null) return false;
  const off = (state.count - behind - state.q) / PERIOD;
  return Math.abs(off - Math.floor(off + 0.5)) * PERIOD < NEAR;
}

export function finish(setup: Setup, state: State): State {
  let now = state;
  for (let i = 0; i < MOST_TICKS && !settled(setup, now); i += 1) now = tick(setup, now);
  return now;
}

export function figures(setup: Setup): StepperFigures {
  checkSetup(setup);
  const hold = (HOLD_NM / RADIUS_M) * strength(setup, 0);
  const one = (HOLD_NM / RADIUS_M) * Math.sqrt(0.5);
  const behind = lag(setup);
  const stiff = (hold * Math.PI) / 2 / (STEP_MM / 1000);
  return {
    part_mm: STEP_MM / PARTS[setup.drive],
    hold_n: hold,
    slow_n: setup.drive === "micro" ? one * Math.cos(Math.PI / 4 / PARTS.micro) : one,
    lag_mm: behind === null ? null : behind * STEP_MM,
    beat_hz: Math.sqrt(stiff / movingKg(setup)) / (2 * Math.PI),
    speed_mm_s: setup.rate * STEP_MM,
    rise_ms: (1000 * INDUCTANCE_H * CURRENT_A) / SUPPLY_V,
  };
}

/** An order from rest: `[seconds, counted, head]`, the last two in full steps. */
export function trace(setup: Setup, steps: number, seconds: number, points: number): [number, number, number][] {
  if (!(Number.isFinite(seconds) && seconds > 0 && seconds <= MOST_TICKS * TICK_S && points >= 1 && points <= 1000)) {
    throw new Error("a trace is up to 20 s in 1 to 1000 points");
  }
  let state = order(START, steps);
  const each = Math.max(1, Math.floor(seconds / TICK_S / points + 0.5));
  const out: [number, number, number][] = [[0, 0, 0]];
  for (let i = 1; i <= points; i += 1) {
    state = advance(setup, state, each);
    out.push([i * each * TICK_S, state.done, state.q]);
  }
  return out;
}
