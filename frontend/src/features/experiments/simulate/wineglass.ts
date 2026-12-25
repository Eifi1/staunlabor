/**
 * Wine that climbs its glass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tears_of_wine.py` — the liquid's table
 * and its surface tension's slope, the alcohol that leaves through still air,
 * the pull that makes itself and the speed it gives the film, the speed over the
 * strength and through the film, and the film's course from the first rise to the
 * tears — held to it by `simulate.test.ts`. The vapour's activity is the still's.
 *
 * Why here: the film climbs frame by frame, and the reader changes the wine, the
 * glass and the lid while it does. A change to the model is made in Python first.
 */
import { eagerness, LIQUIDS } from "./still";

export const G0 = 9.80665;
export const GAS = 8.314;
export const ROOM_C = 25.0;
export const ROOM_K = 298.15;
export const AIR_PA = 101_325.0;
/** Ethanol by weight, per cent, then density, kg/m³, surface tension, mN/m, and viscosity, mPa·s. */
export const LIQUID: readonly (readonly [number, number, number, number])[] = [
  [0.0, 997.0, 72.0, 0.89],
  [5.0, 989.0, 56.4, 1.23],
  [10.0, 981.9, 48.1, 1.5],
  [15.0, 975.3, 42.7, 1.82],
  [20.0, 968.7, 38.0, 2.14],
  [40.0, 935.3, 30.2, 2.85],
  [60.0, 891.1, 26.2, 2.55],
  [80.0, 843.6, 23.8, 1.88],
  [100.0, 789.3, 21.8, 1.2],
];
export const BEND = 0.956;
export const DIP = 0.925;
export const PER_KELVIN = 1.0e-4;
export const LATENT = 918_000.0;
export const WATER_CP = 4184.0;
export const ETHANOL_CP = 2440.0;
export const SPREAD = 1.1e-5;
export const HEIGHT_M = 0.01;
export const RIDGE_M = 0.0015;
export const RIDGE_DEG = 30.0;
export const RAYLEIGH = 9.02;
export const STRENGTH = [1.0, 70.0] as const;
export const SLOPE = [10.0, 90.0] as const;
export const FILM = [10.0, 80.0] as const;
export const AIR = [2.0, 20.0] as const;
export const CURVE_STEP = 0.5;
export const ROUNDS = 30;
export const LAYERS = 8;

/** The engine's `Glass`. */
export interface Glass {
  strength_pct: number;
  slope_deg: number;
  film_um: number;
  air_mm: number;
  covered: boolean;
}

/** The engine's `WineFigures`. */
export interface WineFigures {
  mass_pct: number;
  tension_mn_m: number;
  evaporation_g_m2_s: number;
  stress_pa: number;
  need_pa: number;
  skin_need_pa: number;
  cooling_share: number;
  weaker_pct_cm: number;
  colder_k_cm: number;
  mean_mm_s: number;
  skin_mm_s: number;
  back_um: number;
  rise_s: number | null;
  every_s: number | null;
  spacing_mm: number;
  tear_mm3: number;
}

/** The engine's `Moment`. */
export interface Moment {
  height_mm: number;
  gathered: number;
  rows: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Glass.__post_init__`: the same bounds, the same refusals. */
function checkGlass(glass: Glass): void {
  if (!within(glass.strength_pct, STRENGTH)) throw new Error("the wine has 1 to 70 per cent of alcohol by volume");
  if (!within(glass.slope_deg, SLOPE)) throw new Error("the wall is 10 to 90 degrees steep");
  if (!within(glass.film_um, FILM)) throw new Error("the film is 10 to 80 micrometres thick");
  if (!within(glass.air_mm, AIR)) throw new Error("the still air is 2 to 20 mm deep");
}

/** A column of the table straight between its rows. */
function row(massPct: number, column: 1 | 2 | 3): number {
  let i = 0;
  while (i < LIQUID.length - 2 && massPct > LIQUID[i + 1][0]) i++;
  const low = LIQUID[i];
  const high = LIQUID[i + 1];
  return low[column] + ((high[column] - low[column]) * (massPct - low[0])) / (high[0] - low[0]);
}

/** Per cent by weight from per cent by volume. */
function massOf(strengthPct: number): number {
  let mass = strengthPct;
  for (let k = 0; k < ROUNDS; k++) mass = (strengthPct * LIQUID[LIQUID.length - 1][1]) / row(mass, 1);
  return mass;
}

/** Ethanol's share of the molecules. */
function molecules(massPct: number): number {
  const ours = massPct / LIQUIDS.ethanol[4];
  const others = (100 - massPct) / LIQUIDS.water[4];
  return ours / (ours + others);
}

/** The surface tension, N/m, and how much it falls per unit of ethanol's share by weight, N/m. */
function tensionOf(massPct: number): readonly [number, number] {
  const x = molecules(massPct);
  const k = 1 - x;
  const span = (LIQUID[0][2] - LIQUID[LIQUID.length - 1][2]) / 1000;
  const bent = 1 - BEND * k;
  const fallPerX = span * (1 + (DIP * k) / bent - (x * DIP) / bent ** 2);
  const water = LIQUIDS.water[4];
  const ethanol = LIQUIDS.ethanol[4];
  const share = massPct / 100;
  const xPerW = (water * ethanol) / (share * water + (1 - share) * ethanol) ** 2;
  return [LIQUID[0][2] / 1000 - span * (1 + (DIP * k) / bent) * x, fallPerX * xPerW];
}

/** `F = D·c/ℓ`: the alcohol that leaves, kg/(m²·s). */
function evaporation(massPct: number, airMm: number): number {
  const [a, b, c, atmosphere, molar] = LIQUIDS.ethanol;
  const alone = (10 ** (a - b / (c + ROOM_C)) / atmosphere) * AIR_PA;
  const pressure = molecules(massPct) * eagerness("spirit", massPct)[0] * alone;
  return (SPREAD * pressure * molar) / 1000 / (GAS * ROOM_K) / (airMm / 1000);
}

/** The page's numbers for a glass. */
export function figures(glass: Glass): WineFigures {
  checkGlass(glass);
  const { covered } = glass;
  const mass = massOf(glass.strength_pct);
  const share = mass / 100;
  const h = glass.film_um * 1e-6;
  const density = row(mass, 1);
  const viscosity = row(mass, 3) / 1000;
  const weight = density * G0 * Math.sin(radians(glass.slope_deg));
  const [tension, fall] = tensionOf(mass);
  const leaves = covered ? 0 : evaporation(mass, glass.air_mm);
  const perKelvin = LATENT / (WATER_CP * (1 - share) + ETHANOL_CP * share);
  const ofStrength = fall * (1 - share);
  const ofCold = PER_KELVIN * perKelvin;
  const pull = (leaves / density) * (ofStrength + ofCold);
  const down = (weight * h * h) / (3 * viscosity);
  const mean = covered ? -down : Math.sqrt((down * down) / 4 + pull / (2 * viscosity)) - down / 2;
  const stress = covered ? 0 : pull / (h * mean);
  const lost = covered ? 0 : leaves / (density * h * mean);
  const angle = radians(RIDGE_DEG);
  const ridge = RIDGE_M ** 2 * (angle - Math.sin(angle) * Math.cos(angle));
  const spacing = RAYLEIGH * RIDGE_M;
  return {
    mass_pct: mass,
    tension_mn_m: 1000 * tension,
    evaporation_g_m2_s: 1000 * leaves,
    stress_pa: stress,
    need_pa: (2 * weight * h) / 3,
    skin_need_pa: (weight * h) / 2,
    cooling_share: ofCold / (ofStrength + ofCold),
    weaker_pct_cm: lost * (1 - share),
    colder_k_cm: (lost * perKelvin) / 100,
    mean_mm_s: 1000 * mean,
    skin_mm_s: (1000 * (stress * h - (weight * h * h) / 2)) / viscosity,
    back_um: 1e6 * Math.min(h, Math.max(0, 2 * (h - stress / weight))),
    rise_s: covered ? null : HEIGHT_M / mean,
    every_s: covered ? null : ridge / (h * mean),
    spacing_mm: 1000 * spacing,
    tear_mm3: 1e9 * ridge * spacing,
  };
}

/** The speed through the film: how far from the glass, μm, and how fast there, mm/s. */
export function profile(glass: Glass): [number, number][] {
  const f = figures(glass);
  const whole = 1.5 * f.need_pa;
  const viscosity = row(f.mass_pct, 3);
  return Array.from({ length: LAYERS + 1 }, (_, i) => {
    const s = i / LAYERS;
    return [glass.film_um * s, (glass.film_um * s * (f.stress_pa - whole + (whole * s) / 2)) / viscosity];
  });
}

/** The mean speed, mm/s, over the strength, per cent by volume, without a lid. */
export function curve(glass: Glass): [number, number][] {
  const steps = Math.round((STRENGTH[1] - STRENGTH[0]) / CURVE_STEP);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const strength = STRENGTH[0] + i * CURVE_STEP;
    return [strength, figures({ ...glass, strength_pct: strength, covered: false }).mean_mm_s];
  });
}

/** The film `seconds` after it began. */
export function course(glass: Glass, seconds: number): Moment {
  if (!(seconds >= 0 && seconds < Infinity)) throw new Error("a time is naught or more");
  const f = figures(glass);
  const way = 1000 * HEIGHT_M;
  if (f.rise_s === null || f.every_s === null) {
    return { height_mm: Math.max(0, way + f.mean_mm_s * seconds), gathered: 0, rows: 0 };
  }
  if (seconds < f.rise_s) return { height_mm: f.mean_mm_s * seconds, gathered: 0, rows: 0 };
  const full = (seconds - f.rise_s) / f.every_s;
  return { height_mm: way, gathered: full % 1, rows: Math.floor(full) };
}
