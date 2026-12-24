/**
 * Where does the wax go, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/candle_flame.py` — what a gram of wax
 * takes out of the air and turns into, what the balance shows in the open, with
 * the fumes caught and under a closed glass, and when the flame goes out there —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the candle burns down frame by frame. A change to the model is made
 * in Python first.
 */

export type Wax = "paraffin" | "stearin" | "beeswax";
export type Way = "open" | "caught" | "closed";

const CARBON = 12.011;
const HYDROGEN = 1.008;
const OXYGEN = 15.999;
const CO2 = CARBON + 2 * OXYGEN;
const WATER = 2 * HYDROGEN + OXYGEN;

export const WAXES: Readonly<Record<Wax, readonly [number, number, number]>> = {
  paraffin: [25, 52, 0],
  stearin: [18, 36, 2],
  beeswax: [46, 92, 2],
};
export const WAYS: readonly Way[] = ["open", "caught", "closed"];

export const AIR_OXYGEN = 0.20946;
const MOLE_L = (8.314462618 * 293.15) / 101.325;
const OXYGEN_KJ = 12.7;

export const RATE = [2.0, 8.0] as const;
export const CANDLE = [10.0, 100.0] as const;
export const GLASS = [0.1, 20.0] as const;
export const LIMIT = [10.0, 17.0] as const;
const LONGEST_S = 200000.0;

/** The engine's `Candle`: the wax, how it stands on the balance, its rate and weight, the glass, the time alight. */
export interface Candle {
  wax: Wax;
  way: Way;
  rate_g_h: number;
  candle_g: number;
  glass_l: number;
  limit_pct: number;
  time_s: number;
}

/** The engine's `PerGram`: a gram of wax and what it turns into. */
interface PerGram {
  carbon: number;
  hydrogen: number;
  own_oxygen: number;
  oxygen: number;
  co2: number;
  water: number;
  oxygen_mol: number;
  co2_for_oxygen: number;
}

/** The engine's `CandleFigures`. */
export interface CandleFigures {
  burnt_g: number;
  left_g: number;
  oxygen_g: number;
  co2_g: number;
  water_g: number;
  shown_g: number;
  co2_l: number;
  air_l: number;
  power_w: number;
  end_s: number;
  out: boolean;
  oxygen_pct: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Candle.__post_init__`: the same bounds, the same refusals. */
function checkCandle(candle: Candle): void {
  if (!(candle.wax in WAXES)) throw new Error("the wax is paraffin, stearin or beeswax");
  if (!WAYS.includes(candle.way)) throw new Error("the candle burns open, caught or closed");
  if (!within(candle.rate_g_h, RATE)) throw new Error("a candle burns 2 to 8 g of wax an hour");
  if (!within(candle.candle_g, CANDLE)) throw new Error("the candle weighs 10 to 100 g");
  if (!within(candle.glass_l, GLASS)) throw new Error("the glass holds 0.1 to 20 L");
  if (!within(candle.limit_pct, LIMIT)) throw new Error("the flame goes out between 10 and 17 % of oxygen");
  if (!within(candle.time_s, [0, LONGEST_S])) throw new Error("the time is 0 to 200000 s");
}

/** `CxHyOz + (x + y/4 − z/2) O₂ → x CO₂ + y/2 H₂O`, a gram of it. */
export function perGram(wax: Wax): PerGram {
  if (!(wax in WAXES)) throw new Error("the wax is paraffin, stearin or beeswax");
  const [x, y, z] = WAXES[wax];
  const mole = x * CARBON + y * HYDROGEN + z * OXYGEN;
  const taken = x + y / 4 - z / 2;
  return {
    carbon: (x * CARBON) / mole,
    hydrogen: (y * HYDROGEN) / mole,
    own_oxygen: (z * OXYGEN) / mole,
    oxygen: (2 * taken * OXYGEN) / mole,
    co2: (x * CO2) / mole,
    water: ((y / 2) * WATER) / mole,
    oxygen_mol: taken / mole,
    co2_for_oxygen: x / taken,
  };
}

/** When the closed glass has no air left to burn in. */
function airOutS(candle: Candle): number {
  const one = perGram(candle.wax);
  const air = candle.glass_l / MOLE_L;
  const left = candle.limit_pct / 100;
  const gone = (air * (AIR_OXYGEN - left)) / (1 - (1 - one.co2_for_oxygen) * left);
  return (gone / one.oxygen_mol / candle.rate_g_h) * 3600;
}

/** When the flame goes out: for want of wax, or of air under the glass. */
function endS(candle: Candle): number {
  const burntDown = (candle.candle_g / candle.rate_g_h) * 3600;
  return candle.way === "closed" ? Math.min(burntDown, airOutS(candle)) : burntDown;
}

/** The candle after its time, or as it was when the flame went out. */
export function figures(candle: Candle): CandleFigures {
  checkCandle(candle);
  const one = perGram(candle.wax);
  const end = endS(candle);
  const burnt = (candle.rate_g_h * Math.min(candle.time_s, end)) / 3600;
  const taken = burnt * one.oxygen_mol;
  const out = candle.time_s >= end;
  let share = AIR_OXYGEN;
  if (candle.way === "closed") {
    const air = candle.glass_l / MOLE_L;
    share = (air * AIR_OXYGEN - taken) / (air - (1 - one.co2_for_oxygen) * taken);
  }
  return {
    burnt_g: burnt,
    left_g: candle.candle_g - burnt,
    oxygen_g: burnt * one.oxygen,
    co2_g: burnt * one.co2,
    water_g: burnt * one.water,
    shown_g: { open: -burnt, caught: burnt * one.oxygen, closed: 0.0 }[candle.way],
    co2_l: ((burnt * one.co2) / CO2) * MOLE_L,
    air_l: (taken / AIR_OXYGEN) * MOLE_L,
    power_w: out ? 0.0 : (candle.rate_g_h / 3600) * one.oxygen * OXYGEN_KJ * 1000,
    end_s: end,
    out,
    oxygen_pct: 100 * share,
  };
}
