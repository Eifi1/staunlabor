/**
 * Concrete that hardens under water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cement_setting.py` — the share of the cement that has reacted, the cube's
 * strength and its water, the wall's temperatures over the 28 days, the figures the page states — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page draws the whole course anew at every step of a slider. The wall's loop runs once a setting (some
 * 1300 steps of 21 nodes), not once a frame. A change to the model is made in Python first.
 */

export const CEILING = 1.031;
export const CEILING_HALF = 0.194;
export const TAU_H = 16.88;
export const BETA = 0.719;
export const ENERGY_J_MOL = 41_977.0;
export const HEAT_J_KG = 513_000.0;
export const GAS = 8.314;
export const REFERENCE_C = 20.0;
export const ZERO_K = 273.15;
export const SOLID_WATER = 0.23;
export const GEL_WATER = 0.19;
export const GEL_ROOM = 0.68;
export const GEL_GROWTH = 0.32;
export const FULL_MPA = 75.75;
export const POWER = 2.677;
export const CEMENT_KG_M3 = 300.0;
export const K_W_M_K = 2.0;
export const C_J_KG_K = 1006.0;
export const RHO_KG_M3 = 2370.0;
export const FACE_W_M2_K = 7.0;
export const END_H = 672.0;
export const STEP_H = 0.5;
export const CELLS = 20;
export const WATER = [0.3, 0.7] as const;
export const THICK_M = [0.1, 4.0] as const;
export const AIR_C = [5.0, 35.0] as const;
export const WET_D = [1.0, 28.0] as const;

/** The engine's `Setup`: water to cement, the wall's thickness, the air, the cube's days in water. */
export interface Setup {
  water: number;
  thick_m: number;
  air_c: number;
  wet_d: number;
}

/** The engine's `CubeNow`: the share reacted, the strength, and where a cubic metre's water is, kg. */
export interface CubeNow {
  reacted: number;
  strength_mpa: number;
  solid_kg: number;
  gel_kg: number;
  free_kg: number;
}

/** The engine's `Course`: every `STEP_H` hours the wall's temperatures from its middle (0) to its face. */
export interface Course {
  temps: number[][];
}

/** The engine's `ConcreteFigures`. */
export interface ConcreteFigures {
  end: CubeNow;
  wet_mpa: number;
  peak_c: number;
  peak_h: number;
  gap_k: number;
  most_rise_k: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!within(setup.water, WATER)) throw new Error("the water is 0.3 to 0.7 of the cement");
  if (!within(setup.thick_m, THICK_M)) throw new Error("the wall is 10 cm to 4 m thick");
  if (!within(setup.air_c, AIR_C)) throw new Error("the air is 5 to 35 °C");
  if (!within(setup.wet_d, WET_D)) throw new Error("the cube lies in water for 1 to 28 days");
}

/** `α_u = 1.031·w/(0.194 + w)`. */
function ceiling(water: number): number {
  return (CEILING * water) / (CEILING_HALF + water);
}

/** `α = α_u·exp(−(τ/t_e)^β)`. */
function degree(water: number, ageH: number): number {
  if (ageH <= 0) return 0.0;
  return ceiling(water) * Math.exp(-((TAU_H / ageH) ** BETA));
}

/** `exp(E/R·(1/T_r − 1/T))`: how many hours at 20 °C an hour at `tempC` counts for. */
function rate(tempC: number): number {
  return Math.exp((ENERGY_J_MOL / GAS) * (1 / (REFERENCE_C + ZERO_K) - 1 / (tempC + ZERO_K)));
}

/** `f = 75.75·X^2.677`, `X = 0.68·α/(0.32·α + w)`. */
function strengthMpa(water: number, reacted: number): number {
  return FULL_MPA * ((GEL_ROOM * reacted) / (GEL_GROWTH * reacted + water)) ** POWER;
}

/** The test cube `tH` hours after mixing; the reaction stops when it is dried. */
export function cube(setup: Setup, tH: number): CubeNow {
  checkSetup(setup);
  if (!(Number.isFinite(tH) && tH >= 0)) throw new Error("a moment is naught or more hours after mixing");
  const wet = setup.wet_d >= WET_D[1] ? tH : Math.min(tH, 24 * setup.wet_d);
  const reacted = degree(setup.water, rate(setup.air_c) * wet);
  const solid = SOLID_WATER * reacted * CEMENT_KG_M3;
  const gel = GEL_WATER * reacted * CEMENT_KG_M3;
  return {
    reacted,
    strength_mpa: strengthMpa(setup.water, reacted),
    solid_kg: solid,
    gel_kg: gel,
    free_kg: setup.water * CEMENT_KG_M3 - solid - gel,
  };
}

/** Thomas's sweep, as the engine's `_swept`. */
function swept(right: number[], side: number, ends: readonly [number, number]): number[] {
  const last = right.length - 1;
  const upper = [(-2 * side) / ends[0]];
  const held = [right[0] / ends[0]];
  for (let i = 1; i <= last; i++) {
    const below = i === last ? -2 * side : -side;
    const pivot = (i === last ? ends[1] : 1 + 2 * side) - below * upper[i - 1];
    upper.push(-side / pivot);
    held.push((right[i] - below * held[i - 1]) / pivot);
  }
  for (let i = last - 1; i >= 0; i--) held[i] -= upper[i] * held[i + 1];
  return held;
}

/** The wall's temperatures over the 28 days. */
export function course(setup: Setup): Course {
  checkSetup(setup);
  const dx = setup.thick_m / 2 / CELLS;
  const dt = STEP_H * 3600;
  const side = (K_W_M_K * dt) / (RHO_KG_M3 * C_J_KG_K * dx * dx);
  const face = (2 * FACE_W_M2_K * dt) / (RHO_KG_M3 * C_J_KG_K * dx);
  const ends = [1 + 2 * side, 1 + 2 * side + face] as const;
  const warming = (HEAT_J_KG * CEMENT_KG_M3) / (RHO_KG_M3 * C_J_KG_K);
  let temps: number[] = Array.from({ length: CELLS + 1 }, () => setup.air_c);
  const ages = temps.map(() => 0.0);
  const reacted = temps.map(() => 0.0);
  const out = [temps];
  for (let step = 0; step < Math.round(END_H / STEP_H); step++) {
    const right = temps.map((temp, i) => {
      ages[i] += rate(temp) * STEP_H;
      const now = degree(setup.water, ages[i]);
      const warmed = temp + warming * (now - reacted[i]);
      reacted[i] = now;
      return warmed;
    });
    right[CELLS] += face * setup.air_c;
    temps = swept(right, side, ends);
    out.push(temps);
  }
  return { temps: out };
}

/** The page's numbers for `setup` and its wall's course. */
export function figures(setup: Setup, wall: Course): ConcreteFigures {
  const end = cube(setup, END_H);
  const warmest = wall.temps.reduce((most, row, i) => (row[0] > wall.temps[most][0] ? i : most), 0);
  const at = wall.temps[warmest];
  return {
    end,
    wet_mpa: strengthMpa(setup.water, degree(setup.water, rate(setup.air_c) * END_H)),
    peak_c: at[0],
    peak_h: warmest * STEP_H,
    gap_k: at[0] - at[CELLS],
    most_rise_k: (HEAT_J_KG * CEMENT_KG_M3 * ceiling(setup.water)) / (RHO_KG_M3 * C_J_KG_K),
  };
}
