/**
 * The light mill, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/crookes_radiometer.py`: the gas's push on a
 * vane that is black on one side, the light's the other way, and the speed the wheel ends at; held to it by `simulate.test.ts`.
 *
 * Why here: the wheel turns frame by frame and the chart asks for a hundred pressures at once. Each step is exact, whatever its length. A
 * change to the model is made in Python first.
 */

const ROOM_K = 293.15;
const GAS_J_KG_K = 287.05;
const VISCOSITY = 2.791e-7 * ROOM_K ** 0.7355;
const LIGHT_M_S = 299_792_458;
const SUN_W_M2 = 1000;
export const VANES = 4;
export const ARM_M = 0.02;
const VANE_KG_M2 = 0.28;
const THERMAL_M_S = Math.sqrt(2 * GAS_J_KG_K * ROOM_K);

/** κ; −f_R; 100·u*, from arXiv 2610.02896. */
const TABLE: readonly (readonly [number, number, number])[] = [
  [0.02, 0.01088, 1.7207],
  [0.03, 0.0195, 2.0737],
  [0.04, 0.02942, 2.365],
  [0.05, 0.04033, 2.6152],
  [0.06, 0.05204, 2.8356],
  [0.07, 0.06443, 3.0327],
  [0.08, 0.07734, 3.2114],
  [0.09, 0.0907, 3.3743],
  [0.1, 0.10441, 3.524],
  [0.15, 0.17591, 4.1212],
  [0.2, 0.24872, 4.552],
  [0.3, 0.38671, 5.1197],
  [0.4, 0.50827, 5.4664],
  [0.5, 0.6127, 5.6928],
  [0.6, 0.70192, 5.848],
  [0.7, 0.77829, 5.9585],
  [0.8, 0.84398, 6.0394],
  [0.9, 0.90083, 6.1001],
  [1, 0.95034, 6.1464],
  [1.5, 1.12351, 6.2654],
  [2, 1.22474, 6.3035],
  [3, 1.33662, 6.321],
  [4, 1.39572, 6.3171],
  [5, 1.43161, 6.3086],
  [6, 1.45576, 6.3004],
  [7, 1.47299, 6.2929],
  [8, 1.48581, 6.2862],
  [9, 1.49576, 6.2804],
  [10, 1.50369, 6.2753],
];
const LIMITS = [Math.PI / 2, (100 * Math.sqrt(Math.PI)) / (4 * Math.PI + 16)] as const;
const POWERS = [1.5, 0.5] as const;
const EDGE = 1.1463;

export const PRESSURE_PA: readonly [number, number] = [0.001, 1000];
export const LIGHT_W_M2: readonly [number, number] = [0, 1000];
export const GAP_K: readonly [number, number] = [0.1, 5];
export const VANE_MM: readonly [number, number] = [6, 30];
export const FRICTION_NNM: readonly [number, number] = [0, 3];

/** The engine's `Setup`. */
export interface Setup {
  pressure_pa: number;
  light_w_m2: number;
  gap_k: number;
  vane_mm: number;
  friction_nnm: number;
}

/** The engine's `MillFigures`. */
export interface MillFigures {
  kappa: number;
  free_path_mm: number;
  gas_nn: number;
  light_nn: number;
  needed_nn: number;
  rpm: number;
  settle_s: number;
  rim_mm: number;
  best_pa: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the pressure, Pa,", s.pressure_pa, PRESSURE_PA],
    ["the light, W/m²,", s.light_w_m2, LIGHT_W_M2],
    ["the warmth, K,", s.gap_k, GAP_K],
    ["the vane, mm,", s.vane_mm, VANE_MM],
    ["the friction, nN·m,", s.friction_nnm, FRICTION_NNM],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** Column 1 is the push, column 2 the speed. */
type Column = 1 | 2;

/** The slope at row `i` in the logarithms. */
function slope(column: Column, i: number): number {
  const chord = (k: number) => {
    const wide = Math.log(TABLE[k + 1][0]) - Math.log(TABLE[k][0]);
    return { rise: (Math.log(TABLE[k + 1][column]) - Math.log(TABLE[k][column])) / wide, wide };
  };
  if (i === 0) return chord(0).rise;
  if (i === TABLE.length - 1) return chord(i - 1).rise;
  const before = chord(i - 1);
  const after = chord(i);
  return (before.rise * after.wide + after.rise * before.wide) / (before.wide + after.wide);
}

/** The slopes, worked out once: the chart reads the curve hundreds of times a frame. */
const SLOPES = { 1: TABLE.map((_, i) => slope(1, i)), 2: TABLE.map((_, i) => slope(2, i)) } as const;

function read(kappa: number, column: Column): number {
  const first = TABLE[0];
  const last = TABLE[TABLE.length - 1];
  if (kappa <= first[0]) return first[column] * (kappa / first[0]) ** POWERS[column - 1];
  if (kappa >= last[0]) {
    const limit = LIMITS[column - 1];
    return limit + ((last[column] - limit) * last[0]) / kappa;
  }
  const i = Math.max(0, TABLE.findIndex((row) => row[0] > kappa) - 1);
  const x0 = Math.log(TABLE[i][0]);
  const wide = Math.log(TABLE[i + 1][0]) - x0;
  const s = (Math.log(kappa) - x0) / wide;
  const rise = SLOPES[column][i] * wide * s * (1 - s) ** 2 - SLOPES[column][i + 1] * wide * s ** 2 * (1 - s);
  return Math.exp(
    Math.log(TABLE[i][column]) * (1 + 2 * s) * (1 - s) ** 2 +
      Math.log(TABLE[i + 1][column]) * s ** 2 * (3 - 2 * s) +
      rise,
  );
}

const BEST_KAPPA = Array.from({ length: 301 }, (_, k) => (200 + k) / 1000).reduce((best, kappa) =>
  read(kappa, 1) / kappa > read(best, 1) / best ? kappa : best,
);

function rpmPerNn(setup: Setup, kappa: number): number {
  const drag =
    (setup.pressure_pa * (setup.vane_mm / 2000) ** 2 * read(kappa, 1)) / ((2 * read(kappa, 2)) / 100) / THERMAL_M_S;
  return ((1e-9 / drag / ARM_M) * 30) / Math.PI;
}

export function figures(setup: Setup): MillFigures {
  checkSetup(setup);
  const radius = setup.vane_mm / 2000;
  const area = Math.PI * radius ** 2;
  const thin = (VISCOSITY * THERMAL_M_S) / radius;
  const kappa = thin / setup.pressure_pa;
  const warmer = (setup.gap_k * setup.light_w_m2) / SUN_W_M2;
  const gas = ((1e9 * 0.5 * setup.pressure_pa * radius ** 2 * warmer) / ROOM_K) * read(kappa, 1);
  const light = ((1e9 * setup.light_w_m2) / LIGHT_M_S) * area;
  const needed = setup.friction_nnm / (VANES * ARM_M);
  const push = gas - light;
  const pace = rpmPerNn(setup, kappa);
  const settle = (VANE_KG_M2 * area * (1 + (radius / ARM_M) ** 2 / 4) * pace * 1e9 * ARM_M * Math.PI) / 30;
  return {
    kappa,
    free_path_mm: ((1000 * VISCOSITY) / setup.pressure_pa) * Math.sqrt((Math.PI * GAS_J_KG_K * ROOM_K) / 2),
    gas_nn: gas,
    light_nn: light,
    needed_nn: needed,
    rpm: Math.abs(push) > needed ? (push - Math.sign(push) * needed) * pace : 0,
    settle_s: settle,
    rim_mm: 1000 * radius * Math.min(1, EDGE * kappa),
    best_pa: thin / BEST_KAPPA,
  };
}

export function spin(setup: Setup, rpm: number, seconds: number): number {
  if (!(seconds >= 0)) throw new Error("the time must be naught or more");
  const shown = figures(setup);
  const push = shown.gas_nn - shown.light_nn;
  if (rpm === 0 && Math.abs(push) <= shown.needed_nn) return 0;
  const way = Math.sign(rpm !== 0 ? rpm : push);
  const end = (push - way * shown.needed_nn) * rpmPerNn(setup, shown.kappa);
  const after = end + (rpm - end) * Math.exp(-seconds / shown.settle_s);
  return after * way > 0 ? after : 0;
}
