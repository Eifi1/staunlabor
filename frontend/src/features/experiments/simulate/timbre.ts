/**
 * One tone made of many, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/harmonic_timbre.py` — the three mixes,
 * the wave their partials add up to, how often it repeats, the first partial's
 * share, the strength and the furthest swing — held to it by `simulate.test.ts`.
 *
 * Why here: the wave and the sound follow the reader's finger on a partial. A
 * change to the model is made in Python first. `oscillatorTerms` alone has no
 * twin there: the same partials as the browser's audio wants them.
 */

export const PARTIALS = 10;
export const RECIPES = ["triangle", "square", "sawtooth"] as const;
export const PHASES = ["start", "crest", "alternate"] as const;
export type Recipe = (typeof RECIPES)[number];
export type Phase = (typeof PHASES)[number];
export const SHAPE_PHASE: Record<Recipe, Phase> = { triangle: "crest", square: "start", sawtooth: "start" };
export const PITCH_HZ = [100, 880] as const;
export const SAMPLES = 2000;

const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => i + 1);

/** The engine's `Mix`: ten levels, the phases, the lowest and highest partial that sound, the fundamental. */
export interface Mix {
  levels: readonly number[];
  phase: Phase;
  lowest: number;
  highest: number;
  pitch_hz: number;
}

/** The engine's `TimbreFigures`. */
export interface TimbreFigures {
  sounding: number[];
  count: number;
  repeats_hz: number;
  top_hz: number;
  first_share: number;
  rms: number;
  peak: number;
}

export function recipe(kind: Recipe): number[] {
  if (!RECIPES.includes(kind)) throw new Error("the mix is a triangle's, a square's or a sawtooth's");
  const power = kind === "triangle" ? 2 : 1;
  return NUMBERS.map((n) => (n % 2 === 1 || kind === "sawtooth" ? 1 / n ** power : 0));
}

/** The engine's `Mix.__post_init__`: the same bounds, the same refusals. */
function checkMix(m: Mix): void {
  if (m.levels.length !== PARTIALS || !m.levels.every((a) => a >= 0 && a <= 1)) {
    throw new Error("ten partials, each from 0 to 1");
  }
  if (!PHASES.includes(m.phase)) throw new Error("the partials start at naught, on their crests or in turn");
  if (!NUMBERS.includes(m.lowest) || !NUMBERS.includes(m.highest)) {
    throw new Error("a partial is a whole number from 1 to 10");
  }
  if (!(m.pitch_hz >= PITCH_HZ[0] && m.pitch_hz <= PITCH_HZ[1])) throw new Error("the pitch is 100 to 880 Hz");
}

const sounding = (m: Mix) => m.levels.map((a, i) => (m.lowest <= i + 1 && i + 1 <= m.highest ? a : 0));

const onCrest = (phase: Phase, n: number) => phase === "crest" || (phase === "alternate" && n % 2 === 0);

export function partial(m: Mix, n: number, turn: number): number {
  const angle = 2 * Math.PI * n * turn;
  return sounding(m)[n - 1] * (onCrest(m.phase, n) ? Math.cos(angle) : Math.sin(angle));
}

export function pressure(m: Mix, turn: number): number {
  return NUMBERS.reduce((sum, n) => sum + partial(m, n, turn), 0);
}

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));

export function ideal(kind: Recipe, turn: number): number {
  const share = turn - Math.floor(turn);
  if (kind === "square") return share === 0 || share === 0.5 ? 0 : (Math.sign(0.5 - share) * Math.PI) / 4;
  if (kind === "triangle") return (Math.PI ** 2 / 8) * (Math.abs(4 * share - 2) - 1);
  return share === 0 ? 0 : Math.PI * (0.5 - share);
}

export function figures(m: Mix): TimbreFigures {
  checkMix(m);
  const there = sounding(m);
  const power = there.reduce((sum, a) => sum + a * a, 0);
  let peak = 0;
  for (let i = 0; i < SAMPLES; i++) peak = Math.max(peak, Math.abs(pressure(m, i / SAMPLES)));
  return {
    sounding: there,
    count: there.filter((a) => a > 0).length,
    repeats_hz: there.reduce((common, a, i) => (a > 0 ? divisor(i + 1, common) : common), 0) * m.pitch_hz,
    top_hz: there.reduce((top, a, i) => (a > 0 ? i + 1 : top), 0) * m.pitch_hz,
    first_share: power > 0 ? there[0] ** 2 / power : 0,
    rms: Math.sqrt(power / 2),
    peak,
  };
}

/** The partials as Web Audio's `createPeriodicWave` takes them, cosines and sines with a constant first,
 *  scaled to the root mean square `rms`; all naught in silence. */
export function oscillatorTerms(m: Mix, rms: number): { cosines: number[]; sines: number[] } {
  const there = sounding(m);
  const own = Math.sqrt(there.reduce((sum, a) => sum + a * a, 0) / 2);
  const scaled = there.map((a) => (own > 0 ? (a * rms) / own : 0));
  return {
    cosines: [0, ...scaled.map((a, i) => (onCrest(m.phase, i + 1) ? a : 0))],
    sines: [0, ...scaled.map((a, i) => (onCrest(m.phase, i + 1) ? 0 : a))],
  };
}
