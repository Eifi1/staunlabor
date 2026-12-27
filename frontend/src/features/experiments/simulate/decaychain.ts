/**
 * From uranium to lead, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/uranium_chain.py` — fourteen decays in
 * a row, solved by doubling the time — held to it by `simulate.test.ts`.
 *
 * Why here: time runs a decade a second and every frame asks for a new moment.
 * A change to the model is made in Python first.
 */

const DAY_S = 86_400;
/** A year of 365.25 days, s. */
export const YEAR_S = 31_557_600;

/** The engine's `Station`: a kind of atom, its half-life, s, and whether it throws out an alpha particle. */
interface Station {
  name: string;
  half_life_s: number;
  alpha: boolean;
}

const station = (name: string, half_life_s: number, alpha: boolean): Station => ({ name, half_life_s, alpha });

/** The stations that decay, in order. */
export const CHAIN: readonly Station[] = [
  station("U-238", 4.463e9 * YEAR_S, true),
  station("Th-234", 24.107 * DAY_S, false),
  station("Pa-234m", 1.159 * 60, false),
  station("U-234", 245_500 * YEAR_S, true),
  station("Th-230", 75_400 * YEAR_S, true),
  station("Ra-226", 1600 * YEAR_S, true),
  station("Rn-222", 3.8215 * DAY_S, true),
  station("Po-218", 3.097 * 60, true),
  station("Pb-214", 27.06 * 60, false),
  station("Bi-214", 19.9 * 60, false),
  station("Po-214", 163.47e-6, true),
  station("Pb-210", 22.2 * YEAR_S, false),
  station("Bi-210", 5.012 * DAY_S, false),
  station("Po-210", 138.376 * DAY_S, true),
];
/** What lasts at the end of the chain. */
export const END = "Pb-206";
const ATOMS_PER_G = 6.02214076e23 / 238.0508;
/** Ten seconds to ten billion years. */
export const SECONDS: readonly [number, number] = [10, 1e10 * YEAR_S];
const IN_STEP = 0.02;
const TERMS = 30;

const RATES: readonly number[] = [...CHAIN.map((one) => Math.log(2) / one.half_life_s), 0];
type Table = number[][];

/** The engine's `Sample`: which station it is made of at the start, and its age, s. */
export interface Sample {
  first: number;
  seconds: number;
}

/** The engine's `Moment`: how often each station decays; 1 is the first station at the start. */
export interface Moment {
  seconds: number;
  ticks: number[];
}

/** The engine's `SampleFigures`. */
export interface SampleFigures {
  ticks: number[];
  atoms: number[];
  total: number;
  in_step: number;
  most: number;
}

function check({ first, seconds }: Sample): void {
  if (!(Number.isInteger(first) && first >= 0 && first < CHAIN.length - 1)) {
    throw new RangeError("the first station is a whole number, 0 to 12");
  }
  if (!(Number.isFinite(seconds) && SECONDS[0] <= seconds && seconds <= SECONDS[1])) {
    throw new RangeError("the time is ten seconds to ten billion years");
  }
}

/** The product of two tables that lead only down the chain. */
function times(a: Table, b: Table): Table {
  return a.map((row, i) =>
    row.map((_, j) => {
      let sum = 0;
      for (let k = i; k <= j; k++) sum += row[k] * b[k][j];
      return sum;
    }),
  );
}

/** The engine's `_doublings`: after `seconds` and a half, a quarter … of them, the shortest first, the share of station
 *  `i`'s atoms that are at station `j`. */
function doublings(seconds: number): { now: number; table: Table }[] {
  const fastest = Math.max(...RATES);
  const count = Math.max(0, Math.ceil(Math.log2(fastest * seconds)));
  const step = seconds / 2 ** count;
  const move = RATES.map((rate, i) =>
    RATES.map((_, j) => (j === i ? (fastest - rate) * step : j === i + 1 ? rate * step : 0)),
  );
  let term: Table = RATES.map((_, i) => RATES.map((_, j) => (i === j ? 1 : 0)));
  let table: Table = term;
  for (let k = 1; k <= TERMS; k++) {
    term = times(term, move).map((row) => row.map((value) => value / k));
    const more = term;
    table = table.map((row, i) => row.map((value, j) => value + more[i][j]));
  }
  const damp = Math.exp(-fastest * step);
  table = table.map((row) => row.map((value) => value * damp));
  const steps: { now: number; table: Table }[] = [];
  for (let doubled = 0; doubled <= count; doubled++) {
    if (doubled > 0) table = times(table, table);
    const now = seconds / 2 ** (count - doubled);
    for (let i = 0; i < RATES.length; i++) table[i][i] = Math.exp(-RATES[i] * now);
    steps.push({ now, table });
  }
  return steps;
}

const ticksOf = (first: number, atoms: readonly number[]) => CHAIN.map((_, i) => (RATES[i] * atoms[i]) / RATES[first]);

/** The engine's `course`: how often each station decays, each moment twice the one before, to ten billion years. */
export function course(first: number): Moment[] {
  check({ first, seconds: SECONDS[1] });
  return doublings(SECONDS[1])
    .filter(({ now }) => now >= SECONDS[0])
    .map(({ now, table }) => ({ seconds: now, ticks: ticksOf(first, table[first]) }));
}

/** The engine's `figures`: everything the page says in numbers of one sample at one moment. */
export function figures(sample: Sample): SampleFigures {
  check(sample);
  const { first, seconds } = sample;
  const steps = doublings(seconds);
  const atoms = steps[steps.length - 1].table[first];
  const ticks = ticksOf(first, atoms);
  const own = ticks[first];
  return {
    ticks,
    atoms,
    total: ticks.reduce((sum, tick) => sum + tick, 0),
    in_step: ticks.slice(first + 1).filter((tick) => own > 0 && Math.abs(tick / own - 1) <= IN_STEP).length,
    most: atoms.indexOf(Math.max(...atoms)),
  };
}

/** The engine's `old_gram`: atoms of each station with a gram of uranium-238 whose daughters are all in step. */
export function oldGram(): number[] {
  return CHAIN.map((one) => (ATOMS_PER_G * one.half_life_s) / CHAIN[0].half_life_s);
}
