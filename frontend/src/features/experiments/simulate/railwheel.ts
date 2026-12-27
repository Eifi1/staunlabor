/**
 * The wheel that steers itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/railway_wheelset.py` — the path of a
 * cone-shaped pair of wheels along a straight track and round a bend, stopped by its
 * flanges, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the chart and the figures follow every slider at once.
 * Each step is the exact solution over 10 cm, so there is no integrator. Not
 * ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

const SPACING_M = 1.5;
export const RUN_M = 150;
export const ENTRY_M = 20;
export const STEP_M = 0.1;
const SWING_M = 0.005;
const STEPS = 1500;
const ENTRY_STEPS = 200;
const TOUCH_M = 1e-12;

/** The engine's `Setup`: the taper, the wheels' radius, the flanges' play, the track, the bend's radius and the start
 *  off the middle, to the bend's outside, in metres. */
export interface Setup {
  taper: number;
  radius_m: number;
  play_m: number;
  track: "bend" | "straight";
  bend_m: number;
  start_m: number;
}

/** The engine's `Run`: the offset every `STEP_M`, and where a flange first touches. */
export interface Run {
  offsets: number[];
  contact_m: number | null;
}

/** The engine's `RailwheelFigures`. */
export interface RailwheelFigures {
  wave_m: number | null;
  frequency_hz: number | null;
  shake_ms2: number | null;
  balance_m: number | null;
  difference_m: number;
  tightest_m: number | null;
  largest_m: number;
  contact_m: number | null;
  held: boolean;
}

const within = (value: number, low: number, high: number) => Number.isFinite(value) && value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.taper, -0.5, 0.5)) throw new Error("the taper is at most a half, either way");
  if (!within(s.radius_m, 0.1, 1)) throw new Error("the wheels have a radius of 0.1 to 1 m");
  if (!within(s.play_m, 0.001, 0.02)) throw new Error("the flanges leave a play of 1 to 20 mm");
  if (s.track !== "bend" && s.track !== "straight") throw new Error("the track is a bend or straight");
  if (!within(s.bend_m, 50, 100_000)) throw new Error("the bend has a radius of 50 m to 100 km");
  if (!within(s.start_m, -s.play_m, s.play_m)) throw new Error("the pair starts within the flanges' play");
}

const steering = (s: Setup) => (2 * s.taper) / (SPACING_M * s.radius_m);
const curvature = (s: Setup) => (s.track === "bend" ? 1 / s.bend_m : 0);

/** One step, exactly: a swing about `bend / c`, a parabola for a cylinder, running away for `c < 0`. */
function roll(y: number, slope: number, c: number, bend: number): [number, number] {
  const h = STEP_M;
  if (c === 0) return [y + slope * h + (bend * h * h) / 2, slope + bend * h];
  const middle = bend / c;
  const k = Math.sqrt(Math.abs(c));
  const off = y - middle;
  if (c > 0) {
    const [cos, sin] = [Math.cos(k * h), Math.sin(k * h)];
    return [middle + off * cos + (slope / k) * sin, slope * cos - off * k * sin];
  }
  const [cosh, sinh] = [Math.cosh(k * h), Math.sinh(k * h)];
  return [middle + off * cosh + (slope / k) * sinh, slope * cosh + off * k * sinh];
}

export function run(s: Setup): Run {
  checkSetup(s);
  const c = steering(s);
  const bend = curvature(s);
  let y = s.start_m;
  let slope = 0;
  const offsets = [y];
  let contact: number | null = null;
  for (let i = 0; i < STEPS; i += 1) {
    [y, slope] = roll(y, slope, c, i >= ENTRY_STEPS ? bend : 0);
    if (Math.abs(y) > s.play_m + TOUCH_M) {
      y = Math.sign(y) * s.play_m;
      slope = 0;
      contact ??= (i + 1) * STEP_M;
    }
    offsets.push(y);
  }
  return { offsets, contact_m: contact };
}

export function figures(s: Setup, speedKmh: number): RailwheelFigures {
  if (!within(speedKmh, 1, 600)) throw new Error("the train runs at 1 to 600 km/h");
  const rolled = run(s);
  const c = steering(s);
  const bend = curvature(s);
  const wave = c > 0 ? (2 * Math.PI) / Math.sqrt(c) : null;
  const frequency = wave === null ? null : speedKmh / 3.6 / wave;
  const balance = c > 0 ? bend / c : null;
  return {
    wave_m: wave,
    frequency_hz: frequency,
    shake_ms2: frequency === null ? null : (2 * Math.PI * frequency) ** 2 * SWING_M,
    balance_m: balance,
    difference_m: SPACING_M * s.radius_m * bend,
    tightest_m: c > 0 ? 1 / (c * s.play_m) : null,
    largest_m: rolled.offsets.reduce((most, y) => Math.max(most, Math.abs(y)), 0),
    contact_m: rolled.contact_m,
    held: rolled.contact_m !== null && (balance === null || balance > s.play_m + TOUCH_M),
  };
}
