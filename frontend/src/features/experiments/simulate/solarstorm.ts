/**
 * The storm that cuts the power, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/geomagnetic_storm.py`, held to it by `simulate.test.ts`: the electric field a
 * magnetic swing makes along the ground, the current it drives through a line earthed at both ends, and both at a moment.
 *
 * Why here: the drawing swings and the chart follows the sliders at once. Closed forms, no time loop. A change to the model
 * is made in Python first.
 */

const MU0 = 4e-7 * Math.PI;

/** Ohms per kilometre of one conductor, by the line's voltage, kV. */
export const LINES: Record<number, number> = { 230: 0.055, 345: 0.037, 500: 0.029, 765: 0.013 };
const STATION_OHM = 0.5 + 0.1;
export const SATURATION_A = 17.0;

export const SWING_NT: readonly [number, number] = [10.0, 500.0];
export const PERIOD_MIN: readonly [number, number] = [2.0, 30.0];
export const GROUND_OHM_M: readonly [number, number] = [10.0, 20_000.0];
export const LENGTH_KM: readonly [number, number] = [10.0, 1000.0];

const TRIPS_S: readonly (readonly [number, number])[] = [
  [0.0, 2.0],
  [16.0, 29.0],
  [59.0, 59.0],
  [67.682, 67.978],
];

/** The engine's `Storm`. */
export interface Storm {
  swing_nt: number;
  period_min: number;
  ground_ohm_m: number;
  length_km: number;
  line_kv: number;
}

/** The engine's `StormFigures`. */
export interface StormFigures {
  rate_nt_min: number;
  field_v_km: number;
  depth_km: number;
  voltage_v: number;
  loop_ohm: number;
  current_a: number;
  phase_a: number;
  endless_a: number;
  half_km: number;
  saturation_km: number | null;
  saturates: boolean;
  trips_s: readonly (readonly [number, number])[];
}

/** The engine's `Storm.__post_init__`: the same bounds, the same refusals. */
function checkStorm(s: Storm): void {
  if (!(s.line_kv in LINES)) throw new Error("a line of 230, 345, 500 or 765 kV");
  const bounded: [number, readonly [number, number], string][] = [
    [s.swing_nt, SWING_NT, "nT of magnetic swing"],
    [s.period_min, PERIOD_MIN, "minutes for a swing"],
    [s.ground_ohm_m, GROUND_OHM_M, "ohm metres of ground"],
    [s.length_km, LENGTH_KM, "km of line"],
  ];
  for (const [value, [low, high], what] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${low} to ${high} ${what}`);
  }
}

const omega = (s: Storm) => (2 * Math.PI) / (s.period_min * 60);

function fieldVKm(s: Storm): number {
  return s.swing_nt * 1e-9 * Math.sqrt((omega(s) * s.ground_ohm_m) / MU0) * 1000;
}

/** The peak current in each of the three conductors of a line this long. */
export function phaseA(s: Storm, lengthKm: number): number {
  const loop = (LINES[s.line_kv] * lengthKm) / 3 + 2 * STATION_OHM;
  return (fieldVKm(s) * lengthKm) / loop / 3;
}

/** This share of a swing after the magnetic field passed its middle: the field, nT, and the current in the loop, A. */
export function moment(s: Storm, share: number): [number, number] {
  const turn = 2 * Math.PI * share;
  return [s.swing_nt * Math.sin(turn), 3 * phaseA(s, s.length_km) * Math.sin(turn + Math.PI / 4)];
}

export function figures(s: Storm): StormFigures {
  checkStorm(s);
  const field = fieldVKm(s);
  const ohmKm = LINES[s.line_kv];
  const phase = phaseA(s, s.length_km);
  const spare = field - SATURATION_A * ohmKm;
  return {
    rate_nt_min: (2 * Math.PI * s.swing_nt) / s.period_min,
    field_v_km: field,
    depth_km: Math.sqrt((2 * s.ground_ohm_m) / (omega(s) * MU0)) / 1000,
    voltage_v: field * s.length_km,
    loop_ohm: (ohmKm * s.length_km) / 3 + 2 * STATION_OHM,
    current_a: 3 * phase,
    phase_a: phase,
    endless_a: field / ohmKm,
    half_km: (6 * STATION_OHM) / ohmKm,
    saturation_km: spare > 0 ? (6 * SATURATION_A * STATION_OHM) / spare : null,
    saturates: phase >= SATURATION_A,
    trips_s: TRIPS_S,
  };
}
