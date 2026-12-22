/**
 * Music through the bone, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bone_conduction.py` — the two ISO
 * tables of the thresholds and the skull's impedance read between their
 * entries, the occlusion effect, the transmission between two media, the rod's
 * end as a simple source in the air, its push on the teeth, and the page's
 * figures for each way to the ear — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the tone, the motion, the rod and the ear's
 * distance, and the levels, the drawing and the chart over all tones follow at
 * once. Closed forms, no time loop. Not ported: the page's start (the engine's
 * `START_PATH` and the rod's defaults), which the page takes from the defaults.
 * A change to the model is made in Python first.
 */

export const AIR_RHO = 1.2041;
export const AIR_C = 343.21;
export const Z_AIR = 413.3;
export const Z_WATER = 1000.0 * 1480.0;
export const Z_STEEL = 7700.0 * 6000.0;
export const P_REF = 20e-6;
export const F_REF = 1e-6;
export const TONES = [250, 315, 400, 500, 630, 750, 800, 1000, 1250, 1500, 1600, 2000, 2500, 3000, 3150, 4000];
export const RETFL_DB = [
  67.0, 64.0, 61.0, 58.0, 52.5, 48.5, 47.0, 42.5, 39.0, 36.5, 35.5, 31.0, 29.5, 30.0, 31.0, 35.5,
];
export const AIR_THRESHOLD_DB = [11.4, 8.6, 6.2, 4.4, 3.0, 2.4, 2.2, 2.4, 3.5, 2.4, 1.7, -1.3, -4.2, -5.8, -6.0, -5.4];
export const SKULL_HZ = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000];
export const SKULL_NS_M = [3937.0, 1931.0, 743.0, 456.0, 340.0, 244.0, 206.0, 151.0, 119.0];
export const OCCLUSION_LOW = [250.0, 27.1];
export const OCCLUSION_HIGH = [2000.0, 4.7];
export const PATHS = ["air", "teeth", "plugged"] as const;
export const LOWEST_HZ = 250.0;
export const HIGHEST_HZ = 4000.0;
export const LEAST_NM = 0.001;
export const MOST_NM = 10_000.0;
export const THINNEST_MM = 2.0;
export const THICKEST_MM = 12.0;
export const NEAREST_M = 0.05;
export const FARTHEST_M = 1.0;

/** The page's ways from the rod to the inner ear. */
export type Path = (typeof PATHS)[number];

/** The engine's `Rod`: the tone, Hz; the end's motion either way, nm; the rod across, mm; the ear's distance, m. */
export interface Rod {
  frequency_hz: number;
  amplitude_nm: number;
  diameter_mm: number;
  distance_m: number;
}

/** The engine's `BoneFigures`. */
export interface BoneFigures {
  ka: number;
  velocity_m_s: number;
  pressure_pa: number;
  spl_db: number;
  air_threshold_db: number;
  air_db: number;
  power_w: number;
  impedance_ns_m: number;
  force_n: number;
  force_db: number;
  retfl_db: number;
  teeth_db: number;
  occlusion_db: number;
  plugged_db: number;
  level_db: number;
  heard: boolean;
  air_nm: number;
  teeth_nm: number;
  plugged_nm: number;
  gap_db: number;
  ratio: number;
}

const finite = (x: number) => Number.isFinite(x);
const within = (x: number, lo: number, hi: number) => finite(x) && x >= lo && x <= hi;

/** The engine's `Rod.__post_init__`: the same bounds, the same refusals. */
export function checkRod(rod: Rod): void {
  if (!within(rod.frequency_hz, LOWEST_HZ, HIGHEST_HZ)) {
    throw new Error(`the tone is ${LOWEST_HZ} to ${HIGHEST_HZ} Hz`);
  }
  if (!within(rod.amplitude_nm, LEAST_NM, MOST_NM)) {
    throw new Error(`the rod's end moves ${LEAST_NM} to ${MOST_NM} nm`);
  }
  if (!within(rod.diameter_mm, THINNEST_MM, THICKEST_MM)) {
    throw new Error(`the rod is ${THINNEST_MM} to ${THICKEST_MM} mm across`);
  }
  if (!within(rod.distance_m, NEAREST_M, FARTHEST_M)) {
    throw new Error(`the ear is ${NEAREST_M} to ${FARTHEST_M} m from the rod`);
  }
}

function tone(frequencyHz: number): void {
  if (!within(frequencyHz, LOWEST_HZ, HIGHEST_HZ)) {
    throw new Error(`the tables are read from ${LOWEST_HZ} to ${HIGHEST_HZ} Hz`);
  }
}

/** `ys` at `f`, straight between the neighbouring entries in the logarithm of
 *  the frequency (and of the value, with `logY`). */
function between(xs: readonly number[], ys: readonly number[], f: number, logY: boolean): number {
  for (let k = 1; k < xs.length; k++) {
    if (f <= xs[k]) {
      const share = Math.log(f / xs[k - 1]) / Math.log(xs[k] / xs[k - 1]);
      if (logY) return Math.exp(Math.log(ys[k - 1]) + share * Math.log(ys[k] / ys[k - 1]));
      return ys[k - 1] + share * (ys[k] - ys[k - 1]);
    }
  }
  return ys[ys.length - 1];
}

export function retflDb(frequencyHz: number): number {
  tone(frequencyHz);
  return between(TONES, RETFL_DB, frequencyHz, false);
}

export function airThresholdDb(frequencyHz: number): number {
  tone(frequencyHz);
  return between(TONES, AIR_THRESHOLD_DB, frequencyHz, false);
}

export function skullNsM(frequencyHz: number): number {
  tone(frequencyHz);
  return between(SKULL_HZ, SKULL_NS_M, frequencyHz, true);
}

export function occlusionDb(frequencyHz: number): number {
  tone(frequencyHz);
  const [f1, low] = OCCLUSION_LOW;
  const [f2, high] = OCCLUSION_HIGH;
  return Math.max(0.0, low + ((high - low) * Math.log(frequencyHz / f1)) / Math.log(f2 / f1));
}

export function transmission(z1: number, z2: number): number {
  if (!(finite(z1) && finite(z2) && z1 > 0 && z2 > 0)) throw new Error("an impedance is more than naught");
  return (4 * z1 * z2) / (z1 + z2) ** 2;
}

export function velocityMS(rod: Rod): number {
  return (2 * Math.PI * rod.frequency_hz * rod.amplitude_nm * 1e-9) / Math.sqrt(2);
}

export function wavenumberKa(rod: Rod): number {
  return (((2 * Math.PI * rod.frequency_hz) / AIR_C) * rod.diameter_mm) / 2000;
}

export function volumeVelocityM3S(rod: Rod): number {
  return Math.PI * (rod.diameter_mm / 2000) ** 2 * velocityMS(rod);
}

export function pressurePa(rod: Rod): number {
  const omega = 2 * Math.PI * rod.frequency_hz;
  return (omega * AIR_RHO * volumeVelocityM3S(rod)) / (4 * Math.PI * rod.distance_m);
}

export function powerW(rod: Rod): number {
  const k = (2 * Math.PI * rod.frequency_hz) / AIR_C;
  return (AIR_RHO * AIR_C * k * k * volumeVelocityM3S(rod) ** 2) / (4 * Math.PI);
}

export function forceN(rod: Rod): number {
  return skullNsM(rod.frequency_hz) * velocityMS(rod);
}

export function figures(rod: Rod, path: Path): BoneFigures {
  checkRod(rod);
  if (!PATHS.includes(path)) throw new Error(`a path is one of ${PATHS.join(", ")}`);
  const f = rod.frequency_hz;
  const p = pressurePa(rod);
  const force = forceN(rod);
  const spl = 20 * Math.log10(p / P_REF);
  const forceDb = 20 * Math.log10(force / F_REF);
  const air = spl - airThresholdDb(f);
  const teeth = forceDb - retflDb(f);
  const plugged = teeth + occlusionDb(f);
  const level = { air, teeth, plugged }[path];
  // Levels grow with the motion's logarithm: 20 dB for each tenfold, so the
  // motion just heard is the present one scaled by the level it is above.
  const just = (db: number) => rod.amplitude_nm * 10 ** (-db / 20);
  return {
    ka: wavenumberKa(rod),
    velocity_m_s: velocityMS(rod),
    pressure_pa: p,
    spl_db: spl,
    air_threshold_db: airThresholdDb(f),
    air_db: air,
    power_w: powerW(rod),
    impedance_ns_m: skullNsM(f),
    force_n: force,
    force_db: forceDb,
    retfl_db: retflDb(f),
    teeth_db: teeth,
    occlusion_db: occlusionDb(f),
    plugged_db: plugged,
    level_db: level,
    heard: level > 0,
    air_nm: just(air),
    teeth_nm: just(teeth),
    plugged_nm: just(plugged),
    gap_db: teeth - air,
    ratio: just(air) / just(teeth),
  };
}
