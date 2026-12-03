/**
 * Milk now or later?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/coffee.py` — Newton's law of cooling
 * for a mug whose `hA` stays while the milk adds to its heat capacity,
 * Richmann's rule for the pour, the milk waiting in the fridge, on the table or
 * already as warm as the room — held to it by `simulate.test.ts`.
 *
 * Why here: the page's clock runs the ten minutes frame by frame and the
 * reader moves the pour and the milk while it runs; every temperature is a
 * closed form, so a frame asks for the time it shows. There is no route; a
 * change to the physics is made in Python first. Not ported: the exhibit's
 * mugs, which come with the defaults the page fetches, and the engine's
 * refusals (the page's sliders keep within them).
 */

/** The coffee as water, and whole milk, J/(kg·K): the engine's. */
const COFFEE_HEAT_J_KG_K = 4184.0;
const MILK_HEAT_J_KG_K = 3770.0;

/** Where the milk waits until it is poured. */
export type Milk = "fridge" | "table" | "room";
export const MILKS: readonly Milk[] = ["fridge", "table", "room"];

/** The engine's `Cups`. */
export interface Cups {
  coffee_kg: number;
  milk_kg: number;
  coffee_c: number;
  fridge_c: number;
  room_c: number;
  wait_s: number;
  mug_w_k: number;
  milk_half_s: number;
  milk: Milk;
}

function coffeeJK(cups: Cups): number {
  return cups.coffee_kg * COFFEE_HEAT_J_KG_K;
}

function milkJK(cups: Cups): number {
  return cups.milk_kg * MILK_HEAT_J_KG_K;
}

/** Newton's `k = hA/C`, 1/s. */
function ratePerS(mugWK: number, heatJK: number): number {
  return mugWK / heatJK;
}

/** `T(t) = T_R + (T₀ − T_R)·e^{−kt}`, °C. */
function cooledC(startC: number, roomC: number, rate: number, tS: number): number {
  return roomC + (startC - roomC) * Math.exp(-rate * tS);
}

/** Richmann's rule, °C: the temperatures weighed by the heat capacities. */
function mixedC(firstJK: number, firstC: number, secondJK: number, secondC: number): number {
  return (firstJK * firstC + secondJK * secondC) / (firstJK + secondJK);
}

/** The milk waiting to be poured, at `tS` after the coffee, °C. */
export function milkC(cups: Cups, tS: number): number {
  if (cups.milk === "fridge") return cups.fridge_c;
  if (cups.milk === "room") return cups.room_c;
  return cooledC(cups.fridge_c, cups.room_c, Math.log(2) / cups.milk_half_s, tS);
}

/** The coffee before any milk, at `tS`, °C. */
export function blackC(cups: Cups, tS: number): number {
  return cooledC(cups.coffee_c, cups.room_c, ratePerS(cups.mug_w_k, coffeeJK(cups)), tS);
}

function pouredC(cups: Cups, pourS: number): number {
  return mixedC(coffeeJK(cups), blackC(cups, pourS), milkJK(cups), milkC(cups, pourS));
}

/** The mug whose milk goes in at `pourS`, at `tS`, °C: black before, the mixture from the pour on. */
export function mugC(cups: Cups, pourS: number, tS: number): number {
  if (tS < pourS) return blackC(cups, tS);
  const rate = ratePerS(cups.mug_w_k, coffeeJK(cups) + milkJK(cups));
  return cooledC(pouredC(cups, pourS), cups.room_c, rate, tS - pourS);
}

/** The heat the mug has given off to the room by `tS`, J. */
export function lostJ(cups: Cups, pourS: number, tS: number): number {
  const black = coffeeJK(cups);
  if (tS < pourS) return black * (cups.coffee_c - blackC(cups, tS));
  const before = black * (cups.coffee_c - blackC(cups, pourS));
  return before + (black + milkJK(cups)) * (pouredC(cups, pourS) - mugC(cups, pourS, tS));
}

function gainedJ(cups: Cups, pourS: number, tS: number): number {
  if (cups.milk === "room") return 0.0;
  return milkJK(cups) * (milkC(cups, Math.min(tS, pourS)) - cups.fridge_c);
}

/** How fast milk on the table must warm (its half-time, s) for milk at the end
 *  to come out as warm as milk now; `null` where none does. */
function turningHalfS(cups: Cups): number | null {
  const black = coffeeJK(cups);
  const milk = milkJK(cups);
  const a = ratePerS(cups.mug_w_k, black + milk) * cups.wait_s;
  const b = ratePerS(cups.mug_w_k, black) * cups.wait_s;
  const coffee = cups.coffee_c - cups.room_c;
  const cold = cups.room_c - cups.fridge_c;
  const left = Math.exp(-a) - (black * coffee * (Math.exp(-a) - Math.exp(-b))) / (milk * cold);
  if (left <= 0) return null;
  return (cups.wait_s * Math.log(2)) / -Math.log(left);
}

/** The engine's `CoffeeFigures`. */
interface CoffeeFigures {
  mixed_c: number;
  now_c: number;
  black_end_c: number;
  later_c: number;
  warmer_k: number;
  mass_k: number;
  milk_k: number;
  now_lost_j: number;
  later_lost_j: number;
  later_gained_j: number;
  black_rate_per_min: number;
  mixed_rate_per_min: number;
  black_half_s: number;
  turning_half_s: number | null;
}

export function figures(cups: Cups): CoffeeFigures {
  const end = cups.wait_s;
  const now = mugC(cups, 0.0, end);
  const later = mugC(cups, end, end);
  // The mass alone: milk as warm as the room, poured now and at the end.
  const room: Cups = { ...cups, milk: "room" };
  const mass = mugC(room, 0.0, end) - mugC(room, end, end);
  const black = ratePerS(cups.mug_w_k, coffeeJK(cups));
  return {
    mixed_c: mugC(cups, 0.0, 0.0),
    now_c: now,
    black_end_c: blackC(cups, end),
    later_c: later,
    warmer_k: now - later,
    mass_k: mass,
    milk_k: now - later - mass,
    now_lost_j: lostJ(cups, 0.0, end),
    later_lost_j: lostJ(cups, end, end),
    later_gained_j: gainedJ(cups, end, end),
    black_rate_per_min: 60 * black,
    mixed_rate_per_min: 60 * ratePerS(cups.mug_w_k, coffeeJK(cups) + milkJK(cups)),
    black_half_s: Math.log(2) / black,
    turning_half_s: turningHalfS(cups),
  };
}
