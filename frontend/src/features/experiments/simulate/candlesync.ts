/**
 * The candles that flicker in time in the browser: a bundle's flame as a relaxation oscillator of its temperature and
 * its oxygen, alone or beside a second one, a port of `domain/experiments/candle_oscillator.py`.
 *
 * The page draws every frame from it and asks no route. A change to the model is made in the engine first;
 * `simulate/cases/candlesync.json` holds the port to it.
 */

/** The model's numbers, Gergely and others' for two bundles of six candles, and a unit of its time in seconds. */
const EPS = 0.001;
const C = 5.1;
const A_U = 10;
const GAMMA_CM2 = 0.00252;
const UNIT_S = 1.9;
export const PAIR_CANDLES = 6;
const A_V_CANDLE = 2 / PAIR_CANDLES;

/** A step of the time and how long a lone flame burns first, both in the model's unit; where a pulse is counted, and how
 *  many of them give the frequency; the oxygen a breath of air adds. */
const STEP = 0.0002;
const WARM = 4;
const LEVEL = 8;
const KEPT = 9;
const BREATH = 0.1;

export const CANDLES = [1, 12] as const;
export const DISTANCE_CM = [2, 8] as const;
export const LAG = [0.02, 0.5] as const;

const SETTLE_S = 8;
const CURVE_LAG = 0.1;

/** Both flames' temperature and oxygen: `u, v, u, v`. */
type State = readonly [number, number, number, number];

/** One bundle of `candles`, or two of six `distance_cm` apart, the second `lag` of a pulse behind at first. */
export interface Setup {
  bundles: number;
  candles: number;
  distance_cm: number;
  lag: number;
  coupled: boolean;
}

export interface Run {
  state: State;
  time_s: number;
  steps: number;
  first: readonly number[];
  second: readonly number[];
}

export interface Reading {
  hz: number | null;
  lag: number | null;
  heat: number;
  heat_second: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

function checkSetup({ bundles, candles, distance_cm, lag }: Setup): void {
  if (bundles !== 1 && bundles !== 2) throw new Error("one bundle or two");
  if (!Number.isInteger(candles) || !within(candles, CANDLES)) throw new Error("a bundle has 1 to 12 candles");
  if (!within(distance_cm, DISTANCE_CM)) throw new Error("the bundles stand 2 to 8 cm apart");
  if (!within(lag, LAG)) throw new Error("the second starts 0.02 to 0.5 of a pulse behind");
}

const airOf = ({ bundles, candles }: Setup) => A_V_CANDLE * (bundles === 2 ? PAIR_CANDLES : candles);
const couplingOf = ({ bundles, coupled, distance_cm }: Setup) =>
  bundles === 2 && coupled ? GAMMA_CM2 / distance_cm ** 2 : 0;

function slopes(s: State, aV: number, k: number): State {
  const burn1 = s[1] * Math.exp((C * s[0]) / (C + s[0]));
  const burn2 = s[3] * Math.exp((C * s[2]) / (C + s[2]));
  const du1 = (A_U * burn1 - s[0]) / EPS;
  const du2 = (A_U * burn2 - s[2]) / EPS;
  return [du1, 1 - s[1] - aV * burn1 + k * Math.abs(du2), du2, 1 - s[3] - aV * burn2 + k * Math.abs(du1)];
}

const along = (s: State, d: State, h: number): State => [
  s[0] + h * d[0],
  s[1] + h * d[1],
  s[2] + h * d[2],
  s[3] + h * d[3],
];

/** One step of the classical Runge-Kutta method. */
function step(s: State, aV: number, k: number): State {
  const k1 = slopes(s, aV, k);
  const k2 = slopes(along(s, k1, STEP / 2), aV, k);
  const k3 = slopes(along(s, k2, STEP / 2), aV, k);
  const k4 = slopes(along(s, k3, STEP), aV, k);
  const h = STEP / 6;
  return [
    s[0] + h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    s[1] + h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    s[2] + h * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    s[3] + h * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
  ];
}

/** `run` after so many steps more, its pulses noted. */
function go(run: Run, steps: number, aV: number, k: number): Run {
  let s = run.state;
  const first = [...run.first];
  const second = [...run.second];
  for (let i = run.steps; i < run.steps + steps; i++) {
    const after = step(s, aV, k);
    if (s[0] < LEVEL && after[0] >= LEVEL) first.push(i + (LEVEL - s[0]) / (after[0] - s[0]));
    if (s[2] < LEVEL && after[2] >= LEVEL) second.push(i + (LEVEL - s[2]) / (after[2] - s[2]));
    s = after;
  }
  return {
    state: s,
    time_s: run.time_s,
    steps: run.steps + steps,
    first: first.slice(-KEPT),
    second: second.slice(-KEPT),
  };
}

interface Lone {
  run: Run;
  /** A pulse in steps; `null` where the flame burns still. */
  pulse: number | null;
}

/** The lone flames already worked out, one for each number of candles at most. */
const lone = new Map<number, Lone>();

function alone(aV: number): Lone {
  const known = lone.get(aV);
  if (known) return known;
  const lit: Run = { state: [1, 0.5, 1, 0.5], time_s: 0, steps: 0, first: [], second: [] };
  const run = go(lit, Math.round(WARM / STEP), aV, 0);
  const at = run.first;
  const last = at.length - 1;
  const recent = last > 1 && run.steps - at[last] < 2 * (at[last] - at[last - 1]);
  const found = { run, pulse: recent ? (at[last] - at[0]) / last : null };
  lone.set(aV, found);
  return found;
}

/** The start: each flame as it burns alone, the second bundle's `lag` of a pulse behind the first's. */
export function begin(setup: Setup): Run {
  checkSetup(setup);
  const aV = airOf(setup);
  const { run, pulse } = alone(aV);
  const ahead = setup.bundles === 2 && pulse !== null ? go(run, Math.round(setup.lag * pulse), aV, 0) : run;
  return {
    state: [ahead.state[0], ahead.state[1], run.state[0], run.state[1]],
    time_s: 0,
    steps: 0,
    first: [],
    second: [],
  };
}

/** `run` after `seconds` more, in whole steps. */
export function advance(run: Run, setup: Setup, seconds: number): Run {
  checkSetup(setup);
  if (!within(seconds, [0, 60])) throw new Error("naught to 60 seconds at once");
  const time_s = run.time_s + seconds;
  const steps = Math.max(0, Math.floor(time_s / (STEP * UNIT_S)) - run.steps);
  return { ...go(run, steps, airOf(setup), couplingOf(setup)), time_s };
}

/** A breath of air at the second flame, a tenth more oxygen in it: two flames in step to the last digit would stay so
 *  at any distance, which no real pair does. */
export function breath(run: Run): Run {
  const [u1, v1, u2, v2] = run.state;
  return { ...run, state: [u1, v1, u2, (1 + BREATH) * v2] };
}

/** From the first flame's last pulse but one to the second's nearest, as a share of a pulse, 0 to a half. */
function lagOf(run: Run, pulse: number): number | null {
  if (run.second.length === 0) return null;
  const from = run.first[run.first.length - 2];
  return Math.min(0.5, Math.min(...run.second.map((at) => Math.abs(at - from))) / pulse);
}

/** What the page shows of a run. */
export function reading(run: Run, setup: Setup): Reading {
  const last = run.first.length - 1;
  const pulse = last > 1 ? (run.first[last] - run.first[0]) / last : null;
  return {
    hz: pulse === null ? null : 1 / (pulse * STEP * UNIT_S),
    lag: pulse === null || setup.bundles === 1 ? null : lagOf(run, pulse),
    heat: 1 + run.state[0] / C,
    heat_second: 1 + run.state[2] / C,
  };
}

/** How often one such bundle pulses a second with no neighbour; `null` if it burns still. */
export function aloneHz(setup: Setup): number | null {
  checkSetup(setup);
  const { pulse } = alone(airOf(setup));
  return pulse === null ? null : 1 / (pulse * STEP * UNIT_S);
}

/** Two bundles started a tenth of a pulse apart, after eight seconds: a dot of the page's curve. */
export function settled(distance_cm: number): Reading {
  const setup: Setup = { bundles: 2, candles: PAIR_CANDLES, distance_cm, lag: CURVE_LAG, coupled: true };
  return reading(advance(begin(setup), setup, SETTLE_S), setup);
}
