/**
 * The house on cushions, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quake_isolation.py` — the drawn earthquake, the house on its
 * foundation and the one on bearings, their greatest pushes and ways, and the response spectrum — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the houses follow the sliders at once. No route; a change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const HOUSE_DAMPING = 0.05;
export const HOUSE_SHARE = 0.7;
export const GROUND_DAMPING = 0.64;
export const CUT = 0.1;
export const WAVES = 120;
export const SLOWEST_HZ = 0.1;
export const FASTEST_HZ = 15.0;
export const STEP_S = 0.01;
export const LENGTH_S = 40.0;
export const FULL_FROM_S = 4.0;
export const FULL_TO_S = 14.0;
export const WANING = 0.2;
export const PENDULUM_S = 10.0;
export const PENDULUM_DAMPING = 0.7;
export const PERIODS = 81;
export const SHORTEST_S = 0.1;
export const LONGEST_S = 5.0;
export const SEED: readonly [number, number] = [1, 9999];
export const STRENGTH_G: readonly [number, number] = [0.05, 0.6];
export const GROUND_S: readonly [number, number] = [0.2, 3.0];
export const HOUSE_S: readonly [number, number] = [0.2, 1.5];
export const BEARING_S: readonly [number, number] = [1.5, 4.0];
export const BEARING_DAMPING: readonly [number, number] = [0.02, 0.3];

/** The engine's `Setup`. */
export interface Setup {
  seed: number;
  strength_g: number;
  ground_s: number;
  house_s: number;
  bearing_s: number;
  bearing_damping: number;
}

/** The engine's `Course`: every sample's accelerations in g and ways in cm. */
export interface Course {
  ground_g: number[];
  ground_cm: number[];
  fixed_g: number[];
  fixed_cm: number[];
  isolated_g: number[];
  isolated_cm: number[];
  slab_cm: number[];
}

/** The engine's `QuakeFigures`. */
export interface QuakeFigures {
  fixed_g: number;
  isolated_g: number;
  ratio: number;
  fixed_cm: number;
  isolated_cm: number;
  room_cm: number;
  slow_s: number;
  fast_s: number;
}

/** The engine's `SpectrumPoint`. */
export interface SpectrumPoint {
  period_s: number;
  accel_g: number;
  way_cm: number;
}

type Matrix = number[][];

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(within(s.seed, SEED) && Number.isInteger(s.seed))) throw new Error("a quake's number is whole, 1 to 9999");
  if (!within(s.strength_g, STRENGTH_G)) throw new Error("the quake's strength is 0.05 to 0.6 g");
  if (!within(s.ground_s, GROUND_S)) throw new Error("the ground's beat is 0.2 to 3 s");
  if (!within(s.house_s, HOUSE_S)) throw new Error("the house's beat is 0.2 to 1.5 s");
  if (!within(s.bearing_s, BEARING_S)) throw new Error("the bearings' beat is 1.5 to 4 s");
  if (!within(s.bearing_damping, BEARING_DAMPING)) throw new Error("the bearings' damping is 0.02 to 0.3");
}

/** `count` numbers from 0 to 1 by mulberry32, the site's generator. */
function draws(seed: number, count: number): number[] {
  let state = seed;
  return Array.from({ length: count }, () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
}

/** Kanai–Tajimi's spectrum with Clough and Penzien's cut, over the rock's. */
function density(omega: number, ground_s: number): number {
  const passed = (own: number) => [(2 * GROUND_DAMPING * own * omega) ** 2, (own * own - omega * omega) ** 2];
  const own = (2 * Math.PI) / ground_s;
  const [damp, apart] = passed(own);
  const [slowDamp, slowApart] = passed(CUT * own);
  return (((own ** 4 + damp) / (apart + damp)) * omega ** 4) / (slowApart + slowDamp);
}

/** The quake's course: growing with the square of the time, full for ten seconds, waning. */
function swell(t: number): number {
  if (t < FULL_FROM_S) return (t / FULL_FROM_S) ** 2;
  return t <= FULL_TO_S ? 1 : Math.exp(-WANING * (t - FULL_TO_S));
}

/** The largest of a course, either way. */
export function most(values: readonly number[]): number {
  return values.reduce((top, v) => Math.max(top, Math.abs(v)), 0);
}

/** The ground's acceleration, m/s², a sample every `STEP_S`. */
function ground(setup: Setup): number[] {
  const drawn = draws(setup.seed, 2 * WAVES);
  const spread = (FASTEST_HZ / SLOWEST_HZ) ** (1 / WAVES);
  const waves = Array.from({ length: WAVES }, (_, k) => {
    const low = SLOWEST_HZ * spread ** k;
    const omega = 2 * Math.PI * low * spread ** drawn[2 * k];
    const size = Math.sqrt(density(omega, setup.ground_s) * low * (spread - 1));
    return { size, omega, phase: 2 * Math.PI * drawn[2 * k + 1] };
  });
  const record = Array.from({ length: Math.round(LENGTH_S / STEP_S) + 1 }, (_, i) => {
    const t = i * STEP_S;
    let sum = 0;
    for (const { size, omega, phase } of waves) sum += size * Math.sin(omega * t + phase);
    return swell(t) * sum;
  });
  const scale = (setup.strength_g * G0) / most(record);
  return record.map((a) => scale * a);
}

function product(a: Matrix, b: Matrix): Matrix {
  return a.map((row) => b.map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
}

/** One step's exact map: the exponential of the step times `matrix`, two rows and columns more for the push and
 *  its growth over the step. */
function propagator(matrix: Matrix): Matrix {
  const n = matrix.length;
  const empty = () => new Array<number>(n + 2).fill(0);
  const whole = [...matrix.map((row) => [...row.map((v) => STEP_S * v), 0, 0]), empty(), empty()];
  whole[n - 1][n] = -STEP_S;
  whole[n][n + 1] = 1;
  const size = Math.max(...whole.map((row) => row.reduce((sum, v) => sum + Math.abs(v), 0)));
  let halvings = 0;
  while (size / 2 ** halvings > 0.25) halvings += 1;
  const small = whole.map((row) => row.map((v) => v / 2 ** halvings));
  let out: Matrix = whole.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
  let term = out;
  for (let k = 1; k < 13; k++) {
    term = product(term, small).map((row) => row.map((v) => v / k));
    out = out.map((row, i) => row.map((v, j) => v + term[i][j]));
  }
  for (let k = 0; k < halvings; k++) out = product(out, out);
  return out.slice(0, n);
}

/** Every state from rest on under the ground's acceleration `push`, a straight line between two samples. */
function states(matrix: Matrix, push: readonly number[]): number[][] {
  const step = propagator(matrix);
  const n = matrix.length;
  let state = new Array<number>(n).fill(0);
  const out = [state];
  for (let i = 0; i + 1 < push.length; i++) {
    const next: number[] = [];
    for (const row of step) {
      let sum = 0;
      for (let k = 0; k < n; k++) sum += row[k] * state[k];
      next.push(sum + row[n] * push[i] + row[n + 1] * (push[i + 1] - push[i]));
    }
    state = next;
    out.push(state);
  }
  return out;
}

function oscillator(period_s: number, damping: number): Matrix {
  const omega = (2 * Math.PI) / period_s;
  return [
    [0, 1],
    [-omega * omega, -2 * damping * omega],
  ];
}

/** The house on its slab on its bearings: lean and its speed, the slab's way and its speed. */
function isolated(setup: Setup): Matrix {
  const house = (2 * Math.PI) / setup.house_s;
  const bearing = (2 * Math.PI) / setup.bearing_s;
  const top = [-house * house, -2 * HOUSE_DAMPING * house, 0, 0];
  const hold = [0, 0, bearing * bearing, 2 * setup.bearing_damping * bearing];
  const slab = hold.map((h, i) => -(h + HOUSE_SHARE * top[i]) / (1 - HOUSE_SHARE));
  return [[0, 1, 0, 0], top.map((a, i) => a - slab[i]), [0, 0, 0, 1], slab];
}

/** The quake under both houses. */
export function course(setup: Setup): Course {
  checkSetup(setup);
  const push = ground(setup);
  const house = (2 * Math.PI) / setup.house_s;
  const felt = ([x, v]: number[]) => (-house * house * x - 2 * HOUSE_DAMPING * house * v) / G0;
  const fixed = states(oscillator(setup.house_s, HOUSE_DAMPING), push);
  const cushioned = states(isolated(setup), push);
  return {
    ground_g: push.map((a) => a / G0),
    ground_cm: states(oscillator(PENDULUM_S, PENDULUM_DAMPING), push).map(([x]) => -100 * x),
    fixed_g: fixed.map(felt),
    fixed_cm: fixed.map(([x]) => 100 * x),
    isolated_g: cushioned.map(felt),
    isolated_cm: cushioned.map(([x]) => 100 * x),
    slab_cm: cushioned.map((s) => 100 * s[2]),
  };
}

/** The greatest of each course, and the isolated house's two beats. */
export function figures(setup: Setup, run: Course): QuakeFigures {
  const house = ((2 * Math.PI) / setup.house_s) ** 2;
  const bearing = ((2 * Math.PI) / setup.bearing_s) ** 2;
  const rest = 1 - HOUSE_SHARE;
  const both = house + bearing;
  const root = Math.sqrt(both * both - 4 * rest * house * bearing);
  const fixed_g = most(run.fixed_g);
  const isolated_g = most(run.isolated_g);
  return {
    fixed_g,
    isolated_g,
    ratio: isolated_g / fixed_g,
    fixed_cm: most(run.fixed_cm),
    isolated_cm: most(run.isolated_cm),
    room_cm: most(run.slab_cm),
    slow_s: (2 * Math.PI) / Math.sqrt((both - root) / (2 * rest)),
    fast_s: (2 * Math.PI) / Math.sqrt((both + root) / (2 * rest)),
  };
}

/** The quake's response spectrum: the most that simple oscillators of every period get from it. */
export function spectrum(ground_g: readonly number[], damping: number): SpectrumPoint[] {
  const push = ground_g.map((a) => G0 * a);
  return Array.from({ length: PERIODS }, (_, i) => {
    const period_s = SHORTEST_S * (LONGEST_S / SHORTEST_S) ** (i / (PERIODS - 1));
    const omega = (2 * Math.PI) / period_s;
    // The stepper of `states` written out for two numbers: 81 periods follow a slider without a heap of small arrays.
    const [[xx, xv, xa, xd], [vx, vv, va, vd]] = propagator(oscillator(period_s, damping));
    let [x, v, accel, way] = [0, 0, 0, 0];
    for (let k = 0; k + 1 < push.length; k++) {
      const a = push[k];
      const d = push[k + 1] - a;
      const next = xx * x + xv * v + xa * a + xd * d;
      v = vx * x + vv * v + va * a + vd * d;
      x = next;
      way = Math.max(way, Math.abs(x));
      accel = Math.max(accel, Math.abs(omega * omega * x + 2 * damping * omega * v));
    }
    return { period_s, accel_g: accel / G0, way_cm: 100 * way };
  });
}
