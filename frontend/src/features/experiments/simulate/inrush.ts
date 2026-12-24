/**
 * The bulb at switching on, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/filament_inrush.py` — the wire and its thin
 * place heated by the current and cooled by their glow, when the thin place melts, how
 * thin it may be at this start and in steady light, and how fast it wears — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the wire warms while the reader watches, and the curves follow the sliders
 * at once. Runge–Kutta with a step that shortens while something warms fast, some
 * thousand steps a run. The light is Planck's (`./thermal`) seen by the standard
 * observer (`./colour`), as in Python. A change to the model is made in Python first.
 */

import { tristimulus, WAVELENGTHS_NM } from "./colour";
import { rk4 } from "./numerics";
import { spectralRadiance } from "./thermal";

export const VOLTS = 120.0;
export const ROOM_K = 293.0;
export const MELTS_K = 3695.0;
export const RESISTANCE_POWER = 1.214;
export const EMISSIVITY = 6.89e-5;
export const EMISSIVITY_POWER = 1.0748;
export const STEFAN = 5.670374419e-8;
export const DENSITY = 1.93e4;
export const CAPACITY = [45.2268, 310.0, 4.5549e-3, 5.77874e-10] as const;
export const VAPOUR_K = 774_000 / 8.31446261815324;
export const LIT = 0.9;
export const MOST_THINNER = 0.5;
export const STEPS = 1000;
export const STEP_K = 8.0;
export const HALVINGS = 16;
export const CHART_STEP = 0.02;
export const CHART_POINTS = 21;

/** The engine's `Lamp`: the wire, its heat in steady light, its shadow factor, the time shown. */
interface Lamp {
  length_m: number;
  diameter_m: number;
  hot_k: number;
  shadow: number;
  span_s: number;
}

const LAMPS: Readonly<Record<number, Lamp>> = {
  10: { length_m: 0.4318, diameter_m: 16.26e-6, hot_k: 2338.0, shadow: 0.93, span_s: 0.15 },
  100: { length_m: 0.47498, diameter_m: 60.96e-6, hot_k: 2814.0, shadow: 0.88, span_s: 0.3 },
  500: { length_m: 0.87376, diameter_m: 180.34e-6, hot_k: 2903.0, shadow: 0.68, span_s: 1.0 },
  1000: { length_m: 1.016, diameter_m: 279.4e-6, hot_k: 2990.0, shadow: 0.66, span_s: 1.5 },
};

/** The lamps' rated powers, W. */
export const POWERS = [10, 100, 500, 1000] as const;

/** The engine's `Setup`: the lamp, the share of the diameter the thin place has lost, the
 *  voltage's rise, s, and how hot the wire is before, K. */
export interface Setup {
  power_w: number;
  thinner: number;
  ramp_s: number;
  start_k: number;
}

/** Time, s; the wire's temperature and the thin place's, K. */
type Point = readonly [number, number, number];

/** The engine's `Run`. */
export interface Run {
  points: readonly Point[];
  melts_s: number | null;
}

/** The engine's `InrushFigures`. */
export interface InrushFigures {
  cold_ohm: number;
  hot_ohm: number;
  peak_a: number;
  steady_a: number;
  steady_k: number;
  spot_steady_k: number;
  spot_peak_k: number;
  spot_peak_s: number;
  wire_then_k: number;
  melts_s: number | null;
  lit_s: number | null;
  limit: number;
  steady_limit: number;
  peak_wear: number;
  steady_wear: number;
  life: number;
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.power_w in LAMPS)) throw new Error("the lamp has 10, 100, 500 or 1000 watts");
  if (!within(s.thinner, 0, MOST_THINNER)) {
    throw new Error("the thin place has lost naught to half of its diameter");
  }
  if (!within(s.ramp_s, 0, 2)) throw new Error("the voltage rises within naught to 2 s");
  if (!within(s.start_k, ROOM_K, 2000)) throw new Error("the filament is 293 to 2000 K hot before");
}

const surfaceM2 = (lamp: Lamp) => Math.PI * lamp.diameter_m * lamp.length_m;

const massKg = (lamp: Lamp) => ((Math.PI * lamp.diameter_m ** 2) / 4) * lamp.length_m * DENSITY;

/** `(T/T₀)^1.214`: the resistance, the cold one taken as 1. */
const warmth = (tK: number) => (tK / ROOM_K) ** RESISTANCE_POWER;

const coldOhm = (powerW: number) => VOLTS ** 2 / powerW / warmth(LAMPS[powerW].hot_k);

function capacity(tK: number): number {
  const [gas, debye, a, b] = CAPACITY;
  return 3 * gas * (1 - debye ** 2 / (20 * tK ** 2)) + 2 * a * tK + 4 * b * tK ** 3;
}

/** `σ·ε(T)·δ·A·T⁴`: what the whole wire sends out, W. */
const shoneW = (lamp: Lamp, tK: number) =>
  STEFAN * EMISSIVITY * tK ** (4 + EMISSIVITY_POWER) * lamp.shadow * surfaceM2(lamp);

function steadyK(powerW: number): number {
  const heat = (VOLTS ** 2 / coldOhm(powerW)) * ROOM_K ** RESISTANCE_POWER;
  return (heat / shoneW(LAMPS[powerW], 1)) ** (1 / (4 + EMISSIVITY_POWER + RESISTANCE_POWER));
}

const SPOT_POWER = 4 + EMISSIVITY_POWER - RESISTANCE_POWER;

const steadySpotK = (s: Setup) => steadyK(s.power_w) * (1 - s.thinner) ** (-3 / SPOT_POWER);

const steadyLimit = (powerW: number) => 1 - (steadyK(powerW) / MELTS_K) ** (SPOT_POWER / 3);

/** The current at the time `tS` with the wire at `tK`, A. */
export function currentA(s: Setup, tS: number, tK: number): number {
  const volts = s.ramp_s > 0 ? VOLTS * Math.min(1, tS / s.ramp_s) : VOLTS;
  return volts / (coldOhm(s.power_w) * warmth(tK));
}

/** The time the page watches this start, s. */
export const spanS = (s: Setup) => LAMPS[s.power_w].span_s + s.ramp_s;

/** Wire and thin place, step by step, until the time shown is over; once the thin place
 *  has melted the circuit is open and the wire only cools. */
export function switchOn(s: Setup): Run {
  checkSetup(s);
  const lamp = LAMPS[s.power_w];
  const r0 = coldOhm(s.power_w);
  const mass = massKg(lamp);
  const d = 1 - s.thinner;
  let whole = false;

  const rates = (t: number, [wire, spot]: readonly number[]): number[] => {
    const amps = whole ? 0 : currentA(s, t, wire);
    const warm = (amps ** 2 * r0 * warmth(wire) - shoneW(lamp, wire)) / (mass * capacity(wire));
    const heat = (amps ** 2 * r0 * warmth(spot)) / d ** 2 - d * shoneW(lamp, spot);
    return [warm, heat / (mass * d ** 2 * capacity(spot))];
  };

  const span = spanS(s);
  let t = 0;
  let y: readonly number[] = [s.start_k, s.start_k];
  const points: Point[] = [[t, y[0], y[1]]];
  let melts: number | null = null;
  while (t < span) {
    const [warm, heat] = rates(t, y);
    const fastest = whole ? Math.abs(warm) : Math.max(Math.abs(warm), Math.abs(heat));
    let h = Math.min(span / STEPS, fastest > 0 ? STEP_K / fastest : span, span - t);
    let after = rk4(rates, t, y, h);
    if (whole) {
      after = [after[0], MELTS_K];
    } else if (after[1] >= MELTS_K) {
      // The moment between the two steps, on a straight line.
      const part = (MELTS_K - y[1]) / (after[1] - y[1]);
      h = part * h;
      after = [y[0] + part * (after[0] - y[0]), MELTS_K];
      whole = true;
      melts = t + h;
    }
    // The last step lands on the end, whatever the sum's last bits are.
    t = h === span - t ? span : t + h;
    y = after;
    points.push([t, y[0], y[1]]);
  }
  return { points, melts_s: melts };
}

const luminance = (tK: number) => tristimulus(WAVELENGTHS_NM.map((nm) => spectralRadiance(nm * 1e-9, tK) * 1e-9))[1];

/** The light at `tK`, the lamp's full light taken as 1. */
export const lightShare = (powerW: number, tK: number) => luminance(tK) / luminance(steadyK(powerW));

/** When the wire has 90 % of its light, s; none if it burns through first. */
function litS(s: Setup, run: Run): number | null {
  let low = ROOM_K;
  let high = steadyK(s.power_w);
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (lightShare(s.power_w, mid) < LIT) low = mid;
    else high = mid;
  }
  for (let k = 1; k < run.points.length; k++) {
    const [t0, k0] = run.points[k - 1];
    const [t1, k1] = run.points[k];
    if (k0 < high && high <= k1) return t0 + ((high - k0) / (k1 - k0)) * (t1 - t0);
  }
  return null;
}

/** How many times as fast tungsten evaporates at `tK` as at `thanK`. */
const wear = (tK: number, thanK: number) => Math.exp(VAPOUR_K * (1 / thanK - 1 / tK));

function limitOf(s: Setup): number {
  let low = 0;
  let high = MOST_THINNER;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (switchOn({ ...s, thinner: mid }).melts_s === null) low = mid;
    else high = mid;
  }
  return low;
}

/** For places ever thinner: the hottest at this start and in steady light, K. */
export function chart(s: Setup): [number, number, number][] {
  return Array.from({ length: CHART_POINTS }, (_, k) => {
    const there = { ...s, thinner: k * CHART_STEP };
    const hottest = switchOn(there).points.reduce((top, [, , spot]) => Math.max(top, spot), 0);
    return [there.thinner, hottest, steadySpotK(there)];
  });
}

export function figures(s: Setup): InrushFigures {
  const run = switchOn(s);
  const hot = steadyK(s.power_w);
  const spot = steadySpotK(s);
  const peak = run.points.reduce((top, point) => (point[2] > top[2] ? point : top));
  const { melts_s } = run;
  const closed = run.points.filter(([t]) => melts_s === null || t <= melts_s);
  const steadyWear = wear(spot, hot);
  return {
    cold_ohm: coldOhm(s.power_w),
    hot_ohm: coldOhm(s.power_w) * warmth(hot),
    peak_a: closed.reduce((top, [t, wire]) => Math.max(top, currentA(s, t, wire)), 0),
    steady_a: currentA(s, s.ramp_s, hot),
    steady_k: hot,
    spot_steady_k: spot,
    spot_peak_k: peak[2],
    spot_peak_s: peak[0],
    wire_then_k: peak[1],
    melts_s,
    lit_s: litS(s, run),
    limit: limitOf(s),
    steady_limit: steadyLimit(s.power_w),
    peak_wear: wear(peak[2], hot),
    steady_wear: steadyWear,
    life: (1 - s.thinner) / steadyWear,
  };
}
