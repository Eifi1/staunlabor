/**
 * The pole vault, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pole_vault.py` — the run and the take-off, the
 * bent pole's push, the jumper on it step by step, the pole that fits a run and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the vault runs at the screen's pace. The bent pole's shape (`poleShape`) is the drawing's alone. Not ported: the page's vault, which comes with the defaults.
 * A change to the model is made in Python first.
 */

const G0 = 9.80665;
const TOUCHDOWN_M = 1.01;
const TAKEOFF_M = 1.2;
const HAND_M = 2.11;
const UP_M_S = 2.5;
export const BOX_M = 0.2;
export const BAR_M = 0.6;
const OVER_M = 0.2;
const HEAT = 0.08;
const FITTED_M_S = 8.4;
export const STEP_S = 0.005;
export const RUN_S = 0.3;
const MAT_M = 1;
const MEASURED: readonly [number, number] = [0.54, 0.21];
export const RECORD_M = 6.31;
export const RECORD_RUN_M_S = 10.3;
const POLES_PCT: readonly [number, number, number] = [80, 180, 4];

/** The engine's `Vault`: the run-up, m/s, the grip, m, the pole's force, % of the weight, how far the body swings up, m, within what time, s,
 *  and the bar, m. */
export interface Vault {
  run_m_s: number;
  grip_m: number;
  pole_pct: number;
  swing_m: number;
  swing_s: number;
  bar_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
  lift_m: number;
  chord: number;
  pole_m: number;
  work_m: number;
  heat_m: number;
  held: boolean;
}

/** The engine's `VaultFigures`. */
export interface VaultFigures {
  run_m: number;
  bare_m: number;
  lost_m: number;
  stored_m: number;
  heat_m: number;
  work_m: number;
  left_m: number;
  peak_m: number;
  peak_s: number;
  clears_m: number | null;
  on_pole: boolean;
  chord: number;
  free_s: number | null;
  rigid_m: number;
}

const BOUNDS: readonly (readonly [keyof Vault, number, number])[] = [
  ["run_m_s", 5, 10.5],
  ["grip_m", 3.2, 5.2],
  ["pole_pct", 80, 180],
  ["swing_m", 0, 1.8],
  ["swing_s", 0.6, 2],
  ["bar_m", 2, 6.5],
];

/** The engine's `Vault.__post_init__`: the same bounds, the same refusals. */
function checkVault(v: Vault): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(v[name] >= lowest && v[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
}

/** The speed after the jump, m/s. */
function takeoffSpeed(run: number): number {
  const fitted = Math.min(run, FITTED_M_S);
  return (-0.07 * fitted ** 2 + 1.57 * fitted - 1.2) * (run / fitted);
}

/** The bare estimate, m: what the run is worth, and the body's own height. */
export function bareHeight(run: number): number {
  return run ** 2 / (2 * G0) + TOUCHDOWN_M;
}

/** How high the study's athlete got with a run-up of `run`, by its fitted line, m. */
export function measuredPeak(run: number): number {
  return MEASURED[0] * run + MEASURED[1];
}

/** `K(k)` and `1 − E(k)/K(k)` by the arithmetic-geometric mean. */
function elliptic(k: number): [number, number] {
  let [a, b, c] = [1, Math.sqrt(1 - k * k), k];
  let weight = 1;
  let total = (k * k) / 2;
  for (let i = 0; i < 6; i++) {
    [a, b, c] = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    total += weight * c * c;
    weight *= 2;
  }
  return [Math.PI / (2 * a), total];
}

/** The modulus of a pole with that chord, its push over Euler's load, and its energy over that load times its length. */
function bent(chord: number): [number, number, number] {
  if (chord >= 1) return [0, 1, 0];
  const short = 1 - Math.max(chord, 0);
  let k = Math.sqrt(short) * (1 - 0.09 * short);
  for (let i = 0; i < 4; i++) {
    const [, q] = elliptic(k);
    const slope = q / k + ((1 - q) * (k * k - q)) / (k * (1 - k * k));
    k -= (q - short / 2) / slope;
  }
  const [bigK, q] = elliptic(k);
  return [k, ((2 * bigK) / Math.PI) ** 2, (8 * bigK ** 2 * (k * k - q)) / Math.PI ** 2];
}

/** The parts the drawn pole is reckoned in. */
const PARTS = 60;

/** The bent pole for the drawing: places along the chord and aside from it, over the pole's length; the angle to the chord obeys the
 *  pendulum's equation, `θ'' = −(2K)²·sin θ`, from `θ = 2·asin k` and no bending at the end. */
export function poleShape(chord: number): [number, number][] {
  const [k] = bent(chord);
  let angle = 2 * Math.asin(k);
  let bending = 0;
  const ds = 1 / PARTS;
  const pull = (2 * elliptic(k)[0]) ** 2;
  const points: [number, number][] = [[0, 0]];
  for (let i = 0; i < PARTS; i++) {
    bending -= (pull * Math.sin(angle) * ds) / 2;
    const before = angle;
    angle += bending * ds;
    bending -= (pull * Math.sin(angle) * ds) / 2;
    const [x, y] = points[points.length - 1];
    const middle = (before + angle) / 2;
    points.push([x + Math.cos(middle) * ds, y + Math.sin(middle) * ds]);
  }
  return points;
}

/** How far the centre of mass is over the hand, m, and how fast that grows, m/s. */
function swing(v: Vault, t: number): [number, number] {
  const u = Math.min(1, Math.max(0, t / v.swing_s));
  const lift = TAKEOFF_M - HAND_M + v.swing_m * u * u * (3 - 2 * u);
  return [lift, (v.swing_m * 6 * u * (1 - u)) / v.swing_s];
}

/** Place, speed, the arms' work and the pole's heat. */
type State = readonly [number, number, number, number, number, number];

/** The hand from the pole's lower tip: across and up, m, and the distance over the pole's length. */
function reach(v: Vault, state: State, t: number): [number, number, number] {
  const up = state[1] - swing(v, t)[0] + BOX_M;
  return [state[0], up, Math.hypot(state[0], up) / v.grip_m];
}

/** What a second changes. */
function rates(v: Vault, state: State, t: number, held: boolean): State {
  const [, , vx, vy] = state;
  if (!held) return [vx, vy, 0, -G0, 0, 0];
  const liftRate = swing(v, t)[1];
  const [across, up, chord] = reach(v, state, t);
  const far = chord * v.grip_m;
  const opening = (across * vx + up * (vy - liftRate)) / far;
  const full = chord >= 1 && opening > 0 ? 0 : (v.pole_pct / 100) * bent(chord)[1];
  const push = opening > 0 ? full * (1 - HEAT) : full;
  return [
    vx,
    vy,
    (G0 * push * across) / far,
    (G0 * push * up) / far - G0,
    ((push * up) / far) * liftRate,
    (full - push) * opening,
  ];
}

const on = (state: State, change: State, share: number): State => {
  const next = (i: number) => state[i] + share * STEP_S * change[i];
  return [next(0), next(1), next(2), next(3), next(4), next(5)];
};

/** One step of Runge and Kutta's. */
function step(v: Vault, state: State, t: number, held: boolean): State {
  const k1 = rates(v, state, t, held);
  const k2 = rates(v, on(state, k1, 0.5), t + STEP_S / 2, held);
  const k3 = rates(v, on(state, k2, 0.5), t + STEP_S / 2, held);
  const k4 = rates(v, on(state, k3, 1), t + STEP_S, held);
  const next = (i: number) => state[i] + (STEP_S * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6;
  return [next(0), next(1), next(2), next(3), next(4), next(5)];
}

function momentOf(v: Vault, state: State, t: number, held: boolean): Moment {
  const chord = held ? Math.min(1, reach(v, state, t)[2]) : 1;
  return {
    t_s: t,
    x_m: state[0],
    y_m: state[1],
    vx_m_s: state[2],
    vy_m_s: state[3],
    lift_m: swing(v, t)[0],
    chord,
    pole_m: (v.pole_pct / 100) * v.grip_m * bent(chord)[2],
    work_m: state[4],
    heat_m: state[5],
    held,
  };
}

/** Where the centre of mass is at the take-off, m from the box. */
const startX = (v: Vault) => -Math.sqrt(v.grip_m ** 2 - (HAND_M + BOX_M) ** 2);

/** The vault from the take-off until the centre of mass has come down to the mat's height, a moment every step. */
export function trace(v: Vault): Moment[] {
  checkVault(v);
  const speed = takeoffSpeed(v.run_m_s);
  let state: State = [startX(v), TAKEOFF_M, Math.sqrt(speed ** 2 - UP_M_S ** 2), UP_M_S, 0, 0];
  let held = true;
  let n = 0;
  const moments = [momentOf(v, state, 0, held)];
  while (state[1] > MAT_M) {
    state = step(v, state, n * STEP_S, held);
    n += 1;
    held = held && reach(v, state, n * STEP_S)[2] < 1;
    moments.push(momentOf(v, state, n * STEP_S, held));
  }
  return moments;
}

/** The jumper `−t` before the take-off, still at full speed. */
export function running(v: Vault, t: number): Moment {
  if (!(t >= -RUN_S && t <= 0)) throw new Error(`t_s must be ${-RUN_S} to 0`);
  return {
    t_s: t,
    x_m: startX(v) + v.run_m_s * t,
    y_m: TOUCHDOWN_M,
    vx_m_s: v.run_m_s,
    vy_m_s: 0,
    lift_m: TAKEOFF_M - HAND_M,
    chord: 1,
    pole_m: 0,
    work_m: 0,
    heat_m: 0,
    held: true,
  };
}

/** The energy of motion as a height, m. */
export const motionM = (m: Moment) => (m.vx_m_s ** 2 + m.vy_m_s ** 2) / (2 * G0);

/** The bar he clears, from the centre of mass's height in the bar's plane, and whether he still holds the pole there. */
function crossing(moments: readonly Moment[]): [number | null, boolean] {
  for (let i = 1; i < moments.length; i++) {
    const [before, after] = [moments[i - 1], moments[i]];
    if (before.x_m < BAR_M && BAR_M <= after.x_m) {
      const share = (BAR_M - before.x_m) / (after.x_m - before.x_m);
      return [Math.max(0, before.y_m + share * (after.y_m - before.y_m) - OVER_M), after.held];
    }
  }
  return [null, false];
}

/** The page's numbers for `v`, from its own `trace` where that is known already. */
export function figures(v: Vault, moments: readonly Moment[] = trace(v)): VaultFigures {
  const start = moments[0];
  const top = moments.reduce((best, m) => (m.y_m > best.y_m ? m : best));
  const [clears, onPole] = crossing(moments);
  const bare = bareHeight(v.run_m_s);
  const motion = motionM(start);
  const between = Math.atan2(start.vy_m_s, start.vx_m_s) + Math.asin((HAND_M + BOX_M) / v.grip_m);
  return {
    run_m: bare - TOUCHDOWN_M,
    bare_m: bare,
    lost_m: bare - motion - TAKEOFF_M,
    stored_m: Math.max(...moments.map((m) => m.pole_m)),
    heat_m: top.heat_m,
    work_m: top.work_m,
    left_m: motionM(top) + top.pole_m,
    peak_m: top.y_m,
    peak_s: top.t_s,
    clears_m: clears,
    on_pole: onPole,
    chord: Math.min(...moments.map((m) => m.chord)),
    free_s: moments.find((m) => !m.held)?.t_s ?? null,
    rigid_m: motion * Math.cos(between) ** 2,
  };
}

/** The pole that carries this run at this grip over the highest bar, whole % of the weight; the pole he has, where none does. */
export function matchingPole(v: Vault): number {
  const [lowest, highest, wide] = POLES_PCT;
  const best = (from: number, to: number, by: number): [number, number] => {
    let [clears, found] = [-1, from];
    for (let pct = from; pct <= to; pct += by) {
      const now = crossing(trace({ ...v, pole_pct: pct }))[0] ?? 0;
      if (now > clears) [clears, found] = [now, pct];
    }
    return [clears, found];
  };
  const near = best(lowest, highest, wide)[1];
  const [clears, found] = best(Math.max(lowest, near - wide + 1), Math.min(highest, near + wide - 1), 1);
  return clears > 0 ? found : v.pole_pct;
}
