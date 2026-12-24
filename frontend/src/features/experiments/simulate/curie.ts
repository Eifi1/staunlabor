/**
 * The wheel turned by heat, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/curie_wheel.py` — the mean field's
 * magnetisation of a soft rim, the steady loop of the rim's temperature, the
 * torque, the steady speed, the figures and the time loop — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the wheel turns frame by frame, its rim heated and cooled piece by
 * piece, and the reader moves the sliders while it does. Not ported: the
 * page's wheel, which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const MU0 = 1.25663706127e-6;
export const KB = 1.380649e-23;
export const MU_B = 9.2740100657e-24;
export const NA = 6.02214076e23;
export const KELVIN = 273.15;

/** The engine's `Material`. */
export interface Material {
  curie_k: number;
  spin_j: number;
  moment_mu_b: number;
  density_kg_m3: number;
  molar_heat_j_mol_k: number;
  molar_mass_kg_mol: number;
  heater_w_m2_k: number;
}

export type MaterialName = "nickel" | "gadolinium";

export const MATERIALS: Record<MaterialName, Material> = {
  nickel: {
    curie_k: 627.0,
    spin_j: 0.5,
    moment_mu_b: 0.61,
    density_kg_m3: 8907.0,
    molar_heat_j_mol_k: 26.07,
    molar_mass_kg_mol: 0.0586934,
    heater_w_m2_k: 100.0,
  },
  gadolinium: {
    curie_k: 293.2,
    spin_j: 3.5,
    moment_mu_b: 7.55,
    density_kg_m3: 7899.0,
    molar_heat_j_mol_k: 37.03,
    molar_mass_kg_mol: 0.15725,
    heater_w_m2_k: 500.0,
  },
};

export const OUTER_M = 0.02525;
export const INNER_M = 0.02225;
export const THICK_M = 0.0015;
export const RADIUS_M = (OUTER_M + INNER_M) / 2;
export const SECTION_M2 = (OUTER_M - INNER_M) * THICK_M;
export const DEPTH_M = SECTION_M2 / (2 * (OUTER_M - INNER_M + THICK_M));
export const RIM_M = 2 * Math.PI * RADIUS_M;
export const AIR_W_M2_K = 10.0;
export const DEMAG = 0.5;
export const FIELD_WIDTH_M = 0.005;
export const FIELD_REACH = 5.0;
export const HEATER_M = 0.01;
export const DRAG_N_M_S = 1.5e-6;
export const NEWTON_STEPS = 100;
export const ROOT_TOLERANCE = 1e-14;
export const HALVINGS = 30;
export const SIMPSON = 240;
export const SLOWEST_RAD_S = 1e-4;
export const FASTEST_RAD_S = 400.0;
export const HEAT_C = [-20.0, 900.0] as const;
export const ROOM_C = [-20.0, 40.0] as const;
export const FIELD_T = [0.01, 1.0] as const;

/** The engine's `Wheel`: the rim's metal, the heater's temperature, the magnet's field, the room. */
export interface Wheel {
  material: MaterialName;
  heat_c: number;
  field_t: number;
  room_c: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Wheel.__post_init__`: the same bounds, the same refusals. */
function checkWheel(wheel: Wheel): void {
  if (!(wheel.material in MATERIALS)) throw new Error("the rim is nickel or gadolinium");
  if (!within(wheel.heat_c, HEAT_C)) throw new Error("the heater is −20 to 900 °C");
  if (!within(wheel.field_t, FIELD_T)) throw new Error("the magnet's field is 0.01 to 1 T");
  if (!within(wheel.room_c, ROOM_C)) throw new Error("the room is −20 to 40 °C");
  if (wheel.heat_c < wheel.room_c) throw new Error("the heater is no colder than the room");
}

const materialOf = (wheel: Wheel): Material => MATERIALS[wheel.material];

/** `M_0 = n·μ`, `n = ρ·N_A/M`. */
export function fullAM(material: Material): number {
  const atoms = (material.density_kg_m3 * NA) / material.molar_mass_kg_mol;
  return atoms * material.moment_mu_b * MU_B;
}

function heatCapacityJM3K(material: Material): number {
  return (material.density_kg_m3 * material.molar_heat_j_mol_k) / material.molar_mass_kg_mol;
}

/** `coth y − 1/y`, by its series where the difference would lose its digits. */
function langevin(y: number): number {
  if (Math.abs(y) < 1e-3) return y / 3 - y ** 3 / 45;
  return 1 / Math.tanh(y) - 1 / y;
}

/** `1/y² − 1/sinh² y`, by its series near naught and as `1/y²` far out. */
function langevinSlope(y: number): number {
  if (Math.abs(y) < 1e-2) return 1 / 3 - y ** 2 / 15 + (2 * y ** 4) / 189;
  if (Math.abs(y) > 40) return 1 / y ** 2;
  return 1 / y ** 2 - 1 / Math.sinh(y) ** 2;
}

/** `B_J(x) = a·coth(a·x) − c·coth(c·x)`. */
export function brillouin(j: number, x: number): number {
  const a = (2 * j + 1) / (2 * j);
  const c = 1 / (2 * j);
  return a * langevin(a * x) - c * langevin(c * x);
}

function brillouinSlope(j: number, x: number): number {
  const a = (2 * j + 1) / (2 * j);
  const c = 1 / (2 * j);
  return a * a * langevinSlope(a * x) - c * c * langevinSlope(c * x);
}

/** `m = M/M_0`: the mean field's root on `[0, B/(μ₀N·M_0)]`, by Newton's rule kept in its bracket. */
export function share(material: Material, tempK: number, fieldT: number, demag: number): number {
  if (!(Number.isFinite(tempK) && tempK > 0 && Number.isFinite(fieldT) && fieldT >= 0)) {
    throw new Error("a temperature above absolute zero and a field of naught or more");
  }
  const j = material.spin_j;
  const perT = (material.moment_mu_b * MU_B) / (KB * tempK);
  const full = fullAM(material);
  const gain = (((3 * j) / (j + 1)) * material.curie_k) / tempK - perT * MU0 * demag * full;
  const push = perT * fieldT;
  // No field and no order of its own, at or above the Curie point: naught exactly.
  if (fieldT === 0 && gain <= (3 * j) / (j + 1)) return 0.0;
  let low = 0.0;
  let high = demag === 0 ? 1.0 : Math.min(1.0, fieldT / (MU0 * demag * full));
  let x = high;
  for (let i = 0; i < NEWTON_STEPS; i++) {
    const value = brillouin(j, gain * x + push) - x;
    if (value >= 0) {
      if (x === high) return x;
      low = x;
    } else high = x;
    const slope = gain * brillouinSlope(j, gain * x + push) - 1;
    let next = slope !== 0 ? x - value / slope : low;
    if (!(low < next && next < high)) next = (low + high) / 2;
    if (Math.abs(next - x) <= ROOT_TOLERANCE) return next;
    x = next;
  }
  return x;
}

/** The rim's magnetisation, A/m. */
export function magnetisationAM(material: Material, tempC: number, fieldT: number, demag: number = DEMAG): number {
  return fullAM(material) * share(material, tempC + KELVIN, fieldT, demag);
}

/** `B(s) = B_0·exp(−s²/(2σ²))`. */
export function fieldT(wheel: Wheel, sM: number): number {
  return wheel.field_t * Math.exp(-(sM ** 2) / (2 * FIELD_WIDTH_M ** 2));
}

function gradientTM(wheel: Wheel, sM: number): number {
  return (-sM / FIELD_WIDTH_M ** 2) * fieldT(wheel, sM);
}

/** `τ_h` and `τ_a`. */
export function timesS(wheel: Wheel): [number, number] {
  const material = materialOf(wheel);
  const perArea = heatCapacityJM3K(material) * DEPTH_M;
  return [perArea / material.heater_w_m2_k, perArea / AIR_W_M2_K];
}

/** The engine's `Loop`. */
export interface Loop {
  omega: number;
  enters_c: number;
  leaves_c: number;
}

/** The steady loop at `omega`. */
export function loop(wheel: Wheel, omega: number): Loop {
  checkWheel(wheel);
  if (!(Number.isFinite(omega) && omega >= 0)) throw new Error("a steady speed is naught or more");
  if (omega === 0) return { omega: 0.0, enters_c: wheel.room_c, leaves_c: wheel.heat_c };
  const [heaterS, airS] = timesS(wheel);
  const speed = omega * RADIUS_M;
  const inHeater = Math.exp(-HEATER_M / (speed * heaterS));
  const inAir = Math.exp(-(RIM_M - HEATER_M) / (speed * airS));
  const leaves = (wheel.heat_c * (1 - inHeater) + inHeater * wheel.room_c * (1 - inAir)) / (1 - inHeater * inAir);
  return { omega, enters_c: wheel.room_c + (leaves - wheel.room_c) * inAir, leaves_c: leaves };
}

/** Python's `%`: the remainder with the divisor's sign. */
const mod = (a: number, b: number) => a - b * Math.floor(a / b);

/** The rim's temperature `sM` along it from the magnet's centre, turning steadily. */
export function profileC(wheel: Wheel, state: Loop, sM: number): number {
  const rim = mod(sM + RIM_M / 2, RIM_M) - RIM_M / 2;
  const on = rim >= 0 && rim <= HEATER_M;
  if (state.omega === 0) return on ? wheel.heat_c : wheel.room_c;
  const [heaterS, airS] = timesS(wheel);
  const speed = state.omega * RADIUS_M;
  if (on) return wheel.heat_c + (state.enters_c - wheel.heat_c) * Math.exp(-rim / (speed * heaterS));
  const since = mod(rim - HEATER_M, RIM_M);
  return wheel.room_c + (state.leaves_c - wheel.room_c) * Math.exp(-since / (speed * airS));
}

function pull(wheel: Wheel, tempC: number, sM: number): number {
  return magnetisationAM(materialOf(wheel), tempC, fieldT(wheel, sM)) * gradientTM(wheel, sM);
}

/** `τ = A·R·∫ M·dB/ds ds` turning steadily at `omega`, Simpson's rule on three stretches. */
export function torqueNM(wheel: Wheel, omega: number): number {
  const state = loop(wheel, omega);
  // One temperature all round: naught exactly, as the engine has it.
  if (wheel.heat_c === wheel.room_c) return 0.0;
  const reach = FIELD_REACH * FIELD_WIDTH_M;
  let total = 0.0;
  for (const [start, end] of [
    [-reach, 0.0],
    [0.0, HEATER_M],
    [HEATER_M, reach],
  ] as const) {
    const h = (end - start) / SIMPSON;
    let acc = 0.0;
    for (let i = 0; i <= SIMPSON; i++) {
      const s = start + i * h;
      const inside = Math.min(Math.max(s, start + 1e-12), end - 1e-12);
      const weight = i === 0 || i === SIMPSON ? 1 : i % 2 ? 4 : 2;
      acc += weight * pull(wheel, profileC(wheel, state, inside), s);
    }
    total += (acc * h) / 3;
  }
  return SECTION_M2 * RADIUS_M * total;
}

const dragNM = (omega: number) => DRAG_N_M_S * omega;

/** Where the magnet's torque meets the drag: the fastest such speed, searched down by halvings. */
export function steadyOmega(wheel: Wheel): number {
  const excess = (omega: number) => torqueNM(wheel, omega) - dragNM(omega);
  let high = FASTEST_RAD_S;
  let low = high / 2;
  while (excess(low) <= 0) {
    if (low < SLOWEST_RAD_S) return 0.0;
    high = low;
    low = low / 2;
  }
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (excess(mid) > 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function heatInW(wheel: Wheel, omega: number): number {
  const state = loop(wheel, omega);
  const flow = heatCapacityJM3K(materialOf(wheel)) * SECTION_M2 * omega * RADIUS_M;
  return flow * (state.leaves_c - state.enters_c);
}

function carnot(wheel: Wheel): number {
  const [cold, hot] = [wheel.room_c + KELVIN, wheel.heat_c + KELVIN].sort((a, b) => a - b);
  return 1 - cold / hot;
}

/** The metal's ideal cycle, J/kg a turn. */
export function cycleJKg(wheel: Wheel, demag: number = 0.0): number {
  checkWheel(wheel);
  const material = materialOf(wheel);
  const h = wheel.field_t / SIMPSON;
  let acc = 0.0;
  for (let i = 0; i <= SIMPSON; i++) {
    const b = i * h;
    const weight = i === 0 || i === SIMPSON ? 1 : i % 2 ? 4 : 2;
    const cold = magnetisationAM(material, wheel.room_c, b, demag);
    acc += weight * (cold - magnetisationAM(material, wheel.heat_c, b, demag));
  }
  return (acc * h) / 3 / material.density_kg_m3;
}

/** The engine's `CurieFigures`. */
export interface CurieFigures {
  cold_a_m: number;
  hot_a_m: number;
  rest_n_m: number;
  omega: number;
  enters_c: number;
  leaves_c: number;
  torque_n_m: number;
  power_w: number;
  heat_w: number;
  efficiency: number;
  carnot: number;
  cycle_j_kg: number;
  heater_s: number;
  air_s: number;
  inertia_kg_m2: number;
}

function inertiaKgM2(wheel: Wheel): number {
  const mass = materialOf(wheel).density_kg_m3 * SECTION_M2 * RIM_M;
  return (mass * (OUTER_M ** 2 + INNER_M ** 2)) / 2;
}

/** The page's numbers for `wheel`. */
export function figures(wheel: Wheel): CurieFigures {
  checkWheel(wheel);
  const material = materialOf(wheel);
  const omega = steadyOmega(wheel);
  const state = loop(wheel, omega);
  const torque = torqueNM(wheel, omega);
  const heat = heatInW(wheel, omega);
  const power = torque * omega;
  const [heaterS, airS] = timesS(wheel);
  return {
    cold_a_m: magnetisationAM(material, wheel.room_c, wheel.field_t),
    hot_a_m: magnetisationAM(material, wheel.heat_c, wheel.field_t),
    rest_n_m: torqueNM(wheel, 0.0),
    omega,
    enters_c: state.enters_c,
    leaves_c: state.leaves_c,
    torque_n_m: torque,
    power_w: power,
    heat_w: heat,
    efficiency: heat > 0 ? power / heat : 0.0,
    carnot: carnot(wheel),
    cycle_j_kg: cycleJKg(wheel),
    heater_s: heaterS,
    air_s: airS,
    inertia_kg_m2: inertiaKgM2(wheel),
  };
}
