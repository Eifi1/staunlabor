/**
 * The bus stop in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/inspection_paradox.py` — the
 * gaps between the buses, the people who come during them, and what one waits in the long run — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the stop runs at 60 frames a second and the visitor comes to it at any moment. A change to the model is made in
 * Python first.
 */

const PEOPLE = 3;

export const EVERY_MIN: [number, number] = [2, 30];
export const SPREAD: [number, number] = [0, 1.5];
export const MOST_SEED = 9999;
/** The time kept for the drawing, in mean gaps. */
export const WINDOW = 8;

/** The engine's `Setup`: the mean gap, min; the gaps' spread, in mean gaps; which day is drawn. */
export interface Setup {
  every_min: number;
  spread: number;
  seed: number;
}

/** A bus that has come: when, how long after the one before, who got on and, if it was the visitor's, when they came. */
export interface Trip {
  bus: number;
  gap: number;
  people: number[];
  mine: number | null;
}

/** The engine's `Stop`; every time in mean gaps. */
export interface Stop {
  time: number;
  state: number;
  last_bus: number;
  next_bus: number;
  next_person: number;
  waiting: number[];
  mine: number | null;
  trips: Trip[];
  buses: number;
  gaps: number;
  people: number;
  waits: number;
  my_rides: number;
  my_waits: number;
}

/** The engine's `Figures`: minutes and %; the means so far are null before the first. */
export interface BusFigures {
  half_min: number;
  wait_min: number;
  extra_percent: number;
  long_gaps_percent: number;
  long_people_percent: number;
  over_percent: number;
  mean_gap_min: number | null;
  mean_wait_min: number | null;
  my_wait_min: number | null;
}

function checkSetup({ every_min, spread, seed }: Setup): void {
  if (!(every_min >= EVERY_MIN[0] && every_min <= EVERY_MIN[1])) {
    throw new Error(`a bus comes every ${EVERY_MIN[0]} to ${EVERY_MIN[1]} minutes on average`);
  }
  if (!(spread >= SPREAD[0] && spread <= SPREAD[1])) {
    throw new Error(`the gaps spread by ${SPREAD[0]} to ${SPREAD[1]} times their mean`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** Mulberry32 from `state`: each call gives the next draw in [0, 1); `state()` where it stands. */
function mulberry(from: number): { draw: () => number; state: () => number } {
  let state = from >>> 0;
  return {
    state: () => state,
    draw: () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** `q`: beyond pure chance, the share of the buses that do not come together with the one before. */
const apart = (spread: number) => 2 / (1 + spread * spread);

/** The gap that a draw `u` in [0, 1) stands for, in mean gaps. */
function gapOf(spread: number, u: number): number {
  if (spread <= 1) return 1 - spread - spread * Math.log(1 - u);
  const q = apart(spread);
  // The first of all draws, a share of 1 − q, are the buses that come together.
  return u > 1 - q ? -Math.log((1 - u) / q) / q : 0;
}

/** A bus has just left, and nobody stands there. */
export function fresh(setup: Setup): Stop {
  checkSetup(setup);
  const { draw, state } = mulberry(setup.seed);
  const next_bus = gapOf(setup.spread, draw());
  const next_person = -Math.log(1 - draw()) / PEOPLE;
  return {
    time: 0,
    state: state(),
    last_bus: 0,
    next_bus,
    next_person,
    waiting: [],
    mine: null,
    trips: [],
    buses: 0,
    gaps: 0,
    people: 0,
    waits: 0,
    my_rides: 0,
    my_waits: 0,
  };
}

/** The visitor comes to the stop now; who already waits there goes on waiting. */
export const join = (stop: Stop): Stop => (stop.mine === null ? { ...stop, mine: stop.time } : stop);

/** The stop `span` mean gaps later, event by event. */
export function advance(from: Stop, setup: Setup, span: number): Stop {
  const end = from.time + span;
  const { draw, state } = mulberry(from.state);
  const stop = { ...from, waiting: [...from.waiting], trips: [...from.trips] };
  while (Math.min(stop.next_bus, stop.next_person) <= end) {
    if (stop.next_person < stop.next_bus) {
      stop.waiting.push(stop.next_person);
      stop.next_person -= Math.log(1 - draw()) / PEOPLE;
      continue;
    }
    const bus = stop.next_bus;
    const gap = bus - stop.last_bus;
    stop.buses += 1;
    stop.gaps += gap;
    stop.people += stop.waiting.length;
    stop.waits += stop.waiting.reduce((sum, came) => sum + (bus - came), 0);
    if (stop.mine !== null) {
      stop.my_rides += 1;
      stop.my_waits += bus - stop.mine;
    }
    stop.trips.push({ bus, gap, people: stop.waiting, mine: stop.mine });
    stop.waiting = [];
    stop.mine = null;
    stop.last_bus = bus;
    stop.next_bus += gapOf(setup.spread, draw());
  }
  return { ...stop, time: end, state: state(), trips: stop.trips.filter((trip) => trip.bus > end - WINDOW) };
}

/** What the drawn days come to in the end, in mean gaps and as shares, in closed form. */
export function longRun(spread: number): { wait: number; long_gaps: number; long_people: number; over: number } {
  const wait = (1 + spread * spread) / 2;
  if (spread === 0) return { wait, long_gaps: 0, long_people: 0, over: 0 };
  const e = Math.exp(-1);
  if (spread <= 1) return { wait, long_gaps: e, long_people: (1 + spread) * e, over: spread * e };
  const q = apart(spread);
  return { wait, long_gaps: q * Math.exp(-q), long_people: (1 + q) * Math.exp(-q), over: Math.exp(-q) };
}

/** The accounts of this moment beside those of the long run. */
export function figures(stop: Stop, setup: Setup): BusFigures {
  checkSetup(setup);
  const m = setup.every_min;
  const run = longRun(setup.spread);
  return {
    half_min: m / 2,
    wait_min: m * run.wait,
    extra_percent: 100 * (2 * run.wait - 1),
    long_gaps_percent: 100 * run.long_gaps,
    long_people_percent: 100 * run.long_people,
    over_percent: 100 * run.over,
    mean_gap_min: stop.buses > 0 ? (m * stop.gaps) / stop.buses : null,
    mean_wait_min: stop.people > 0 ? (m * stop.waits) / stop.people : null,
    my_wait_min: stop.my_rides > 0 ? (m * stop.my_waits) / stop.my_rides : null,
  };
}
