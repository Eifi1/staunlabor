/**
 * Ice cream, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ice_cream.py`: how much of the water is ice, what
 * fills a litre, and how the ice crystals grow fewer and larger over days that turn warm; held to it by `simulate.test.ts`.
 *
 * Why here: the litre, the crystals and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const SUCROSE_K: readonly number[] = [
  ...[0, 0.18, 0.35, 0.53, 0.72, 0.9, 1.1, 1.29, 1.47, 1.67, 1.86, 2.03, 2.21, 2.4, 2.6, 2.78, 2.99, 3.2, 3.42, 3.63],
  ...[3.85, 4.1, 4.33, 4.54, 4.77, 5, 5.26, 5.53, 5.77, 5.99, 6.23, 6.5, 6.8, 7.04, 7.32, 7.56, 7.8, 8.04, 8.33, 8.62],
  ...[8.92, 9.19, 9.45, 9.71, 9.96, 10.22, 10.47, 10.72, 10.97, 11.19, 11.41, 11.63, 11.88, 12.14, 12.4, 12.67, 12.88],
  ...[13.08, 13.28, 13.48, 13.68],
];
const TABLE_STEP = 3;
const SALTY = 12;
const OTHER_SUGARS = 10 * 0.545 + 2 * 0.765 + 4 * 0.8;
const FAT = 12;
const SUGAR_AND_WATER = 72;
const SALTS_K = 2.37;
const ICE_G_CM3 = 0.917;

const RATE = [7.874452, -2.84417, -0.38216, -0.78445, 0.020165] as const;
const CROWDING = 2.04;
const DAY_H = 24;
const HOLD_H = 9.5;
const RAMP_H = 2.5;
const RAMP_STEPS = 20;
const HALVINGS = 50;
/** The engine's `Setup.sugar`: the page's mix, which the rate is fitted with. */
const PAGE_SUGAR = 12;

export const MEASURED: readonly (readonly [number, number])[] = [
  [0, 45],
  [7, 85],
  [14, 95],
];
export const MEASURED_WARM_C = -5;

export const FELT_UM = 50;
export const COLD_C = -15;
export const WARM_C: readonly [number, number] = [-15, -5];
export const SUGAR: readonly [number, number] = [8, 20];
export const OVERRUN: readonly [number, number] = [10, 120];
export const START_UM: readonly [number, number] = [20, 70];
export const DAYS: readonly [number, number] = [0, 28];

/** The engine's `Setup`. */
export interface Setup {
  sugar: number;
  overrun: number;
  start_um: number;
  warm_c: number;
  days: number;
}

/** The engine's `IceCreamFigures`. */
export interface IceCreamFigures {
  temperature_c: number;
  frozen: number;
  air: number;
  ice: number;
  rest: number;
  litre_g: number;
  size_um: number;
  cold_um: number;
  millions: number;
  freezing_c: number;
  felt_days: number | null;
  warm_hour: number;
  course: number[];
  steady: number[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the sugar, g in 100 g,", s.sugar, SUGAR],
    ["the air beaten in, %,", s.overrun, OVERRUN],
    ["the crystals at the start, µm,", s.start_um, START_UM],
    ["the warmest hours, °C,", s.warm_c, WARM_C],
    ["the time, days,", s.days, DAYS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

function lowering(sugar: number, water: number): number {
  const place = (100 * (sugar + OTHER_SUGARS)) / water / TABLE_STEP;
  const row = Math.min(Math.trunc(place), SUCROSE_K.length - 2);
  return SUCROSE_K[row] + (SUCROSE_K[row + 1] - SUCROSE_K[row]) * (place - row) + (SALTS_K * SALTY) / water;
}

function frozen(sugar: number, celsius: number): number {
  const water = SUGAR_AND_WATER - sugar;
  let low = 0;
  let high = 1;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (lowering(sugar, water * (1 - middle)) < -celsius) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function mixDensity(sugar: number): number {
  const water = SUGAR_AND_WATER - sugar;
  return 1 / ((FAT / 100) * 1.075 + ((100 - water - FAT) / 100) * 0.63 + water / 100);
}

function volumes(sugar: number, celsius: number): [number, number] {
  const iceG = ((SUGAR_AND_WATER - sugar) / 100) * frozen(sugar, celsius);
  return [iceG / ICE_G_CM3, 1 / mixDensity(sugar) - iceG];
}

function barePace(sugar: number, celsius: number): number {
  const [b0, b1, b2, b3, b4] = RATE;
  const course = Math.exp((b0 + b1 * celsius + b2 * celsius ** 2) / (1 + b3 * celsius + b4 * celsius ** 2));
  const [ice, rest] = volumes(sugar, celsius);
  const share = ice / (ice + rest);
  return ((60 * 8 * 8) / 9) * course * ((1 + (CROWDING * share ** (3 / 7)) / (1 - share)) / frozen(sugar, celsius));
}

function ramp(sugar: number, startC: number, endC: number, hours: number): number {
  const step = (endC - startC) / RAMP_STEPS;
  let sum = 0;
  for (let i = 0; i < RAMP_STEPS; i += 1) sum += barePace(sugar, startC + (i + 0.5) * step);
  return (hours / RAMP_STEPS) * sum;
}

/** The temperature at an hour of the day, and what the day has added by then, not yet slowed down. */
function inTheDay(sugar: number, warmC: number, hourOfDay: number): [number, number] {
  const cold = barePace(sugar, COLD_C);
  let hour = hourOfDay;
  if (hour <= HOLD_H) return [COLD_C, cold * hour];
  let added = cold * HOLD_H;
  hour -= HOLD_H;
  if (hour < RAMP_H) {
    const now = COLD_C + ((warmC - COLD_C) * hour) / RAMP_H;
    return [now, added + ramp(sugar, COLD_C, now, hour)];
  }
  added += ramp(sugar, COLD_C, warmC, RAMP_H);
  hour -= RAMP_H;
  if (hour <= HOLD_H) return [warmC, added + barePace(sugar, warmC) * hour];
  added += barePace(sugar, warmC) * HOLD_H;
  hour -= HOLD_H;
  const now = warmC + ((COLD_C - warmC) * hour) / RAMP_H;
  return [now, added + ramp(sugar, warmC, now, hour)];
}

/** The engine's `SLOWER`: how many times slower the measured crystals grew than the bare formula has it. */
function slower(): number {
  const [[, before], [days, after]] = MEASURED;
  const aDay = inTheDay(PAGE_SUGAR, MEASURED_WARM_C, DAY_H)[1];
  return (days * frozen(PAGE_SUGAR, COLD_C) * aDay) / (after ** 3 - before ** 3);
}

const SLOWER = slower();

export function figures(s: Setup): IceCreamFigures {
  checkSetup(s);
  const whole = Math.floor(s.days);
  const [celsius, today] = inTheDay(s.sugar, s.warm_c, DAY_H * (s.days - whole));
  const aDay = inTheDay(s.sugar, s.warm_c, DAY_H)[1] / SLOWER;
  const calmDay = (barePace(s.sugar, COLD_C) * DAY_H) / SLOWER;
  const cold = frozen(s.sugar, COLD_C);
  const now = frozen(s.sugar, celsius);
  const first = s.start_um ** 3 / cold;
  const over = first + whole * aDay + today / SLOWER;
  const litre = mixDensity(s.sugar) / (1 + s.overrun / 100);
  const [ice, rest] = volumes(s.sugar, celsius).map((part) => part * litre);
  const everyDay = Array.from({ length: DAYS[1] + 1 }, (_, day) => day);
  return {
    temperature_c: celsius,
    frozen: now,
    air: 1 - ice - rest,
    ice,
    rest,
    litre_g: 1000 * litre,
    size_um: Math.cbrt(over * now),
    cold_um: Math.cbrt(over * cold),
    millions: (((SUGAR_AND_WATER - s.sugar) / 100 / ICE_G_CM3) * 1e6) / ((Math.PI / 6) * over),
    freezing_c: -lowering(s.sugar, SUGAR_AND_WATER - s.sugar),
    felt_days: s.start_um < FELT_UM ? (FELT_UM ** 3 / cold - first) / aDay : null,
    warm_hour: barePace(s.sugar, s.warm_c) / barePace(s.sugar, COLD_C),
    course: everyDay.map((day) => Math.cbrt((first + day * aDay) * cold)),
    steady: everyDay.map((day) => Math.cbrt((first + day * calmDay) * cold)),
  };
}
