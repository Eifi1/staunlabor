/**
 * A piano in the ear, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cochlea_map.py` — which place on the
 * inner ear's membrane belongs to a tone, how much of it one filter takes up,
 * and the wave that runs there — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the reader's finger on the pitch. A change to
 * the model is made in Python first.
 */

export const LENGTH_MM = 35;
export const GREENWOOD_HZ = 165.4;
export const SLOPE = 2.1;
export const BEND = 0.88;
export const INNER_HAIR_CELLS = 3500;
export const KAPPA = 1.5;
export const Q_ON = 20;
export const Q_OFF = 2.25;
export const STEPS = 1400;
export const TONE_HZ = [20, 20_000] as const;
export const SEMITONES = [0, 36] as const;
export const KEYS = 88;
export const KEY_A = 49;

/** The engine's `Setting`: the first tone, Hz, how many semitones the second lies above it (naught: none), and whether
 *  the outer hair cells work. */
export interface Setting {
  tone_hz: number;
  semitones: number;
  amplifier: boolean;
}

/** The engine's `Wave`. */
export interface Wave {
  real: number[];
  imag: number[];
  peak_mm: number;
  height: number;
  periods: number;
}

/** The engine's `ToneFigures`. */
export interface ToneFigures {
  hz: number;
  key: number | null;
  place_mm: number;
  erb_hz: number;
  erb_mm: number;
  peak_mm: number;
  periods: number;
  height_pct: number;
}

/** The engine's `CochleaFigures`. */
export interface CochleaFigures {
  tones: ToneFigures[];
  apart_mm: number;
  filters: number;
  cells: number;
  beyond: boolean;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setting.__post_init__`: the same bounds, the same refusals. */
function checkSetting(s: Setting): void {
  if (!within(s.tone_hz, TONE_HZ)) throw new Error("the tone is 20 to 20000 Hz");
  if (!within(s.semitones, SEMITONES)) throw new Error("the second tone lies 0 to 36 semitones higher");
}

export const frequencyAt = (mm: number) => GREENWOOD_HZ * (10 ** (SLOPE * (1 - mm / LENGTH_MM)) - BEND);

/** Where the tone `hz` belongs, mm from the window. */
export function placeMm(hz: number): number {
  return LENGTH_MM * (1 - Math.log10(hz / GREENWOOD_HZ + BEND) / SLOPE);
}

const hzPerMm = (hz: number) => ((SLOPE * Math.LN10) / LENGTH_MM) * (hz + GREENWOOD_HZ * BEND);

/** The width of the ear's filter round `hz`, Hz. */
export function erbHz(hz: number): number {
  return 24.7 * ((4.37 * hz) / 1000 + 1);
}

/** The piece of the membrane that filter takes up, mm. */
export function erbMm(hz: number): number {
  return erbHz(hz) / hzPerMm(hz);
}

function pianoKey(hz: number): number | null {
  const key = Math.floor(KEY_A + 12 * Math.log2(hz / 440) + 0.5);
  return key >= 1 && key <= KEYS ? key : null;
}

/** The grid of `k²`, its real and its imaginary part, 1/mm². */
function waveNumbersSquared(hz: number, quality: number): [Float64Array, Float64Array] {
  const re = new Float64Array(STEPS + 1);
  const im = new Float64Array(STEPS + 1);
  for (let i = 0; i <= STEPS; i++) {
    const r = frequencyAt((i * LENGTH_MM) / STEPS) / hz;
    const [a, b] = [r * r - 1, r / quality];
    const scale = KAPPA ** 2 / (a * a + b * b);
    re[i] = a * scale;
    im[i] = -b * scale;
  }
  return [re, im];
}

/** The pressure along the membrane: elimination from the window on, 1 there; back from the far end, naught there. */
function pressure(k2re: Float64Array, k2im: Float64Array): [Float64Array, Float64Array] {
  const square = (LENGTH_MM / STEPS) ** 2;
  const above = [new Float64Array(STEPS + 1), new Float64Array(STEPS + 1)];
  const right = [new Float64Array(STEPS + 1), new Float64Array(STEPS + 1)];
  right[0][0] = 1;
  for (let i = 1; i < STEPS; i++) {
    const a = k2re[i] * square - 2 - above[0][i - 1];
    const b = k2im[i] * square - above[1][i - 1];
    const size = a * a + b * b;
    // One over the pivot, and minus the last right side times it.
    const [u, v] = [a / size, -b / size];
    above[0][i] = u;
    above[1][i] = v;
    right[0][i] = -(right[0][i - 1] * u - right[1][i - 1] * v);
    right[1][i] = -(right[0][i - 1] * v + right[1][i - 1] * u);
  }
  const re = new Float64Array(STEPS + 1);
  const im = new Float64Array(STEPS + 1);
  for (let i = STEPS - 1; i >= 0; i--) {
    re[i] = right[0][i] - (above[0][i] * re[i + 1] - above[1][i] * im[i + 1]);
    im[i] = right[1][i] - (above[0][i] * im[i + 1] + above[1][i] * re[i + 1]);
  }
  return [re, im];
}

/** How far beside the grid's highest place the peak lies, in steps: the top of a parabola through three. */
function between(size: number[], top: number): number {
  if (top <= 0 || top >= size.length - 1) return 0;
  const [before, after] = [size[top - 1], size[top + 1]];
  return (before - after) / (2 * (before - 2 * size[top] + after));
}

/** The travelling wave of the tone `hz`. */
export function wave(hz: number, quality: number): Wave {
  const [kre, kim] = waveNumbersSquared(hz, quality);
  const [pre, pim] = pressure(kre, kim);
  const real: number[] = [];
  const imag: number[] = [];
  const size: number[] = [];
  let top = 0;
  for (let i = 0; i <= STEPS; i++) {
    real.push((pre[i] * kre[i] - pim[i] * kim[i]) / KAPPA ** 2);
    imag.push((pre[i] * kim[i] + pim[i] * kre[i]) / KAPPA ** 2);
    size.push(Math.hypot(real[i], imag[i]));
    if (size[i] > size[top]) top = i;
  }
  let lag = 0;
  for (let i = 1; i <= top; i++) {
    // The angle from the last place's swing to this one's.
    lag -= Math.atan2(imag[i] * real[i - 1] - real[i] * imag[i - 1], real[i] * real[i - 1] + imag[i] * imag[i - 1]);
  }
  return {
    real,
    imag,
    peak_mm: ((top + between(size, top)) * LENGTH_MM) / STEPS,
    height: size[top],
    periods: lag / (2 * Math.PI),
  };
}

function toneFigures(hz: number, amplifier: boolean): ToneFigures {
  const healthy = wave(hz, Q_ON);
  const here = amplifier ? healthy : wave(hz, Q_OFF);
  return {
    hz,
    key: pianoKey(hz),
    place_mm: placeMm(hz),
    erb_hz: erbHz(hz),
    erb_mm: erbMm(hz),
    peak_mm: here.peak_mm,
    periods: here.periods,
    height_pct: (100 * here.height) / healthy.height,
  };
}

/** The page's numbers for `s`. */
export function figures(s: Setting): CochleaFigures {
  checkSetting(s);
  const second = s.tone_hz * 2 ** (s.semitones / 12);
  const beyond = second > TONE_HZ[1];
  const pitches = beyond || s.semitones === 0 ? [s.tone_hz] : [s.tone_hz, second];
  const tones = pitches.map((hz) => toneFigures(hz, s.amplifier));
  const [first, last] = [tones[0], tones[tones.length - 1]];
  const apart = first.place_mm - last.place_mm;
  return {
    tones,
    apart_mm: apart,
    filters: apart / ((first.erb_mm + last.erb_mm) / 2),
    cells: (apart * INNER_HAIR_CELLS) / LENGTH_MM,
    beyond,
  };
}
