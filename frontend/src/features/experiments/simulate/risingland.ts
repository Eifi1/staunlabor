/**
 * Sweden still rising, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/postglacial_rebound.py`: the dent the
 * ice left as it fills, the sea of the past, and at what height an old shore stands today; held to it by `simulate.test.ts`.
 *
 * Why here: the hill, the sea and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const SEA_M: readonly (readonly [number, number])[] = [
  [0, 0],
  [5000, 0],
  [7000, 1.4],
  [8300, 9.9],
  [9000, 16.8],
  [10300, 30.4],
  [11000, 37.7],
];
const MANTLE_KG_M3 = 3370;
const G0 = 9.81;
const WAVELENGTH_M = 2e6;
const YEAR_S = 365.25 * 86400;
const ICE_GONE_YEARS = 10500;

export const YEARS: readonly [number, number] = [-ICE_GONE_YEARS, 10000];
export const RATE: readonly [number, number] = [0.1, 10];
export const DECAY: readonly [number, number] = [4000, 5500];

/** The engine's `Setup`. */
export interface Setup {
  years: number;
  rate: number;
  decay: number;
}

/** The engine's `ReboundFigures`. */
export interface ReboundFigures {
  land_m: number;
  sea_m: number;
  shore_m: number;
  left_m: number;
  rise_mm_a: number;
  sea_mm_a: number;
  oldest_m: number;
  half_years: number;
  viscosity_pa_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the year from today", s.years, YEARS],
    ["today's rise, mm a year,", s.rate, RATE],
    ["the decay time, years,", s.decay, DECAY],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

export function leftM(s: Setup, years: number): number {
  return (s.rate / 1000) * s.decay * Math.exp(-years / s.decay);
}

export function seaM(years: number): number {
  const [oldest, deepest] = SEA_M[SEA_M.length - 1];
  if (!(years >= -oldest)) throw new Error(`the sea is known for ${oldest} years back`);
  const ago = -years;
  for (let i = 0; i + 1 < SEA_M.length; i += 1) {
    const [late, low] = SEA_M[i];
    const [early, lower] = SEA_M[i + 1];
    if (late <= ago && ago < early) return 0 - (low + ((lower - low) * (ago - late)) / (early - late));
  }
  return ago < 0 ? 0 : -deepest;
}

export function shoreM(s: Setup, years: number): number {
  return seaM(years) + leftM(s, years) - leftM(s, 0);
}

export function figures(s: Setup): ReboundFigures {
  checkSetup(s);
  const left = leftM(s, s.years);
  const shore = shoreM(s, s.years);
  return {
    land_m: leftM(s, 0) - left,
    sea_m: seaM(s.years),
    shore_m: shore,
    left_m: left,
    rise_mm_a: (1000 * left) / s.decay,
    sea_mm_a: 1000 * (seaM(s.years + 1) - seaM(s.years)),
    oldest_m: shoreM(s, -ICE_GONE_YEARS) - shore,
    half_years: s.decay * Math.log(2),
    viscosity_pa_s: (s.decay * YEAR_S * MANTLE_KG_M3 * G0 * WAVELENGTH_M) / (4 * Math.PI),
  };
}
