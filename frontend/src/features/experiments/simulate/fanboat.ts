/**
 * A sail in one's own wind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fan_and_sail.py` — a cart with a fan
 * and a sail before it, the two pushes, what is left of them and how the cart
 * runs — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows a slider at once and the cart moves at 60
 * frames a second. Closed forms, no time loop. A change to the model is made
 * in Python first.
 */

const AIR_KG_M3 = 1.2041;
const JET_M = 0.2;
const MASS_KG = 0.58 + 0.225;
const HALVINGS = 60;
export const KEPT = 0.39 / 0.5;
export const CAUGHT: readonly [number, number] = [0, 1];
export const TURNS_DEG: readonly [number, number] = [90, 170];
export const KEPTS: readonly [number, number] = [0, 1];
export const JETS_M_S: readonly [number, number] = [1, 6];
export const FRICTIONS_N: readonly [number, number] = [0, 0.1];

/** The engine's `Cart`: the share of the air caught, its turn, the share of speed kept, the jet and the friction. */
export interface Cart {
  caught: number;
  turn_deg: number;
  kept: number;
  jet_m_s: number;
  friction_n: number;
}

/** The engine's `CartFigures`. */
export interface CartFigures {
  air_kg_s: number;
  fan_n: number;
  sail_n: number;
  net_n: number;
  share: number;
  kind: string;
  enough: number;
  end_m_s: number;
  settle_s: number;
  metre_s: number | null;
}

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) {
    throw new RangeError(`${name} is ${low} to ${high}`);
  }
}

const cosine = (degrees: number) => Math.cos((degrees * Math.PI) / 180);

/** The engine's `push_share`: what is left of the two pushes, forward, over the fan's. */
export function pushShare(caught: number, turn_deg: number, kept: number): number {
  return caught * (1 - kept * cosine(turn_deg)) - 1;
}

/** The engine's `way_m`: how far forward the cart has come. */
export function wayM(end_m_s: number, settle_s: number, seconds: number): number {
  return end_m_s * (seconds + settle_s * Math.expm1(-seconds / settle_s));
}

/** The time for the first metre, by halving. */
function metreS(end_m_s: number, settle_s: number): number {
  let low = 0;
  let high = 1 / end_m_s + settle_s;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (wayM(end_m_s, settle_s, middle) < 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The engine's `figures`: everything the page shows of one cart. */
export function figures(cart: Cart): CartFigures {
  within("the share of the air caught", cart.caught, CAUGHT);
  within("the turn in degrees", cart.turn_deg, TURNS_DEG);
  within("the share of the speed kept", cart.kept, KEPTS);
  within("the jet in m/s", cart.jet_m_s, JETS_M_S);
  within("the friction in newtons", cart.friction_n, FRICTIONS_N);
  const air = ((AIR_KG_M3 * Math.PI) / 4) * JET_M * JET_M * cart.jet_m_s;
  const fan = air * cart.jet_m_s;
  const share = pushShare(cart.caught, cart.turn_deg, cart.kept);
  const net = share * fan;
  // The cosine of 90° is not quite naught in floating point: a billionth of the fan's push is none.
  const left = Math.abs(net) - cart.friction_n;
  const still = left <= 1e-9 * fan;
  const end = still ? 0 : (Math.sign(net) * left) / air;
  const settle = MASS_KG / air;
  return {
    air_kg_s: air,
    fan_n: fan,
    sail_n: net + fan,
    net_n: net,
    share,
    kind: still ? "still" : net > 0 ? "forward" : "back",
    enough: 1 / (1 - cart.kept * cosine(cart.turn_deg)),
    end_m_s: end,
    settle_s: settle,
    metre_s: still ? null : metreS(Math.abs(end), settle),
  };
}
