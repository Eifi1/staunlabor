/**
 * The heat pump, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/heat_pump.py` — Carnot's limit, the
 * share of it a machine reaches, propane's pressure where it boils and where it
 * condenses, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the outdoor air and the heating's water, and the
 * bands, the refrigerant and the chart follow at once. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

export const ZERO_K = 273.15;
export const PLACES = ["house", "fridge"] as const;
export const SHARE = 0.38;
export const SHARE_LEAST = 0.3;
export const APPROACH_K = 5.0;
export const COLD_LEAST = -25.0;
export const COLD_MOST = 20.0;
export const WARM_LEAST = 25.0;
export const WARM_MOST = 70.0;
export const HEAT_KWH = 10.0;
export const MEASURED = [
  [10.0, 35.0, 4.5],
  [7.0, 35.0, 4.25],
  [2.0, 35.0, 3.4],
  [-7.0, 35.0, 2.85],
  [-15.0, 35.0, 2.3],
  [7.0, 45.0, 3.4],
  [7.0, 55.0, 2.8],
  [-7.0, 55.0, 2.0],
] as const;
export const PROPANE_FROM_C = -30.0;
export const PROPANE_STEP_C = 5.0;
export const PROPANE_BAR = [
  1.6783, 2.0343, 2.4452, 2.9162, 3.4528, 4.0604, 4.7446, 5.5112, 6.366, 7.3151, 8.3646, 9.5207, 10.79, 12.179, 13.694,
  15.343, 17.133, 19.072, 21.167, 23.429, 25.868, 28.493,
] as const;

export type Place = (typeof PLACES)[number];

/** The engine's `Machine`: where it stands, the cold and the warm side in °C, its share of the limit. */
export interface Machine {
  place: Place;
  cold_c: number;
  warm_c: number;
  share: number;
}

/** The engine's `HeatpumpFigures`. */
export interface HeatpumpFigures {
  lift_k: number;
  limit: number;
  cop: number;
  drawn_kwh: number;
  back_kwh: number;
  gain_kwh: number;
  electricity_kwh: number;
  boils_c: number;
  condenses_c: number;
  low_bar: number;
  high_bar: number;
  squeeze: number;
}

const within = (value: number, least: number, most: number) =>
  Number.isFinite(value) && value >= least && value <= most;

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
export function checkMachine(m: Machine): void {
  if (!PLACES.includes(m.place)) throw new Error("the machine warms a house or is a fridge");
  if (!within(m.cold_c, COLD_LEAST, COLD_MOST)) {
    throw new Error(`the cold side is at ${COLD_LEAST} to ${COLD_MOST} °C`);
  }
  if (!within(m.warm_c, WARM_LEAST, WARM_MOST)) {
    throw new Error(`the warm side is at ${WARM_LEAST} to ${WARM_MOST} °C`);
  }
  if (!within(m.share, SHARE_LEAST, 1)) throw new Error(`a machine reaches ${SHARE_LEAST} to 1 of the limit`);
}

export function limit(coldC: number, warmC: number): number {
  if (!(Number.isFinite(coldC) && Number.isFinite(warmC) && coldC > -ZERO_K && coldC < warmC)) {
    throw new Error("the warm side is warmer than the cold one");
  }
  return (warmC + ZERO_K) / (warmC - coldC);
}

export function performance(m: Machine): number {
  return m.share * limit(m.cold_c, m.warm_c);
}

export function pressureBar(celsius: number): number {
  const last = PROPANE_BAR.length - 1;
  if (!within(celsius, PROPANE_FROM_C, PROPANE_FROM_C + last * PROPANE_STEP_C)) {
    throw new Error("propane's pressure is tabulated from -30 to 75 °C");
  }
  const k = Math.min(last - 1, Math.floor((celsius - PROPANE_FROM_C) / PROPANE_STEP_C));
  const below = PROPANE_FROM_C + k * PROPANE_STEP_C + ZERO_K;
  const above = below + PROPANE_STEP_C;
  const part = (1 / below - 1 / (celsius + ZERO_K)) / (1 / below - 1 / above);
  return PROPANE_BAR[k] * (PROPANE_BAR[k + 1] / PROPANE_BAR[k]) ** part;
}

export function figures(m: Machine): HeatpumpFigures {
  checkMachine(m);
  const cop = performance(m);
  const drawn = cop - 1;
  const back = m.place === "house" ? cop : drawn;
  const boils = m.cold_c - APPROACH_K;
  const condenses = m.warm_c + APPROACH_K;
  const low = pressureBar(boils);
  const high = pressureBar(condenses);
  return {
    lift_k: m.warm_c - m.cold_c,
    limit: limit(m.cold_c, m.warm_c),
    cop,
    drawn_kwh: drawn,
    back_kwh: back,
    gain_kwh: m.place === "house" ? cop : cop - drawn,
    electricity_kwh: HEAT_KWH / cop,
    boils_c: boils,
    condenses_c: condenses,
    low_bar: low,
    high_bar: high,
    squeeze: high / low,
  };
}
