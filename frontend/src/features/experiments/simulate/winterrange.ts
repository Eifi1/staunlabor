/**
 * The electric car in winter, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ev_winter_range.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the frost and the length of a trip, and the two ways follow at once. Closed forms, no time loop: the
 * cars' drive on the page only walks along the finished ways. Not ported: the page's start, which the page takes from the defaults.
 * A change to the model is made in Python first.
 */

import { DRIVE, GRAVITY, N_PER_KWH, ROLLING } from "./cruising";

const MASS_KG = 1800.0;
const DRAG_M2 = 0.65;
const AUX_KW = 0.5;
const BATTERY_KWH = 60.0;
const PRESSURE_PA = 101_325.0;
const GAS_J_KG_K = 287.05;
const ZERO_K = 273.15;
const TYRE_PER_K = 0.008;
const TYRE_C = 25.0;
const LOSS_W_K = 1750.0 / 30.0;
const HEATER_W = 4500.0;
const STORE_J_K = 170_000.0;
const PUMP: readonly (readonly [number, number])[] = [
  [-10.0, 1.365],
  [-7.0, 1.595],
  [0.0, 2.43],
];
export const SUMMER_C = 20.0;

type Ends = readonly [number, number];
const OUTSIDE_C: Ends = [-20.0, 25.0];
const TRIP_KM: Ends = [1.0, 500.0];
const SPEED_KM_H: Ends = [20.0, 130.0];
const CABIN_C: Ends = [15.0, 25.0];

/** The engine's `Drive`: the air outside, one trip, the speed, the cabin; a heat pump or a plain heater; warm at the start or not. */
export interface Drive {
  outside_c: number;
  trip_km: number;
  speed_km_h: number;
  cabin_c: number;
  pump: boolean;
  preheated: boolean;
}

/** The engine's `Current`: what 100 km take, kWh. */
export interface Current {
  tyres_kwh: number;
  air_kwh: number;
  aux_kwh: number;
  holding_kwh: number;
  warming_kwh: number;
  total_kwh: number;
}

/** The engine's `WinterrangeFigures`. */
export interface WinterrangeFigures {
  now: Current;
  summer: Current;
  range_km: number;
  summer_km: number;
  loss: number;
  one_go: boolean;
  hold_kw: number;
  warm_min: number;
  end_c: number;
  trip_warming_kwh: number;
}

/** The engine's `Drive.__post_init__`: the same bounds, the same refusals. */
function check(d: Drive): void {
  const bounds: [string, number, Ends][] = [
    ["the air outside in °C", d.outside_c, OUTSIDE_C],
    ["the trip in kilometres", d.trip_km, TRIP_KM],
    ["the speed in km/h", d.speed_km_h, SPEED_KM_H],
    ["the cabin in °C", d.cabin_c, CABIN_C],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const density = (outsideC: number) => PRESSURE_PA / (GAS_J_KG_K * (outsideC + ZERO_K));

const tyreFactor = (outsideC: number) => 1 / (1 + TYRE_PER_K * (outsideC - TYRE_C));

function performance(d: Drive): number {
  if (!d.pump) return 1;
  if (d.outside_c <= PUMP[0][0]) return PUMP[0][1];
  for (let k = 1; k < PUMP.length; k += 1) {
    const [cold, low] = PUMP[k - 1];
    const [mild, high] = PUMP[k];
    if (d.outside_c <= mild) return low + ((high - low) * (d.outside_c - cold)) / (mild - cold);
  }
  return PUMP[PUMP.length - 1][1];
}

const holdW = (d: Drive) => LOSS_W_K * Math.max(0, d.cabin_c - d.outside_c);

const warmS = (d: Drive) => (d.preheated ? 0 : (STORE_J_K / LOSS_W_K) * Math.log(HEATER_W / (HEATER_W - holdW(d))));

const warmingKwh = (d: Drive, seconds: number) =>
  ((HEATER_W - holdW(d)) * Math.min(seconds, warmS(d))) / 3.6e6 / performance(d);

/** Tyres, air, light and electronics, a cabin held warm: kWh for 100 km, however long the trip. */
function byWay(d: Drive): [number, number, number, number] {
  const speed = d.speed_km_h / 3.6;
  const tyres = ROLLING * MASS_KG * GRAVITY * tyreFactor(d.outside_c);
  const air = 0.5 * density(d.outside_c) * DRAG_M2 * speed * speed;
  const hours = 100 / d.speed_km_h;
  const holdKw = holdW(d) / 1000 / performance(d);
  return [tyres / N_PER_KWH / DRIVE, air / N_PER_KWH / DRIVE, AUX_KW * hours, holdKw * hours];
}

const sum = (parts: readonly number[]) => parts.reduce((all, part) => all + part, 0);

const reachKm = (d: Drive) => ((BATTERY_KWH - warmingKwh(d, warmS(d))) / sum(byWay(d))) * 100;

/** What 100 km take on such trips; a trip the battery cannot finish counts as far as it goes. */
export function current(d: Drive): Current {
  check(d);
  const trip = Math.min(d.trip_km, reachKm(d));
  const parts = byWay(d);
  const warming = (warmingKwh(d, (trip / d.speed_km_h) * 3600) / trip) * 100;
  const [tyres_kwh, air_kwh, aux_kwh, holding_kwh] = parts;
  return { tyres_kwh, air_kwh, aux_kwh, holding_kwh, warming_kwh: warming, total_kwh: sum(parts) + warming };
}

/** The page's figures for one weather, trip and heating. */
export function figures(d: Drive): WinterrangeFigures {
  const now = current(d);
  const summer = current({ ...d, outside_c: SUMMER_C, cabin_c: SUMMER_C });
  const reach = reachKm(d);
  const seconds = (Math.min(d.trip_km, reach) / d.speed_km_h) * 3600;
  const until = warmS(d);
  const end =
    seconds < until
      ? d.outside_c + (HEATER_W / LOSS_W_K) * (1 - Math.exp((-LOSS_W_K * seconds) / STORE_J_K))
      : Math.max(d.cabin_c, d.outside_c);
  const range = (BATTERY_KWH / now.total_kwh) * 100;
  const summerKm = (BATTERY_KWH / summer.total_kwh) * 100;
  return {
    now,
    summer,
    range_km: range,
    summer_km: summerKm,
    loss: 1 - range / summerKm,
    one_go: d.trip_km >= reach,
    hold_kw: holdW(d) / 1000 / performance(d),
    warm_min: until / 60,
    end_c: end,
    trip_warming_kwh: warmingKwh(d, seconds),
  };
}
