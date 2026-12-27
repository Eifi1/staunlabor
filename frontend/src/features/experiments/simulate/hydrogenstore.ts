/**
 * The detour over hydrogen, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydrogen_storage.py` — the way of three kilowatt-hours through the hydrogen, the cost of a
 * delivered one from battery, lake and hydrogen, the hours from which hydrogen is the cheapest — held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders. A change to the model is made in Python first.
 */

const HHV_KWH_KG = 39.4;
export const PUT_IN_KWH = 3.0;
const BATTERY_ROUND_TRIP = 0.8259;
const LAKE_ROUND_TRIP = 0.8;
/** Two totals for a store: hours, dollars a kilowatt-hour. */
type Totals = readonly [readonly [number, number], readonly [number, number]];
const BATTERY_TOTALS: Totals = [
  [4.0, 385.0],
  [10.0, 356.0],
];
const LAKE_TOTALS: Totals = [
  [10.0, 263.0],
  [100.0, 83.0],
];
const HYDROGEN_TOTALS: Totals = [
  [10.0, 295.37],
  [24.0, 126.39],
];
const INTEREST = 0.0652;
const PAID_OFF_YEARS = 20;
const YEAR_H = 8766.0;
export const ELECTROLYSER = [0.5, 0.9] as const;
export const SQUEEZE_KWH_KG = [0.0, 14.0] as const;
export const CELL = [0.3, 0.7] as const;
export const ELECTRONICS = [0.9, 1.0] as const;
export const HOURS = [1.0, 1000.0] as const;
export const FILLS = [1.0, 365.0] as const;
export const PRICE_CT = [0.0, 20.0] as const;
const LOOKS = 300;

/** The engine's `Setup`: the way through hydrogen, and the task the stores are given. */
export interface Setup {
  electrolyser: number;
  squeeze_kwh_kg: number;
  cell: number;
  electronics: number;
  hours: number;
  fills: number;
  price_ct: number;
}

/** The engine's `Way`: kilowatt-hours of the three put in; the hydrogen's mass, kg. */
export interface Way {
  rectifier: number;
  splitting: number;
  squeezing: number;
  hydrogen: number;
  cell: number;
  inverter: number;
  back: number;
  hydrogen_kg: number;
}

/** The engine's `Store`. */
export interface Store {
  round_trip: number;
  build_usd: number;
  fills: number;
  delivered_ct: number;
}

/** The engine's `HydrogenstoreFigures`. */
export interface HydrogenstoreFigures {
  way: Way;
  battery: Store;
  lake: Store;
  hydrogen: Store;
  pays_from_h: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!within(setup.electrolyser, ELECTROLYSER)) throw new Error("the electrolyser keeps 0.5 to 0.9");
  if (!within(setup.squeeze_kwh_kg, SQUEEZE_KWH_KG)) throw new Error("squeezing takes naught to 14 kWh/kg");
  if (!within(setup.cell, CELL)) throw new Error("the fuel cell keeps 0.3 to 0.7");
  if (!within(setup.electronics, ELECTRONICS)) throw new Error("the electronics keep 0.9 to 1");
  if (!within(setup.hours, HOURS)) throw new Error("the store lasts 1 to 1000 h");
  if (!within(setup.fills, FILLS)) throw new Error("the store is filled 1 to 365 times a year");
  if (!within(setup.price_ct, PRICE_CT)) throw new Error("the electricity costs naught to 20 ct");
}

/** The three kilowatt-hours from the wind turbine to the socket. */
function wayOf(setup: Setup): Way {
  const direct = PUT_IN_KWH * setup.electronics;
  const kg = direct / (HHV_KWH_KG / setup.electrolyser + setup.squeeze_kwh_kg);
  const hydrogen = kg * HHV_KWH_KG;
  const made = hydrogen * setup.cell;
  const back = made * setup.electronics;
  return {
    rectifier: PUT_IN_KWH - direct,
    splitting: hydrogen / setup.electrolyser - hydrogen,
    squeezing: kg * setup.squeeze_kwh_kg,
    hydrogen,
    cell: hydrogen - made,
    inverter: made - back,
    back,
    hydrogen_kg: kg,
  };
}

function annuity(): number {
  return INTEREST / (1 - (1 + INTEREST) ** -PAID_OFF_YEARS);
}

/** A store's cost for one kilowatt over so many hours: the line through its two totals, dollars. */
function buildUsd([[firstH, first], [secondH, second]]: Totals, hours: number): number {
  const perKwh = (secondH * second - firstH * first) / (secondH - firstH);
  return firstH * first + perKwh * (hours - firstH);
}

function storeOf(setup: Setup, totals: Totals, kept: number): Store {
  const fills = Math.min(setup.fills, YEAR_H / (setup.hours * (1 + 1 / kept)));
  const build = buildUsd(totals, setup.hours);
  const delivered = (100 * annuity() * build) / (fills * setup.hours) + setup.price_ct / kept;
  return { round_trip: kept, build_usd: build, fills, delivered_ct: delivered };
}

/** Battery, lake and hydrogen at the same task. */
export function compare(setup: Setup): [Store, Store, Store] {
  checkSetup(setup);
  return [
    storeOf(setup, BATTERY_TOTALS, BATTERY_ROUND_TRIP),
    storeOf(setup, LAKE_TOTALS, LAKE_ROUND_TRIP),
    storeOf(setup, HYDROGEN_TOTALS, wayOf(setup).back / PUT_IN_KWH),
  ];
}

function dearerCt(setup: Setup, hours: number): number {
  const [battery, lake, hydrogen] = compare({ ...setup, hours });
  return hydrogen.delivered_ct - Math.min(battery.delivered_ct, lake.delivered_ct);
}

/** The hours from which on hydrogen stays the cheapest of the three, looked for from the top down. */
function paysFromH(setup: Setup): number | null {
  let [low, high]: [number, number] = [HOURS[0], HOURS[1]];
  if (dearerCt(setup, high) >= 0) return null;
  for (let k = LOOKS - 1; k >= 0; k -= 1) {
    const below = HOURS[0] * (HOURS[1] / HOURS[0]) ** (k / LOOKS);
    if (dearerCt(setup, below) >= 0) {
      low = below;
      break;
    }
    high = below;
  }
  for (let k = 0; k < 50; k += 1) {
    const middle = (low + high) / 2;
    if (dearerCt(setup, middle) >= 0) low = middle;
    else high = middle;
  }
  return high;
}

/** All the page shows of a setup. */
export function figures(setup: Setup): HydrogenstoreFigures {
  const [battery, lake, hydrogen] = compare(setup);
  return { way: wayOf(setup), battery, lake, hydrogen, pays_from_h: paysFromH(setup) };
}
