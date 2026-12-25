/**
 * Leaving the fridge open, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/open_fridge.py` — what a fridge draws,
 * gives off and leaves in a closed kitchen, and the kitchen's temperature over
 * a day — held to it by `simulate.test.ts`.
 *
 * Why here: the drawings follow a slider at once, and the clock asks for a
 * temperature at every frame. Closed forms, no time loop. A change to the model
 * is made in Python first.
 */

const SETUPS = ["closed", "open", "outside"] as const;
export const SURROUND_C = 20;
const FRIDGE_C = 5;
export const SEEPS_W = 40;
const HEAT_J = 165_000;
export const DAY_H = 24;
export const POWERS_W: readonly [number, number] = [50, 200];
export const COPS: readonly [number, number] = [0.5, 5];
export const AREAS_M2: readonly [number, number] = [8, 30];
export const LOSSES_W_K: readonly [number, number] = [0, 60];

/** The engine's `Kitchen`: how the fridge stands, its power, its coefficient, the floor and the loss to the surroundings. */
export interface Kitchen {
  setup: (typeof SETUPS)[number];
  power_w: number;
  cop: number;
  area_m2: number;
  loss_w_k: number;
}

/** The engine's `KitchenFigures`. */
export interface KitchenFigures {
  electric_w: number;
  drawn_w: number;
  released_w: number;
  gain_w: number;
  capacity_mj_k: number;
  first_hour_k: number;
  day_c: number;
  day_kwh: number;
  lag_h: number | null;
  settles_c: number | null;
  rests_h: number | null;
}

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) {
    throw new RangeError(`${name} is ${low} to ${high}`);
  }
}

function check(k: Kitchen): void {
  if (!SETUPS.includes(k.setup)) throw new RangeError(`the set-up is one of ${SETUPS.join(", ")}`);
  within("the power in watts", k.power_w, POWERS_W);
  within("the coefficient of performance", k.cop, COPS);
  within("the floor in square metres", k.area_m2, AREAS_M2);
  within("the loss in watts per kelvin", k.loss_w_k, LOSSES_W_K);
}

/** The electricity the machine takes, averaged over its runs and rests, W. */
function electricity(k: Kitchen): number {
  return k.setup === "closed" ? Math.min(k.power_w, SEEPS_W / k.cop) : k.power_w;
}

/** The heat the kitchen gains, W. */
function gain(k: Kitchen): number {
  return k.setup === "outside" ? -k.cop * k.power_w : electricity(k);
}

/** How much warmer the kitchen is after `hours` with a machine that never rests, K. */
function unheld(k: Kitchen, hours: number): number {
  const capacity = HEAT_J * k.area_m2;
  const seconds = 3600 * hours;
  if (k.loss_w_k === 0) return (gain(k) * seconds) / capacity;
  return (-gain(k) / k.loss_w_k) * Math.expm1((-k.loss_w_k * seconds) / capacity);
}

/** The engine's `temperature`: the kitchen's, °C, `hours` after the fridge was set up so. */
export function temperature(k: Kitchen, hours: number): number {
  check(k);
  within("the time in hours", hours, [0, DAY_H]);
  return Math.max(FRIDGE_C, SURROUND_C + unheld(k, hours));
}

/** When the kitchen is as cold as the fridge, h, or none within the day. */
function rests(k: Kitchen): number | null {
  if (SURROUND_C + unheld(k, DAY_H) >= FRIDGE_C) return null;
  const fall = SURROUND_C - FRIDGE_C;
  const capacity = HEAT_J * k.area_m2;
  if (k.loss_w_k === 0) return (fall * capacity) / -gain(k) / 3600;
  return (-Math.log1p((fall * k.loss_w_k) / gain(k)) * capacity) / k.loss_w_k / 3600;
}

/** The engine's `figures`: everything the page shows of one kitchen. */
export function figures(k: Kitchen): KitchenFigures {
  check(k);
  const electric = electricity(k);
  const capacity = HEAT_J * k.area_m2;
  const stop = rests(k);
  // Once it is that cold, the machine only carries out what leaks in from the warmer surroundings.
  const holding = (k.loss_w_k * (SURROUND_C - FRIDGE_C)) / k.cop;
  const wattHours = stop === null ? electric * DAY_H : electric * stop + holding * (DAY_H - stop);
  const leaks = k.loss_w_k > 0;
  return {
    electric_w: electric,
    drawn_w: k.cop * electric,
    released_w: (k.cop + 1) * electric,
    gain_w: gain(k),
    capacity_mj_k: capacity / 1e6,
    first_hour_k: temperature(k, 1) - SURROUND_C,
    day_c: temperature(k, DAY_H),
    day_kwh: wattHours / 1000,
    lag_h: leaks ? capacity / k.loss_w_k / 3600 : null,
    settles_c: leaks ? Math.max(FRIDGE_C, SURROUND_C + gain(k) / k.loss_w_k) : null,
    rests_h: stop,
  };
}
