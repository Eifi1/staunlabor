/**
 * The wave in the stadium, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/excitable_wave.py` (who counts how much for whom, the crowd step by step, how many
 * columns a straight front takes in, the smallest group and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the crowd moves on ten times a second and starts anew at every change of a slider. The weights are whole numbers,
 * so both sides add them up to the last digit alike. A change to the model is made in Python first.
 */

export const SEATS = 400;
export const ROWS = 20;
const MIDDLE = 10;
export const STEP_S = 0.1;
export const UP_STEPS = 10;
const LENGTH_SEATS = 3.0;
const CUT_SEATS = 9;
const UNIT = 1_000_000;
const SEAT_M = 0.6;
/** From here on, seats from the start, a wave has caught on. */
export const CAUGHT_SEATS = 45;
const TRIAL_SEATS = 120;
const TRIAL_STEPS = 1000;

/** The engine's `Setup`: the group, the threshold, the one-sidedness, the reaction time and the rest. */
export interface Setup {
  group: number;
  threshold_pct: number;
  side_pct: number;
  reaction_s: number;
  rest_s: number;
}

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Setup, [number, number]> = {
  group: [1, 80],
  threshold_pct: [10, 45],
  side_pct: [-100, 100],
  reaction_s: [0.1, 0.6],
  rest_s: [0, 30],
};

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  for (const name of Object.keys(BOUNDS) as (keyof Setup)[]) {
    const [low, high] = BOUNDS[name];
    const value = setup[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) {
      throw new Error(`${name} is between ${low} and ${high}`);
    }
  }
  if (!Number.isInteger(setup.group)) throw new Error("a group is a whole number of people");
}

const steps = (seconds: number) => Math.floor(seconds / STEP_S + 0.5);

/** The engine's `Crowd`: a setup made ready to run. */
export interface Crowd {
  setup: Setup;
  seats: number;
  weights: [number, number, number][];
  needs: number[];
  wait: number;
  round: number;
}

export function crowd(setup: Setup, seats: number = SEATS): Crowd {
  checkSetup(setup);
  const delta = Math.abs(setup.side_pct) / 200;
  const sign = setup.side_pct < 0 ? -1 : 1;
  const weights: [number, number, number][] = [];
  for (let dx = -CUT_SEATS; dx <= CUT_SEATS; dx += 1) {
    for (let dy = -CUT_SEATS; dy <= CUT_SEATS; dy += 1) {
      const square = dx * dx + dy * dy;
      if (square === 0 || square > CUT_SEATS * CUT_SEATS) continue;
      const r = Math.sqrt(square);
      const weight = Math.exp(-r / LENGTH_SEATS) * (1 - delta + (delta * sign * dx) / r);
      weights.push([dx, dy, Math.floor(UNIT * weight + 0.5)]);
    }
  }
  const needs = Array.from({ length: ROWS }, (_, row) => {
    const there = weights.filter(([, dy]) => row - dy >= 0 && row - dy < ROWS);
    return setup.threshold_pct * there.reduce((sum, [, , w]) => sum + w, 0);
  });
  const wait = steps(setup.reaction_s) - 1;
  return { setup, seats, weights, needs, wait, round: wait + UP_STEPS + steps(setup.rest_s) };
}

/** The engine's `Run`: the crowd at one step. */
export interface Run {
  step: number;
  /** Every seat, row by row: 0 ready, then the steps since the decision. */
  state: Int32Array;
  pull: Int32Array;
  busy: number[];
  up: number;
  /** When someone in the middle row stood up: step and seat. */
  rises: [number, number][];
  spread: number;
}

/** Someone at `place` stands up (1) or sits down (−1): all near by feel it. */
function count(c: Crowd, pull: Int32Array, place: number, sign: number): void {
  const row = Math.floor(place / c.seats);
  const seat = place % c.seats;
  for (const [dx, dy, weight] of c.weights) {
    const to = row + dy;
    if (to >= 0 && to < ROWS) pull[to * c.seats + ((seat + dx + c.seats) % c.seats)] += sign * weight;
  }
}

function settle(c: Crowd, step: number, before: Run | null, state: Int32Array, pull: Int32Array, busy: number[]): Run {
  const rises = before ? [...before.rises] : [];
  let spread = before?.spread ?? 0;
  let up = before?.up ?? 0;
  const centre = Math.floor(c.seats / 2);
  for (const place of busy) {
    if (state[place] === c.wait + 1) {
      count(c, pull, place, 1);
      up += 1;
      const seat = place % c.seats;
      spread = Math.max(spread, Math.abs(seat - centre));
      if (Math.floor(place / c.seats) === MIDDLE) rises.push([step, seat]);
    } else if (state[place] === (c.wait + UP_STEPS + 1) % (c.round + 1)) {
      count(c, pull, place, -1);
      up -= 1;
    }
  }
  return { step, state, pull, busy: busy.filter((place) => state[place] > 0), up, rises, spread };
}

function groupPlaces(c: Crowd): number[] {
  const sign = c.setup.side_pct < 0 ? -1 : 1;
  const near: [number, number, number][] = [];
  for (let dx = -CUT_SEATS; dx <= CUT_SEATS; dx += 1) {
    for (let dy = -CUT_SEATS; dy <= CUT_SEATS; dy += 1) near.push([dx * dx + dy * dy, dx, dy]);
  }
  near.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const centre = Math.floor(c.seats / 2);
  return near.slice(0, c.setup.group).map(([, dx, dy]) => (MIDDLE + dy) * c.seats + centre + sign * dx);
}

export function begin(c: Crowd): Run {
  const size = ROWS * c.seats;
  const state = new Int32Array(size);
  const busy = groupPlaces(c);
  for (const place of busy) state[place] = c.wait + 1;
  return settle(c, 0, null, state, new Int32Array(size), busy);
}

export function advance(c: Crowd, run: Run): Run {
  const state = run.state.slice();
  const rising: number[] = [];
  for (let place = 0; place < run.state.length; place += 1) {
    const pull = run.pull[place];
    if (run.state[place] === 0 && pull !== 0 && 100 * pull > c.needs[Math.floor(place / c.seats)]) rising.push(place);
  }
  for (const place of run.busy) state[place] = state[place] >= c.round ? 0 : state[place] + 1;
  for (const place of rising) state[place] = 1;
  return settle(c, run.step + 1, run, state, run.pull.slice(), [...run.busy, ...rising]);
}

/** Whether nobody is up or about to rise: then nobody will be again. */
export function over(c: Crowd, run: Run): boolean {
  return run.up === 0 && run.busy.every((place) => run.state[place] > c.wait);
}

/** `S(k)`: the share of all weights `k` or more columns away, on the side a front running `way` comes from. */
export function share(c: Crowd, k: number, way: 1 | -1): number {
  let total = 0;
  let there = 0;
  for (const [dx, , weight] of c.weights) {
    total += weight;
    if (way * dx >= k) there += weight;
  }
  return there / total;
}

function reach(c: Crowd, way: 1 | -1): number {
  let k = 0;
  while (k < CUT_SEATS && 100 * share(c, k + 1, way) > c.setup.threshold_pct) k += 1;
  return k;
}

function catches(setup: Setup, group: number): boolean {
  const c = crowd({ ...setup, group }, TRIAL_SEATS);
  let run = begin(c);
  while (run.spread < CAUGHT_SEATS && run.step < TRIAL_STEPS && !over(c, run)) run = advance(c, run);
  return run.spread >= CAUGHT_SEATS;
}

function smallestGroup(setup: Setup): number | null {
  let low = 0;
  let high = BOUNDS.group[1];
  if (!catches(setup, high)) return null;
  while (high - low > 1) {
    const half = Math.floor((low + high) / 2);
    if (catches(setup, half)) high = half;
    else low = half;
  }
  return high;
}

/** The engine's `WaveFigures`. */
export interface WaveFigures {
  reach_cw: number;
  reach_ccw: number;
  seats_s: number;
  speed_m_s: number;
  width_seats: number;
  lap_s: number | null;
  round_s: number;
  smallest: number | null;
}

export function figures(setup: Setup): WaveFigures {
  const c = crowd(setup);
  const cw = reach(c, 1);
  const ccw = reach(c, -1);
  const tau = (c.wait + 1) * STEP_S;
  const seatsS = Math.max(cw, ccw) / tau;
  return {
    reach_cw: cw,
    reach_ccw: ccw,
    seats_s: seatsS,
    speed_m_s: seatsS * SEAT_M,
    width_seats: seatsS * UP_STEPS * STEP_S,
    lap_s: seatsS > 0 ? SEATS / seatsS : null,
    round_s: (c.round + 1) * STEP_S,
    smallest: smallestGroup(setup),
  };
}
