/**
 * Switching a permanent magnet off, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/switchable_magnet.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the pull follows the knob at once. No time loop: every angle is worked out by itself.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const MU0 = 4e-7 * Math.PI;
const G0 = 9.80665;
const BLOCK_M = 0.036;
const BORE_M = 0.02;
const SLIT_M = 0.004;
const MAGNET_M = 0.01;
const MU_R = 1.05;

type Ends = readonly [number, number];
const ANGLE_DEG: Ends = [0.0, 180.0];
const GAP_MM: Ends = [0.05, 3.0];
const REMANENCE_T: Ends = [0.2, 1.3];
const LOAD_KG: Ends = [1.0, 40.0];

/** The engine's `Setup`: the upper magnet's turn from "on", degrees; the gap at each pole, mm; the remanence, T; the load, kg. */
export interface Setup {
  angle_deg: number;
  gap_mm: number;
  remanence_t: number;
  load_kg: number;
}

/** The engine's `MagnetswitchFigures`. */
export interface MagnetswitchFigures {
  source_wb: number;
  fixed_wb: number;
  turned_wb: number;
  plate_wb: number;
  drop_a: number;
  gap_t: number;
  face_m2: number;
  pull_n: number;
  most_pull_n: number;
  pull_kg: number;
  weight_n: number;
  holds: boolean;
  release_deg: number | null;
  moment_nm: number;
  air_moment_nm: number;
  peak_nm: number;
  air_peak_nm: number;
  work_j: number;
  air_work_j: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the angle, degrees,", s.angle_deg, ANGLE_DEG],
    ["the gap, mm,", s.gap_mm, GAP_MM],
    ["the remanence, T,", s.remanence_t, REMANENCE_T],
    ["the load, kg,", s.load_kg, LOAD_KG],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

export function figures(s: Setup): MagnetswitchFigures {
  check(s);
  const angle = (s.angle_deg * Math.PI) / 180;
  const source = s.remanence_t * BORE_M * MAGNET_M;
  // The permeances, H: both magnets, the two slits, the way through the plate with its two gaps in a row.
  const magnets = (2 * MU0 * MU_R * BORE_M * MAGNET_M) / ((Math.PI * BORE_M) / 4);
  const slits = (MU0 * 2 * MAGNET_M * (BLOCK_M - BORE_M)) / SLIT_M;
  const face = (BLOCK_M ** 2 - (Math.PI * BORE_M ** 2) / 4 - SLIT_M * (BLOCK_M - BORE_M)) / 2;
  const path = (2 * s.gap_mm) / 1000;
  const plate = (MU0 * face) / path;
  const air = magnets + slits;
  const whole = air + plate;

  const drop = (source * (1 + Math.cos(angle))) / whole;
  const gap = (MU0 * drop) / path;
  // Two faces, each B²·A/(2·μ₀).
  const pull = (gap ** 2 * face) / MU0;
  const most = (((MU0 * 2 * source) / whole / path) ** 2 * face) / MU0;
  const weight = s.load_kg * G0;
  const turn = source ** 2 * Math.sin(angle) * (1 + Math.cos(angle));
  const peak = (source ** 2 * 3 * Math.sqrt(3)) / 4;
  return {
    source_wb: source,
    fixed_wb: source - (magnets / 2) * drop,
    turned_wb: source * Math.cos(angle) - (magnets / 2) * drop,
    plate_wb: plate * drop,
    drop_a: drop,
    gap_t: gap,
    face_m2: face,
    pull_n: pull,
    most_pull_n: most,
    pull_kg: pull / G0,
    weight_n: weight,
    holds: pull >= weight,
    release_deg: weight <= most ? (2 * Math.acos((weight / most) ** 0.25) * 180) / Math.PI : null,
    moment_nm: turn / whole,
    air_moment_nm: turn / air,
    peak_nm: peak / whole,
    air_peak_nm: peak / air,
    work_j: (2 * source ** 2) / whole,
    air_work_j: (2 * source ** 2) / air,
  };
}
