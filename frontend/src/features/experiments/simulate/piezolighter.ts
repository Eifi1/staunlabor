/**
 * A spark from a crystal, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/piezo_igniter.py` — the voltage a
 * pressed rod of piezoelectric ceramic carries, the gap it breaks down and the
 * spark's energy — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks for the voltage in every frame while the hammer
 * strikes. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

const CHARGE_C_N = 385e-12;
const PERMITTIVITY = 1750;
const COMPLIANCE_PER_PA = 18.6e-12;
const RESISTIVITY_OHM_M = 1e11;
const EPSILON_0 = 8.85e-12;
export const STRAIGHT_MPA = 50;
const BREAKDOWN_V_M = 3e6;
export const IGNITION_MJ = 0.25;
const SPRING_N_M = 867;
export const SPRING_M = 0.012;
export const FORCES_N: readonly [number, number] = [10, 2000];
export const LENGTHS_MM: readonly [number, number] = [5, 20];
export const DIAMETERS_MM: readonly [number, number] = [4, 10];
export const GAPS_MM: readonly [number, number] = [1, 10];

/** The engine's `Strike`: the largest force, the rod's length and diameter, the gap. */
export interface Strike {
  force_n: number;
  length_mm: number;
  diameter_mm: number;
  gap_mm: number;
}

/** The engine's `IgniterFigures`. */
export interface IgniterFigures {
  stress_mpa: number;
  straight: boolean;
  charge_nc: number;
  capacitance_pf: number;
  open_v: number;
  breakdown_v: number;
  spark_n: number;
  sparks: number;
  left_v: number;
  coupling: number;
  spark_mj: number;
  lights: boolean;
  squeeze_um: number;
  work_mj: number;
  spring_mj: number;
  leak_min: number;
}

function check(strike: Strike): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the force, N,", strike.force_n, FORCES_N],
    ["the rod's length, mm,", strike.length_mm, LENGTHS_MM],
    ["the rod's diameter, mm,", strike.diameter_mm, DIAMETERS_MM],
    ["the gap, mm,", strike.gap_mm, GAPS_MM],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

const areaM2 = (strike: Strike) => (Math.PI * (strike.diameter_mm / 1000) ** 2) / 4;

const vPerN = (strike: Strike) =>
  ((CHARGE_C_N / (PERMITTIVITY * EPSILON_0)) * (strike.length_mm / 1000)) / areaM2(strike);

const sparkN = (strike: Strike) => (BREAKDOWN_V_M * strike.gap_mm) / 1000 / vPerN(strike);

/** The engine's `across_v`: the voltage while the force has grown to `force`, from naught again after each spark. */
export function acrossV(strike: Strike, force: number): number {
  check(strike);
  if (!(Number.isFinite(force) && force >= 0 && force <= strike.force_n)) {
    throw new RangeError("the force grows from naught to the strike's");
  }
  const step = sparkN(strike);
  return (force - Math.floor(force / step) * step) * vPerN(strike);
}

/** The engine's `figures`: everything the page shows of one strike. */
export function figures(strike: Strike): IgniterFigures {
  check(strike);
  const force = strike.force_n;
  const length = strike.length_mm / 1000;
  const area = areaM2(strike);
  const epsilon = PERMITTIVITY * EPSILON_0;
  const capacitance = (epsilon * area) / length;
  const stress = force / area / 1e6;
  const breakdown = (BREAKDOWN_V_M * strike.gap_mm) / 1000;
  const spark = sparkN(strike);
  const sparks = Math.floor(force / spark);
  const squared = CHARGE_C_N ** 2 / (COMPLIANCE_PER_PA * epsilon);
  const sparkMj = (1000 * capacitance * (1 - squared) * breakdown ** 2) / 2;
  // With no charge flowing the voltage itself resists: the rod is stiffer by the same part.
  const squeeze = (COMPLIANCE_PER_PA * (1 - squared) * force * length) / area;
  return {
    stress_mpa: stress,
    straight: stress <= STRAIGHT_MPA,
    charge_nc: 1e9 * CHARGE_C_N * force,
    capacitance_pf: 1e12 * capacitance,
    open_v: force * vPerN(strike),
    breakdown_v: breakdown,
    spark_n: spark,
    sparks,
    left_v: acrossV(strike, force),
    coupling: Math.sqrt(squared),
    spark_mj: sparkMj,
    lights: sparks > 0 && sparkMj >= IGNITION_MJ,
    squeeze_um: 1e6 * squeeze,
    work_mj: (1000 * force * squeeze) / 2,
    spring_mj: (1000 * SPRING_N_M * SPRING_M ** 2) / 2,
    leak_min: (RESISTIVITY_OHM_M * epsilon) / 60,
  };
}
