/**
 * The bowed string in the browser: the port of `backend/staunlabor/domain/experiments/bowed_string.py`, held to it by
 * `simulate.test.ts`. The model, its sources and what it leaves out stand in the engine's docstring.
 *
 * A run is 80 000 steps, some ten milliseconds, so the page works it out anew for every setting and then plays it.
 */

/** The open D string of a cello: its tone, Hz, and its wave impedance, kg/s. */
export const TONE_HZ = 147;
export const IMPEDANCE_KG_S = 0.55;
/** The bridge's resistance over the string's wave impedance: assumed. */
export const BRIDGE_RATIO = 50;

/** The friction's curve: two terms that die away with the sliding speed, m/s, over a floor. */
export const FAST_MU = 0.4;
export const FAST_M_S = 0.01;
export const SLOW_MU = 0.45;
export const SLOW_M_S = 0.1;
export const FLOOR_MU = 0.35;
/** The greatest coefficient, at rest. */
export const STICK_MU = FAST_MU + SLOW_MU + FLOOR_MU;

/** The simulation's steps a round, how many rounds it runs and how many of them, the last, are judged and kept. */
export const STEPS = 400;
export const ROUNDS = 200;
export const KEPT = 40;
/** Rounds are alike below this share of the ideal jump; several slips count from this many a round on. */
export const ALIKE = 0.3;
export const SEVERAL = 1.5;

/** The bounds: the bow's speed, m/s, its place as a share of the string, its force, N. */
export const SLOWEST_M_S = 0.02;
export const FASTEST_M_S = 0.2;
export const NEAREST = 0.04;
export const FARTHEST = 0.18;
export const LIGHTEST_N = 0.01;
export const HEAVIEST_N = 10;

export type Regime = "one" | "several" | "rough" | "sliding";

/** The bow's speed, its distance from the bridge as a share of the string, and its force. */
export interface Bowing {
  speed_m_s: number;
  place: number;
  force_n: number;
}

/** Throws where the engine's `Bowing` raises. */
function checkBowing(b: Bowing): void {
  if (!(b.speed_m_s >= SLOWEST_M_S && b.speed_m_s <= FASTEST_M_S)) {
    throw new Error("the bow is drawn at 0.02 to 0.2 m/s");
  }
  if (!(b.place >= NEAREST && b.place <= FARTHEST)) {
    throw new Error("the bow is at 0.04 to 0.18 of the string from the bridge");
  }
  if (!(b.force_n >= LIGHTEST_N && b.force_n <= HEAVIEST_N)) {
    throw new Error("the bow is pressed with 0.01 to 10 N");
  }
}

/** The friction coefficient of rosin at a sliding speed. */
export function friction(slip_m_s: number): number {
  return FAST_MU * Math.exp(-slip_m_s / FAST_M_S) + SLOW_MU * Math.exp(-slip_m_s / SLOW_M_S) + FLOOR_MU;
}

/** `Δμ`: the greatest coefficient less the one while the string slips past the bow. */
const frictionDrop = (b: Bowing) => STICK_MU - friction(b.speed_m_s / b.place);

/** `F_max = 2·Z·v_b/(β·Δμ)`. */
export function mostForceN(b: Bowing): number {
  return (2 * IMPEDANCE_KG_S * b.speed_m_s) / (b.place * frictionDrop(b));
}

/** `F_min = Z²·v_b/(2·R·β²·Δμ)`. */
export function leastForceN(b: Bowing): number {
  return (IMPEDANCE_KG_S * b.speed_m_s) / (2 * BRIDGE_RATIO * b.place ** 2 * frictionDrop(b));
}

/** Where the ideal corner is, `turns` rounds after the string caught on the bow: its distance from the bridge as a
 *  share of the string, its height as a share of the lens's half width. */
export function corner(place: number, turns: number): [at: number, height: number] {
  const way = (place + 2 * (turns - Math.floor(turns))) % 2;
  const [at, side] = way <= 1 ? [way, -1] : [2 - way, 1];
  return [at, side * 4 * at * (1 - at)];
}

/** The faster sliding speed at which `F·μ(s) + 2·Z·s` is `need`, by Newton from above; null where there is none. */
function slipping(force: number, need: number): number | null {
  let s = need / (2 * IMPEDANCE_KG_S);
  for (let i = 0; i < 60; i++) {
    if (s <= 0) return null;
    const fast = FAST_MU * Math.exp(-s / FAST_M_S);
    const slow = SLOW_MU * Math.exp(-s / SLOW_M_S);
    const slope = 2 * IMPEDANCE_KG_S - force * (fast / FAST_M_S + slow / SLOW_M_S);
    if (slope <= 0) return null;
    const step = (force * (fast + slow + FLOOR_MU) + 2 * IMPEDANCE_KG_S * s - need) / slope;
    s -= step;
    if (Math.abs(step) < 1e-13) return s > 0 ? s : null;
  }
  return null;
}

/** The last `KEPT` rounds of a run, step by step; the waves one round longer, since a shape is made of them. */
export interface Motion {
  /** The string's speed at the bow, m/s, whether it slips there (1) or sticks (0), and the friction on it, N. */
  speed: Float64Array;
  slips: Uint8Array;
  pull: Float64Array;
  /** The velocity waves that leave the bow towards the bridge, what the bridge makes of each, and those that leave
   *  towards the finger, m/s. */
  toBridge: Float64Array;
  returned: Float64Array;
  toFinger: Float64Array;
  /** Steps from the bow to the bridge and back. */
  bridgeSteps: number;
}

/** `2Z/(R + Z)`: the share of a wave's changes that the bridge keeps. */
const KEPT_BY_BRIDGE = 2 / (BRIDGE_RATIO + 1);

/** Python's `round`, halves to the even number, as the engine counts the steps to the bridge. */
function roundEven(x: number): number {
  const low = Math.floor(x);
  if (x - low !== 0.5) return Math.round(x);
  return low % 2 === 0 ? low : low + 1;
}

/** The friction on the string, N, and whether it slips (−1, 0, 1); written into `out`, made anew for no step. */
function bowForce(force: number, need: number, slip: number, out: { f: number; slip: number }): void {
  const holds = Math.abs(need) <= STICK_MU * force;
  let way = slip || (need > 0 ? 1 : -1);
  let speed = slip === 0 && holds ? null : slipping(force, way * need);
  if (speed === null && holds) {
    out.f = need;
    out.slip = 0;
    return;
  }
  if (speed === null) {
    way = need > 0 ? 1 : -1;
    speed = slipping(force, Math.abs(need)) ?? 0;
  }
  out.f = way * force * friction(speed);
  out.slip = way;
}

/** The bow drawn for `ROUNDS` rounds over a string that begins in the ideal motion. */
export function simulate(b: Bowing): Motion {
  checkBowing(b);
  const n = 2 * roundEven((b.place * STEPS) / 2);
  const m = STEPS - n;
  const half = 2 * IMPEDANCE_KG_S;
  const rest = (b.force_n * friction(b.speed_m_s / b.place)) / half;
  const lead = 2 * STEPS;
  const all = ROUNDS * STEPS;
  const keep = KEPT * STEPS;
  const outB = new Float64Array(lead + all);
  const outF = new Float64Array(lead + all);
  const ramp = (t: number) => -(b.speed_m_s / n) * ((((t % STEPS) + STEPS) % STEPS) - (STEPS - 1) / 2);
  for (let q = 0; q < lead; q++) {
    outB[q] = rest / 2 - ramp(q - lead + n);
    outF[q] = rest / 2 + ramp(q - lead);
  }
  // What the bridge sends back of the wave of step `q`: all of its mean over a round, less of the rest.
  const back = outB.map((wave) => -wave);
  let total = 0;
  for (let q = 0; q < STEPS; q++) total += outB[q];
  const reachBridge = (q: number) => {
    total += outB[q] - outB[q - STEPS];
    back[q] = KEPT_BY_BRIDGE * (outB[q] - total / STEPS) - outB[q];
  };
  for (let q = STEPS; q < lead; q++) reachBridge(q);
  const speed = new Float64Array(keep);
  const slips = new Uint8Array(keep);
  const pull = new Float64Array(keep);
  const answer = { f: 0, slip: 0 };
  for (let q = lead; q < lead + all; q++) {
    const fromBridge = back[q - n];
    const fromFinger = -outF[q - m];
    const brought = fromBridge + fromFinger;
    bowForce(b.force_n, half * (b.speed_m_s - brought), answer.slip, answer);
    const push = answer.f / half;
    outB[q] = fromFinger + push;
    outF[q] = fromBridge + push;
    reachBridge(q);
    const k = q - lead - all + keep;
    if (k < 0) continue;
    speed[k] = brought + push;
    slips[k] = answer.slip === 0 ? 0 : 1;
    pull[k] = answer.f;
  }
  return {
    speed,
    slips,
    pull,
    toBridge: outB.slice(-keep - STEPS),
    returned: back.slice(-keep - STEPS),
    toFinger: outF.slice(-keep - STEPS),
    bridgeSteps: n,
  };
}

/** The string's shape at a kept `step`: `STEPS/2 + 1` heights, m, evenly from the bridge to the finger, from the
 *  straight line between its ends. */
export function shapeM(motion: Motion, step: number): number[] {
  if (!Number.isInteger(step) || step < 0 || step >= KEPT * STEPS) {
    throw new Error("the shape is asked for at a kept step");
  }
  const { bridgeSteps: n, toBridge, returned, toFinger } = motion;
  const m = STEPS - n;
  const now = step + STEPS;
  const dt = 1 / (STEPS * TONE_HZ);
  const heights = [0];
  let y = 0;
  for (let d = n / 2 - 1; d >= 0; d--) {
    y += dt * (toBridge[now - d] - returned[now - n + d + 1]);
    heights.push(y);
  }
  for (let d = 0; d < m / 2; d++) {
    y -= dt * (toFinger[now - d] + toFinger[now - m + d + 1]);
    heights.push(y);
  }
  const last = heights.length - 1;
  return heights.map((h, i) => h - (y * i) / last);
}

/** The string's sideways force on the bridge at every kept step, N: what drives the body, and so the sound. */
export function bridgeForceN(motion: Motion): Float64Array {
  const late = motion.bridgeSteps / 2;
  const [from, to] = [STEPS - late, motion.toBridge.length - late];
  const back = motion.returned.subarray(from, to);
  return motion.toBridge.slice(from, to).map((wave, k) => IMPEDANCE_KG_S * (wave - back[k]));
}

function regimeOf(slipsARound: number, wobble: number, share: number): Regime {
  if (share > 0.5) return "sliding";
  if (wobble < ALIKE && slipsARound === 1) return "one";
  return wobble < ALIKE && slipsARound >= SEVERAL ? "several" : "rough";
}

/** The page's numbers for a bowing; each as the engine's `BowedFigures` says it. */
export interface BowedFigures {
  regime: Regime;
  slips_a_round: number;
  slip_share: number;
  wobble: number;
  bridge_n: number;
  power_w: number;
  least_n: number;
  most_n: number;
  slip_speed_m_s: number;
  stick_m: number;
  swing_m: number;
}

/** The numbers of a bowing and its `run`, which the page has worked out already. */
export function figures(b: Bowing, run: Motion): BowedFigures {
  const { speed, slips, pull } = run;
  const steps = speed.length;
  const force = bridgeForceN(run);
  let [starts, slid, work, unlike, low, high] = [0, 0, 0, 0, Infinity, -Infinity];
  for (let k = 0; k < steps; k++) {
    if (slips[k] && !slips[(k + steps - 1) % steps]) starts++;
    slid += slips[k];
    work += pull[k] * speed[k];
    if (k >= STEPS) unlike = Math.max(unlike, Math.abs(speed[k] - speed[k - STEPS]));
    low = Math.min(low, force[k]);
    high = Math.max(high, force[k]);
  }
  const wobble = unlike / (b.speed_m_s / b.place);
  return {
    regime: regimeOf(starts / KEPT, wobble, slid / steps),
    slips_a_round: starts / KEPT,
    slip_share: slid / steps,
    wobble,
    bridge_n: high - low,
    power_w: work / steps,
    least_n: leastForceN(b),
    most_n: mostForceN(b),
    slip_speed_m_s: b.speed_m_s * (1 / b.place - 1),
    stick_m: (b.speed_m_s * (1 - b.place)) / TONE_HZ,
    swing_m: b.speed_m_s / (8 * b.place * TONE_HZ),
  };
}
