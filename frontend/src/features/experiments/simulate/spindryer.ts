/**
 * The washing machine that walks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/spin_dryer.py` — the lump's pull, the
 * tub's swing on its springs and what of the pull reaches the cabinet, what the
 * feet hold, how dry the wash gets, the page's figures, and the run step by
 * step (Runge-Kutta for the tub, Coulomb friction for the cabinet) — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the machine runs at 60 frames a second and follows the sliders. A
 * change to the model is made in Python first.
 */

export const G = 9.80665;
export const DRUM_M = 0.25;
export const HOUSING_KG = 26.8;
export const RAMP_RPM_S = 100.0;
export const STEP_S = 0.0005;
export const MOST_RPM = 1600;
export const MOISTURE: [number, number][] = [
  [1000.0, 60.0],
  [1400.0, 50.0],
  [1600.0, 45.0],
];

export type Mount = "bolted" | "springs";

/** The engine's `Setup`: how the tub sits, the spin speed, the unbalanced wash, the springs, the damping, the
 *  feet's friction and the tub's mass. */
export interface Setup {
  mount: Mount;
  rpm: number;
  unbalance_kg: number;
  stiffness_kn_m: number;
  damping: number;
  friction: number;
  tub_kg: number;
}

/** The engine's `State`: one moment of a run, x to the right, y up. */
export interface State {
  t: number;
  angle: number;
  omega: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  place: number;
  speed: number;
  swing: number;
  slid: number;
}

export const START: State = {
  t: 0,
  angle: 0,
  omega: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  place: 0,
  speed: 0,
  swing: 0,
  slid: 0,
};

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.mount !== "bolted" && s.mount !== "springs") throw new Error("the tub is bolted or on springs");
  const bounds: [number, number, number, string][] = [
    [s.rpm, 0, MOST_RPM, "the spin speed, turns a minute"],
    [s.unbalance_kg, 0, 3, "the unbalanced wash, kg"],
    [s.stiffness_kn_m, 1, 100, "the springs' stiffness, kN/m"],
    [s.damping, 0.02, 2, "the damping ratio"],
    [s.friction, 0.05, 1.5, "the friction"],
    [s.tub_kg, 10, 100, "the tub's mass, kg"],
  ];
  for (const [value, low, high, what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${what}, is ${low} to ${high}`);
  }
}

const omegaOf = (rpm: number) => (rpm * 2 * Math.PI) / 60;

function weightN(s: Setup): number {
  return (HOUSING_KG + s.tub_kg) * G;
}

function ownOmega(s: Setup): number {
  return Math.sqrt((1000 * s.stiffness_kn_m) / s.tub_kg);
}

function pullN(s: Setup, rpm: number): number {
  return s.unbalance_kg * DRUM_M * omegaOf(rpm) ** 2;
}

function holdN(s: Setup): number {
  return (s.friction * weightN(s)) / Math.sqrt(1 + s.friction ** 2);
}

/** The engine's `Steady`: the tub's swing and lag, the common centre's circle, the force on the cabinet. */
interface Steady {
  swing_m: number;
  lag: number;
  centre_m: number;
  force_n: number;
}

export function steady(s: Setup, rpm: number): Steady {
  const offset = (s.unbalance_kg * DRUM_M) / s.tub_kg;
  if (s.mount === "bolted") return { swing_m: 0, lag: 0, centre_m: offset, force_n: pullN(s, rpm) };
  const r = omegaOf(rpm) / ownOmega(s);
  const rub = 2 * s.damping * r;
  const root = Math.sqrt((1 - r * r) ** 2 + rub * rub);
  const share = Math.sqrt(1 + rub * rub) / root;
  return {
    swing_m: (offset * r * r) / root,
    lag: Math.atan2(rub, 1 - r * r),
    centre_m: offset * share,
    force_n: pullN(s, rpm) * share,
  };
}

function slipsFromRpm(s: Setup): number | null {
  const hold = holdN(s);
  for (let n = 1; n <= MOST_RPM; n += 1) if (steady(s, n).force_n > hold) return n;
  return null;
}

function drynessG(rpm: number): number {
  return (DRUM_M * omegaOf(rpm) ** 2) / G;
}

function moisture(rpm: number): number | null {
  for (let i = 1; i < MOISTURE.length; i += 1) {
    const [n0, w0] = MOISTURE[i - 1];
    const [n1, w1] = MOISTURE[i];
    if (n0 <= rpm && rpm <= n1) return w0 + ((w1 - w0) * (rpm - n0)) / (n1 - n0);
  }
  return null;
}

type Swing = [number, number, number, number];

function swingRates(s: Setup, state: State, rate: number, dt: number, base: number, q: Swing): Swing {
  const [x, y, vx, vy] = q;
  const omega = state.omega + rate * dt;
  const angle = state.angle + state.omega * dt + (rate * dt * dt) / 2;
  const offset = (s.unbalance_kg * DRUM_M) / s.tub_kg;
  const own = ownOmega(s);
  const rub = 2 * s.damping * own;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    vx,
    vy,
    offset * (omega * omega * cos + rate * sin) - own * own * x - rub * vx - base,
    offset * (omega * omega * sin - rate * cos) - own * own * y - rub * vy,
  ];
}

function swung(s: Setup, state: State, rate: number, base: number): Swing {
  const h = STEP_S;
  const q: Swing = [state.x, state.y, state.vx, state.vy];
  const on = (k: Swing, by: number) => q.map((value, i) => value + by * k[i]) as Swing;
  const k1 = swingRates(s, state, rate, 0, base, q);
  const k2 = swingRates(s, state, rate, h / 2, base, on(k1, h / 2));
  const k3 = swingRates(s, state, rate, h / 2, base, on(k2, h / 2));
  const k4 = swingRates(s, state, rate, h, base, on(k3, h));
  return q.map((value, i) => value + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as Swing;
}

function forces(s: Setup, state: State, rate: number): [number, number] {
  if (s.mount === "bolted") {
    const u = s.unbalance_kg * DRUM_M;
    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const square = state.omega * state.omega;
    return [u * (square * cos + rate * sin), u * (square * sin - rate * cos)];
  }
  const own = ownOmega(s);
  const k = s.tub_kg * own * own;
  const c = 2 * s.damping * s.tub_kg * own;
  return [k * state.x + c * state.vx, k * state.y + c * state.vy];
}

function step(s: Setup, state: State): State {
  const h = STEP_S;
  const most = omegaOf(RAMP_RPM_S) * h;
  const rate = Math.min(most, Math.max(-most, omegaOf(s.rpm) - state.omega)) / h;
  const [fx, fy] = forces(s, state, rate);
  const mass = HOUSING_KG + (s.mount === "bolted" ? s.tub_kg : 0);
  const pushed = state.speed + (h * fx) / mass;
  const held = (h * s.friction * Math.max(0, weightN(s) + fy)) / mass;
  const speed = Math.sign(pushed) * Math.max(0, Math.abs(pushed) - held);
  const [x, y, vx, vy] = s.mount === "springs" ? swung(s, state, rate, (speed - state.speed) / h) : [0, 0, 0, 0];
  return {
    t: state.t + h,
    angle: (state.angle + state.omega * h + (rate * h * h) / 2) % (2 * Math.PI),
    omega: state.omega + rate * h,
    x,
    y,
    vx,
    vy,
    place: state.place + speed * h,
    speed,
    swing: Math.max(state.swing, Math.hypot(x, y)),
    slid: state.slid + Math.abs(speed) * h,
  };
}

export function advance(s: Setup, state: State, steps: number): State {
  if (!Number.isInteger(steps) || steps < 0 || steps > 200_000) {
    throw new Error("a run goes naught to 200000 whole steps on");
  }
  checkSetup(s);
  let next: State = { ...state, swing: 0, slid: 0 };
  for (let i = 0; i < steps; i += 1) next = step(s, next);
  return next;
}

/** The engine's `SpindryerFigures`. */
export interface SpindryerFigures {
  pull_n: number;
  pull_kg: number;
  force_n: number;
  hold_n: number;
  slips: boolean;
  slips_from_rpm: number | null;
  weight_n: number;
  lifts: boolean;
  own_rpm: number;
  swing_mm: number;
  centre_mm: number;
  dryness_g: number;
  moisture: number | null;
}

export function figures(s: Setup, rpm: number): SpindryerFigures {
  checkSetup(s);
  if (!(rpm >= 0 && rpm <= MOST_RPM)) throw new Error(`the drum turns naught to ${MOST_RPM} times a minute`);
  const now = steady(s, rpm);
  const hold = holdN(s);
  const weight = weightN(s);
  const pull = pullN(s, rpm);
  return {
    pull_n: pull,
    pull_kg: pull / G,
    force_n: now.force_n,
    hold_n: hold,
    slips: now.force_n > hold,
    slips_from_rpm: slipsFromRpm(s),
    weight_n: weight,
    lifts: now.force_n > weight,
    own_rpm: (ownOmega(s) * 60) / (2 * Math.PI),
    swing_mm: 1000 * now.swing_m,
    centre_mm: 1000 * now.centre_m,
    dryness_g: drynessG(rpm),
    moisture: moisture(rpm),
  };
}
