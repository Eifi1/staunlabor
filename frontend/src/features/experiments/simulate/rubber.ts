/**
 * The rubber band that warms up, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rubber_band.py` — the band's pull
 * with its rest length growing as it warms, the warmth of a quick stretch by
 * Thomson's formula stepped by Runge–Kutta, the chains alone, Newton's cooling,
 * the weight's stretch by halving, a steel wire's lengthening — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the band's clock runs frame by frame, and the reader stretches and
 * lets go while it does. Not ported: the page's band, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const LBF_N = 0.45359237 * G0;
export const FOOT_M = 0.3048;
export const GRAIN_KG = 64.79891e-6;
export const KELVIN = 273.15;

export const JOULE_C = 7.8;
export const JOULE_REST_IN = 4.0;
export const JOULE_GRAINS_FOOT = 1452.0;
/** Joule's table (1859, § 46): pounds, inches between the pins, degrees Centigrade. */
export const JOULE_TABLE: readonly (readonly [number, number, number])[] = [
  [0.0, 4.0, 0.0],
  [2.0, 4.06, -0.003],
  [4.0, 4.12, -0.004],
  [7.0, 4.3, -0.004],
  [14.0, 4.8, -0.001],
  [21.0, 5.21, 0.014],
  [28.0, 5.87, 0.053],
  [35.0, 6.6, 0.095],
  [42.0, 7.25, 0.137],
  [49.0, 7.75, 0.18],
];
export const SPECIFIC_HEAT = 0.415;
export const CALORIE_J_G = 4.1855;
export const CUBIC_PER_K = 0.000526;
export const SPECIFIC_GRAVITY = 0.996057;

export const LENGTH_M = 0.1;
export const WIDTH_M = 0.006;
export const THICK_M = 0.002;
export const AIR_W_M2_K = 10.0;
export const STEEL_PER_K = 12e-6;

export const STEPS = 200;
export const HALVINGS = 60;

export const STRETCH = [1.0, 7.0] as const;
export const TEMP_C = [0.0, 100.0] as const;
export const WEIGHT_KG = [0.01, 2.0] as const;

/** The engine's `Band`: the hands' stretch, the room, the hanging weight, the lamp. */
export interface Band {
  stretch: number;
  room_c: number;
  weight_kg: number;
  lamp_c: number;
}

/** The engine's `RubberFigures`. */
export interface RubberFigures {
  warm_k: number;
  cold_k: number;
  chains_k: number;
  pull_n: number;
  modulus_pa: number;
  inversion_stretch: number;
  tau_s: number;
  rise_m: number;
  steel_m: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

function checkStretch(x: number): void {
  if (!within(x, STRETCH))
    throw new Error(`the band is stretched ${STRETCH[0]} to ${STRETCH[1]} times its rest length`);
}

function checkTempK(t: number): void {
  if (!(Number.isFinite(t) && t >= TEMP_C[0] + KELVIN - 20 && t <= TEMP_C[1] + KELVIN + 20)) {
    throw new Error("the band's temperature is −20 to 120 °C");
  }
}

function checkWeight(kg: number): void {
  if (!within(kg, WEIGHT_KG)) throw new Error(`the weight is ${WEIGHT_KG[0]} to ${WEIGHT_KG[1]} kg`);
}

/** The engine's `Band.__post_init__`: the same bounds, the same refusals. */
function checkBand(band: Band): void {
  checkStretch(band.stretch);
  if (!within(band.room_c, TEMP_C)) throw new Error(`the room is ${TEMP_C[0]} to ${TEMP_C[1]} °C`);
  if (!within(band.lamp_c, TEMP_C)) throw new Error(`the lamp warms the band to ${TEMP_C[0]} to ${TEMP_C[1]} °C`);
  checkWeight(band.weight_kg);
}

/** `λ − 1/λ²`. */
const strain = (stretch: number) => stretch - 1 / (stretch * stretch);

/** `P`: the least-squares fit of `F = P·(λ − 1/λ²)` through naught to Joule's nine loads. */
export function fitPullN(): number {
  let top = 0;
  let bottom = 0;
  for (const [pounds, inches] of JOULE_TABLE.slice(1)) {
    const g = strain(inches / JOULE_REST_IN);
    top += pounds * LBF_N * g;
    bottom += g * g;
  }
  return top / bottom;
}

export const REFERENCE_K = KELVIN + JOULE_C;
export const HEAT_J_KG_K = SPECIFIC_HEAT * CALORIE_J_G * 1000;
export const DENSITY_KG_M3 = SPECIFIC_GRAVITY * 1000;
export const THONG_KG_M = (JOULE_GRAINS_FOOT * GRAIN_KG) / FOOT_M;
export const STIFFNESS_J_KG = fitPullN() / THONG_KG_M;

/** `ℓ(T) = ℓ_r·(1 + β·(T − T_r))^(1/3)`. */
export function restM(tempK: number): number {
  checkTempK(tempK);
  return LENGTH_M * (1 + CUBIC_PER_K * (tempK - REFERENCE_K)) ** (1 / 3);
}

/** `a = (β/3)/(1 + β·(T − T_r))`. */
export function growthPerK(tempK: number): number {
  checkTempK(tempK);
  return CUBIC_PER_K / 3 / (1 + CUBIC_PER_K * (tempK - REFERENCE_K));
}

/** `G(T) = ρ_r·s·(T/T_r)/(1 + β·(T − T_r))`. */
export function modulusPa(tempK: number): number {
  checkTempK(tempK);
  return (DENSITY_KG_M3 * STIFFNESS_J_KG * tempK) / REFERENCE_K / (1 + CUBIC_PER_K * (tempK - REFERENCE_K));
}

/** `n·k = G_r·A_r·ℓ_r/T_r`. */
function chainsNK(): number {
  return (DENSITY_KG_M3 * STIFFNESS_J_KG * WIDTH_M * THICK_M * LENGTH_M) / REFERENCE_K;
}

/** `F = (n·k·T/ℓ(T))·(λ − 1/λ²)`; naught where the band hangs slack. */
export function pullN(lengthM: number, tempK: number): number {
  if (!(Number.isFinite(lengthM) && lengthM > 0)) throw new Error("a band's length is more than naught");
  const rest = restM(tempK);
  const stretch = lengthM / rest;
  return stretch > 1 ? ((chainsNK() * tempK) / rest) * strain(stretch) : 0.0;
}

/** `λ³ = (1 + a·T)/(1 − 2a·T)`. */
export function inversionStretch(tempK: number): number {
  const at = growthPerK(tempK) * tempK;
  return ((1 + at) / (1 - 2 * at)) ** (1 / 3);
}

/** `dT/dλ = B/(1 − B·λ·a)`. */
function slope(tempK: number, stretch: number): number {
  const a = growthPerK(tempK);
  let b = (STIFFNESS_J_KG * tempK) / (HEAT_J_KG_K * REFERENCE_K);
  b *= strain(stretch) - a * tempK * (2 * stretch + 1 / (stretch * stretch));
  return b / (1 - b * stretch * a);
}

/** The temperature after a quick stretch from `start` to `end` times the rest length, from `tempK`. */
export function quickK(tempK: number, start: number, end: number): number {
  checkTempK(tempK);
  checkStretch(start);
  checkStretch(end);
  const h = (end - start) / STEPS;
  let t = tempK;
  for (let i = 0; i < STEPS; i++) {
    const x = start + ((end - start) * i) / STEPS;
    const k1 = slope(t, x);
    const k2 = slope(t + (h / 2) * k1, x + h / 2);
    const k3 = slope(t + (h / 2) * k2, x + h / 2);
    const k4 = slope(t + h * k3, x + h);
    t += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return t;
}

/** `T₀·(exp((s/(c·T_r))·(λ² + 2/λ − 3)/2) − 1)`: the chains alone. */
export function chainsK(tempK: number, stretch: number): number {
  checkTempK(tempK);
  checkStretch(stretch);
  const work = (stretch * stretch + 2 / stretch - 3) / 2;
  return tempK * Math.expm1((STIFFNESS_J_KG / (HEAT_J_KG_K * REFERENCE_K)) * work);
}

/** `τ = m·c/(h·A)`, the surface `2(w + t)·ℓ·√λ`. */
export function tauS(stretch: number): number {
  checkStretch(stretch);
  const rest = (DENSITY_KG_M3 * HEAT_J_KG_K * WIDTH_M * THICK_M) / (AIR_W_M2_K * 2 * (WIDTH_M + THICK_M));
  return rest / Math.sqrt(stretch);
}

/** `T = T_a + (T₀ − T_a)·e^(−t/τ)`. */
export function cooledK(startK: number, roomK: number, stretch: number, tS: number): number {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a time is naught or more");
  return roomK + (startK - roomK) * Math.exp(-tS / tauS(stretch));
}

/** The root of `λ³ − C·λ² − 1` between 1 and `C + 1`, by halving. */
export function hangStretch(weightKg: number, tempK: number): number {
  checkWeight(weightKg);
  const c = (weightKg * G0 * restM(tempK)) / (chainsNK() * tempK);
  let low = 1.0;
  let high = c + 1.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (mid * mid * mid - c * mid * mid - 1 > 0) high = mid;
    else low = mid;
  }
  return (low + high) / 2;
}

/** `L = λ·ℓ(T)`. */
export function hangM(weightKg: number, tempK: number): number {
  return hangStretch(weightKg, tempK) * restM(tempK);
}

/** `ΔL = α·L·ΔT`: a steel wire as long as the band at rest. */
export function steelM(fromK: number, toK: number): number {
  checkTempK(fromK);
  checkTempK(toK);
  return STEEL_PER_K * LENGTH_M * (toK - fromK);
}

/** The page's numbers for `band`. */
export function figures(band: Band): RubberFigures {
  checkBand(band);
  const room = band.room_c + KELVIN;
  const lamp = band.lamp_c + KELVIN;
  const warm = quickK(room, 1.0, band.stretch);
  const held = band.stretch * restM(warm);
  return {
    warm_k: warm - room,
    cold_k: quickK(room, band.stretch, 1.0) - room,
    chains_k: chainsK(room, band.stretch),
    pull_n: pullN(held, room),
    modulus_pa: modulusPa(room),
    inversion_stretch: inversionStretch(room),
    tau_s: tauS(band.stretch),
    rise_m: hangM(band.weight_kg, room) - hangM(band.weight_kg, lamp),
    steel_m: steelM(room, lamp),
  };
}
