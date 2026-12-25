/**
 * The coil that throws sparks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tesla_coil.py` — two tuned circuits
 * that share a little of their magnetic field, followed from the spark on, and
 * what holds without losses in closed form — held to it by `simulate.test.ts`.
 *
 * Why here: a slider asks for a new run of 1200 steps at every move, and the
 * drawing for a moment of it sixty times a second. A change to the model is
 * made in Python first.
 */

export const SECOND_KHZ = 218.7;
const SECOND_PF = 25;
const SECOND_LOSS_PCT = 1;
const BALL_CM = 15;
const BREAKDOWN_KV_CM = 30;
export const VOLTS_KV: readonly [number, number] = [5, 30];
export const FIRST_NF: readonly [number, number] = [5, 100];
export const COUPLINGS: readonly [number, number] = [0.02, 0.6];
export const TUNINGS_PCT: readonly [number, number] = [-30, 30];
export const LOSSES_PCT: readonly [number, number] = [0, 30];
export const SPAN_US = 120;
export const STEPS = 1200;
const TERMS = 14;
const NEWTON = 4;

/** The engine's `Build`: the charge, the first capacitor, the coupling, the first circuit's tuning and its loss. */
export interface Build {
  volts_kv: number;
  first_nf: number;
  coupling: number;
  tuning_pct: number;
  loss_pct: number;
}

/** The engine's `CoilFigures`. */
export interface CoilFigures {
  joules: number;
  gain: number;
  ideal_kv: number;
  first_uh: number;
  second_mh: number;
  low_khz: number;
  high_khz: number;
  handover_us: number;
  tuned_share: number;
  breaks_kv: number;
}

/** The engine's `CoilRun`: `STEPS + 1` moments, `SPAN_US / STEPS` apart. */
export interface CoilRun {
  first_kv: number[];
  second_kv: number[];
  first_share: number[];
  second_share: number[];
  peak_kv: number;
  peak_us: number;
  peak_share: number;
}

type State = readonly [number, number, number, number];
type Rates = readonly [number, number, number, number];

function check(build: Build): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the voltage, kV,", build.volts_kv, VOLTS_KV],
    ["the first capacitor, nF,", build.first_nf, FIRST_NF],
    ["the coupling", build.coupling, COUPLINGS],
    ["the tuning, per cent,", build.tuning_pct, TUNINGS_PCT],
    ["the loss, per cent,", build.loss_pct, LOSSES_PCT],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** Both circuits' angular frequencies and damping rates, per microsecond. */
function ratesOf(build: Build): Rates {
  const second = SECOND_KHZ / 1000;
  const first = second * (1 + build.tuning_pct / 100);
  return [
    2 * Math.PI * first,
    2 * Math.PI * second,
    -Math.log1p(-build.loss_pct / 100) * first,
    -Math.log1p(-SECOND_LOSS_PCT / 100) * second,
  ];
}

/** The engine's `figures`: what follows from the build without following it in time. */
export function figures(build: Build): CoilFigures {
  check(build);
  const [w1, w2] = ratesOf(build);
  const k = build.coupling;
  const gain = Math.sqrt((build.first_nf * 1000) / SECOND_PF);
  // (1 − k²)·λ² − (ω₁² + ω₂²)·λ + ω₁²ω₂² = 0 for λ = ω².
  const both = w1 * w1 + w2 * w2;
  const root = Math.sqrt((w1 * w1 - w2 * w2) ** 2 + (2 * k * w1 * w2) ** 2);
  const low = Math.sqrt((both - root) / (2 * (1 - k * k)));
  const high = Math.sqrt((both + root) / (2 * (1 - k * k)));
  const detuned = (w1 / w2 - w2 / w1) / (2 * k);
  return {
    joules: (build.first_nf * build.volts_kv ** 2) / 2000,
    gain,
    ideal_kv: build.volts_kv * gain,
    first_uh: 1000 / (w1 * w1 * build.first_nf),
    second_mh: 1000 / (w2 * w2 * SECOND_PF),
    low_khz: (1000 * low) / (2 * Math.PI),
    high_khz: (1000 * high) / (2 * Math.PI),
    handover_us: Math.PI / (high - low),
    tuned_share: 1 / Math.sqrt(1 + detuned * detuned),
    breaks_kv: BREAKDOWN_KV_CM * BALL_CM,
  };
}

/** The two equations solved for the accelerations. */
function slope(s: State, [w1, w2, g1, g2]: Rates, k: number): State {
  const a = -2 * g1 * s[2] - w1 * w1 * s[0];
  const b = -2 * g2 * s[3] - w2 * w2 * s[1];
  const d = 1 - k * k;
  return [s[2], s[3], (a - k * b) / d, (b - k * a) / d];
}

/** The state `dt` microseconds on: the series of the matrix's exponential, term by term. */
function advance(s: State, dt: number, rates: Rates, k: number): State {
  let term = s;
  let total = s;
  for (let n = 1; n <= TERMS; n++) {
    const t = slope(term, rates, k);
    term = [(t[0] * dt) / n, (t[1] * dt) / n, (t[2] * dt) / n, (t[3] * dt) / n];
    total = [total[0] + term[0], total[1] + term[1], total[2] + term[2], total[3] + term[3]];
  }
  return total;
}

/** The engine's `run`: from the moment the gap breaks down, all energy in the first capacitor. */
export function run(build: Build): CoilRun {
  const ideal = figures(build).ideal_kv;
  const rates = ratesOf(build);
  const [w1, w2] = rates;
  const k = build.coupling;
  const dt = SPAN_US / STEPS;
  const states: State[] = [[Math.SQRT2 / w1, 0, 0, 0]];
  let at = 0;
  for (let i = 1; i <= STEPS; i++) {
    states.push(advance(states[i - 1], dt, rates, k));
    if (Math.abs(states[i][1]) > Math.abs(states[at][1])) at = i;
  }
  // From the highest reading on to where the voltage stands still, never out of the run.
  let peak = states[at];
  let when = at * dt;
  for (let i = 0; i < NEWTON; i++) {
    const on = Math.min(Math.max(-peak[3] / slope(peak, rates, k)[3], -dt), Math.min(dt, SPAN_US - when));
    peak = advance(peak, on, rates, k);
    when += on;
  }
  const top = (Math.abs(peak[1]) * w2) / Math.SQRT2;
  // The field both coils share, k·y₁′·y₂′, is counted half to each.
  return {
    first_kv: states.map((s) => (build.volts_kv * s[0] * w1) / Math.SQRT2),
    second_kv: states.map((s) => (ideal * s[1] * w2) / Math.SQRT2),
    first_share: states.map((s) => (s[2] * s[2] + k * s[2] * s[3] + (w1 * s[0]) ** 2) / 2),
    second_share: states.map((s) => (s[3] * s[3] + k * s[2] * s[3] + (w2 * s[1]) ** 2) / 2),
    peak_kv: ideal * top,
    peak_us: when,
    peak_share: top * top,
  };
}
