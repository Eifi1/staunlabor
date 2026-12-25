/**
 * The mirror that takes the trembling out of a star, in the browser: `adaptive_optics.py`, line by line, held to it by
 * `simulate/cases/adaptivemirror.json` (`simulate.test.ts`). The engine's docstring says what the model is, from which
 * sources, and what it leaves out.
 *
 * Unlike the engine it adds up the waves in flat arrays, real and imaginary parts apart, one number after the other: the
 * page asks for two fronts and two stars a frame, and a phone has to keep up.
 */

/** The wavelength of the picture, in the near infrared, and visible light's, for which `r₀` is told (m). */
export const LAMBDA_M = 2.2e-6;
export const VISIBLE_M = 0.5e-6;
const ARCSEC = Math.PI / 648_000;
const SPECTRUM = 0.023;
const STRUCTURE = 6.88;
const APERTURE = 1.0299;
const FITTING = 0.28;
const ROUNDS = 2;
/** Below this sharpness `exp(−σ²)` no longer holds. */
export const LEAST_STREHL = 0.1;
/** Points across the opening, and across the star's picture, which is this wide (arcseconds). */
export const GRID = 48;
export const PIXELS = 65;
export const FIELD_ARCSEC = 1.6;
const WIND_RAD = 0.3;
const SEED = 7;
export const BOUNDS = {
  diameter_m: [1, 10],
  fried_m: [0.08, 0.25],
  wind_m_s: [3, 40],
  across: [2, 41],
  rate_hz: [50, 2000],
} as const;

export type Bounded = keyof typeof BOUNDS;
/** The telescope's width, the calm patch in visible light, the wind, the pushers in a row, the settings a second. */
export type Setup = Record<Bounded, number>;

export interface Wave {
  m: number;
  n: number;
  height: number;
  phase: number;
}

export interface AdaptiveFigures {
  calm_m: number;
  gap_m: number;
  pushers: number;
  late_s: number;
  steady_s: number;
  fine: number;
  lag: number;
  strehl: number | null;
  visible: number | null;
  blurred_arcsec: number;
  sharp_arcsec: number;
  bent_nm: number;
  left_nm: number;
}

/** A value for each point of the opening's square, a row for each `y`. */
export type Front = readonly (readonly number[])[];

function check(s: Setup): void {
  for (const name of Object.keys(BOUNDS) as Bounded[]) {
    const [low, high] = BOUNDS[name];
    const value = s[name];
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (!Number.isInteger(s.across)) throw new Error("across is a whole number");
}

/** `r₀(λ) = r₀·(λ/0.5 µm)^(6/5)`. */
export const calmM = (fried_m: number, wavelength_m: number) => fried_m * (wavelength_m / VISIBLE_M) ** 1.2;

/** The squared phase left at a wavelength: too fine for the pushers, and changed meanwhile. */
function parts(s: Setup, wavelength_m: number): [number, number] {
  const calm = calmM(s.fried_m, wavelength_m);
  const drift = (s.wind_m_s * ROUNDS) / s.rate_hz;
  const gap = s.diameter_m / (s.across - 1);
  return [FITTING * (gap / calm) ** (5 / 3), STRUCTURE * (drift / calm) ** (5 / 3)];
}

/** `S = exp(−σ²)`; `null` below a tenth. */
export function strehl(s: Setup, wavelength_m: number): number | null {
  const [fine, lag] = parts(s, wavelength_m);
  const sharp = Math.exp(-(fine + lag));
  return sharp >= LEAST_STREHL ? sharp : null;
}

/** The points of a square grid, `across` in a row, that lie under the round mirror. */
function pushersOf(across: number): number {
  let count = 0;
  for (let a = 1 - across; a < across; a += 2) {
    for (let b = 1 - across; b < across; b += 2) if (a * a + b * b <= (across - 1) ** 2) count += 1;
  }
  return count;
}

/** The page's numbers, over a long time. */
export function figures(s: Setup): AdaptiveFigures {
  check(s);
  const calm = calmM(s.fried_m, LAMBDA_M);
  const [fine, lag] = parts(s, LAMBDA_M);
  const nm = (LAMBDA_M / (2 * Math.PI)) * 1e9;
  return {
    calm_m: calm,
    gap_m: s.diameter_m / (s.across - 1),
    pushers: Math.max(4, pushersOf(s.across)),
    late_s: ROUNDS / s.rate_hz,
    steady_s: (STRUCTURE ** (-3 / 5) * calm) / s.wind_m_s,
    fine,
    lag,
    strehl: strehl(s, LAMBDA_M),
    visible: strehl(s, VISIBLE_M),
    blurred_arcsec: LAMBDA_M / Math.min(calm, s.diameter_m) / ARCSEC,
    sharp_arcsec: LAMBDA_M / s.diameter_m / ARCSEC,
    bent_nm: nm * Math.sqrt(APERTURE * (s.diameter_m / calm) ** (5 / 3)),
    left_nm: nm * Math.sqrt(fine + lag),
  };
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The bent wave as plane waves `f = (m, n)/(2D)`, half of the plane (the other half says the same). */
export function waves(s: Setup): Wave[] {
  check(s);
  const draw = mulberry(SEED);
  const step = 1 / (2 * s.diameter_m);
  const strength = SPECTRUM * calmM(s.fried_m, LAMBDA_M) ** (-5 / 3);
  const found: Wave[] = [];
  for (let n = 0; n <= GRID; n += 1) {
    for (let m = n ? -GRID : 1; m <= GRID; m += 1) {
      const power = strength * (step * Math.hypot(m, n)) ** (-11 / 3);
      found.push({ m, n, height: 2 * Math.sqrt(power) * step, phase: 2 * Math.PI * draw() });
    }
  }
  return found;
}

/** `exp(i·step·a·b)` for every `a` of the rows and `b` of the columns, cosines and sines apart. */
function turns(rows: number[], columns: number[], step: number): { cos: Float64Array; sin: Float64Array } {
  const cos = new Float64Array(rows.length * columns.length);
  const sin = new Float64Array(rows.length * columns.length);
  rows.forEach((a, i) =>
    columns.forEach((b, j) => {
      cos[i * columns.length + j] = Math.cos(step * a * b);
      sin[i * columns.length + j] = Math.sin(step * a * b);
    }),
  );
  return { cos, sin };
}

const SIZE = 2 * GRID + 1;
/** The points of the opening from its middle, in its `GRID`ths. */
const POINTS = Array.from({ length: GRID }, (_, i) => i + 0.5 - GRID / 2);
const ORDERS = Array.from({ length: SIZE }, (_, k) => k - GRID);
const TABLE = turns(POINTS, ORDERS, Math.PI / GRID);

/** Adds up waves, given by their real and imaginary parts, over the opening. */
function add(re: Float64Array, im: Float64Array): number[][] {
  const rowRe = new Float64Array((GRID + 1) * GRID);
  const rowIm = new Float64Array((GRID + 1) * GRID);
  for (let n = 0; n <= GRID; n += 1) {
    for (let i = 0; i < GRID; i += 1) {
      let x = 0;
      let y = 0;
      for (let k = 0; k < SIZE; k += 1) {
        const c = TABLE.cos[i * SIZE + k];
        const d = TABLE.sin[i * SIZE + k];
        x += re[n * SIZE + k] * c - im[n * SIZE + k] * d;
        y += re[n * SIZE + k] * d + im[n * SIZE + k] * c;
      }
      rowRe[n * GRID + i] = x;
      rowIm[n * GRID + i] = y;
    }
  }
  return POINTS.map((_, j) =>
    POINTS.map((__, i) => {
      let sum = 0;
      for (let n = 0; n <= GRID; n += 1) {
        const at = j * SIZE + n + GRID;
        sum += rowRe[n * GRID + i] * TABLE.cos[at] - rowIm[n * GRID + i] * TABLE.sin[at];
      }
      return sum;
    }),
  );
}

/** The wave over the opening at a moment, in radians of phase at the picture's wavelength: as the air bent it, and as
 *  the mirror leaves it. */
export function fronts(s: Setup, air: readonly Wave[], time_s: number): { bent: Front; left: Front } {
  check(s);
  const turning = (Math.PI / s.diameter_m) * s.wind_m_s;
  const [re, im, leftRe, leftIm] = Array.from({ length: 4 }, () => new Float64Array((GRID + 1) * SIZE));
  for (const { m, n, height, phase } of air) {
    const turn = turning * (m * Math.cos(WIND_RAD) + n * Math.sin(WIND_RAD));
    const at = n * SIZE + m + GRID;
    const now = phase - turn * time_s;
    re[at] = height * Math.cos(now);
    im[at] = height * Math.sin(now);
    // A wave the mirror follows is taken away as it was a little while ago.
    const followed = m * m + n * n <= (s.across - 1) ** 2;
    const then = now + (turn * ROUNDS) / s.rate_hz;
    leftRe[at] = re[at] - (followed ? height * Math.cos(then) : 0);
    leftIm[at] = im[at] - (followed ? height * Math.sin(then) : 0);
  }
  return { bent: add(re, im), left: add(leftRe, leftIm) };
}

/** The star's picture: the brightness of each pixel over the brightest of an unbent wave, a row for each `y`. */
export function star(s: Setup, front: Front): number[][] {
  check(s);
  const pixel = (FIELD_ARCSEC * ARCSEC) / (PIXELS - 1);
  const places = Array.from({ length: PIXELS }, (_, k) => k - (PIXELS - 1) / 2);
  const table = turns(places, POINTS, (-2 * Math.PI * pixel * s.diameter_m) / GRID / LAMBDA_M);
  const rowRe = new Float64Array(GRID * PIXELS);
  const rowIm = new Float64Array(GRID * PIXELS);
  let points = 0;
  for (let j = 0; j < GRID; j += 1) {
    for (let i = 0; i < GRID; i += 1) {
      if (Math.hypot(POINTS[i], POINTS[j]) > GRID / 2) continue;
      points += 1;
      const a = Math.cos(front[j][i]);
      const b = Math.sin(front[j][i]);
      for (let k = 0; k < PIXELS; k += 1) {
        const c = table.cos[k * GRID + i];
        const d = table.sin[k * GRID + i];
        rowRe[j * PIXELS + k] += a * c - b * d;
        rowIm[j * PIXELS + k] += a * d + b * c;
      }
    }
  }
  return places.map((_, q) =>
    places.map((__, k) => {
      let x = 0;
      let y = 0;
      for (let j = 0; j < GRID; j += 1) {
        const c = table.cos[q * GRID + j];
        const d = table.sin[q * GRID + j];
        x += rowRe[j * PIXELS + k] * c - rowIm[j * PIXELS + k] * d;
        y += rowRe[j * PIXELS + k] * d + rowIm[j * PIXELS + k] * c;
      }
      return (x * x + y * y) / points ** 2;
    }),
  );
}
