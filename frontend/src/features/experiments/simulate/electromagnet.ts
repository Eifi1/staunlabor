/**
 * The crane's electromagnet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lifting_magnet.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the pull follows the sliders at once. No time loop: every setting is worked out by itself.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const MU0 = 4e-7 * Math.PI;
const G0 = 9.80665;
const ALPHA = 206.42;
const BETA = 0.59148;
const CORE_M = 0.2;
const COIL_M = 0.4;
const COIL_HIGH_M = 0.2;
const IRON_M = 1.2;
const FILL = 0.6;
const RHO = 1.72e-8;
const LIFT_M = 3.0;

type Ends = readonly [number, number];
const CURRENT_A: Ends = [0.0, 60.0];
const TURNS: Ends = [100.0, 1000.0];
const GAP_MM: Ends = [0.0, 40.0];
const CAR_KG: Ends = [500.0, 3000.0];

/** The engine's `Setup`: the current, A; the winding's turns; the gap at each pole, mm; the car's mass, kg. */
export interface Setup {
  current_a: number;
  turns: number;
  gap_mm: number;
  car_kg: number;
}

/** The engine's `ElectromagnetFigures`. */
export interface ElectromagnetFigures {
  mmf_a: number;
  iron_a: number;
  gap_a: number;
  field_t: number;
  pressure_kpa: number;
  pull_n: number;
  pull_kg: number;
  limit_kg: number;
  holds: boolean;
  least_a: number;
  heat_w: number;
  fall_s: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the current, A,", s.current_a, CURRENT_A],
    ["the turns", s.turns, TURNS],
    ["the gap, mm,", s.gap_mm, GAP_MM],
    ["the car, kg,", s.car_kg, CAR_KG],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

export function figures(s: Setup): ElectromagnetFigures {
  check(s);
  const mmf = s.current_a * s.turns;
  const face = Math.PI * CORE_M ** 2;
  // Ampere-turns a tesla costs across the two gaps, and in the iron while it is far from saturated.
  const gaps = (2 * s.gap_mm) / 1000 / MU0;
  const iron = ALPHA * IRON_M;

  // β·gaps·B² − (iron + gaps + β·mmf)·B + mmf = 0; the smaller root, written so that it stands without a gap too.
  const middle = iron + gaps + BETA * mmf;
  const field = (2 * mmf) / (middle + Math.sqrt(middle ** 2 - 4 * BETA * gaps * mmf));
  // Two poles, each B²·A/(2·μ₀).
  const pull = (field ** 2 * face) / MU0;

  const needed = Math.sqrt((s.car_kg * G0 * MU0) / face);
  const copper = FILL * (COIL_M - CORE_M) * COIL_HIGH_M;
  return {
    mmf_a: mmf,
    iron_a: (iron * field) / (1 - BETA * field),
    gap_a: gaps * field,
    field_t: field,
    pressure_kpa: field ** 2 / (2 * MU0) / 1000,
    pull_n: pull,
    pull_kg: pull / G0,
    limit_kg: face / (BETA ** 2 * MU0 * G0),
    holds: pull >= s.car_kg * G0,
    least_a: ((iron * needed) / (1 - BETA * needed) + gaps * needed) / s.turns,
    heat_w: (RHO * Math.PI * (CORE_M + COIL_M) * mmf ** 2) / copper,
    fall_s: Math.sqrt((2 * LIFT_M) / G0),
  };
}
