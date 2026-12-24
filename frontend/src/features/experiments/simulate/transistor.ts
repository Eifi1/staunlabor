/**
 * The transistor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/transistor_switch.py` (the square law
 * of the channel, how thin the channel is at each place, where its electrons
 * are, the lamp's working point, the pair's output, what is left below the
 * threshold), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the gate's voltage, and the channel, the lamp and
 * the curves follow at once. Closed forms, no time loop. A change to the model
 * is made in Python first.
 */

export const THRESHOLD_V = 2.1;
export const GM_S = 0.32;
export const GM_AT_A = 0.2;
export const K_A_V2 = GM_S ** 2 / (2 * GM_AT_A);
export const GATE_F = 20e-12;
export const MOST_GATE_V = 5.0;
export const SUPPLY_V = [1.0, 8.0] as const;
export const LOAD_OHM = [50.0, 500.0] as const;
export const PAIR_V = 5.0;
export const K_OVER_Q = 8.617333262e-5;
export const ROOM_K = 300.0;
export const TYPICAL_SWING_V = 0.07;
export const LOW_THRESHOLD_V = 0.2;

export type Kind = "one" | "pair";

/** The engine's `Setup`: one transistor with a lamp or a pair, the gate's voltage, the supply, the lamp. */
export interface Setup {
  kind: Kind;
  gate_v: number;
  supply_v: number;
  load_ohm: number;
}

/** The engine's `Figures`. */
export interface TransistorFigures {
  region: "off" | "linear" | "saturated";
  current_a: number;
  drain_v: number;
  tap_w: number;
  lamp_w: number;
  gain: number;
  left: number | null;
}

/** The engine's `Pair`. */
export interface PairFigures {
  region: "high" | "both" | "low";
  out_v: number;
  through_a: number;
  energy_j: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.kind !== "one" && s.kind !== "pair") throw new Error("one transistor or a pair");
  if (!within(s.gate_v, 0, MOST_GATE_V)) throw new Error(`the gate has 0 to ${MOST_GATE_V} V`);
  if (!within(s.supply_v, ...SUPPLY_V)) throw new Error(`the supply gives ${SUPPLY_V[0]} to ${SUPPLY_V[1]} V`);
  if (!within(s.load_ohm, ...LOAD_OHM)) throw new Error(`the lamp has ${LOAD_OHM[0]} to ${LOAD_OHM[1]} ohm`);
}

export function currentA(gateV: number, drainV: number): number {
  if (!(Number.isFinite(gateV) && Number.isFinite(drainV) && drainV >= 0)) {
    throw new Error("the drain is at the source's voltage or above");
  }
  const over = gateV - THRESHOLD_V;
  if (over <= 0) return 0;
  const reach = Math.min(drainV, over);
  return K_A_V2 * (over * reach - reach ** 2 / 2);
}

export function channelV(overV: number, drainV: number, place: number): number {
  if (!(place >= 0 && place <= 1)) throw new Error("a place in the channel is 0 to 1");
  if (overV <= 0) return 0;
  const end = overV - Math.min(drainV, overV);
  return Math.sqrt(overV ** 2 - place * (overV ** 2 - end ** 2));
}

export function carrierPlace(overV: number, drainV: number, share: number): number {
  if (!(share >= 0 && share <= 1 && overV > 0)) throw new Error("a share is 0 to 1, in an open channel");
  const end = overV - Math.min(drainV, overV);
  if (overV - end < 1e-6 * overV) return share;
  // Rounding may leave the last electron's cube a hair below naught, whose root is no number here.
  const square = Math.max(0, overV ** 3 - share * (overV ** 3 - end ** 3)) ** (2 / 3);
  return Math.min(1, Math.max(0, (overV ** 2 - square) / (overV ** 2 - end ** 2)));
}

export function swingV(kelvin: number): number {
  if (!(Number.isFinite(kelvin) && kelvin > 0)) throw new Error("a temperature is above naught");
  return Math.log(10) * K_OVER_Q * kelvin;
}

export function leftShare(belowV: number, swing: number): number {
  if (!(Number.isFinite(belowV) && belowV >= 0 && swing > 0)) {
    throw new Error("the gate is at the threshold or below");
  }
  return 10 ** (-belowV / swing);
}

/** The engine's `_drain_v`: where the load line meets the curve. */
function drainOf(setup: Setup, over: number): number {
  const pinched = setup.supply_v - (K_A_V2 / 2) * over ** 2 * setup.load_ohm;
  if (pinched >= over) return pinched;
  const kr = K_A_V2 * setup.load_ohm;
  const half = over + 1 / kr;
  const part = (2 * setup.supply_v) / kr;
  return part / (half + Math.sqrt(half ** 2 - part));
}

export function figures(setup: Setup): TransistorFigures {
  checkSetup(setup);
  const over = setup.gate_v - THRESHOLD_V;
  if (over <= 0) {
    const left = leftShare(-over, swingV(ROOM_K));
    return { region: "off", current_a: 0, drain_v: setup.supply_v, tap_w: 0, lamp_w: 0, gain: 0, left };
  }
  const drain = drainOf(setup, over);
  const current = currentA(setup.gate_v, drain);
  const pinched = drain >= over;
  const gateSlope = K_A_V2 * Math.min(drain, over);
  const drainSlope = pinched ? 0 : K_A_V2 * (over - drain);
  return {
    region: pinched ? "saturated" : "linear",
    current_a: current,
    drain_v: drain,
    tap_w: current * drain,
    lamp_w: current ** 2 * setup.load_ohm,
    gain: -gateSlope / (1 / setup.load_ohm + drainSlope),
    left: null,
  };
}

export function pair(inV: number): PairFigures {
  if (!within(inV, 0, PAIR_V)) throw new Error(`the input has 0 to ${PAIR_V} V`);
  const lower = inV - THRESHOLD_V;
  const upper = PAIR_V - inV - THRESHOLD_V;
  const energy_j = 2 * GATE_F * PAIR_V ** 2;
  if (lower <= 0) return { region: "high", out_v: PAIR_V, through_a: 0, energy_j };
  if (upper <= 0) return { region: "low", out_v: 0, through_a: 0, energy_j };
  const weak = Math.min(lower, upper);
  const strong = Math.max(lower, upper);
  const lost = strong - Math.sqrt(Math.max(0, strong ** 2 - weak ** 2));
  const half = PAIR_V / 2;
  const out_v = inV === half ? half : inV > half ? lost : PAIR_V - lost;
  return { region: "both", out_v, through_a: (K_A_V2 / 2) * weak ** 2, energy_j };
}
