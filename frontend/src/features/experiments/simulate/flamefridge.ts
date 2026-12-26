/**
 * The browser port of the engine of the fridge without a motor (`backend/staunlabor/domain/experiments/absorption_fridge.py`): the
 * flame's heat, the heat drawn from the cold and the heat the room gets, Carnot's limit between the three temperatures, the
 * pressures of ammonia and hydrogen. Held to the engine by `cases/flamefridge.json` (`simulate.test.ts`); the model, its
 * sources and its limits stand in the engine's docstring. A change to the model is made in Python first.
 */

import type { FlamefridgeRequest } from "@/shared/types/experiments";

export type Fridge = FlamefridgeRequest;

const ZERO_K = 273.15;
/** The sliders' ends, °C: the boiler, the room, the evaporator; the boiler's heat, W; the share of the limit. */
export const HOT_C = [60, 220] as const;
export const ROOM_C = [15, 40] as const;
export const COLD_C = [-30, 8] as const;
export const HEAT_W = [50, 400] as const;
export const SHARES = [0.02, 1] as const;

/** How much warmer than the room the ammonia condenses. */
const STEP_K = 10;
/** Ammonia, saturated, every 5 °C from −30 °C on: bar, the heat content of the liquid and of the vapour in kJ/kg. */
const TABLE_FROM_C = -30;
const TABLE_STEP_C = 5;
const AMMONIA = [
  [1.1938, 209.25, 1569.0],
  [1.5142, 231.71, 1576.2],
  [1.9003, 254.28, 1583.1],
  [2.3611, 276.95, 1589.7],
  [2.9064, 299.74, 1595.9],
  [3.5466, 322.64, 1601.9],
  [4.2925, 345.67, 1607.4],
  [5.1556, 368.85, 1612.6],
  [6.1479, 392.17, 1617.4],
  [7.2819, 415.65, 1621.7],
  [8.5704, 439.32, 1625.6],
  [10.027, 463.17, 1629.0],
  [11.665, 487.25, 1631.8],
  [13.5, 511.56, 1634.1],
  [15.545, 536.12, 1635.8],
  [17.817, 560.97, 1636.8],
  [20.33, 586.14, 1637.1],
] as const;
/** One maker's minibars: electricity in kWh a day, noise in dB(A), room inside in litres. */
export const MINIBARS = { absorption: [0.67, 0, 33], compressor: [0.21, 36, 49] } as const;

/** The engine's `FridgeFigures`. */
export interface FridgeFigures {
  engine: number;
  lift: number;
  limit: number;
  ratio: number;
  drawn_w: number;
  out_w: number;
  entropy_w_k: number;
  condenses_c: number;
  total_bar: number;
  ammonia_bar: number;
  hydrogen_bar: number;
  takes_kj_kg: number;
  ammonia_g_h: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

function check(f: Fridge) {
  if (!within(f.hot_c, HOT_C)) throw new Error("the boiler is at 60 to 220 °C");
  if (!within(f.room_c, ROOM_C)) throw new Error("the room is at 15 to 40 °C");
  if (!within(f.cold_c, COLD_C)) throw new Error("the evaporator is at -30 to 8 °C");
  if (!within(f.heat_w, HEAT_W)) throw new Error("the boiler gets 50 to 400 W");
  if (!within(f.share, SHARES)) throw new Error("a machine reaches 0.02 to 1 of the limit");
}

/** Saturated ammonia between the table's points: pressure, heat content of the liquid and of the vapour. */
function ammoniaAt(celsius: number): [number, number, number] {
  const k = Math.min(AMMONIA.length - 2, Math.floor((celsius - TABLE_FROM_C) / TABLE_STEP_C));
  const below = TABLE_FROM_C + k * TABLE_STEP_C;
  const [low, high] = [AMMONIA[k], AMMONIA[k + 1]];
  const [cold, warm, here] = [below + ZERO_K, below + TABLE_STEP_C + ZERO_K, celsius + ZERO_K];
  const part = (celsius - below) / TABLE_STEP_C;
  const bar = low[0] * (high[0] / low[0]) ** ((1 / cold - 1 / here) / (1 / cold - 1 / warm));
  return [bar, low[1] + part * (high[1] - low[1]), low[2] + part * (high[2] - low[2])];
}

/** The page's numbers for a fridge. */
export function figures(f: Fridge): FridgeFigures {
  check(f);
  const [hot, room, cold] = [f.hot_c + ZERO_K, f.room_c + ZERO_K, f.cold_c + ZERO_K];
  const limit = ((1 - room / hot) * cold) / (room - cold);
  const ratio = f.share * limit;
  const drawn = ratio * f.heat_w;
  const out = f.heat_w + drawn;
  const [total, liquid] = ammoniaAt(f.room_c + STEP_K);
  const [ammonia, , vapour] = ammoniaAt(f.cold_c);
  const takes = vapour - liquid;
  return {
    engine: 1 - room / hot,
    lift: cold / (room - cold),
    limit,
    ratio,
    drawn_w: drawn,
    out_w: out,
    entropy_w_k: out / room - f.heat_w / hot - drawn / cold,
    condenses_c: f.room_c + STEP_K,
    total_bar: total,
    ammonia_bar: ammonia,
    hydrogen_bar: total - ammonia,
    takes_kj_kg: takes,
    ammonia_g_h: (3600 * drawn) / takes,
  };
}
