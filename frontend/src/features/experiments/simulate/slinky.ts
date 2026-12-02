/**
 * The falling slinky, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/slinky.py`, held to it by
 * `simulate.test.ts`.
 *
 * The slinky is drawn turn by turn as it falls, in slow motion, and its top,
 * bottom and centre of mass are plotted as they go, so the chain of 44 joints
 * is stepped here, a few dozen Runge–Kutta steps a frame; the hanging length,
 * the collapse time and when the chain's bottom moves are asked of this port
 * too: no route. A change to the physics is made in Python first.
 */

import { G } from "./constants";
import { rk4SecondOrder } from "./numerics";
import { roundHalfEven } from "./python";

export const TURNS = 86;
export const PIECES = 43;
export const CONTACT_RATIO = 100.0;
export const CONTACT_DAMPING = 0.5;
export const STEPS_PER_CONTACT = 5;
export const MOVED_M = 1e-6;
export const SAMPLE_STEPS = 10;
export const MAX_COLLAPSES = 4.0;

/** The engine's `Slinky`. */
export interface Slinky {
  mass_kg: number;
  stiffness_n_m: number;
  closed_m: number;
  pretension_n: number;
}

/** `ξ₁`: the share of the mass that hangs with its turns apart. */
export function openShare(s: Slinky): number {
  return 1 - s.pretension_n / (s.mass_kg * G);
}

/** `X_B = ℓ₁ + mg·ξ₁²/(2k)` (Cross and Wheatland's Eq. 11). */
export function hangingLengthM(s: Slinky): number {
  const xi = openShare(s);
  return s.closed_m + (s.mass_kg * G * xi * xi) / (2 * s.stiffness_n_m);
}

/** `X_com = ℓ₁/2 + (mg/2k)·(1 − ξ₁/3)·ξ₁²` (their Eq. 12). */
export function hangingCentreM(s: Slinky): number {
  const xi = openShare(s);
  return s.closed_m / 2 + ((s.mass_kg * G) / (2 * s.stiffness_n_m)) * (1 - xi / 3) * xi * xi;
}

/** `t_c = √(m·ξ₁³/(3k))` (their Eq. 18). */
export function collapseS(s: Slinky): number {
  const xi = openShare(s);
  return Math.sqrt((s.mass_kg * xi * xi * xi) / (3 * s.stiffness_n_m));
}

export function pieceKg(s: Slinky): number {
  return s.mass_kg / PIECES;
}

/** The joints' masses, top first: half a piece at either end. */
export function massesKg(s: Slinky): number[] {
  const piece = pieceKg(s);
  return [piece / 2, ...Array.from({ length: PIECES - 1 }, () => piece), piece / 2];
}

export function contactRate(s: Slinky): number {
  return CONTACT_RATIO * 2 * PIECES * Math.sqrt(s.stiffness_n_m / s.mass_kg);
}

/** The touching turns' spring, N/m, and damper, N·s/m. */
export function contact(s: Slinky): [number, number] {
  const rate = contactRate(s);
  const half = pieceKg(s) / 2;
  return [half * rate * rate, 2 * CONTACT_DAMPING * half * rate];
}

export function stepS(s: Slinky): number {
  return (2 * Math.PI) / (STEPS_PER_CONTACT * contactRate(s));
}

/** The joints at rest, metres below the hand, top first. */
export function hanging(s: Slinky): number[] {
  const piece = pieceKg(s);
  const stiff = PIECES * s.stiffness_n_m;
  const gap = s.closed_m / PIECES;
  const [spring] = contact(s);
  const x = [0.0];
  for (let j = 1; j <= PIECES; j++) {
    const weight = G * piece * (PIECES - j + 0.5);
    const last = x[x.length - 1];
    if (weight >= s.pretension_n) x.push(last + gap + (weight - s.pretension_n) / stiff);
    else x.push(last + gap + (weight - s.pretension_n) / (stiff + spring));
  }
  return x;
}

/** `a(x, v)` of every joint, down positive, the hand gone. */
export function accelerations(s: Slinky): (x: readonly number[], v: readonly number[]) => number[] {
  const inverse = massesKg(s).map((m) => 1 / m);
  const stiff = PIECES * s.stiffness_n_m;
  const gap = s.closed_m / PIECES;
  const pre = s.pretension_n;
  const [spring, damper] = contact(s);
  return (x, v) => {
    const out = new Array<number>(PIECES + 1).fill(G);
    for (let j = 1; j <= PIECES; j++) {
      const length = x[j] - x[j - 1];
      let pull = pre + stiff * (length - gap);
      if (length < gap) {
        const push = spring * (gap - length) - damper * (v[j] - v[j - 1]);
        if (push > 0) pull -= push;
      }
      out[j - 1] += pull * inverse[j - 1];
      out[j] -= pull * inverse[j];
    }
    return out;
  };
}

/** The centre of mass, metres below the hand. */
export function centreM(s: Slinky, x: readonly number[]): number {
  const masses = massesKg(s);
  let total = 0.0;
  for (let i = 0; i < masses.length; i++) total += masses[i] * x[i];
  return total / s.mass_kg;
}

export function checkDuration(s: Slinky, durationS: number): void {
  if (!(durationS > 0 && durationS <= MAX_COLLAPSES * collapseS(s)))
    throw new RangeError(`a run lasts more than nothing and at most ${MAX_COLLAPSES} collapse times`);
}

/** The engine's `SlinkyRun`. */
export interface SlinkyRun {
  t: number[];
  top_m: number[];
  bottom_m: number[];
  centre_m: number[];
}

/** The slinky let go at `t = 0` from hanging at rest, a sample every
 *  `SAMPLE_STEPS` steps. */
export function run(s: Slinky, durationS: number): SlinkyRun {
  checkDuration(s, durationS);
  const a = accelerations(s);
  const h = stepS(s);
  let x = hanging(s);
  let v = new Array<number>(PIECES + 1).fill(0.0);
  const steps = roundHalfEven(durationS / h);
  const out: SlinkyRun = { t: [], top_m: [], bottom_m: [], centre_m: [] };
  for (let i = 0; i <= steps; i++) {
    if (i % SAMPLE_STEPS === 0) {
      out.t.push(i * h);
      out.top_m.push(x[0]);
      out.bottom_m.push(x[PIECES]);
      out.centre_m.push(centreM(s, x));
    }
    if (i < steps) [x, v] = rk4SecondOrder(a, x, v, h);
  }
  return out;
}

/** When the chain's bottom has moved `MOVED_M`, interpolated within the step. */
export function bottomLeavesS(s: Slinky): number {
  const a = accelerations(s);
  const h = stepS(s);
  let x = hanging(s);
  let v = new Array<number>(PIECES + 1).fill(0.0);
  const rest = x[PIECES];
  const steps = roundHalfEven((MAX_COLLAPSES * collapseS(s)) / h);
  for (let i = 0; i < steps; i++) {
    const before = x[PIECES] - rest;
    [x, v] = rk4SecondOrder(a, x, v, h);
    const after = x[PIECES] - rest;
    if (after >= MOVED_M) return (i + (MOVED_M - before) / (after - before)) * h;
  }
  throw new RangeError("the bottom did not move within the run");
}
