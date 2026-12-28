/**
 * Empty for the torch, fine for the clock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/battery_internal_resistance.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the charge along and the voltages answer at once. Not ported: the page's start, which the page takes
 * from the defaults. A change to the model is made in Python first.
 */

const REST_V = [1.1, 1.2, 1.23, 1.26, 1.28, 1.3, 1.32, 1.34, 1.38, 1.44, 1.59];
const LOADED_V = [0.62, 0.98, 1.04, 1.08, 1.1, 1.12, 1.16, 1.2, 1.27, 1.35, 1.49];
const TEST_W = 0.33;
const COLD_OHM = [
  [-20.0, 0.4],
  [0.0, 0.23],
  [20.0, 0.15],
  [40.0, 0.1],
] as const;
const ROOM_OHM = 0.15;
const FULL_AH = 2.0;
export const TORCH_V = 0.8;
const CLOCK_A = 150e-6;
/** The charge left at which the voltage at rest is down to the 1.2 V the clock needs. */
export const CLOCK_END = 0.1;
const STEPS = 200;

type Ends = readonly [number, number];
const CHARGE: Ends = [0.0, 1.0];
const POWER_W: Ends = [0.1, 1.2];
const CELSIUS: Ends = [-20.0, 40.0];

/** The engine's `Setup`: the charge left as a part of the whole, what the torch draws, W, and how cold the cell in it is, °C. */
export interface Setup {
  charge: number;
  power_w: number;
  celsius: number;
}

/** The engine's `TiredbatteryFigures`. */
export interface TiredbatteryFigures {
  rest_v: number;
  inner_ohm: number;
  most_w: number;
  lit: boolean;
  torch_v: number;
  torch_a: number;
  heat_share: number;
  torch_end: number;
  torch_h: number;
  clock_runs: boolean;
  clock_d: number;
  clock_drop_v: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the charge left", s.charge, CHARGE],
    ["the torch's power, W,", s.power_w, POWER_W],
    ["the temperature, °C,", s.celsius, CELSIUS],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

const OHM = REST_V.map((rest, k) => ((rest - LOADED_V[k]) * LOADED_V[k]) / TEST_W);

function between(tenths: readonly number[], charge: number): number {
  const k = Math.min(Math.floor(charge * 10), 9);
  const part = charge * 10 - k;
  return tenths[k] + part * (tenths[k + 1] - tenths[k]);
}

export function restVolts(charge: number): number {
  return between(REST_V, charge);
}

function coldFactor(celsius: number): number {
  const k = celsius <= 0 ? 1 : celsius <= 20 ? 2 : 3;
  const [[cold, high], [warm, low]] = [COLD_OHM[k - 1], COLD_OHM[k]];
  return (high + ((celsius - cold) / (warm - cold)) * (low - high)) / ROOM_OHM;
}

/** The voltage while the torch draws its even power, V; naught if the cell cannot hold 0.8 V. */
export function loadedVolts(charge: number, powerW: number, celsius: number): number {
  const rest = restVolts(charge);
  const ohm = between(OHM, charge) * coldFactor(celsius);
  if (mostWatts(rest, ohm) < powerW) return 0;
  return Math.max(TORCH_V, (rest + Math.sqrt(Math.max(0, rest * rest - 4 * ohm * powerW))) / 2);
}

function mostWatts(rest: number, ohm: number): number {
  return (TORCH_V * (rest - TORCH_V)) / ohm;
}

function torchEnd(powerW: number, celsius: number): number {
  const factor = coldFactor(celsius);
  const spare = REST_V.map((rest, k) => TORCH_V * (rest - TORCH_V) - powerW * factor * OHM[k]);
  if (spare[10] < 0) return 1;
  for (let k = 9; k >= 0; k--) if (spare[k] < 0) return (k + spare[k] / (spare[k] - spare[k + 1])) / 10;
  return 0;
}

function torchHours(s: Setup, end: number): number {
  if (s.charge <= end) return 0;
  const step = (s.charge - end) / STEPS;
  let volts = 0;
  for (let k = 0; k < STEPS; k++) volts += loadedVolts(end + (k + 0.5) * step, s.power_w, s.celsius);
  return (FULL_AH * step * volts) / s.power_w;
}

export function figures(s: Setup): TiredbatteryFigures {
  check(s);
  const rest = restVolts(s.charge);
  const roomOhm = between(OHM, s.charge);
  const innerOhm = roomOhm * coldFactor(s.celsius);
  const volts = loadedVolts(s.charge, s.power_w, s.celsius);
  const lit = volts > 0;
  const end = torchEnd(s.power_w, s.celsius);
  return {
    rest_v: rest,
    inner_ohm: innerOhm,
    most_w: mostWatts(rest, innerOhm),
    lit,
    torch_v: volts,
    torch_a: lit ? s.power_w / volts : 0,
    heat_share: lit ? 1 - volts / rest : 0,
    torch_end: end,
    torch_h: torchHours(s, end),
    clock_runs: s.charge > CLOCK_END,
    clock_d: (Math.max(0, s.charge - CLOCK_END) * FULL_AH) / CLOCK_A / 24,
    clock_drop_v: CLOCK_A * roomOhm,
  };
}
