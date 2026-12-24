/**
 * Fifty times a second, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/grid_frequency.py` — a grid's turning masses as one wheel, the
 * loads that take a little less as it slows, the reserve that comes with the droop and the second one
 * that brings 50 Hz back — held to it by `simulate.test.ts`.
 *
 * Why here: every move of a slider is another quarter of an hour, and the curve follows at once. A change
 * to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const F0 = 50.0;
export const SELF_PER_HZ = 0.01;
export const FULL_AT_HZ = 0.2;
export const SHED_HZ = -1.0;
export const NEAR_HZ = 1e-9;
export const VALVE_S = 1.0;
export const SECONDARY_FROM_S = 30.0;
export const SECONDARY_S = 100.0;
export const MOST_MISSING_GW = 6.0;
export const LEAST_LOAD_GW = 100.0;
export const MOST_LOAD_GW = 450.0;
export const LEAST_START_S = 3.0;
export const MOST_START_S = 15.0;
export const MOST_RESERVE_GW = 6.0;
export const LEAST_RAMP_S = 2.0;
export const MOST_RAMP_S = 30.0;
export const STEP_S = 0.05;
export const MOST_RUN_S = 3600.0;
export const QUARTER_S = 900.0;
export const LAMP_W = 10.0;

/** The engine's `Setup`: the power that drops out and the grid's load, GW, its turning masses' starting
 *  time, s, the reserve, GW, how long all of it takes to arrive, s, and whether the second reserve works. */
export interface Setup {
  missing_gw: number;
  load_gw: number;
  start_s: number;
  reserve_gw: number;
  ramp_s: number;
  secondary: boolean;
}

/** The engine's `Moment`: the time, s, the deviation, Hz, who makes up for the missing power, GW, and the
 *  cycles the mains is behind by. */
export interface Moment {
  t: number;
  deviation_hz: number;
  wheels_gw: number;
  loads_gw: number;
  primary_gw: number;
  secondary_gw: number;
  cycles: number;
}

/** The engine's `GridFigures`. */
export interface GridFigures {
  rate_hz_s: number;
  lowest_hz: number;
  lowest_s: number;
  steady_hz: number | null;
  shed_s: number | null;
  end_hz: number;
  clock_s: number;
  characteristic: number;
  stored_gws: number;
  lamp_hz: number;
}

const between = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ missing_gw, load_gw, start_s, reserve_gw, ramp_s }: Setup): void {
  if (!between(missing_gw, 0, MOST_MISSING_GW)) throw new RangeError(`naught to ${MOST_MISSING_GW} GW drop out`);
  if (!between(load_gw, LEAST_LOAD_GW, MOST_LOAD_GW))
    throw new RangeError(`the load is ${LEAST_LOAD_GW} to ${MOST_LOAD_GW} GW`);
  if (!between(start_s, LEAST_START_S, MOST_START_S))
    throw new RangeError(`the starting time is ${LEAST_START_S} to ${MOST_START_S} s`);
  if (!between(reserve_gw, 0, MOST_RESERVE_GW)) throw new RangeError(`the reserve is naught to ${MOST_RESERVE_GW} GW`);
  if (!between(ramp_s, LEAST_RAMP_S, MOST_RAMP_S))
    throw new RangeError(`the reserve arrives in ${LEAST_RAMP_S} to ${MOST_RAMP_S} s`);
}

/** `M = T_a·P/f₀`, GW·s/Hz. */
const momentum = (s: Setup) => (s.start_s * s.load_gw) / F0;
/** `λ = R/0.2 Hz + k·P`, GW/Hz. */
const characteristic = (s: Setup) => s.reserve_gw / FULL_AT_HZ + SELF_PER_HZ * s.load_gw;

/** Where the deviation stays without the second reserve, Hz. */
function steadyHz(s: Setup): number {
  const even = -s.missing_gw / characteristic(s);
  return even >= -FULL_AT_HZ ? even : -(s.missing_gw - s.reserve_gw) / (SELF_PER_HZ * s.load_gw);
}

type State = readonly number[];

function rates(s: Setup, secondary: boolean, [x, first, second]: State): number[] {
  const wanted = Math.min(s.reserve_gw, Math.max(-s.reserve_gw, (-s.reserve_gw / FULL_AT_HZ) * x));
  const most = s.reserve_gw / s.ramp_s;
  const opening = Math.min(most, Math.max(-most, (wanted - first) / VALVE_S));
  const integral = secondary ? (-characteristic(s) * x) / SECONDARY_S : 0;
  return [(first + second - SELF_PER_HZ * s.load_gw * x - s.missing_gw) / momentum(s), opening, integral, -x];
}

function momentOf(s: Setup, t: number, [x, first, second, cycles]: State): Moment {
  const loads = -SELF_PER_HZ * s.load_gw * x;
  return {
    t,
    deviation_hz: x,
    wheels_gw: s.missing_gw - loads - first - second,
    loads_gw: loads,
    primary_gw: first,
    secondary_gw: second,
    cycles,
  };
}

/** The `seconds` after the power dropped out, a moment every `every` steps; one that reaches 49 Hz ends there. */
export function run(s: Setup, seconds: number, every: number): Moment[] {
  checkSetup(s);
  if (!(seconds > 0 && seconds <= MOST_RUN_S)) throw new RangeError(`a run is up to ${MOST_RUN_S} s long`);
  if (!Number.isInteger(every) || every < 1) throw new RangeError("a moment is kept every step or every few");
  const alone = (_t: number, y: State) => rates(s, false, y);
  const helped = (_t: number, y: State) => rates(s, true, y);
  const begins = Math.round(SECONDARY_FROM_S / STEP_S);
  const steps = Math.round(seconds / STEP_S);
  let y: State = [0, 0, 0, 0];
  const moments = [momentOf(s, 0, y)];
  for (let i = 1; i <= steps; i++) {
    y = rk4(s.secondary && i > begins ? helped : alone, 0, y, STEP_S);
    const shed = y[0] <= SHED_HZ + NEAR_HZ;
    if (shed || i % every === 0) moments.push(momentOf(s, i * STEP_S, y));
    if (shed) break;
  }
  return moments;
}

/** The page's numbers for the quarter hour after the power dropped out. */
export function figures(s: Setup): GridFigures {
  const moments = run(s, QUARTER_S, 1);
  const lowest = moments.reduce((low, m) => (m.deviation_hz < low.deviation_hz ? m : low));
  const end = moments[moments.length - 1];
  const shed = end.deviation_hz <= SHED_HZ + NEAR_HZ;
  const steady = steadyHz(s);
  return {
    rate_hz_s: -s.missing_gw / momentum(s),
    lowest_hz: F0 + lowest.deviation_hz,
    lowest_s: lowest.t,
    steady_hz: !shed && steady > SHED_HZ + NEAR_HZ ? F0 + steady : null,
    shed_s: shed ? end.t : null,
    end_hz: F0 + end.deviation_hz,
    clock_s: end.cycles / F0,
    characteristic: characteristic(s),
    stored_gws: (s.start_s * s.load_gw) / 2,
    lamp_hz: -LAMP_W / 1e9 / characteristic(s),
  };
}
