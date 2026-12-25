/**
 * The bag that rusts to keep warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/iron_handwarmer.py` — iron powder in a bag whose cloth lets a little air through,
 * its heat and its temperature over two days — held to it by `simulate.test.ts`.
 *
 * Why here: the curve follows the sliders and the visitor's hand on the airtight bag. Two unknowns by Runge and Kutta's
 * fourth order, 5760 steps, a few milliseconds. A change to the model is made in Python first.
 */

const OXIDE_KJ_MOL = 824.2;
const IRON_G_MOL = 55.845;
const OXYGEN_G_MOL = 31.998;
const OXYGEN_SHARE = 0.2095;
const MOLE_L = 24.055;
/** What a gram of iron gives as it rusts, kJ, and the litres of air it takes. */
const KJ_PER_G = OXIDE_KJ_MOL / 2 / IRON_G_MOL;
const AIR_L_PER_G = ((0.75 / IRON_G_MOL) * MOLE_L) / OXYGEN_SHARE;

const IRON_SHARE = 0.6;
const WATER_SHARE = 0.2;
const IRON_J_G_K = 0.449;
const WATER_J_G_K = 4.18;
const REST_J_G_K = 0.9;
const FILLING_J_G_K =
  (IRON_SHARE * IRON_J_G_K + WATER_SHARE * WATER_J_G_K + (1 - IRON_SHARE - WATER_SHARE) * REST_J_G_K) / IRON_SHARE;

const IN_OXYGEN_K_S = 0.4896;
const IN_OXYGEN_C = 47;
const ACTIVATION_J_MOL = 28_000;
const GAS_J_MOL_K = 8.314462618;
const KELVIN = 273.15;

const AREA_M2 = 2 * 0.135 * 0.1;
const FILM_W_M2_K = 10;
const CLOTH_W_M_K = 0.04;

/** Warm, as the Japanese standard counts a hand warmer's hours, °C. */
export const WARM_C = 40;
/** The run, h, and its step, s. */
export const RUN_H = 48;
const STEP_S = 30;
const STEPS_PER_H = 3600 / STEP_S;

/** The settings' ends: the iron, g, the air, L/h, the clothes, mm, and the temperature behind them, °C. */
export const IRON_G = [10, 40] as const;
export const AIR_L_H = [1, 4] as const;
export const CLOTH_MM = [4, 10] as const;
export const AROUND_C = [0, 30] as const;

/** The engine's `Bag`. */
export interface Bag {
  iron_g: number;
  air_l_h: number;
  cloth_mm: number;
  around_c: number;
}

/** The engine's `Course`: every 30 s the temperature, °C, and the iron left, g. */
export interface Course {
  temps_c: number[];
  irons_g: number[];
}

/** The engine's `Figures`. */
export interface HandwarmerFigures {
  heat_kj: number;
  air_l: number;
  oxygen_g: number;
  loss_w_k: number;
  peak_c: number;
  peak_h: number;
  warm_h: number;
  average_c: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's bounds, and its words where one is broken. */
function checked(bag: Bag): void {
  if (!within(bag.iron_g, IRON_G)) throw new RangeError("the bag holds 10 to 40 g of iron");
  if (!within(bag.air_l_h, AIR_L_H)) throw new RangeError("1 to 4 litres of air an hour come through the cloth");
  if (!within(bag.cloth_mm, CLOTH_MM)) throw new RangeError("the clothes are 4 to 10 mm thick");
  if (!within(bag.around_c, AROUND_C)) throw new RangeError("it is 0 to 30 °C round the bag");
}

/** What goes out for each degree above the surroundings: through the clothes, then the air's film. */
const lossWK = (bag: Bag) => AREA_M2 / (1 / FILM_W_M2_K + bag.cloth_mm / 1000 / CLOTH_W_M_K);

/** The power if every oxygen that comes through the cloth were used at once. */
const airWatts = (bag: Bag) => ((bag.air_l_h / AIR_L_PER_G) * KJ_PER_G) / 3.6;

/** The power this much iron could give in open air, without the cloth. */
function ironWatts(tempC: number, ironG: number): number {
  const atRef = OXYGEN_SHARE * IN_OXYGEN_K_S * FILLING_J_G_K;
  const faster = Math.exp((ACTIVATION_J_MOL / GAS_J_MOL_K) * (1 / (IN_OXYGEN_C + KELVIN) - 1 / (tempC + KELVIN)));
  return atRef * faster * ironG;
}

/** The power with both brakes, one after the other. */
export function watts(bag: Bag, tempC: number, ironG: number): number {
  if (ironG <= 0) return 0;
  return 1 / (1 / airWatts(bag) + 1 / ironWatts(tempC, ironG));
}

/** The bag taken out at naught; `sealsH`: when it goes into an airtight bag, out again, in again and so on, h. */
export function course(bag: Bag, sealsH: readonly number[] = []): Course {
  checked(bag);
  if (sealsH.some((h, i) => !within(h, [0, RUN_H]) || (i > 0 && h < sealsH[i - 1])))
    throw new RangeError("the bag is sealed and opened one after the other, within 48 h");
  const turns = new Map<number, number>();
  for (const h of sealsH) {
    const k = Math.floor(h * STEPS_PER_H + 0.5);
    turns.set(k, (turns.get(k) ?? 0) + 1);
  }
  const holds = bag.iron_g * FILLING_J_G_K;
  const loss = lossWK(bag);
  let temp = bag.around_c;
  let iron = bag.iron_g;
  let closed = false;
  const temps = [temp];
  const irons = [iron];
  const slope = (atC: number, leftG: number): [number, number] => {
    const power = closed ? 0 : watts(bag, atC, leftG);
    return [(power - loss * (atC - bag.around_c)) / holds, -power / 1000 / KJ_PER_G];
  };
  for (let k = 0; k < RUN_H * STEPS_PER_H; k++) {
    if ((turns.get(k) ?? 0) % 2 === 1) closed = !closed;
    const [a1, b1] = slope(temp, iron);
    const [a2, b2] = slope(temp + (STEP_S / 2) * a1, iron + (STEP_S / 2) * b1);
    const [a3, b3] = slope(temp + (STEP_S / 2) * a2, iron + (STEP_S / 2) * b2);
    const [a4, b4] = slope(temp + STEP_S * a3, iron + STEP_S * b3);
    temp += (STEP_S / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    iron = Math.max(0, iron + (STEP_S / 6) * (b1 + 2 * b2 + 2 * b3 + b4));
    temps.push(temp);
    irons.push(iron);
  }
  return { temps_c: temps, irons_g: irons };
}

/** Temperature and iron left at a time, between the steps on a straight line. */
export function moment(run: Course, hours: number): [number, number] {
  if (!within(hours, [0, RUN_H])) throw new RangeError("the clock runs from 0 to 48 h");
  const at = hours * STEPS_PER_H;
  const k = Math.min(Math.floor(at), RUN_H * STEPS_PER_H - 1);
  const part = at - k;
  const between = (list: number[]) => list[k] + part * (list[k + 1] - list[k]);
  return [between(run.temps_c), between(run.irons_g)];
}

/** The heat and the air all the iron needs, and what the run got to: its peak, the hours at 40 °C and more. */
export function figures(bag: Bag, run: Course): HandwarmerFigures {
  checked(bag);
  const peak = run.temps_c.reduce((most, temp) => Math.max(most, temp), -Infinity);
  const warm = run.temps_c.filter((temp) => temp >= WARM_C);
  return {
    heat_kj: bag.iron_g * KJ_PER_G,
    air_l: bag.iron_g * AIR_L_PER_G,
    oxygen_g: (bag.iron_g * 0.75 * OXYGEN_G_MOL) / IRON_G_MOL,
    loss_w_k: lossWK(bag),
    peak_c: peak,
    peak_h: run.temps_c.indexOf(peak) / STEPS_PER_H,
    warm_h: warm.length / STEPS_PER_H,
    average_c: warm.length > 0 ? warm.reduce((sum, temp) => sum + temp, 0) / warm.length : null,
  };
}
