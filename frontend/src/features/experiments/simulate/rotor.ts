/**
 * The field that turns, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rotating_field.py` — the sum of the fields of coils that stand
 * still, Kloss' torque of the wheel that lags behind it, and the wheel's run against its load — held to it
 * by `simulate.test.ts`.
 *
 * Why here: field and wheel turn before the reader's eyes while the load and the wires change under the
 * hand. A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const F0 = 50.0;
export const INERTIA = 0.05;
export const THREE = 1.5;
export const MOST_LOAD_NM = 150.0;
export const LEAST_BREAKDOWN_NM = 60.0;
export const MOST_BREAKDOWN_NM = 200.0;
export const LEAST_SLIP = 0.04;
export const MOST_SLIP = 0.6;
export const STEP_S = 5e-4;
export const MOST_RUN_S = 20.0;
export const HALVINGS = 60;
export const ARRIVED = 0.95;
/** The field's turns a minute, with one pair of poles. */
export const SYNC_RPM = 60 * F0;
const RPM = 60 / (2 * Math.PI);

/** The engine's `Setup`: how many coils carry a current, whether two wires are swapped, the load and the
 *  breakdown torque, Nm, and the slip the latter is reached at. */
export interface Setup {
  phases: number;
  swapped: boolean;
  load_nm: number;
  breakdown_nm: number;
  breakdown_slip: number;
}

/** The engine's `State`: the time in the currents' cycles, the wheel's turns and its turns a minute. */
export interface State {
  cycles: number;
  turns: number;
  rpm: number;
}

/** The engine's `RotorFigures`. */
export interface RotorFigures {
  start_nm: number;
  most_nm: number;
  starts: boolean;
  carries: boolean;
  run_rpm: number | null;
  slip: number | null;
  power_w: number | null;
  run_up_s: number | null;
}

export const REST: State = { cycles: 0, turns: 0, rpm: 0 };

const between = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ phases, load_nm, breakdown_nm, breakdown_slip }: Setup): void {
  if (![1, 2, 3].includes(phases)) throw new RangeError("one, two or three coils carry a current");
  if (!between(load_nm, 0, MOST_LOAD_NM)) throw new RangeError(`the load is naught to ${MOST_LOAD_NM} Nm`);
  if (!between(breakdown_nm, LEAST_BREAKDOWN_NM, MOST_BREAKDOWN_NM))
    throw new RangeError(`the breakdown torque is ${LEAST_BREAKDOWN_NM} to ${MOST_BREAKDOWN_NM} Nm`);
  if (!between(breakdown_slip, LEAST_SLIP, MOST_SLIP))
    throw new RangeError(`the breakdown slip is ${LEAST_SLIP} to ${MOST_SLIP}`);
}

/** The coils that carry a current: where each one's axis points, in turns, and by how much of a cycle its
 *  current lags the first one's. */
export function coils({ phases, swapped }: Setup): { axis: number; lag: number }[] {
  const way = swapped ? -1 : 1;
  if (phases === 3)
    return [
      { axis: 0, lag: 0 },
      { axis: 1 / 3, lag: way / 3 },
      { axis: 2 / 3, lag: (2 * way) / 3 },
    ];
  if (phases === 2)
    return [
      { axis: 0, lag: 0 },
      { axis: 1 / 4, lag: way / 4 },
    ];
  return [{ axis: 0, lag: 0 }];
}

/** The coils' currents, `cycles` after the first one's peak, in shares of the peak. */
export function currents(s: Setup, cycles: number): number[] {
  return coils(s).map((c) => Math.cos(2 * Math.PI * (cycles - c.lag)));
}

/** The sum of the coils' fields: along the first coil's axis and a quarter of a turn on, in one coil's peak. */
export function field(s: Setup, cycles: number): { x: number; y: number } {
  const now = currents(s, cycles);
  return coils(s).reduce(
    (sum, c, i) => ({
      x: sum.x + now[i] * Math.cos(2 * Math.PI * c.axis),
      y: sum.y + now[i] * Math.sin(2 * Math.PI * c.axis),
    }),
    { x: 0, y: 0 },
  );
}

/** The two evenly turning fields the sum is made of: the one that goes the arrangement's way, the other. */
export function halves({ phases }: Setup): readonly [number, number] {
  if (phases === 3) return [THREE, 0];
  return phases === 2 ? [1, 0] : [0.5, 0.5];
}

/** Kloss' formula, the torque in shares of the breakdown torque. */
const kloss = (slip: number, k: number) => (2 * slip * k) / (slip * slip + k * k);

/** The torque in the field's direction at `share` of the field's speed, Nm. */
function pull(s: Setup, share: number): number {
  const [ahead, against] = halves(s);
  const k = s.breakdown_slip;
  return s.breakdown_nm * ((ahead / THREE) ** 2 * kloss(1 - share, k) - (against / THREE) ** 2 * kloss(1 + share, k));
}

/** The motor's torque at `rpm` turns a minute, Nm; both positive from coil 1 towards coil 2. */
export function torque(s: Setup, rpm: number): number {
  const way = s.swapped ? -1 : 1;
  return way * pull(s, (way * rpm) / SYNC_RPM);
}

function step(s: Setup, y: State, h: number): State {
  const cycles = y.cycles + F0 * h;
  const drive = torque(s, y.rpm);
  // The brake works against the motion; a standing wheel starts only past it.
  if (y.rpm === 0 && Math.abs(drive) <= s.load_nm) return { cycles, turns: y.turns, rpm: 0 };
  const way = Math.sign(y.rpm !== 0 ? y.rpm : drive);
  const rhs = (_t: number, now: readonly number[]) => [
    now[1] / 60,
    (RPM * (torque(s, now[1]) - way * s.load_nm)) / INERTIA,
  ];
  const [turns, rpm] = rk4(rhs, 0, [y.turns, y.rpm], h);
  // Braked to a stop within the step: it stands, and the next step decides.
  return { cycles, turns, rpm: way * rpm < 0 ? 0 : rpm };
}

/** The state `seconds` later. */
export function advance(s: Setup, from: State, seconds: number): State {
  checkSetup(s);
  if (!between(seconds, 0, MOST_RUN_S)) throw new RangeError(`a run is up to ${MOST_RUN_S} s long`);
  const steps = Math.ceil(seconds / STEP_S - 1e-9);
  let y = from;
  for (let i = 0; i < steps; i++) y = step(s, y, seconds / steps);
  return y;
}

/** The share of the field's speed at which the motor pulls hardest. */
function strongestOf(s: Setup): number {
  if (halves(s)[1] === 0) return 1 - s.breakdown_slip;
  const eps = 1e-6;
  let [low, high] = [0, 1];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (pull(s, mid + eps) > pull(s, mid - eps)) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The share of the field's speed at which motor and load balance; null where the load is too much. */
function settlesAt(s: Setup, strongest: number): number | null {
  if (s.load_nm > pull(s, strongest)) return null;
  let [low, high] = [strongest, 1];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (pull(s, mid) > s.load_nm) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** How long from rest to 95 % of `goal`, s; null if it takes longer than the longest run. */
function runUp(s: Setup, goal: number): number | null {
  let y = REST;
  for (let i = 1; i <= Math.round(MOST_RUN_S / STEP_S); i++) {
    y = step(s, y, STEP_S);
    if (Math.abs(y.rpm) >= ARRIVED * goal) return i * STEP_S;
  }
  return null;
}

/** The page's numbers, whichever way the wheel turns. */
export function figures(s: Setup): RotorFigures {
  checkSetup(s);
  const start = pull(s, 0);
  const strongest = strongestOf(s);
  const settles = settlesAt(s, strongest);
  const starts = start > s.load_nm;
  const rpm = settles === null ? null : settles * SYNC_RPM;
  return {
    start_nm: start,
    most_nm: pull(s, strongest),
    starts,
    carries: settles !== null,
    run_rpm: rpm,
    slip: settles === null ? null : 1 - settles,
    power_w: rpm === null ? null : (s.load_nm * rpm) / RPM,
    run_up_s: starts && rpm !== null ? runUp(s, rpm) : null,
  };
}
