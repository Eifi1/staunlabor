/**
 * The leaning coin that rolls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rolling_disc_turn.py` — the time loop of the rolling disc, the steady circle, the slowest speed
 * upright and the fall of a coin that cannot turn — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the whole run is worked out anew each time. A change to the model is made in Python first.
 */

export const FLAT_DEG = 80;
export const RUN_S = 6;
const G = 9.81;
const K = 0.25;
const STEP_S = 0.0005;
const SAMPLE_STEPS = 10;
const DEGREES = 180 / Math.PI;

const BOUNDS = {
  diameter_mm: [15, 100],
  speed_m_s: [0.05, 1],
  lean_deg: [0.5, 45],
  slowing_1_s: [0, 1],
} as const;

/** The engine's `Setup`: the coin's size, how fast it sets off, its lean, and the share of its spin it loses a second. */
export interface Setup {
  diameter_mm: number;
  speed_m_s: number;
  lean_deg: number;
  slowing_1_s: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  lean_deg: number;
  turn_rad_s: number;
  speed_m_s: number;
  trace_m_s: number;
  heading_rad: number;
  x_m: number;
  y_m: number;
  grip: number;
}

/** The engine's `Circle`: the steady circle at the setup's speed and lean. */
export interface Circle {
  radius_m: number;
  turn_rad_s: number;
  grip: number;
  holds: boolean;
}

/** The engine's `CoinFigures`. */
export interface CoinFigures {
  upright_m_s: number;
  rail_s: number;
  circle: Circle;
}

/** Lean, its rate, turning, spin, heading, and the point of contact's place. */
type State = readonly [number, number, number, number, number, number, number];

/** What stays the same all through a run. */
interface Coin {
  radius: number;
  slowing: number;
  rail: boolean;
}

/** The engine's refusals. */
function checkSetup(setup: Setup): void {
  for (const name of ["diameter_mm", "speed_m_s", "lean_deg", "slowing_1_s"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(setup[name] >= least && setup[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function rates([lean, tilt, turn, spin, heading]: State, { radius, slowing, rail }: Coin): State {
  const s = Math.sin(lean);
  const c = Math.cos(lean);
  const along = radius * (spin + turn * s);
  return [
    tilt,
    ((G / radius) * s - (2 * K + 1) * spin * turn * c - K * turn ** 2 * s * c) / (K + 1),
    rail ? 0 : (2 * tilt * (spin + turn * s)) / c,
    (tilt * turn * c) / (2 * K + 1) - slowing * spin,
    turn,
    along * Math.cos(heading),
    along * Math.sin(heading),
  ];
}

/** Each of the state's seven numbers by the same rule. */
const each = (rule: (k: number) => number): State => [rule(0), rule(1), rule(2), rule(3), rule(4), rule(5), rule(6)];

const on = (state: State, by: State, h: number) => each((k) => state[k] + h * by[k]);

function step(state: State, coin: Coin): State {
  const h = STEP_S;
  const k1 = rates(state, coin);
  const k2 = rates(on(state, k1, h / 2), coin);
  const k3 = rates(on(state, k2, h / 2), coin);
  const k4 = rates(on(state, k3, h), coin);
  return on(
    state,
    each((k) => (k1[k] + 2 * k2[k] + 2 * k3[k] + k4[k]) / 6),
    h,
  );
}

function momentOf(t: number, state: State, coin: Coin): Moment {
  const [lean, tilt, turn, spin, heading, x, y] = state;
  const { radius } = coin;
  const s = Math.sin(lean);
  const c = Math.cos(lean);
  const by = rates(state, coin);
  // The acceleration of the coin's middle: ahead, away from the bend's inside, and up.
  const ahead = radius * (by[3] - tilt * turn * c);
  const outward = radius * (tilt ** 2 * s - by[1] * c - spin * turn);
  const up = -radius * (by[1] * s + tilt ** 2 * c);
  return {
    t_s: t,
    lean_deg: lean * DEGREES,
    turn_rad_s: turn,
    speed_m_s: radius * Math.sqrt(spin ** 2 + tilt ** 2),
    trace_m_s: radius * (spin + turn * s),
    heading_rad: heading,
    x_m: x,
    y_m: y,
    grip: Math.sqrt(ahead ** 2 + outward ** 2) / (G + up),
  };
}

/** The coin let go leaning, aimed straight ahead: a sample every 5 ms, the last one where the run ends or the coin is down. */
export function roll(setup: Setup, rail = false): Moment[] {
  checkSetup(setup);
  const coin = { radius: setup.diameter_mm / 2000, slowing: setup.slowing_1_s, rail };
  const flat = FLAT_DEG / DEGREES;
  let state: State = [setup.lean_deg / DEGREES, 0, 0, setup.speed_m_s / coin.radius, 0, 0, 0];
  const moments = [momentOf(0, state, coin)];
  for (let n = 1; n <= Math.round(RUN_S / STEP_S); n++) {
    const before = state;
    const after = step(before, coin);
    if (after[0] >= flat) {
      // Down within this step: the moment it passed 80°, between the two states in proportion.
      const part = (flat - before[0]) / (after[0] - before[0]);
      const down = each((k) => before[k] + part * (after[k] - before[k]));
      moments.push(momentOf((n - 1 + part) * STEP_S, down, coin));
      return moments;
    }
    state = after;
    if (n % SAMPLE_STEPS === 0) moments.push(momentOf(n * STEP_S, state, coin));
  }
  return moments;
}

/** The steady circle at the setup's speed and lean; the slowing does not enter. */
export function circle(setup: Setup): Circle {
  checkSetup(setup);
  const a = setup.diameter_mm / 2000;
  const v = setup.speed_m_s;
  const lean = setup.lean_deg / DEGREES;
  const s = Math.sin(lean);
  const c = Math.cos(lean);
  const t = Math.tan(lean);
  // g·tan θ·b² = v²·((2k + 1)·b + k·a·sin θ), the positive root: the middle's circle.
  const half = ((2 * K + 1) * v ** 2) / 2;
  const b = (half + Math.sqrt(half ** 2 + G * t * v ** 2 * K * a * s)) / (G * t);
  const x = b / a;
  const swing = 3 * K * s ** 2 + c ** 2 + x * ((6 * K + 1) * s - ((2 * K + 1) * c ** 2) / s) + 2 * (2 * K + 1) * x ** 2;
  return { radius_m: b + a * s, turn_rad_s: v / b, grip: v ** 2 / (b * G), holds: swing > 0 };
}

/** The page's numbers that do not run with the clock. */
export function figures(setup: Setup): CoinFigures {
  const rail = roll(setup, true);
  return {
    upright_m_s: Math.sqrt((G * setup.diameter_mm) / 2000 / (2 * (2 * K + 1))),
    rail_s: rail[rail.length - 1].t_s,
    circle: circle(setup),
  };
}
