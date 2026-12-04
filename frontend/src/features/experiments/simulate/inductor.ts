/**
 * Current from the Earth's field, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/inductor.py` — the field at
 * Winterthur, the axle's frame and the part of the field it cuts, the coil's
 * voltage at any angle and rate, the needle stepped by Runge–Kutta, its
 * steady swing, and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the crank by hand, and the needle is stepped
 * anew every frame with the hand's angles. There is no route; a change to the
 * physics is made in Python first. Not ported: a run's frames (the test
 * drives `step` frame by frame instead), the flux and the brake at an angle
 * (the checks' and the tests'), and the bounds the server takes.
 */

import { degrees, radians } from "./python";

export const FIELD_NORTH_T = 21464e-9;
export const FIELD_EAST_T = 1390e-9;
export const FIELD_DOWN_T = 43412e-9;
export const MU0 = 4e-7 * Math.PI;
export const COPPER_OHM_M = 1.68e-8;
/** The needle's step: at most this long, s. */
export const STEP_S = 1e-3;
export const MOST_TURNS_PER_S = 20.0;
export const AXLES = ["vertical", "north_south", "east_west", "field"] as const;
export type AxleName = (typeof AXLES)[number];

/** The engine's `Coil`. */
export interface Coil {
  turns: number;
  diameter_m: number;
  wire_diameter_m: number;
}

/** The engine's `Meter`. */
export interface Meter {
  resistance_ohm: number;
  full_scale_a: number;
  period_s: number;
  damping: number;
}

/** The engine's `Axle`: an azimuth from north towards east, and how far that end dips. */
export interface Axle {
  azimuth_deg: number;
  dip_deg: number;
}

export type Vector = [number, number, number];
/** The needle's reading as a share of its full scale, and how fast it moves, 1/s. */
export type Needle = [number, number];
export const AT_REST: Needle = [0, 0];

export function totalT(): number {
  return Math.sqrt(FIELD_NORTH_T ** 2 + FIELD_EAST_T ** 2 + FIELD_DOWN_T ** 2);
}

export function horizontalT(): number {
  return Math.hypot(FIELD_NORTH_T, FIELD_EAST_T);
}

export function inclinationDeg(): number {
  return degrees(Math.atan2(FIELD_DOWN_T, horizontalT()));
}

export function declinationDeg(): number {
  return degrees(Math.atan2(FIELD_EAST_T, FIELD_NORTH_T));
}

export function preset(name: AxleName): Axle {
  if (name === "vertical") return { azimuth_deg: 0.0, dip_deg: 90.0 };
  if (name === "north_south") return { azimuth_deg: 0.0, dip_deg: 0.0 };
  if (name === "east_west") return { azimuth_deg: 90.0, dip_deg: 0.0 };
  return { azimuth_deg: declinationDeg(), dip_deg: inclinationDeg() };
}

const cross = (p: Vector, q: Vector): Vector => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];

const dot = (p: Vector, q: Vector) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

/** `(û, â, b̂)` in north, east and down: the axle, the level across it, `û × â`. */
export function frame(axle: Axle): [Vector, Vector, Vector] {
  const a = radians(axle.azimuth_deg);
  const d = radians(axle.dip_deg);
  const u: Vector = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const across: Vector = [-Math.sin(a), Math.cos(a), 0.0];
  return [u, across, cross(u, across)];
}

const FIELD: Vector = [FIELD_NORTH_T, FIELD_EAST_T, FIELD_DOWN_T];

/** `(B·û, B_a, B_b)`: the field along the axle and its two parts across. */
export function partsT(axle: Axle): [number, number, number] {
  const [u, a, b] = frame(axle);
  return [dot(FIELD, u), dot(FIELD, a), dot(FIELD, b)];
}

export function acrossT(axle: Axle): number {
  const [, ba, bb] = partsT(axle);
  return Math.hypot(ba, bb);
}

export function areaM2(coil: Coil): number {
  return (Math.PI * coil.diameter_m ** 2) / 4;
}

export function coilResistanceOhm(coil: Coil): number {
  const wire = coil.turns * Math.PI * coil.diameter_m;
  return (COPPER_OHM_M * wire) / ((Math.PI * coil.wire_diameter_m ** 2) / 4);
}

export function resistanceOhm(coil: Coil, meter: Meter): number {
  return coilResistanceOhm(coil) + meter.resistance_ohm;
}

export function inductanceH(coil: Coil): number {
  const r = coil.diameter_m / 2;
  const a = coil.wire_diameter_m * Math.sqrt(coil.turns / Math.PI);
  return coil.turns ** 2 * MU0 * r * (Math.log((8 * r) / a) - 1.75);
}

/** `U = N·A·θ̇·(B_a·sin θ − B_b·cos θ)`. */
export function voltageV(coil: Coil, axle: Axle, thetaRad: number, rateRadS: number): number {
  const [, ba, bb] = partsT(axle);
  return coil.turns * areaM2(coil) * rateRadS * (ba * Math.sin(thetaRad) - bb * Math.cos(thetaRad));
}

export function currentA(coil: Coil, meter: Meter, axle: Axle, thetaRad: number, rateRadS: number): number {
  return voltageV(coil, axle, thetaRad, rateRadS) / resistanceOhm(coil, meter);
}

/** The needle after `dtS` in which the crank went evenly from `thetaFrom` to `thetaTo`. */
export function step(
  coil: Coil,
  meter: Meter,
  axle: Axle,
  needle: Needle,
  thetaFrom: number,
  thetaTo: number,
  dtS: number,
): Needle {
  if (dtS < 0) throw new Error("time runs forwards");
  if (dtS === 0) return needle;
  const [, ba, bb] = partsT(axle);
  const rate = (thetaTo - thetaFrom) / dtS;
  const gain = (coil.turns * areaM2(coil) * rate) / (resistanceOhm(coil, meter) * meter.full_scale_a);
  const wn = (2 * Math.PI) / meter.period_s;
  const wn2 = wn * wn;
  const friction = 2 * meter.damping * wn;
  const n = Math.ceil(dtS / STEP_S);
  const h = dtS / n;
  const drive = (theta: number) => gain * (ba * Math.sin(theta) - bb * Math.cos(theta));

  let [s, v] = needle;
  for (let k = 0; k < n; k++) {
    const theta = thetaFrom + rate * (k * h);
    const x0 = drive(theta);
    const xm = drive(theta + rate * (h / 2));
    const x1 = drive(theta + rate * h);
    const a1 = wn2 * (x0 - s) - friction * v;
    const s2 = s + (h / 2) * v;
    const v2 = v + (h / 2) * a1;
    const a2 = wn2 * (xm - s2) - friction * v2;
    const s3 = s + (h / 2) * v2;
    const v3 = v + (h / 2) * a2;
    const a3 = wn2 * (xm - s3) - friction * v3;
    const s4 = s + h * v3;
    const v4 = v + h * a3;
    const a4 = wn2 * (x1 - s4) - friction * v4;
    s = s + (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v = v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
  }
  return [s, v];
}

/** The needle's steady swing for a current of its full scale at the crank's
 *  rate, and its lag behind the current, degrees. */
export function response(meter: Meter, turnsPerS: number): [number, number] {
  const r = turnsPerS * meter.period_s;
  return [1 / Math.hypot(1 - r * r, 2 * meter.damping * r), degrees(Math.atan2(2 * meter.damping * r, 1 - r * r))];
}

/** The engine's `InductorFigures`. */
export interface InductorFigures {
  along_t: number;
  across_t: number;
  area_m2: number;
  coil_resistance_ohm: number;
  resistance_ohm: number;
  peak_voltage_v: number;
  peak_current_a: number;
  swing: number;
  needle_lag_deg: number;
  best_turns_per_s: number;
  best_swing: number;
  brake_n_m: number;
  power_w: number;
  inductance_h: number;
  lag_deg: number;
}

export function figures(coil: Coil, meter: Meter, axle: Axle, turnsPerS: number): InductorFigures {
  if (!(turnsPerS >= 0 && turnsPerS <= MOST_TURNS_PER_S)) throw new Error("the crank turns at most 20 times a second");
  const [along] = partsT(axle);
  const across = acrossT(axle);
  const resistance = resistanceOhm(coil, meter);
  const omega = 2 * Math.PI * turnsPerS;
  const peakV = coil.turns * areaM2(coil) * across * omega;
  const peakA = peakV / resistance;
  const [gain, lag] = response(meter, turnsPerS);
  const best = 1 / meter.period_s;
  const bestA = (coil.turns * areaM2(coil) * across * 2 * Math.PI * best) / resistance;
  const inductance = inductanceH(coil);
  return {
    along_t: along,
    across_t: across,
    area_m2: areaM2(coil),
    coil_resistance_ohm: coilResistanceOhm(coil),
    resistance_ohm: resistance,
    peak_voltage_v: peakV,
    peak_current_a: peakA,
    swing: (peakA / meter.full_scale_a) * gain,
    needle_lag_deg: lag,
    best_turns_per_s: best,
    best_swing: bestA / meter.full_scale_a / (2 * meter.damping),
    brake_n_m: coil.turns * areaM2(coil) * across * peakA,
    power_w: (peakV * peakA) / 2,
    inductance_h: inductance,
    lag_deg: degrees(Math.atan((omega * inductance) / resistance)),
  };
}
