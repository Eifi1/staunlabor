/**
 * The mug catches itself, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/looping_pendulum.py` — the run of
 * nut and mug from the moment the nut is let go to its end, any moment of it, and its figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and lets go, and the drawing and the charts follow at once; a run is computed as a whole, in
 * some thousand steps, and then played. A change to the model is made in Python first.
 */

const G = 9.81;
const NUT_KG = 0.01;
const NEAR_M = 0.01;
const BODY_AIR = 1e-3;
const STRING_AIR = 1e-3;
/** How far the mug hangs above the floor at the start, as a share of the string between pencil and nut. */
export const FLOOR_SHARE = 0.9;
const STEP_S = 1e-3;
const STEP_RAD = 0.04;
const LONGEST_S = 4.0;
const TURN = 2 * Math.PI;

/** Held: the nut has come to the pencil and the mug hangs still. Pencil: it has, and the mug still moves. Loose: a slack string. */
type Ending = "held" | "floor" | "pencil" | "loose" | "time";

/** The engine's `Setup`: the mug, g; how far below level the nut's string points, degrees; the string, m; the pencil, mm; the friction. */
export interface Setup {
  mug_g: number;
  below_deg: number;
  string_m: number;
  rod_mm: number;
  mu: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  free_m: number;
  angle_rad: number;
  spin_rad_s: number;
  drop_m: number;
  sink_m_s: number;
  nut_pull_n: number;
  holds_n: number;
  heat_j: number;
  air_j: number;
}

/** The engine's `Run`. */
export interface Run {
  moments: readonly Moment[];
  ending: Ending;
  stop: number | null;
}

/** The engine's `Figures`. */
interface Figures {
  ending: Ending;
  end_s: number;
  turns: number;
  deepest_m: number;
  stop_s: number | null;
  brake_s: number | null;
  pull_weights: number;
  grip: number;
  weight_n: number;
  stop_turns: number;
  nut_m_s: number;
  given_j: number;
  nut_j: number;
  mug_j: number;
  heat_j: number;
  air_j: number;
  alone_turns: number | null;
  plain_s: number;
}

/** Free string, angle, turning speed, the mug's speed upwards, its height over its start, heat of the rubbing, loss to the air. */
type State = readonly [number, number, number, number, number, number, number];

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("mug_g", s.mug_g, 100, 600);
  within("below_deg", s.below_deg, 0, 90);
  within("string_m", s.string_m, 0.3, 0.8);
  within("rod_mm", s.rod_mm, 4, 20);
  within("mu", s.mu, 0, 0.6);
}

const startAngle = (s: Setup) => (90 + s.below_deg) * (Math.PI / 180);

/** `T₁`, for the mug's acceleration `lift`. */
function pullOf(y: State, lift: number): number {
  const [free, theta, spin, u] = y;
  const v = Math.hypot(u, free * spin);
  return NUT_KG * (free * spin * spin - lift - G * Math.cos(theta)) - BODY_AIR * v * u;
}

/** The mug's acceleration upwards while the string slips `way` (−1: the mug sinks, 1: it rises), or sticks (0). */
function liftOf(s: Setup, y: State, way: number): number {
  if (way === 0) return 0;
  const mug = s.mug_g / 1000;
  const share = Math.exp(-way * s.mu * y[1]);
  return (share * pullOf(y, 0) - mug * G - BODY_AIR * Math.abs(y[3]) * y[3]) / (mug + share * NUT_KG);
}

function slopes(s: Setup, y: State, way: number): State {
  const [free, theta, spin, u] = y;
  const r = s.rod_mm / 2000;
  const v = Math.hypot(u, free * spin);
  const across = free * spin;
  const drag = BODY_AIR * v * across + STRING_AIR * Math.abs(across) * across * free;
  const turning = (G * Math.sin(theta) - 2 * u * spin + r * spin * spin - drag / NUT_KG) / free;
  const lift = liftOf(s, y, way);
  const pull = pullOf(y, lift);
  const heat = Math.abs(pull * (Math.exp(-way * s.mu * theta) - 1) * u);
  const air = drag * across + BODY_AIR * v * u * u + BODY_AIR * Math.abs(u) ** 3;
  return [u - r * spin, spin, turning, lift, u, heat, air];
}

const along = (y: State, k: State, by: number) => y.map((a, i) => a + by * k[i]) as unknown as State;

function step(s: Setup, y: State, way: number, dt: number): State {
  const k1 = slopes(s, y, way);
  const k2 = slopes(s, along(y, k1, dt / 2), way);
  const k3 = slopes(s, along(y, k2, dt / 2), way);
  const k4 = slopes(s, along(y, k3, dt), way);
  const mean = k1.map((a, i) => (a + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6) as unknown as State;
  return along(y, mean, dt);
}

/** Which way the string slips from rest: not at all while the nut's pull and the friction hold the mug. */
function wayOf(s: Setup, y: State): number {
  const pull = pullOf(y, 0);
  const grip = Math.exp(s.mu * y[1]);
  const weight = (s.mug_g / 1000) * G;
  if (pull * grip < weight) return -1;
  return pull / grip > weight ? 1 : 0;
}

function momentOf(s: Setup, t: number, y: State, way: number): Moment {
  const pull = pullOf(y, liftOf(s, y, way));
  return {
    t_s: t,
    free_m: y[0],
    angle_rad: y[1],
    spin_rad_s: y[2],
    // From nought, or a mug at rest would sink with −0.
    drop_m: 0 - y[4],
    sink_m_s: 0 - y[3],
    nut_pull_n: pull,
    holds_n: pull * Math.exp(s.mu * y[1]),
    heat_j: y[5],
    air_j: y[6],
  };
}

/** What share of the step to take, up to the nut's or the mug's end or the mug's standstill; and whether the mug then stands still. */
function cut(s: Setup, y: State, after: State, way: number): { share: number; still: boolean } {
  let share = 1;
  let still = false;
  if (after[0] < NEAR_M) share = (y[0] - NEAR_M) / (y[0] - after[0]);
  const floor = -FLOOR_SHARE * s.string_m;
  if (after[4] < floor) share = Math.min(share, (y[4] - floor) / (y[4] - after[4]));
  if (y[3] * way > 0 && after[3] * way < 0) {
    const rest = y[3] / (y[3] - after[3]);
    still = rest <= share;
    share = Math.min(share, rest);
  }
  return { share, still };
}

/** How the run ends here, or null if it goes on. */
function endingOf(s: Setup, y: State, way: number, pull: number): Ending | null {
  if (y[0] <= NEAR_M + 1e-9) return way ? "pencil" : "held";
  if (-y[4] >= FLOOR_SHARE * s.string_m - 1e-9) return "floor";
  return pull <= 0 || y[1] <= 0 ? "loose" : null;
}

/** The two let go, step by step, to the end. */
export function run(s: Setup): Run {
  checkSetup(s);
  let y: State = [s.string_m, startAngle(s), 0, 0, 0, 0, 0];
  let way = -1;
  let t = 0;
  let stop: number | null = null;
  const moments = [momentOf(s, t, y, way)];
  let ending: Ending | null = null;
  while (ending === null && t < LONGEST_S) {
    const dt = Math.min(STEP_S, STEP_RAD / Math.max(Math.abs(y[2]), 1e-9), LONGEST_S - t);
    let after = step(s, y, way, dt);
    const { share, still } = cut(s, y, after, way);
    if (share < 1) after = step(s, y, way, share * dt);
    // At a standstill, all but the rounding: the string sticks, or slips the way it is pulled.
    if (way === 0 || still || after[3] * way < 0) {
      if (way !== 0 && stop === null) stop = moments.length;
      after = [after[0], after[1], after[2], 0, after[4], after[5], after[6]];
      way = wayOf(s, after);
    }
    y = after;
    t += share * dt;
    const now = momentOf(s, t, y, way);
    moments.push(now);
    ending = endingOf(s, y, way, now.nut_pull_n);
  }
  return { moments, ending: ending ?? "time", stop };
}

/** The moment `tS` after the start, between two steps in proportion; before the start and after the end the nearest. */
export function at(r: Run, tS: number): Moment {
  if (!Number.isFinite(tS)) throw new Error("t_s must be a number");
  const { moments } = r;
  // The first moment after `tS`.
  let low = 0;
  let high = moments.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (moments[middle].t_s <= tS) low = middle + 1;
    else high = middle;
  }
  if (low === 0) return moments[0];
  if (low === moments.length) return moments[moments.length - 1];
  const [a, b] = [moments[low - 1], moments[low]];
  const part = (tS - a.t_s) / (b.t_s - a.t_s);
  const between = (key: keyof Moment) => a[key] + (b[key] - a[key]) * part;
  return {
    t_s: between("t_s"),
    free_m: between("free_m"),
    angle_rad: between("angle_rad"),
    spin_rad_s: between("spin_rad_s"),
    drop_m: between("drop_m"),
    sink_m_s: between("sink_m_s"),
    nut_pull_n: between("nut_pull_n"),
    holds_n: between("holds_n"),
    heat_j: between("heat_j"),
    air_j: between("air_j"),
  };
}

/** The page's numbers of the run `r` of `s`. */
export function figures(s: Setup, r: Run): Figures {
  const last = r.moments[r.moments.length - 1];
  const then = r.stop === null ? last : r.moments[r.stop];
  const mug = s.mug_g / 1000;
  const floor = FLOOR_SHARE * s.string_m;
  const speed = Math.hypot(then.sink_m_s, then.free_m * then.spin_rad_s);
  const radius = s.rod_mm / 2000;
  const height = (free: number, angle: number) => radius * Math.sin(angle) + free * Math.cos(angle);
  const risen = height(then.free_m, then.angle_rad) - height(s.string_m, startAngle(s));
  const half = NUT_KG * Math.exp(s.mu * Math.PI);
  return {
    ending: r.ending,
    end_s: last.t_s,
    turns: last.angle_rad / TURN,
    deepest_m: r.moments.reduce((most, m) => Math.max(most, m.drop_m), 0),
    stop_s: r.stop === null ? null : then.t_s,
    brake_s: r.moments.find((m) => m.holds_n >= mug * G)?.t_s ?? null,
    pull_weights: then.nut_pull_n / (NUT_KG * G),
    grip: Math.exp(s.mu * then.angle_rad),
    weight_n: mug * G,
    stop_turns: then.angle_rad / TURN,
    nut_m_s: speed,
    given_j: mug * G * then.drop_m,
    nut_j: NUT_KG * (speed ** 2 / 2 + G * risen),
    mug_j: (mug * then.sink_m_s ** 2) / 2,
    heat_j: then.heat_j,
    air_j: then.air_j,
    alone_turns: s.mu > 0 ? Math.log(mug / NUT_KG) / (TURN * s.mu) : null,
    plain_s: Math.sqrt((2 * floor * (mug + half)) / (G * (mug - half))),
  };
}
