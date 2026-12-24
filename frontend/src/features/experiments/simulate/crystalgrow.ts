/**
 * Clear until the first grain falls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/supersaturation.py` (the critical
 * size, the hill of energy, the grain on its way, the waiting time without a
 * grain and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the grain grows or vanishes frame by frame and the figures follow
 * the sliders at once. No time loop: the grain's radius is found by halving. A
 * change to the model is made in Python first.
 */

export const SATURATED_MOL_KG = 6.15;
export const MOLAR_G = 58.44;
export const DENSITY_G_CM3 = 2.17;
export const SURFACE_J_M2 = 0.08;
export const PAIRS_M3 = 2.27e28;
export const ACTIVITY_POWER = 1.86;
export const THERMAL_J = 1.380649e-23 * 298.15;
export const ANCHOR_TIMES = 1.6;
export const ANCHOR_RATE = 0.004;
export const HOUR_S = 3600.0;
export const TIMES = [1.05, 1.9] as const;
export const SEED_NM = [0.3, 20.0] as const;
export const WATER_ML = [0.001, 1000.0] as const;
export const GROWN_NM = [0.0, 1000.0] as const;
export const VIEW_CRITICAL = 3.0;
export const VIEW_SEED = 1.5;
export const SAME = 1e-9;
export const HALVINGS = 60;

/** The engine's `Setup`: how many times saturated, the grain's radius, the water, τ since it fell in. */
export interface Setup {
  times: number;
  seed_nm: number;
  water_ml: number;
  grown_nm: number;
}

/** The engine's `CrystalFigures`. */
export interface CrystalFigures {
  critical_nm: number;
  critical_pairs: number;
  barrier_kt: number;
  radius_nm: number;
  energy_kt: number;
  view_nm: number;
  end_nm: number;
  grows: boolean;
  wait_log10_s: number;
  clear_hour: number;
  crystals_g: number;
  crystals_ml: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(value >= low && value <= high)) throw new Error(message);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  within(setup.times, TIMES, "the brine holds 1.05 to 1.9 times what it can");
  within(setup.seed_nm, SEED_NM, "the grain is 0.3 to 20 nm in radius");
  within(setup.water_ml, WATER_ML, "the water is 0.001 ml to 1 litre");
  within(setup.grown_nm, GROWN_NM, "the growth is naught to 1000 nm");
}

export function criticalNm(times: number): number {
  if (!(Number.isFinite(times) && times > 1)) {
    throw new Error("only a brine with too much salt has a critical size");
  }
  const gain = 2 * THERMAL_J * ACTIVITY_POWER * Math.log(times);
  return ((2 * SURFACE_J_M2) / (PAIRS_M3 * gain)) * 1e9;
}

function barrierKt(times: number): number {
  return ((4 / 3) * Math.PI * SURFACE_J_M2 * (criticalNm(times) * 1e-9) ** 2) / THERMAL_J;
}

export function energyKt(times: number, radiusNm: number): number {
  const x = radiusNm / criticalNm(times);
  return barrierKt(times) * x * x * (3 - 2 * x);
}

export function waitLog10S(times: number, waterMl: number): number {
  const rate = Math.log10(ANCHOR_RATE) + (barrierKt(ANCHOR_TIMES) - barrierKt(times)) / Math.LN10;
  return -rate - Math.log10(waterMl * 1e-6);
}

function clearUntil(waterMl: number, seconds: number): number {
  const allowed = barrierKt(ANCHOR_TIMES) + Math.log(waterMl * 1e-6 * seconds * ANCHOR_RATE);
  return Math.exp(Math.log(ANCHOR_TIMES) * Math.sqrt(barrierKt(ANCHOR_TIMES) / allowed));
}

const isCritical = (seed: number, critical: number) => Math.abs(seed / critical - 1) <= SAME;

/** `r + r*·ln|r/r* − 1|`: what grows evenly with τ. */
function clock(radius: number, critical: number): number {
  return radius + critical * Math.log(Math.abs(radius / critical - 1));
}

function endOf(seed: number, critical: number, view: number): number {
  if (isCritical(seed, critical)) return view;
  return (seed > critical ? clock(view, critical) : 0) - clock(seed, critical);
}

function radiusOf(setup: Setup, critical: number, view: number, end: number): number {
  if (isCritical(setup.seed_nm, critical)) return critical;
  const last = setup.seed_nm > critical ? view : 0;
  if (setup.grown_nm >= end * (1 - SAME)) return last;
  if (setup.grown_nm === 0) return setup.seed_nm;
  const target = clock(setup.seed_nm, critical) + setup.grown_nm;
  let early = setup.seed_nm;
  let late = last;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (early + late) / 2;
    if (clock(middle, critical) < target) early = middle;
    else late = middle;
  }
  return (early + late) / 2;
}

export function figures(setup: Setup): CrystalFigures {
  checkSetup(setup);
  const critical = criticalNm(setup.times);
  const view = Math.max(VIEW_CRITICAL * critical, VIEW_SEED * setup.seed_nm);
  const end = endOf(setup.seed_nm, critical, view);
  const radius = radiusOf(setup, critical, view, end);
  const grams = ((setup.times - 1) * SATURATED_MOL_KG * MOLAR_G * setup.water_ml) / 1000;
  return {
    critical_nm: critical,
    critical_pairs: (4 / 3) * Math.PI * (critical * 1e-9) ** 3 * PAIRS_M3,
    barrier_kt: barrierKt(setup.times),
    radius_nm: radius,
    energy_kt: energyKt(setup.times, radius),
    view_nm: view,
    end_nm: end,
    grows: setup.seed_nm > critical && !isCritical(setup.seed_nm, critical),
    wait_log10_s: waitLog10S(setup.times, setup.water_ml),
    clear_hour: clearUntil(setup.water_ml, HOUR_S),
    crystals_g: grams,
    crystals_ml: grams / DENSITY_G_CM3,
  };
}
