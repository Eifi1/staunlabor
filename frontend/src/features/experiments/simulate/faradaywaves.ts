/**
 * Faraday's waves, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/faraday_wave.py` — which ripple swings at
 * half the beat, how hard one must shake for it to grow, its swing beside the dish's and what the shaking gives it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the dish shakes at the screen's pace and the reader moves the sliders on the way. Closed forms and one bisection, no time loop.
 * Not ported: the page's start, which comes with the defaults, and the ripple left to itself without friction (`free_hz`), which only a
 * check reads. A change to the model is made in Python first.
 */

export type Liquid = "water" | "thin" | "thick";
export type Pattern = "squares" | "hexagons" | "stripes";

/** The engine's `Setup`: the liquid, shakes a second, the depth, mm, and the dish's highest acceleration, g. */
export interface Setup {
  liquid: Liquid;
  hz: number;
  depth_mm: number;
  shake_g: number;
}

/** The engine's `RippleFigures`. */
export interface RippleFigures {
  wave_mm: number;
  ripple_hz: number;
  threshold_g: number;
  damping_s: number;
  growth_s: number;
  double_shakes: number | null;
  stroke_mm: number;
  pattern: Pattern;
}

const G0 = 9.80665;
/** Viscosity and surface tension, each over the density: m²/s and m³/s². */
const LIQUIDS: Readonly<Record<Liquid, readonly [number, number]>> = {
  water: [1.0016e-3 / 998.2, 72.8e-3 / 998.2],
  thin: [0.1e-4, 19.8e-3 / 929],
  thick: [0.3e-4, 19.8e-3 / 929],
};
/** The measured threshold of the thinner oil, 3 mm deep: shakes a second and g. */
export const READ_OFF: readonly (readonly [number, number])[] = [
  [20, 0.38],
  [40, 0.74],
  [60, 1.41],
  [100, 3.3],
];
const BOUNDS: readonly (readonly ["hz" | "depth_mm" | "shake_g", number, number])[] = [
  ["hz", 20, 100],
  ["depth_mm", 2, 10],
  ["shake_g", 0.05, 15],
];
const WAVE_NUMBERS = [10, 20000] as const;
const HALVINGS = 60;
/** The trembling from which ripples start and to which they fade, as a share of the height at which the page stops them. */
export const REST = 0.05;
const LAG = Math.PI / 4;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.liquid in LIQUIDS)) throw new Error("liquid must be water, thin or thick");
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(s[name] >= lowest && s[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
}

/** `ω₀² = tanh(kh)·(g·k + T·k³/ρ)`. */
function free(tension: number, k: number, depthM: number): number {
  return Math.tanh(k * depthM) * (G0 * k + tension * k ** 3);
}

/** Müller et al.'s `Im X` at the ripple's own swing: at the bottom, in the bulk, at the surface. */
function friction(viscosity: number, k: number, depthM: number, omega: number): number {
  const eps = (viscosity * k * k) / omega;
  const tanh = Math.tanh(k * depthM);
  const coth = 1 / tanh;
  const bottom = Math.sqrt(eps / 2) / (Math.sinh(k * depthM) * Math.cosh(k * depthM));
  const surface = (eps ** 1.5 / (2 * Math.SQRT2)) * (-15 * tanh + 5 * coth + 2 * coth ** 3);
  return bottom + eps * (3 + coth ** 2) + surface;
}

/** The wave number whose own swing is half the beat. */
function inTune(liquid: Liquid, hz: number, depthM: number): number {
  const tension = LIQUIDS[liquid][1];
  const omega = Math.PI * hz;
  let [low, high]: [number, number] = [WAVE_NUMBERS[0], WAVE_NUMBERS[1]];
  for (let i = 0; i < HALVINGS; i++) {
    const k = (low + high) / 2;
    if (free(tension, k, depthM) < omega ** 2) low = k;
    else high = k;
  }
  return (low + high) / 2;
}

/** The damping, 1/s, and the threshold, g. */
function limitOf(liquid: Liquid, hz: number, depthM: number, k: number): [number, number] {
  const omega = Math.PI * hz;
  const damping = (omega * friction(LIQUIDS[liquid][0], k, depthM, omega)) / 2;
  return [damping, (4 * damping * omega) / (k * Math.tanh(k * depthM)) / G0];
}

/** The least shaking at which ripples grow, g. */
export function thresholdG(liquid: Liquid, hz: number, depthMm: number): number {
  const depthM = depthMm / 1000;
  return limitOf(liquid, hz, depthM, inTune(liquid, hz, depthM))[1];
}

/** What was seen just above the threshold. */
function patternOf(liquid: Liquid, hz: number): Pattern {
  if (liquid === "water") return "squares";
  if (hz < 25) return "hexagons";
  return liquid === "thick" && hz > 50 ? "stripes" : "squares";
}

/** The page's numbers for `s`. */
export function figures(s: Setup): RippleFigures {
  checkSetup(s);
  const depthM = s.depth_mm / 1000;
  const k = inTune(s.liquid, s.hz, depthM);
  const [damping, limit] = limitOf(s.liquid, s.hz, depthM, k);
  const growth = damping * (s.shake_g / limit - 1);
  return {
    wave_mm: (2000 * Math.PI) / k,
    ripple_hz: s.hz / 2,
    threshold_g: limit,
    damping_s: damping,
    growth_s: growth,
    double_shakes: growth === 0 ? null : (Math.LN2 * s.hz) / Math.abs(growth),
    stroke_mm: (1000 * s.shake_g * G0) / (2 * Math.PI * s.hz) ** 2,
    pattern: patternOf(s.liquid, s.hz),
  };
}

/** How high the ripples swing `shakes` shakes after they swung `height` high, both as shares of the page's highest. */
export function swell(s: Setup, growthS: number, height: number, shakes: number): number {
  if (!(height >= REST && height <= 1 && shakes >= 0)) {
    throw new Error(`height must be ${REST} to 1 and shakes naught or more`);
  }
  return Math.min(1, Math.max(REST, height * Math.exp(Math.min(10, (growthS * shakes) / s.hz))));
}

/** Where the dish is, −1 (lowest, the liquid heaviest) to 1. */
export function dish(shakes: number): number {
  return -Math.cos(2 * Math.PI * shakes);
}

/** Where a ripple that swings at `beatShare` of the beat is, −1 to 1. */
export function ripple(beatShare: number, shakes: number): number {
  return Math.cos(2 * Math.PI * beatShare * shakes + LAG);
}

/** What the shaking gives such a ripple (above naught) or takes from it at this moment, −1 to 1. */
export function gain(beatShare: number, shakes: number): number {
  return -dish(shakes) * Math.sin(4 * Math.PI * beatShare * shakes + 2 * LAG);
}
