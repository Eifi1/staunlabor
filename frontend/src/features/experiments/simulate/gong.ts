/**
 * The gong that blooms in the browser: the port of `domain/experiments/gong_shimmer.py`, whose docstring has the sheet, the
 * sources and what is left out. The page runs the time loop itself, so that the sheet moves at 60 frames a second;
 * `scripts/write-experiments-cases.py` holds it to the engine (`cases/gong.json`, `simulate.test.ts`).
 *
 * A hard stroke magnifies a small difference some hundredfold, so the last digits of its run need not agree.
 */

/** The sheet's sides (m), Young's modulus (Pa), density (kg/m³), Poisson's ratio, the rate the swing is lost at (1/s). */
const SIDE_X_M = 0.6;
const SIDE_Y_M = 0.4;
const YOUNG_PA = 2e11;
const DENSITY_KG_M3 = 7860;
const POISSON = 0.3;
const LOSS_PER_S = 0.75;
/** The modes' half waves along a side, and the stress terms'. */
const HALF_WAVES = [1, 3, 5, 7] as const;
const STRESS_WAVES = [1, 3, 5, 7, 9] as const;
/** Steps a second, the steps one reading is averaged over, the run's length (s). */
export const STEPS_PER_S = 12_000;
export const WINDOW_STEPS = 600;
export const RUN_S = 2;
/** A mode is counted among the high ones from this many times the lowest note on. */
const HIGH_FROM = 10;
export const FORCE_N = [1, 120] as const;
export const CONTACT_S = [0.016, 0.04] as const;
export const THICKNESS_M = [0.0008, 0.0015] as const;

/** The beater's greatest push, how long it touches the sheet, the sheet's thickness. */
export interface Stroke {
  force_n: number;
  contact_s: number;
  thickness_m: number;
}

/** The sheet `steps` steps after the beater first touched it: each mode's deflection, speed and coupling pull. */
export interface Motion {
  steps: number;
  q: readonly number[];
  v: readonly number[];
  kick: readonly number[];
  /** The centre's largest deflection so far (m). */
  swing_m: number;
  /** The energy shares summed up in the reading under way, and the readings done since the beater left. */
  pending: readonly number[];
  readings: readonly (readonly number[])[];
}

/** What the page shows of a stroke at one moment; `null` until the first reading is done. */
export interface GongFigures {
  seconds: number;
  lowest_hz: number;
  highest_hz: number;
  first_hz: number | null;
  now_hz: number | null;
  high_share: number | null;
  swing_thicknesses: number;
  energy_j: number;
}

/** Each mode's half waves along the two sides. */
const MODES: readonly (readonly [number, number])[] = HALF_WAVES.flatMap((m) => HALF_WAVES.map((n) => [m, n] as const));
const N = MODES.length;
const PAIRS = MODES.flatMap((_, i) => Array.from({ length: i + 1 }, (_, j) => [i, j] as const));
const CENTRE = MODES.map(([m, n]) => (((m + n - 2) / 2) % 2 === 0 ? 1 : -1));

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new RangeError(says);
}

function check(stroke: Stroke): void {
  within(stroke.force_n, FORCE_N, "the push is 1 to 120 newtons");
  within(stroke.contact_s, CONTACT_S, "the beater touches the sheet for 16 to 40 milliseconds");
  within(stroke.thickness_m, THICKNESS_M, "the sheet is 0.8 to 1.5 mm thick");
}

/** `∫₀¹ [cos (wave−1)πs − cos (wave+1)πs]·½[cos low·πs + sign·cos high·πs] ds`. */
function overlap(wave: number, low: number, high: number, sign: number): number {
  const mean = (k: number, other: number) => (k !== other ? 0 : k === 0 ? 1 : 0.5);
  return 0.5 * (mean(wave - 1, low) + sign * mean(wave - 1, high) - mean(wave + 1, low) - sign * mean(wave + 1, high));
}

/** `∫₀¹` of the product of two stress terms' `power`-th derivatives, over `π` to twice that power. */
function stiff(one: number, other: number, power: number): number {
  let total = 0;
  for (const [k, a] of [
    [one - 1, 1],
    [one + 1, -1],
  ])
    for (const [m, b] of [
      [other - 1, 1],
      [other + 1, -1],
    ])
      if (k === m) total += a * b * (k === 0 ? 1 : 0.5) * k ** (2 * power);
  return total;
}

/** Cholesky's lower factor of a symmetric positive matrix. */
function factors(matrix: readonly (readonly number[])[]): number[][] {
  const low = matrix.map(() => new Array<number>(matrix.length).fill(0));
  matrix.forEach((row, i) => {
    for (let j = 0; j <= i; j++) {
      let rest = row[j];
      for (let k = 0; k < j; k++) rest -= low[i][k] * low[j][k];
      low[i][j] = i === j ? Math.sqrt(rest) : rest / low[j][j];
    }
  });
  return low;
}

/** How each pair of modes stretches the sheet, pair after pair, in terms whose energies simply add up (1/m²). */
function stretched(): Float64Array {
  const ax = Math.PI / SIDE_X_M;
  const ay = Math.PI / SIDE_Y_M;
  const area = SIDE_X_M * SIDE_Y_M;
  const terms = STRESS_WAVES.flatMap((m) => STRESS_WAVES.map((n) => [m, n] as const));
  const low = factors(
    terms.map(([m, n]) =>
      terms.map(
        ([u, w]) =>
          area *
          (ax ** 4 * stiff(m, u, 2) * stiff(n, w, 0) +
            2 * ax ** 2 * ay ** 2 * stiff(m, u, 1) * stiff(n, w, 1) +
            ay ** 4 * stiff(m, u, 0) * stiff(n, w, 2)),
      ),
    ),
  );
  const found = new Float64Array(PAIRS.length * terms.length);
  PAIRS.forEach(([i, j], pair) => {
    const [p, r] = MODES[i];
    const [q, s] = MODES[j];
    const at = pair * terms.length;
    terms.forEach(([m, n], k) => {
      const sines = overlap(m, Math.abs(p - q), p + q, -1) * overlap(n, Math.abs(r - s), r + s, -1);
      const cosines = overlap(m, Math.abs(p - q), p + q, 1) * overlap(n, Math.abs(r - s), r + s, 1);
      let load = area * ax ** 2 * ay ** 2 * ((p * p * s * s + r * r * q * q) * sines - 2 * p * r * q * s * cosines);
      for (let x = 0; x < k; x++) load -= low[k][x] * found[at + x];
      found[at + k] = load / low[k][k];
    });
  });
  return found;
}

/** Worked out once, when a page first asks: it holds for every thickness. */
let stretchKept: Float64Array | undefined;
function stretch(): Float64Array {
  stretchKept ??= stretched();
  return stretchKept;
}

/** The modes' angular frequencies at a thickness: `ω = √(D/ρh)·[(mπ/a)² + (nπ/b)²]`. */
function omegas(thickness: number): number[] {
  const speed = Math.sqrt((YOUNG_PA * thickness ** 2) / (12 * (1 - POISSON ** 2) * DENSITY_KG_M3));
  return MODES.map(([m, n]) => speed * (((m * Math.PI) / SIDE_X_M) ** 2 + ((n * Math.PI) / SIDE_Y_M) ** 2));
}

/** The deflection (m) at a place, both sides counted from 0 to 1. */
export function deflectionM(motion: Motion, x: number, y: number): number {
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const [m, n] = MODES[i];
    sum += motion.q[i] * Math.sin(m * Math.PI * x) * Math.sin(n * Math.PI * y);
  }
  return sum;
}

/** Each mode's own note at a thickness (Hz). */
export function notesHz(thickness: number): number[] {
  return omegas(thickness).map((w) => w / (2 * Math.PI));
}

const TERMS = STRESS_WAVES.length ** 2;
/** `E·h/2` over the mode's mass `ρ·h·a·b/4`: the thickness cancels. */
const PER_KG = (2 * YOUNG_PA) / (DENSITY_KG_M3 * SIDE_X_M * SIDE_Y_M);

/** The stress terms of a deflected sheet, into `stress`. */
function strain(rows: Float64Array, q: ArrayLike<number>, stress: Float64Array): void {
  stress.fill(0);
  let at = 0;
  for (let i = 0; i < N; i++)
    for (let j = 0; j <= i; j++) {
      const both = (i === j ? 1 : 2) * q[i] * q[j];
      for (let x = 0; x < TERMS; x++) stress[x] += both * rows[at++];
    }
}

/** The stretched sheet's pull on every mode, into `kick`; `stress` is room to work in. */
function pull(rows: Float64Array, q: Float64Array, kick: Float64Array, stress: Float64Array): void {
  strain(rows, q, stress);
  kick.fill(0);
  let at = 0;
  for (let i = 0; i < N; i++)
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let x = 0; x < TERMS; x++) sum += stress[x] * rows[at++];
      kick[i] -= PER_KG * sum * q[j];
      if (i !== j) kick[j] -= PER_KG * sum * q[i];
    }
}

/** The beater's push at a step (N): a raised cosine, naught once it has left. */
function pushN(stroke: Stroke, step: number): number {
  const part = step / (stroke.contact_s * STEPS_PER_S);
  return part < 1 ? (stroke.force_n / 2) * (1 - Math.cos(2 * Math.PI * part)) : 0;
}

/** The sheet at rest as the beater touches it. */
export function begin(): Motion {
  const still = new Array<number>(N).fill(0);
  return { steps: 0, q: still, v: still, kick: still, swing_m: 0, pending: still, readings: [] };
}

/** Each mode's part of the energy of all modes, added to `sums`. */
function addShares(w: readonly number[], q: Float64Array, v: Float64Array, sums: number[]): void {
  let total = 0;
  for (let i = 0; i < N; i++) total += v[i] ** 2 + (w[i] * q[i]) ** 2;
  for (let i = 0; i < N; i++) sums[i] += (v[i] ** 2 + (w[i] * q[i]) ** 2) / total;
}

/** The motion `steps` steps on. */
export function advance(stroke: Stroke, motion: Motion, steps: number): Motion {
  check(stroke);
  if (!(Number.isInteger(steps) && steps >= 0)) throw new RangeError("the steps are naught or more");
  const w = omegas(stroke.thickness_m);
  const kg = (DENSITY_KG_M3 * stroke.thickness_m * SIDE_X_M * SIDE_Y_M) / 4;
  const rows = stretch();
  const dt = 1 / STEPS_PER_S;
  const fade = Math.exp(-LOSS_PER_S * dt);
  const turns = w.map((x) => Math.sqrt(x * x - LOSS_PER_S ** 2));
  const cos = turns.map((d) => Math.cos(d * dt));
  const sin = turns.map((d) => Math.sin(d * dt));
  // The first reading begins once the beater has left.
  const freeFrom = Math.ceil(stroke.contact_s * STEPS_PER_S);
  const q = Float64Array.from(motion.q);
  const v = Float64Array.from(motion.v);
  const kick = Float64Array.from(motion.kick);
  const stress = new Float64Array(TERMS);
  const readings = [...motion.readings];
  let pending = [...motion.pending];
  let swing = motion.swing_m;
  const halfKick = (step: number) => {
    const push = pushN(stroke, step) / kg;
    for (let i = 0; i < N; i++) v[i] += (dt / 2) * (kick[i] + push * CENTRE[i]);
  };
  for (let step = motion.steps; step < motion.steps + steps; step++) {
    halfKick(step);
    let centre = 0;
    for (let i = 0; i < N; i++) {
      const [a, b] = [q[i], v[i]];
      q[i] = fade * (a * cos[i] + ((b + LOSS_PER_S * a) / turns[i]) * sin[i]);
      v[i] = fade * (b * cos[i] - ((LOSS_PER_S * b + w[i] * w[i] * a) / turns[i]) * sin[i]);
      centre += q[i] * CENTRE[i];
    }
    pull(rows, q, kick, stress);
    halfKick(step + 1);
    swing = Math.max(swing, Math.abs(centre));
    if (step < freeFrom) continue;
    addShares(w, q, v, pending);
    if ((step + 1 - freeFrom) % WINDOW_STEPS === 0) {
      readings.push(pending.map((x) => x / WINDOW_STEPS));
      pending = new Array<number>(N).fill(0);
    }
  }
  return { steps: motion.steps + steps, q: [...q], v: [...v], kick: [...kick], swing_m: swing, pending, readings };
}

/** The mean frequency of a reading (Hz), each mode's note counted by its share of the energy. */
export function brightnessHz(stroke: Stroke, shares: readonly number[]): number {
  const notes = notesHz(stroke.thickness_m);
  return shares.reduce((sum, share, i) => sum + share * notes[i], 0);
}

/** All the sheet's energy (J): moving, bending and stretching. */
function energyJ(stroke: Stroke, { q, v }: Motion): number {
  const w = omegas(stroke.thickness_m);
  const kg = (DENSITY_KG_M3 * stroke.thickness_m * SIDE_X_M * SIDE_Y_M) / 4;
  const stress = new Float64Array(TERMS);
  strain(stretch(), q, stress);
  const swinging = w.reduce((sum, x, i) => sum + v[i] ** 2 + (x * q[i]) ** 2, 0);
  const stretching = stress.reduce((sum, x) => sum + x * x, 0);
  return (kg / 2) * swinging + ((YOUNG_PA * stroke.thickness_m) / 8) * stretching;
}

/** What the page shows of a stroke at one moment. */
export function figures(stroke: Stroke, motion: Motion): GongFigures {
  check(stroke);
  const notes = notesHz(stroke.thickness_m);
  const first = motion.readings.at(0);
  const now = motion.readings.at(-1);
  return {
    seconds: motion.steps / STEPS_PER_S,
    lowest_hz: notes[0],
    highest_hz: notes[N - 1],
    first_hz: first ? brightnessHz(stroke, first) : null,
    now_hz: now ? brightnessHz(stroke, now) : null,
    high_share: now ? now.reduce((sum, s, i) => (notes[i] >= HIGH_FROM * notes[0] ? sum + s : sum), 0) : null,
    swing_thicknesses: motion.swing_m / stroke.thickness_m,
    energy_j: energyJ(stroke, motion),
  };
}
