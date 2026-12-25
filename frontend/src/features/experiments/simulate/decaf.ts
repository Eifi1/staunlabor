/**
 * Coffee without caffeine, in the browser: a port of `backend/staunlabor/domain/experiments/supercritical_decaf.py` — the
 * squeezed gas's density, the caffeine it can carry, and what is left in the beans hour by hour — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the beans empty while the reader changes the pressure. A change to the model is made in Python first.
 */

const GAS_J_MOL_K = 8.314462618;
const CO2_KG_MOL = 0.0440095;
const CRITICAL_K = 304.128;
export const CRITICAL_BAR = 73.773;
const ACENTRIC = 0.225;
const ZERO_K = 273.15;

export const TEMP_C = 85;
const AT_BAR = 250;
const CARRY = 0.026;
const FULL = 0.71;
const START_PCT = 1.08;
export const LEFT = 0.03;

const CAFFEINE_G_MOL = 194.194;
/** Pure caffeine in carbon dioxide at 40 °C: the gas's density, kg/m³, and mol caffeine a litre. */
const MEASURED = [
  [628.6, 9.0e-4],
  [651.3, 1.2e-3],
  [759.3, 2.3e-3],
  [780.2, 2.6e-3],
  [810.7, 3.5e-3],
  [846.0, 4.8e-3],
  [909.9, 7.1e-3],
] as const;
const WASH = [
  [200, 19],
  [348, 332],
] as const;

export const PRESSURE_BAR = [50, 350] as const;
export const FLOW_KG = [5, 30] as const;
export const MOST_H = 24;
const HALVINGS = 60;

/** The engine's `Tank`: the gas's pressure, bar, and its kilograms an hour for a kilogram of coffee. */
export interface Tank {
  pressure_bar: number;
  flow_kg: number;
}

/** The engine's `DecafFigures`. */
export interface DecafFigures {
  density_kg_m3: number;
  most_ppm: number;
  half_h: number;
  goal_h: number;
  goal_kg: number;
  counter_kg: number;
}

/** The engine's `Tank.__post_init__`: the same bounds, the same refusals. */
function checkTank({ pressure_bar, flow_kg }: Tank): void {
  if (!(pressure_bar >= PRESSURE_BAR[0] && pressure_bar <= PRESSURE_BAR[1])) {
    throw new Error("the tank holds 50 to 350 bar");
  }
  if (!(flow_kg >= FLOW_KG[0] && flow_kg <= FLOW_KG[1])) {
    throw new Error("5 to 30 kg of gas an hour for a kilogram of coffee");
  }
}

/** Carbon dioxide's density above its critical temperature, kg/m³, by Peng and Robinson's equation. */
export function densityKgM3(pressureBar: number, tempC: number = TEMP_C): number {
  const kelvin = tempC + ZERO_K;
  if (!(kelvin > CRITICAL_K && pressureBar > 0)) {
    throw new Error("a gas above its critical temperature, under some pressure");
  }
  const kappa = 0.37464 + 1.54226 * ACENTRIC - 0.26992 * ACENTRIC ** 2;
  const alpha = (1 + kappa * (1 - Math.sqrt(kelvin / CRITICAL_K))) ** 2;
  const reduced = ((pressureBar / CRITICAL_BAR) * CRITICAL_K) / kelvin;
  const a = (0.45724 * alpha * reduced * CRITICAL_K) / kelvin;
  const b = 0.0778 * reduced;
  let [low, high] = [b, 2 + b];
  for (let i = 0; i < HALVINGS; i++) {
    const z = (low + high) / 2;
    if (z ** 3 - (1 - b) * z * z + (a - 2 * b - 3 * b * b) * z - (a * b - b * b - b ** 3) > 0) high = z;
    else low = z;
  }
  return (pressureBar * 1e5 * CO2_KG_MOL) / (high * GAS_J_MOL_K * kelvin);
}

/** The readings as the chart draws them: density, kg/m³, and grams of caffeine a kilogram of gas. */
export const READINGS = MEASURED.map(([rho, mol]) => [rho, ((mol * CAFFEINE_G_MOL) / rho) * 1000] as const);

/** The straight line through the readings' logarithms: height at density 1, and slope. */
const [HEIGHT, SLOPE] = (() => {
  const points = READINGS.map(([rho, grams]) => [Math.log(rho), Math.log(grams)] as const);
  const midX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const midY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const slope =
    points.reduce((sum, [x, y]) => sum + (x - midX) * (y - midY), 0) /
    points.reduce((sum, [x]) => sum + (x - midX) ** 2, 0);
  return [midY - slope * midX, slope];
})();

/** Pure caffeine in a kilogram of carbon dioxide of that density at 40 °C, g, on the line through the readings. */
export const dissolvedGKg = (density: number) => Math.exp(HEIGHT + SLOPE * Math.log(density));

/** The caffeine's share in the gas over its share in the beans, in balance. */
export const carry = (density: number) => (CARRY * dissolvedGKg(density)) / dissolvedGKg(densityKgM3(AT_BAR));

/** What the water takes out of the gas, percent: of the caffeine, of all else, and caffeine's share in what it took. */
export function washedPct(): readonly [number, number, number] {
  const [[caffeine, caffeineAfter], [other, otherAfter]] = WASH;
  const took = caffeine - caffeineAfter;
  const tookOther = other - otherAfter;
  return [(100 * took) / caffeine, (100 * tookOther) / other, (100 * took) / (took + tookOther)];
}

/** The share of the caffeine still in the beans after so many hours, percent. */
export function leftPct(tank: Tank, hours: number): number {
  checkTank(tank);
  if (!(hours >= 0 && hours <= MOST_H)) throw new Error("the clock runs from 0 to 24 hours");
  return 100 * Math.exp(-FULL * carry(densityKgM3(tank.pressure_bar)) * tank.flow_kg * hours);
}

export function figures(tank: Tank): DecafFigures {
  checkTank(tank);
  const density = densityKgM3(tank.pressure_bar);
  const share = carry(density);
  const rate = FULL * share * tank.flow_kg;
  const goal = Math.log(1 / LEFT) / rate;
  return {
    density_kg_m3: density,
    most_ppm: share * START_PCT * 1e4,
    half_h: Math.log(2) / rate,
    goal_h: goal,
    goal_kg: goal * tank.flow_kg,
    counter_kg: (1 - LEFT) / (FULL * share),
  };
}
