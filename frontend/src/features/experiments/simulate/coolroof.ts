/**
 * A roof cooler than the air in full sun, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/white_paint_cooling.py`, held to it by `simulate.test.ts`.
 *
 * Why here: every slider and every moment of the drawn day asks for the balance anew. The dew point is the mountain's
 * (`mountain.ts`), the window's share the heat camera's (`thermal.ts`), as in the engine. Not ported: the page's start, which the
 * page takes from the defaults. A change to the model is made in Python first.
 */

import { dewPointC, saturationPa } from "./mountain";
import { bandShare, exitanceWM2, kelvin } from "./thermal";

const SKY_AT_0 = 0.727;
const SKY_PER_C = 0.006;
const OPEN: readonly [number, number] = [8.3, 2.5];
const UNDER_FILM: readonly [number, number] = [2.5, 2.0];
/** The air's window for heat radiation, m. */
export const WINDOW = { low_m: 8e-6, high_m: 13e-6 };
const SUNRISE_H = 6.0;
const SUNSET_H = 18.0;
const BELOW_K = 100.0;
const ABOVE_K = 600.0;
const HALVINGS = 60;
const REFLECTS: readonly [number, number] = [0.0, 1.0];
const EMITS: readonly [number, number] = [0.05, 1.0];
const NOON_W_M2: readonly [number, number] = [0.0, 1_200.0];
const AIR_C: readonly [number, number] = [20.0, 45.0];
const HUMIDITY_PCT: readonly [number, number] = [20.0, 100.0];
const WIND_M_S: readonly [number, number] = [0.0, 8.0];

/** The engine's `Roof`: the shares of the sunlight it reflects and of a black body's heat it radiates; the noon sun, W/m²; the
 *  air, °C; its relative humidity, %; the wind, m/s; under a film that keeps the wind off or not. */
export interface Roof {
  reflects: number;
  emits: number;
  noon_w_m2: number;
  air_c: number;
  humidity_pct: number;
  wind_m_s: number;
  film: boolean;
}

/** The engine's `CoolroofFigures`. */
export interface CoolroofFigures {
  sun_w_m2: number;
  absorbed_w_m2: number;
  sky_w_m2: number;
  emitted_w_m2: number;
  air_w_m2: number;
  surface_c: number;
  spare_w_m2: number;
  least_reflects: number | null;
  dew_c: number;
  sky_share: number;
  window_share: number;
  window_sky: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** What the engine's `Roof` refuses, and an hour outside the day. */
function check(roof: Roof, hour: number): void {
  if (!within(roof.reflects, REFLECTS)) throw new Error("a roof reflects 0 to 1 of the sunlight");
  if (!within(roof.emits, EMITS)) throw new Error("a roof's emissivity is 0.05 to 1");
  if (!within(roof.noon_w_m2, NOON_W_M2)) throw new Error("the noon sun gives 0 to 1200 W/m²");
  if (!within(roof.air_c, AIR_C)) throw new Error("the air is 20 to 45 °C");
  if (!within(roof.humidity_pct, HUMIDITY_PCT)) throw new Error("the humidity is 20 to 100 %");
  if (!within(roof.wind_m_s, WIND_M_S)) throw new Error("the wind is 0 to 8 m/s");
  if (!within(hour, [0, 24])) throw new Error("a day has the hours 0 to 24");
}

const dewC = (roof: Roof) => Math.min(roof.air_c, dewPointC((roof.humidity_pct / 100) * saturationPa(roof.air_c)));
const skyShare = (roof: Roof) => SKY_AT_0 + SKY_PER_C * dewC(roof);

function sunWM2(roof: Roof, hour: number): number {
  if (!(hour > SUNRISE_H && hour < SUNSET_H)) return 0;
  return roof.noon_w_m2 * Math.sin((Math.PI * (hour - SUNRISE_H)) / (SUNSET_H - SUNRISE_H));
}

function airWM2K(roof: Roof): number {
  const [still, byWind] = roof.film ? UNDER_FILM : OPEN;
  return still + byWind * roof.wind_m_s;
}

/** The roof's temperature at `hour`, °C: where what comes in goes out again, found by halving. */
export function surfaceC(roof: Roof, hour: number): number {
  check(roof, hour);
  const gains = (1 - roof.reflects) * sunWM2(roof, hour) + skyShare(roof) * exitanceWM2(kelvin(roof.air_c), roof.emits);
  const h = airWM2K(roof);
  let [low, high] = [roof.air_c - BELOW_K, roof.air_c + ABOVE_K];
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (gains + h * (roof.air_c - middle) > exitanceWM2(kelvin(middle), roof.emits)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers at `hour`. */
export function figures(roof: Roof, hour: number): CoolroofFigures {
  const surface = surfaceC(roof, hour);
  const sun = sunWM2(roof, hour);
  const absorbed = (1 - roof.reflects) * sun;
  const [sky, black] = [skyShare(roof), exitanceWM2(kelvin(roof.air_c), roof.emits)];
  const window = bandShare(kelvin(roof.air_c), WINDOW);
  const spare = (1 - sky) * black;
  return {
    sun_w_m2: sun,
    absorbed_w_m2: absorbed,
    sky_w_m2: sky * black,
    emitted_w_m2: exitanceWM2(kelvin(surface), roof.emits),
    air_w_m2: airWM2K(roof) * (roof.air_c - surface),
    surface_c: surface,
    spare_w_m2: spare - absorbed,
    least_reflects: sun > spare ? 1 - spare / sun : null,
    dew_c: dewC(roof),
    sky_share: sky,
    window_share: window,
    window_sky: 1 - (1 - sky) / window,
  };
}
