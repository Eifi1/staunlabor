/**
 * The gas thermometer, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gas_thermometer.py` — three flasks of gas, the pressure of each on its own line, the
 * readings of a home measurement with their luck, the line through them and where it has no pressure left, how fast the
 * molecules fly — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the flask cools. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const ZERO_C = -273.15;
const GAS_J_MOL_K = 8.314462618;
export const MMHG_BAR = 133.322387415e-5;

export const GASES = ["hydrogen", "nitrogen", "dioxide"] as const;
export type Gas = (typeof GASES)[number];

const MEASURED: Readonly<Record<Gas, number>> = {
  hydrogen: 3662.56e-6,
  nitrogen: 3674.6e-6,
  dioxide: 3726.2e-6,
};
export const MEASURED_MM = 1000;
export const REGNAULT: readonly (readonly [Gas, number, number])[] = [
  ["hydrogen", 760, 3667e-6],
  ["nitrogen", 760, 3668e-6],
  ["dioxide", 760, 3688e-6],
  ["dioxide", 3589, 3860e-6],
];
export const BOILS_C: Readonly<Record<Gas, number>> = { hydrogen: -252.87, nitrogen: -195.79, dioxide: -78.5 };
const MOLAR_KG: Readonly<Record<Gas, number>> = { hydrogen: 2.016e-3, nitrogen: 28.014e-3, dioxide: 44.009e-3 };

const BATHS = 6;

type Range = readonly [number, number];
export const FILL_BAR: Range = [0.5, 5];
export const HOT_C: Range = [40, 100];
export const ERROR_MBAR: Range = [0, 10];
export const SEEDS: Range = [1, 999];
export const LOOK_C: Range = [-273, 100];

/** The engine's `Setup`. */
export interface Setup {
  gas: Gas;
  hydrogen_bar: number;
  nitrogen_bar: number;
  dioxide_bar: number;
  hot_c: number;
  error_mbar: number;
  seed: number;
}

/** The engine's `Flask`. */
export interface Flask {
  gas: Gas;
  fill_bar: number;
  line_zero_c: number;
  readings: [number, number][];
  slope: number;
  read_zero_c: number;
  spread_c: number;
}

/** The engine's `Moment`. */
export interface Moment {
  outcome: "measured" | "extended" | "condensed" | "nothing";
  pressure_bar: number;
  kelvin: number;
  speed_m_s: number;
}

const FILL_KEYS = { hydrogen: "hydrogen_bar", nitrogen: "nitrogen_bar", dioxide: "dioxide_bar" } as const;

/** A flask's filling in the setup. */
export const fillOf = (setup: Setup, gas: Gas): number => setup[FILL_KEYS[gas]];

/** The setup with another filling in the chosen flask. */
export function refilled(setup: Setup, bar: number): Setup {
  const next = { ...setup };
  next[FILL_KEYS[setup.gas]] = bar;
  return next;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!GASES.includes(setup.gas)) throw new Error(`the gas is one of ${GASES.join(", ")}`);
  const bounds: [number, Range, string][] = [
    ...GASES.map((gas): [number, Range, string] => [fillOf(setup, gas), FILL_BAR, "a filling, bar,"]),
    [setup.hot_c, HOT_C, "the warmest bath, °C,"],
    [setup.error_mbar, ERROR_MBAR, "the reading's error, mbar,"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
  }
  if (!Number.isInteger(setup.seed) || setup.seed < SEEDS[0] || setup.seed > SEEDS[1])
    throw new Error(`the seed is a whole number from ${SEEDS[0]} to ${SEEDS[1]}`);
}

/** The gas's pressure coefficient, 1/°C, for its filling. */
export function coefficient(gas: Gas, fillBar: number): number {
  const ideal = -1 / ZERO_C;
  return ideal + ((MEASURED[gas] - ideal) * fillBar) / (MEASURED_MM * MMHG_BAR);
}

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** The least-squares line through `[t, p]`: its slope and the temperature at which it has no pressure. */
function fitted(points: readonly (readonly [number, number])[]): [number, number] {
  const midT = sum(points.map(([t]) => t)) / points.length;
  const midP = sum(points.map(([, p]) => p)) / points.length;
  const slope = sum(points.map(([t, p]) => (t - midT) * (p - midP))) / sum(points.map(([t]) => (t - midT) ** 2));
  return [slope, midT - midP / slope];
}

const speedMS = (gas: Gas, kelvin: number) => Math.sqrt((3 * GAS_J_MOL_K * kelvin) / MOLAR_KG[gas]);

/** A normally distributed number for every reading, by Mulberry32 and Box and Muller. */
function luckOf(seed: number): number[] {
  let state = seed >>> 0;
  const draw = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: BATHS * GASES.length }, () => {
    const a = draw();
    const b = draw();
    return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b);
  });
}

/** The three flasks: each gas's own line, its readings and where the line through them ends. */
export function flasks(setup: Setup): Flask[] {
  checkSetup(setup);
  const luck = luckOf(setup.seed);
  const baths = Array.from({ length: BATHS }, (_, k) => (setup.hot_c * k) / (BATHS - 1));
  const mid = setup.hot_c / 2;
  const wide = sum(baths.map((t) => (t - mid) ** 2));
  const error = setup.error_mbar / 1000;
  return GASES.map((gas, which) => {
    const fill = fillOf(setup, gas);
    const beta = coefficient(gas, fill);
    const readings = baths.map((t, k): [number, number] => [
      t,
      fill * (1 + beta * t) + error * luck[which * BATHS + k],
    ]);
    const [slope, readZero] = fitted(readings);
    const lineZero = -1 / beta;
    return {
      gas,
      fill_bar: fill,
      line_zero_c: lineZero,
      readings,
      slope,
      read_zero_c: readZero,
      spread_c: (error / (fill * beta)) * Math.sqrt(1 / BATHS + (lineZero - mid) ** 2 / wide),
    };
  });
}

function outcomeOf(setup: Setup, left: number, lookC: number): Moment["outcome"] {
  if (left <= 0) return "nothing";
  if (lookC < BOILS_C[setup.gas]) return "condensed";
  return 0 <= lookC && lookC <= setup.hot_c ? "measured" : "extended";
}

/** The chosen flask at a temperature: the pressure on the gas's own line, and how fast its molecules fly. */
export function moment(setup: Setup, lookC: number): Moment {
  checkSetup(setup);
  if (!(Number.isFinite(lookC) && LOOK_C[0] <= lookC && lookC <= LOOK_C[1]))
    throw new Error(`the temperature, °C, is ${LOOK_C[0]} to ${LOOK_C[1]}`);
  const fill = fillOf(setup, setup.gas);
  const left = 1 + coefficient(setup.gas, fill) * lookC;
  const kelvin = lookC - ZERO_C;
  return {
    outcome: outcomeOf(setup, left, lookC),
    pressure_bar: Math.max(0, fill * left),
    kelvin,
    speed_m_s: speedMS(setup.gas, kelvin),
  };
}
