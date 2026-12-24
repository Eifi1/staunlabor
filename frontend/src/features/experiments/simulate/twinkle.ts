/**
 * Why stars twinkle and planets do not, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/star_twinkling.py` (the index of a disc
 * behind one layer of restless air, the waves of its pattern, the light on the
 * ground and through the opening), held to it by `simulate.test.ts`.
 *
 * Why here: the pattern drifts by frame by frame and the figures follow the
 * sliders at once. No time loop: every moment is asked for by its time. A change
 * to the model is made in Python first.
 */

export const LAMBDA_M = 500e-9;
export const LAYER_M = 10_000.0;
export const WIND_M_S = 20.0;
export const ARCSEC = Math.PI / 648_000;
export const STAR_ARCSEC = 0.005936;
export const SPECTRUM = 9.61;
export const POINT = 19.21;
export const FRIED = 0.423;
export const WEAK = 0.1;
export const SIZES_ARCSEC = [0.005, 66.0] as const;
export const ALTITUDES_DEG = [20.0, 90.0] as const;
export const APERTURES_M = [0.002, 2.0] as const;
export const FRIEDS_M = [0.25, 1.5] as const;
export const U_RANGE = [1e-3, 100.0] as const;
export const STEPS = 800;
export const EVEN_U = Math.sqrt(10);
export const WAVES = 96;
export const WAVE_RANGE = [3e-3, EVEN_U] as const;
export const FAR_X = 12.0;

/** The engine's `Setup`: the disc's width (″), its height over the horizon (°), the opening (m), the
 *  layer's own Fried parameter for the zenith (m). */
export interface Setup {
  size_arcsec: number;
  altitude_deg: number;
  aperture_m: number;
  fried_m: number;
}

/** The engine's `TwinkleFigures`. */
export interface TwinkleFigures {
  distance_m: number;
  patch_m: number;
  width_m: number;
  star: number;
  disc: number;
  weak: boolean;
}

/** The engine's `Wave`. */
export interface Wave {
  fx: number;
  fy: number;
  phase: number;
  star: number;
  disc: number;
  opening: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const bounds = [
    [setup.size_arcsec, SIZES_ARCSEC, "a disc is 0.005 to 66 arcseconds wide"],
    [setup.altitude_deg, ALTITUDES_DEG, "a star stands 20 to 90 degrees high"],
    [setup.aperture_m, APERTURES_M, "an opening is 2 mm to 2 m wide"],
    [setup.fried_m, FRIEDS_M, "the layer's Fried parameter is 0.25 to 1.5 m"],
  ] as const;
  for (const [value, [least, most], what] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(what);
  }
}

export function airy(x: number): number {
  const far = Math.abs(x);
  if (far < FAR_X) {
    let total = 1;
    let term = 1;
    for (let m = 1; Math.abs(term) > 1e-12 || m < far; m += 1) {
      term *= (-x * x) / (4 * m * (m + 1));
      total += term;
    }
    return total;
  }
  const chi = far - 0.75 * Math.PI;
  const p = 1 + 15 / (128 * x * x);
  const q = 3 / (8 * far) - 105 / (1024 * far ** 3);
  return (2 * Math.sqrt(2 / (Math.PI * far)) * (p * Math.cos(chi) - q * Math.sin(chi))) / far;
}

/** The engine's `_grid`: the spectrum of a point's pattern per step of `ln u`. */
function grid(u: number): number {
  const fresnel = u < EVEN_U ? Math.sin(Math.PI * u * u) ** 2 : 0.5;
  return u ** (-5 / 3) * fresnel;
}

const distance = (setup: Setup) => LAYER_M / Math.sin((setup.altitude_deg * Math.PI) / 180);

/** The engine's `_strength`: what multiplies the integral over `u`. */
function strengthOf(setup: Setup): number {
  const z = distance(setup);
  const k = (2 * Math.PI) / LAMBDA_M;
  const layer = setup.fried_m ** (-5 / 3) / (FRIED * k * k);
  return layer * (z / LAYER_M) * SPECTRUM * LAMBDA_M ** (-7 / 6) * z ** (5 / 6);
}

/** The scintillation index of a disc `sizeArcsec` wide through the setup's air and opening. */
export function index(setup: Setup, sizeArcsec: number): number {
  const z = distance(setup);
  const patch = Math.sqrt(LAMBDA_M * z);
  const opening = (Math.PI * setup.aperture_m) / patch;
  const disc = (Math.PI * sizeArcsec * ARCSEC * z) / patch;
  const step = Math.log(U_RANGE[1] / U_RANGE[0]) / STEPS;
  let total = 0;
  for (let i = 0; i < STEPS; i += 1) {
    const u = U_RANGE[0] * Math.exp((i + 0.5) * step);
    total += grid(u) * (airy(opening * u) * airy(disc * u)) ** 2;
  }
  return strengthOf(setup) * total * step;
}

export function figures(setup: Setup): TwinkleFigures {
  checkSetup(setup);
  const z = distance(setup);
  return {
    distance_m: z,
    patch_m: Math.sqrt(LAMBDA_M * z),
    width_m: setup.size_arcsec * ARCSEC * z,
    star: Math.sqrt(index(setup, STAR_ARCSEC)),
    disc: Math.sqrt(index(setup, setup.size_arcsec)),
    weak: (strengthOf(setup) * POINT) / SPECTRUM <= WEAK,
  };
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The pattern's waves, evenly over `ln u`, each with the variance of its step. */
export function waves(setup: Setup, seed: number): Wave[] {
  checkSetup(setup);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  const z = distance(setup);
  const patch = Math.sqrt(LAMBDA_M * z);
  const step = Math.log(WAVE_RANGE[1] / WAVE_RANGE[0]) / WAVES;
  const strength = strengthOf(setup);
  return Array.from({ length: WAVES }, (_, i) => {
    const u = WAVE_RANGE[0] * Math.exp((i + 0.5) * step);
    const f = u / patch;
    const turn = 2 * Math.PI * draw();
    const amplitude = Math.sqrt(2 * strength * grid(u) * step);
    return {
      fx: f * Math.cos(turn),
      fy: f * Math.sin(turn),
      phase: 2 * Math.PI * draw(),
      star: amplitude * airy(Math.PI * STAR_ARCSEC * ARCSEC * z * f),
      disc: amplitude * airy(Math.PI * setup.size_arcsec * ARCSEC * z * f),
      opening: airy(Math.PI * setup.aperture_m * f),
    };
  });
}

/** The light through the opening at `timeS` over its mean, of the disc or of the star. */
export function seen(pattern: readonly Wave[], timeS: number, disc: boolean): number {
  let total = 0;
  let variance = 0;
  for (const w of pattern) {
    const a = (disc ? w.disc : w.star) * w.opening;
    total += a * Math.cos(w.phase - 2 * Math.PI * w.fx * WIND_M_S * timeS);
    variance += (a * a) / 2;
  }
  return Math.exp(total - variance / 2);
}

/** The light on the ground round the opening, row by row, over its mean; waves finer than two cells left out. */
export function ground(
  pattern: readonly Wave[],
  timeS: number,
  disc: boolean,
  columns: number,
  rows: number,
  cellM: number,
): number[] {
  if (!(columns > 0 && rows > 0 && cellM > 0)) throw new Error("the ground needs cells");
  const out = new Array<number>(columns * rows).fill(0);
  let variance = 0;
  for (const w of pattern) {
    const a = disc ? w.disc : w.star;
    if (Math.hypot(w.fx, w.fy) * cellM > 0.5) continue;
    variance += (a * a) / 2;
    const kx = 2 * Math.PI * w.fx;
    const ky = 2 * Math.PI * w.fy;
    const start = w.phase - kx * WIND_M_S * timeS;
    const across = Array.from({ length: columns }, (_, c) => start + kx * cellM * (c + 0.5 - columns / 2));
    const cosines = across.map((p) => a * Math.cos(p));
    const sines = across.map((p) => a * Math.sin(p));
    for (let r = 0; r < rows; r += 1) {
      const down = ky * cellM * (r + 0.5 - rows / 2);
      const cDown = Math.cos(down);
      const sDown = Math.sin(down);
      for (let c = 0; c < columns; c += 1) out[r * columns + c] += cosines[c] * cDown - sines[c] * sDown;
    }
  }
  return out.map((g) => Math.exp(g - variance / 2));
}
