/**
 * Drinking water from the sea, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reverse_osmosis.py`, held to it by `simulate.test.ts`: how hard salt water pushes back
 * at a membrane, what share a pressure brings through, and what a cubic metre of fresh water costs.
 *
 * Why here: the piston moves at 60 frames a second and answers the sliders at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

const GAS_J_MOL_K = 8.314462618;
const KELVIN = 298.15;
const SALT_G_MOL = 58.44;
const PARTICLES = 1.9;
const PUMP = 0.8;
const EXCHANGER = 0.95;
const BAR_A_KWH = 36;
export const SALT_G_L = [5, 45] as const;
export const PRESSURE_BAR = [10, 80] as const;
const PACE_BAR_S = 300;
const DONE = 0.998;

/** The engine's `Push`: the water's salt, g/L, the pressure, bar, and whether the brine's pressure is used again. */
export interface Push {
  salt_g_l: number;
  pressure_bar: number;
  exchanger: boolean;
}

/** The engine's `PushFigures`; the energies, kWh a cubic metre, are `null` where no fresh water comes. */
export interface PushFigures {
  osmotic_bar: number;
  won: number;
  brine_g_l: number;
  least_kwh: number | null;
  single_kwh: number | null;
  plant_kwh: number | null;
  done_s: number;
}

/** The engine's `Stroke`: the share that is through, the salt in the rest, g/L, and how hard it pushes back, bar. */
export interface Stroke {
  won: number;
  salt_g_l: number;
  counter_bar: number;
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Push` checks as it is made. */
function checkPush(push: Push): void {
  within(push.salt_g_l, SALT_G_L, "the water has 5 to 45 grams of salt a litre");
  within(push.pressure_bar, PRESSURE_BAR, "the pressure is 10 to 80 bar");
}

/** `π₀/(1 − Y)`, bar: the osmotic pressure of what remains once the share `won` of the water is through. */
export function counterBar(saltGL: number, won: number): number {
  const first = (((PARTICLES * saltGL) / SALT_G_MOL) * GAS_J_MOL_K * KELVIN) / 100;
  return first / (1 - won);
}

/** `t = PACE/P·(w + p·ln(Y/(Y − w)))`, `p = π₀/P`: when `part` of what can come through, `w = part·Y`, has. */
function secondsTo(push: Push, part: number): number {
  const ratio = counterBar(push.salt_g_l, 0) / push.pressure_bar;
  return (PACE_BAR_S / push.pressure_bar) * (part * (1 - ratio) - ratio * Math.log1p(-part));
}

/** The page's numbers. */
export function figures(push: Push): PushFigures {
  checkPush(push);
  const osmotic = counterBar(push.salt_g_l, 0);
  if (push.pressure_bar <= osmotic) {
    return {
      osmotic_bar: osmotic,
      won: 0,
      brine_g_l: push.salt_g_l,
      least_kwh: null,
      single_kwh: null,
      plant_kwh: null,
      done_s: 0,
    };
  }
  const won = 1 - osmotic / push.pressure_bar;
  const handedOn = push.exchanger ? EXCHANGER : 0;
  return {
    osmotic_bar: osmotic,
    won,
    brine_g_l: push.salt_g_l / (1 - won),
    least_kwh: (-osmotic * Math.log1p(-won)) / won / BAR_A_KWH,
    single_kwh: push.pressure_bar / BAR_A_KWH,
    plant_kwh: (push.pressure_bar * (1 - handedOn * (1 - won))) / (PUMP * won) / BAR_A_KWH,
    done_s: secondsTo(push, DONE),
  };
}

/** The piston `seconds` after it began to push; from `done_s` on at its end. */
export function stroke(push: Push, seconds: number): Stroke {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the time is naught or more");
  const end = figures(push);
  if (seconds >= end.done_s) {
    return { won: end.won, salt_g_l: end.brine_g_l, counter_bar: counterBar(push.salt_g_l, end.won) };
  }
  let [low, high] = [0, DONE];
  // The time grows with the part: halving finds the part to the last digit.
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (secondsTo(push, middle) < seconds) low = middle;
    else high = middle;
  }
  const won = low * end.won;
  return { won, salt_g_l: push.salt_g_l / (1 - won), counter_bar: counterBar(push.salt_g_l, won) };
}
