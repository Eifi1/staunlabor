/**
 * The chain that will not pass some tones, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/phonon_gap.py` (each ball's steady swing and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the balls swing as the reader moves the sliders, and the curve below is drawn from some hundreds of beats at once.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

const TENSION_N = 2.0;
const SPACING_M = 0.1;
const FRICTION_PER_S = 0.1;
const HAND_M = 0.01;
/** The balls drawn after the one in the hand; the last is a light one. */
export const BALLS = 20;

/** The engine's `Setup`: the light and the heavy balls' masses, g, and the hand's beat, Hz. */
export interface Setup {
  light_g: number;
  heavy_g: number;
  beat_hz: number;
}

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Setup, [number, number]> = {
  light_g: [30, 100],
  heavy_g: [100, 300],
  beat_hz: [0.5, 7.5],
};

/** The engine's `ChainFigures`. */
export interface ChainFigures {
  low_end_hz: number;
  high_start_hz: number;
  top_hz: number;
  even_top_hz: number;
  region: "low" | "gap" | "high" | "above";
  per_pair: number;
  arrives: number;
  even_arrives: number;
  heavy_swing: number;
  lag_deg: number;
  power_mw: number;
}

/** A complex number: its real and its imaginary part. */
type Complex = [number, number];

const add = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const times = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const size = (a: Complex) => Math.hypot(a[0], a[1]);

function inverse(a: Complex): Complex {
  const square = a[0] ** 2 + a[1] ** 2;
  return [a[0] / square, -a[1] / square];
}

/** The root with a real part of naught or more, from its size and half its angle. */
function root(a: Complex): Complex {
  const [length, half] = [Math.sqrt(size(a)), Math.atan2(a[1], a[0]) / 2];
  return [length * Math.cos(half), length * Math.sin(half)];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  for (const name of Object.keys(BOUNDS) as (keyof Setup)[]) {
    const [low, high] = BOUNDS[name];
    const value = setup[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

function masses(setup: Setup, even: boolean): [number, number] {
  if (even) {
    const mean = (setup.light_g + setup.heavy_g) / 2000;
    return [mean, mean];
  }
  return [setup.light_g / 1000, setup.heavy_g / 1000];
}

/** What the next ball swings for each 1 of the hand's, and what one of the hand's kind does two places on. */
function step([firstKg, secondKg]: [number, number], beatHz: number): { second: Complex; z: Complex } {
  const omega = 2 * Math.PI * beatHz;
  const k = TENSION_N / SPACING_M;
  const pull: Complex = [(omega * omega) / k, (-FRICTION_PER_S * omega) / k];
  const first: Complex = [2 - firstKg * pull[0], -firstKg * pull[1]];
  const other: Complex = [2 - secondKg * pull[0], -secondKg * pull[1]];
  const product = times(first, other);
  const half: Complex = [product[0] / 2 - 1, product[1] / 2];
  const square = times(half, half);
  const apart = root([square[0] - 1, square[1]]);
  const [plus, minus] = [add(half, apart), add(half, [-apart[0], -apart[1]])];
  const z = inverse(size(plus) >= size(minus) ? plus : minus);
  return { second: times([1 + z[0], z[1]], inverse(other)), z };
}

/** The hand and the `BALLS` balls after it: each one's swing in units of the hand's, in step with the hand and a quarter of a
 *  beat ahead of it; `even` for the chain of equal balls of the same weight. */
export function swings(setup: Setup, even: boolean): Complex[] {
  checkSetup(setup);
  const { second, z } = step(masses(setup, even), setup.beat_hz);
  const out: Complex[] = [];
  let here: Complex = [1, 0];
  for (let ball = 0; ball <= BALLS; ball++) {
    out.push(ball % 2 ? times(here, second) : here);
    if (ball % 2) here = times(here, z);
  }
  return out;
}

const edgeHz = (perKg: number) => Math.sqrt(((2 * TENSION_N) / SPACING_M) * perKg) / (2 * Math.PI);

/** The page's numbers for `setup`. */
export function figures(setup: Setup): ChainFigures {
  checkSetup(setup);
  const [light, heavy] = masses(setup, false);
  const even = masses(setup, true);
  const [lowEnd, highStart, top] = [edgeHz(1 / heavy), edgeHz(1 / light), edgeHz(1 / light + 1 / heavy)];
  const beat = setup.beat_hz;
  const { second, z } = step([light, heavy], beat);
  const lag = (-Math.atan2(z[1], z[0]) * 180) / Math.PI;
  return {
    low_end_hz: lowEnd,
    high_start_hz: highStart,
    top_hz: top,
    even_top_hz: edgeHz(2 / even[0]),
    region: beat <= lowEnd ? "low" : beat < highStart ? "gap" : beat <= top ? "high" : "above",
    per_pair: size(z),
    arrives: size(z) ** (BALLS / 2),
    even_arrives: size(step(even, beat).z) ** (BALLS / 2),
    heavy_swing: size(second),
    lag_deg: (lag + 360) % 360,
    power_mw: 1000 * (TENSION_N / SPACING_M) * Math.PI * beat * HAND_M ** 2 * -second[1],
  };
}
