/**
 * The pulse in the artery, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/windkessel.py` — Frank's two-element
 * Windkessel (or three, with the aorta's characteristic impedance) driven by a
 * half sine of 0.3 s, solved beat by beat in closed form; the steady beat as
 * the beat map's fixed point, the beats from an empty aorta, its lowest and
 * highest pressure halved on a grid, its mean by Simpson's rule — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the heart beats at sixty frames a second while the reader moves
 * four sliders, and every beat is a new closed form from where the last one
 * left the pressure. Not ported: the page's start, which comes with the
 * defaults, and the textbook's 120/80, which only the prose quotes. A change to
 * the model is made in Python first.
 */

export const EJECTION_S = 0.3;
export const CHARACTERISTIC_SHARE = 0.06;
export const RATE_BPM = 75.0;
export const STROKE_ML = 70.0;
export const RESISTANCE = 1.08;
export const COMPLIANCE = 1.1;
export const AGE_RESISTANCE = 1.15;
export const AGE_COMPLIANCE = 2.0;
export const DECAY_K = 0.64;
export const LEAST_RATE = 40.0;
export const MOST_RATE = 150.0;
export const LEAST_STROKE = 10.0;
export const MOST_STROKE = 150.0;
export const LEAST_COMPLIANCE = 0.1;
export const MOST_COMPLIANCE = 5.0;
export const LEAST_RESISTANCE = 0.3;
export const MOST_RESISTANCE = 3.0;
export const MOST_PRESSURE = 10000.0;
export const SCAN = 600;
export const HALVINGS = 60;
export const SLICES = 1000;
export const SETTLED = 0.01;

/** The engine's `Heart`: beats a minute, mL a stroke, mL/mmHg, mmHg·s/mL, three elements or two. */
export interface Heart {
  rate: number;
  stroke: number;
  compliance: number;
  resistance: number;
  three: boolean;
}

/** The engine's `Extremes`. */
export interface Extremes {
  low_s: number;
  low: number;
  high_s: number;
  high: number;
}

/** The engine's `HeartFigures`. */
export interface HeartFigures {
  period_s: number;
  peak_flow: number;
  output_l_min: number;
  peripheral: number;
  characteristic: number;
  tau_s: number;
  half_s: number;
  start: number;
  diastolic: number;
  systolic: number;
  pulse: number;
  mean: number;
  mean_by_resistance: number;
  mean_position: number;
  stored_ml: number;
  stored_share: number;
  during_ejection_ml: number;
  last_outflow: number;
  rigid_peak: number;
  sv_over_pp: number;
  overestimate: number;
  tau_estimate_s: number;
  first_start: number;
  settle_beats: number;
  skip_low: number;
}

const between = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;

/** The engine's `Heart.__post_init__`. */
function checkHeart(h: Heart): void {
  if (!between(h.rate, LEAST_RATE, MOST_RATE)) throw new Error("the heart beats 40 to 150 times a minute");
  if (!between(h.stroke, LEAST_STROKE, MOST_STROKE)) throw new Error("a stroke is 10 to 150 mL");
  if (!between(h.compliance, LEAST_COMPLIANCE, MOST_COMPLIANCE)) throw new Error("the compliance is 0.1 to 5 mL/mmHg");
  if (!between(h.resistance, LEAST_RESISTANCE, MOST_RESISTANCE))
    throw new Error("the resistance is 0.3 to 3 mmHg·s/mL");
  if (typeof h.three !== "boolean") throw new Error("the Windkessel has three elements or two");
}

/** `T = 60/rate`, seconds. */
export function periodS(h: Heart): number {
  checkHeart(h);
  return 60 / h.rate;
}

/** `Q₀ = π·SV/(2·T_s)`, mL/s. */
export function peakFlow(h: Heart): number {
  return (Math.PI * h.stroke) / (2 * EJECTION_S);
}

/** The resistance the Windkessel drains through: `R`, or `R/1.06` with three elements. */
export function peripheral(h: Heart): number {
  return h.three ? h.resistance / (1 + CHARACTERISTIC_SHARE) : h.resistance;
}

/** `Z_c`: 6 % of the peripheral resistance with three elements, none with two. */
export function characteristic(h: Heart): number {
  return h.three ? (h.resistance * CHARACTERISTIC_SHARE) / (1 + CHARACTERISTIC_SHARE) : 0.0;
}

/** `τ = R·C`, seconds. */
export function tauS(h: Heart): number {
  return peripheral(h) * h.compliance;
}

function checkTime(h: Heart, t: number): void {
  if (!(Number.isFinite(t) && 0 <= t && t <= periodS(h))) throw new Error("a moment lies within its beat");
}

function checkStart(p0: number): void {
  if (!between(p0, 0, MOST_PRESSURE)) throw new Error("a beat starts at naught to 10000 mmHg");
}

/** `Q(t) = Q₀·sin(π·t/T_s)` while the valve is open; naught after it and through a skipped beat. */
export function inflow(h: Heart, t: number, skipped = false): number {
  checkTime(h, t);
  if (skipped || t >= EJECTION_S) return 0.0;
  return peakFlow(h) * Math.sin((Math.PI * t) / EJECTION_S);
}

/** `dQ/dt` within the ejection. */
function inflowSlope(h: Heart, t: number): number {
  const w = Math.PI / EJECTION_S;
  return peakFlow(h) * w * Math.cos(w * t);
}

/** `P_c`, `t` seconds into a beat that starts at `p0`: the closed form through
 *  the ejection, the decay from the valve's closing after it. */
export function windkessel(h: Heart, p0: number, t: number, skipped = false): number {
  checkStart(p0);
  checkTime(h, t);
  const tau = tauS(h);
  if (skipped) return p0 * Math.exp(-t / tau);
  const w = Math.PI / EJECTION_S;
  const gain = peakFlow(h) / h.compliance / (1 / tau ** 2 + w ** 2);
  const ejecting = (s: number) => {
    const decay = Math.exp(-s / tau);
    return p0 * decay + gain * (Math.sin(w * s) / tau - w * Math.cos(w * s) + w * decay);
  };
  if (t <= EJECTION_S) return ejecting(t);
  return ejecting(EJECTION_S) * Math.exp(-(t - EJECTION_S) / tau);
}

/** `P = P_c + Z_c·Q`, mmHg. */
export function pressure(h: Heart, p0: number, t: number, skipped = false): number {
  return windkessel(h, p0, t, skipped) + characteristic(h) * inflow(h, t, skipped);
}

/** `P_c/R`: what flows on into the small vessels, mL/s. */
export function outflow(h: Heart, p0: number, t: number, skipped = false): number {
  return windkessel(h, p0, t, skipped) / peripheral(h);
}

/** What has flowed on since the beat began, mL: `∫Q − C·(P_c(t) − p0)`. */
export function drainedMl(h: Heart, p0: number, t: number, skipped = false): number {
  let came = 0.0;
  if (!skipped) came = t >= EJECTION_S ? h.stroke : (h.stroke * (1 - Math.cos((Math.PI * t) / EJECTION_S))) / 2;
  return came - h.compliance * (windkessel(h, p0, t, skipped) - p0);
}

/** `P_c` at the beat's end, where the next begins. */
export function endOfBeat(h: Heart, p0: number, skipped = false): number {
  return windkessel(h, p0, periodS(h), skipped);
}

/** `P*`: the start the beat comes back to, the beat map's fixed point. */
export function steadyStart(h: Heart): number {
  const tau = tauS(h);
  const w = Math.PI / EJECTION_S;
  const gain = (peakFlow(h) * w) / h.compliance / (1 / tau ** 2 + w ** 2);
  const rest = periodS(h) - EJECTION_S;
  return (gain * (1 + Math.exp(-EJECTION_S / tau)) * Math.exp(-rest / tau)) / -Math.expm1(-periodS(h) / tau);
}

/** The pressure at the start of each of `beats` beats from `p0`, and at the end
 *  of the last; the beats numbered in `skipped` (from naught) without a stroke. */
export function starts(h: Heart, p0: number, beats: number, skipped: readonly number[] = []): number[] {
  if (!(Number.isInteger(beats) && 0 <= beats && beats <= 1000)) throw new Error("naught to 1000 beats");
  const out = [p0];
  for (let n = 0; n < beats; n++) out.push(endOfBeat(h, out[out.length - 1], skipped.includes(n)));
  return out;
}

/** The beats from an empty aorta until one starts within 1 % of the steady start. */
export function settleBeats(h: Heart): number {
  let left = 1.0;
  const shrink = Math.exp(-periodS(h) / tauS(h));
  let n = 0;
  while (left > SETTLED) {
    left *= shrink;
    n += 1;
  }
  return n;
}

/** `dP/dt` within the ejection: `(Q − P_c/R)/C + Z_c·dQ/dt`. */
function slope(h: Heart, p0: number, t: number): number {
  const q = peakFlow(h) * Math.sin((Math.PI * t) / EJECTION_S);
  return (q - windkessel(h, p0, t) / peripheral(h)) / h.compliance + characteristic(h) * inflowSlope(h, t);
}

/** Where `dP/dt` changes sign between `lo` and `hi`, halved. */
function turn(h: Heart, p0: number, lo: number, hi: number, low: boolean): number {
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (slope(h, p0, mid) < 0 === low) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The first grid step from `from` at which `test` holds of the slope. */
function firstOn(h: Heart, p0: number, grid: number[], from: number, test: (s: number) => boolean): number {
  for (let i = from; i <= SCAN; i++) if (test(slope(h, p0, grid[i]))) return i;
  throw new Error("no turn within the ejection");
}

/** The steady beat's diastolic and systolic pressure, where `dP/dt` turns. */
export function extremes(h: Heart): Extremes {
  const p0 = steadyStart(h);
  const grid = Array.from({ length: SCAN + 1 }, (_, k) => (EJECTION_S * k) / SCAN);
  let lowS = 0.0;
  let k = 0;
  if (slope(h, p0, 0.0) < 0) {
    k = firstOn(h, p0, grid, 1, (s) => s >= 0);
    lowS = turn(h, p0, grid[k - 1], grid[k], true);
  }
  k = firstOn(h, p0, grid, Math.max(k, 1), (s) => s < 0);
  const highS = turn(h, p0, grid[k - 1], grid[k], false);
  return { low_s: lowS, low: pressure(h, p0, lowS), high_s: highS, high: pressure(h, p0, highS) };
}

/** The beat's mean pressure by Simpson's rule, ejection and rest apart. */
export function meanPressure(h: Heart, p0: number): number {
  const simpson = (a: number, b: number) => {
    const step = (b - a) / SLICES;
    let total = pressure(h, p0, a) + pressure(h, p0, b);
    for (let i = 1; i < SLICES; i++) total += (i % 2 ? 4 : 2) * pressure(h, p0, a + i * step);
    return (total * step) / 3;
  };
  return (simpson(0.0, EJECTION_S) + simpson(EJECTION_S, periodS(h))) / periodS(h);
}

/** The page's numbers for the heart `h`. */
export function figures(h: Heart): HeartFigures {
  const p0 = steadyStart(h);
  const ext = extremes(h);
  const mean = meanPressure(h, p0);
  const pulse = ext.high - ext.low;
  const output = h.rate * h.stroke;
  const stored = h.compliance * (windkessel(h, p0, EJECTION_S) - p0);
  const svOverPp = h.stroke / pulse;
  const first = starts(h, 0.0, 1);
  return {
    period_s: periodS(h),
    peak_flow: peakFlow(h),
    output_l_min: output / 1000,
    peripheral: peripheral(h),
    characteristic: characteristic(h),
    tau_s: tauS(h),
    half_s: tauS(h) * Math.log(2),
    start: p0,
    diastolic: ext.low,
    systolic: ext.high,
    pulse,
    mean,
    mean_by_resistance: (output / 60) * h.resistance,
    mean_position: (mean - ext.low) / pulse,
    stored_ml: stored,
    stored_share: stored / h.stroke,
    during_ejection_ml: drainedMl(h, p0, EJECTION_S),
    last_outflow: outflow(h, p0, periodS(h)),
    rigid_peak: h.resistance * peakFlow(h),
    sv_over_pp: svOverPp,
    overestimate: svOverPp / h.compliance - 1,
    tau_estimate_s: (DECAY_K * periodS(h) * mean) / pulse,
    first_start: first[first.length - 1],
    settle_beats: settleBeats(h),
    skip_low: endOfBeat(h, p0, true),
  };
}
