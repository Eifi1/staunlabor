/**
 * The light weight holds up the heavy one, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/swinging_atwood.py` — the run of the two weights from the moment the light one is let go, any
 * moment of it, its figures, and the weight that balances a swing — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and lets go, and the drawing and the charts follow at once; a run is computed as a whole, in
 * some thousand steps, and then played. A change to the model is made in Python first.
 */

const G = 9.81;
/** The light weight, g. */
export const LIGHT_G = 100;
/** Both sides of the string together, from pulley to weight, m. */
export const ROPE_M = 1.2;
const NEAR_M = 0.04;
const TOP_M = 0.1;
const STEP_S = 2e-3;
const STEP_RAD = 0.02;
const LONGEST_S = 15;
const RATIO_MOST = 4;
const HALVINGS = 30;

/** Pulley: the light weight has come to its pulley. Top: the heavy one has. Time: neither has, for as long as the page computes. */
type Ending = "pulley" | "top" | "time";

/** The engine's `Setup`: the heavy weight, g; the angle of release from straight down, degrees; the string to the light weight, m. */
export interface Setup {
  heavy_g: number;
  angle_deg: number;
  string_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  string_m: number;
  angle_rad: number;
  spin_rad_s: number;
  sink_m_s: number;
  pull: number;
}

/** The engine's `Run`. */
export interface Run {
  moments: readonly Moment[];
  ending: Ending;
}

/** The engine's `Figures`. */
interface Figures {
  end_s: number;
  deepest_m: number;
  highest_m: number;
  most_pull: number;
  mean_pull: number;
  room_m: number;
  hanging_s: number;
  balance_g: number;
}

/** The string to the light weight, its change a second, the angle, the angle's change a second. */
type State = readonly [number, number, number, number];

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("heavy_g", s.heavy_g, 110, 400);
  within("angle_deg", s.angle_deg, 0, 120);
  within("string_m", s.string_m, 0.3, 0.7);
}

const radians = (degrees: number) => degrees * (Math.PI / 180);

function slopes(ratio: number, y: State): State {
  const [r, v, angle, spin] = y;
  const out = (r * spin * spin + G * (Math.cos(angle) - ratio)) / (ratio + 1);
  return [v, out, spin, (-2 * v * spin - G * Math.sin(angle)) / r];
}

const along = (y: State, k: State, by: number): State => [
  y[0] + by * k[0],
  y[1] + by * k[1],
  y[2] + by * k[2],
  y[3] + by * k[3],
];

function step(ratio: number, y: State, dt: number): State {
  const k1 = slopes(ratio, y);
  const k2 = slopes(ratio, along(y, k1, dt / 2));
  const k3 = slopes(ratio, along(y, k2, dt / 2));
  const k4 = slopes(ratio, along(y, k3, dt));
  const mean = (i: 0 | 1 | 2 | 3) => (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6;
  return along(y, [mean(0), mean(1), mean(2), mean(3)], dt);
}

function momentOf(ratio: number, t: number, y: State): Moment {
  return {
    t_s: t,
    string_m: y[0],
    angle_rad: y[2],
    spin_rad_s: y[3],
    // From nought, or a weight at rest would sink with −0.
    sink_m_s: 0 - y[1],
    pull: ratio * (1 + slopes(ratio, y)[1] / G),
  };
}

const longestStep = (y: State) => Math.min(STEP_S, STEP_RAD / Math.max(Math.abs(y[3]), 1e-9));

/** The light weight let go, step by step, to the end; a pulley is met by a shortened last step. */
export function run(s: Setup): Run {
  checkSetup(s);
  const ratio = s.heavy_g / LIGHT_G;
  const far = ROPE_M - TOP_M;
  let y: State = [s.string_m, 0, radians(s.angle_deg), 0];
  let t = 0;
  const moments = [momentOf(ratio, t, y)];
  let ending: Ending = "time";
  while (ending === "time" && t < LONGEST_S) {
    let dt = Math.min(longestStep(y), LONGEST_S - t);
    let after = step(ratio, y, dt);
    if (after[0] <= NEAR_M || after[0] >= far) {
      ending = after[0] <= NEAR_M ? "pulley" : "top";
      const goal = ending === "pulley" ? NEAR_M : far;
      dt *= (goal - y[0]) / (after[0] - y[0]);
      after = step(ratio, y, dt);
    }
    y = after;
    t += dt;
    moments.push(momentOf(ratio, t, y));
  }
  return { moments, ending };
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
    string_m: between("string_m"),
    angle_rad: between("angle_rad"),
    spin_rad_s: between("spin_rad_s"),
    sink_m_s: between("sink_m_s"),
    pull: between("pull"),
  };
}

/** How fast the string gets longer as the light weight, let go at `angle` on a string of 1 m, first passes the lowest point; if it comes
 *  to the pulley before, there, below nought. */
function speedBelow(ratio: number, angle: number): number {
  let y: State = [1, 0, angle, 0];
  while (y[2] > 0) {
    const after = step(ratio, y, longestStep(y));
    if (after[0] <= NEAR_M) return after[1];
    if (after[2] <= 0) return y[1] + ((after[1] - y[1]) * y[2]) / (y[2] - after[2]);
    y = after;
  }
  return y[1];
}

/** The ratio of the weights for which the light one, let go at `angleDeg`, swings to and fro on one path. */
export function balance(angleDeg: number): number {
  within("angle_deg", angleDeg, 0, 120);
  if (angleDeg === 0) return 1;
  let low = 1;
  let high = RATIO_MOST;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (speedBelow(middle, radians(angleDeg)) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers of the run `r` of `s`. */
export function figures(s: Setup, r: Run): Figures {
  const m = r.moments;
  let last = m.length - 1;
  while (last > 0 && !(m[last - 1].sink_m_s * m[last].sink_m_s < 0)) last--;
  // The heavy weight never stood still: to the end.
  if (last === 0) last = m.length - 1;
  let total = 0;
  for (let k = 1; k <= last; k++) total += ((m[k].t_s - m[k - 1].t_s) * (m[k].pull + m[k - 1].pull)) / 2;
  let [nearest, furthest, most] = [m[0].string_m, m[0].string_m, m[0].pull];
  for (const { string_m, pull } of m) {
    nearest = Math.min(nearest, string_m);
    furthest = Math.max(furthest, string_m);
    most = Math.max(most, pull);
  }
  const room = s.string_m - NEAR_M;
  return {
    end_s: m[m.length - 1].t_s,
    deepest_m: s.string_m - nearest,
    highest_m: furthest - s.string_m,
    most_pull: most,
    mean_pull: total / m[last].t_s,
    room_m: room,
    hanging_s: Math.sqrt((2 * room * (s.heavy_g + LIGHT_G)) / (G * (s.heavy_g - LIGHT_G))),
    balance_g: LIGHT_G * balance(s.angle_deg),
  };
}
