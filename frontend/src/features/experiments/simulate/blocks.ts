/**
 * Two blocks count π, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pi_blocks.py` — every hit stepped from
 * the push on, the count by `⌈π/θ⌉ − 1`, a lap's turn with a loss and where the
 * hits never end, and the exact count for `M/m = 100^N` in whole numbers (as
 * BigInt, where the engine has Python's integers) — held to it by
 * `simulate.test.ts`.
 *
 * The page steps the hits as the reader sets the blocks, so there is no route.
 * A change to the physics is made in Python first.
 */

import { roundHalfEven } from "./python";

/** Where the light block starts, m from the wall, and how far beyond it the heavy one starts. */
export const LIGHT_AT_M = 0.5;
export const GAP_M = 0.5;
/** The bounds: the mass ratio, the heavy block's speed (m/s), the share of the speed a hit gives back. */
export const LEAST_RATIO = 1.0;
export const MOST_RATIO = 1e10;
export const LEAST_SPEED_M_S = 0.01;
export const MOST_SPEED_M_S = 10.0;
export const LEAST_RESTITUTION = 0.5;
/** The most hits a run steps: the elastic run at the largest ratio has 314,159. */
export const MOST_HITS = 400_000;
/** A last hit within this angle of the half turn, rad, counts as none. */
export const TIE_RAD = 1e-9;
/** Where the hits never end, the run stops with the heavy block this close to the wall, m. */
export const PINCH_M = 1e-9;
/** The most digits the exact count takes: `M/m = 100^N` up to this `N`. */
export const MOST_DIGITS = 100;

export type Outcome = "apart" | "pinched" | "beyond";

/** The engine's `Blocks`: the mass ratio M/m, the heavy block's push towards the wall (m/s), and `e`. */
export interface Blocks {
  ratio: number;
  speed_m_s: number;
  restitution: number;
}

const finite = Number.isFinite;

function checkRatio(ratio: number): void {
  if (!(finite(ratio) && ratio >= LEAST_RATIO && ratio <= MOST_RATIO))
    throw new RangeError("the heavy block is 1 to 1e+10 times as heavy");
}

function checkRestitution(e: number): void {
  if (!(finite(e) && e >= LEAST_RESTITUTION && e <= 1))
    throw new RangeError("a hit gives back 0.5 to all of the speed of approach");
}

/** The engine's refusals, in its words. */
export function checkBlocks(b: Blocks): void {
  checkRatio(b.ratio);
  checkRestitution(b.restitution);
  if (!(finite(b.speed_m_s) && b.speed_m_s >= LEAST_SPEED_M_S && b.speed_m_s <= MOST_SPEED_M_S))
    throw new RangeError("the heavy block comes at 0.01 to 10 m/s");
}

/** `θ = arctan √(m/M)`: the angle of Galperin's wedge; a lap turns the scaled speeds by twice it. */
export function angleRad(ratio: number): number {
  checkRatio(ratio);
  return Math.atan(1 / Math.sqrt(ratio));
}

/** `⌈π/θ⌉ − 1`: the elastic count; where `k·θ` comes within `TIE_RAD` of π, that `k` is not a hit. */
export function formulaHits(ratio: number): number {
  const theta = angleRad(ratio);
  const k = roundHalfEven(Math.PI / theta);
  if (Math.abs(Math.PI - k * theta) <= TIE_RAD) return k - 1;
  return Math.ceil(Math.PI / theta) - 1;
}

/** `ρ·(1 − e)² ≥ 4e`: a lap's eigenvalues are real, the speeds no longer turn, the hits never end. */
export function collapses(ratio: number, restitution: number): boolean {
  checkRatio(ratio);
  checkRestitution(restitution);
  return ratio * (1 - restitution) ** 2 >= 4 * restitution;
}

/** `(√(ρ + 1) − 1)²/ρ`: the `e` at and below which the hits never end. */
export function collapseRestitution(ratio: number): number {
  checkRatio(ratio);
  return (Math.sqrt(ratio + 1) - 1) ** 2 / ratio;
}

/** `ψ`, `cos ψ = (ρ·(1 + e²) − 2e)/(2e·(ρ + 1))`: how far a lap turns the speeds; null where it no longer does. */
export function lapRad(ratio: number, restitution: number): number | null {
  if (collapses(ratio, restitution)) return null;
  const e = restitution;
  // A hair above the threshold the cosine may round past 1.
  return Math.acos(Math.min(1.0, (ratio * (1 + e * e) - 2 * e) / (2 * e * (ratio + 1))));
}

/** The light block's speed and the heavy one's after a hit between them, `m = 1`, `M = ρ`. */
function hit(u: number, v: number, ratio: number, e: number): [number, number] {
  const total = u + ratio * v;
  return [(e * ratio * (v - u) + total) / (1 + ratio), (e * (u - v) + total) / (1 + ratio)];
}

/** Whether no hit follows, measured as the angle to the boundary, so a tie counts as apart. */
function apart(u: number, v: number, ratio: number, atWall: boolean): boolean {
  const radius = Math.sqrt(u * u + ratio * v * v);
  if (!atWall) return u >= -TIE_RAD * radius;
  return (u - v) * Math.sqrt(ratio / (1 + ratio)) <= TIE_RAD * radius;
}

/** The engine's `BlocksRun`: each hit's moment (s), whether at the wall, the places (m) and the speeds after (m/s). */
export interface BlocksRun {
  times_s: number[];
  at_wall: boolean[];
  light_m: number[];
  heavy_m: number[];
  light_m_s: number[];
  heavy_m_s: number[];
  outcome: Outcome;
}

/** Every hit from the push on, the light block at rest, the heavy one coming at `V₀`. */
export function run(b: Blocks): BlocksRun {
  checkBlocks(b);
  const { ratio, restitution: e } = b;
  const pinch = collapses(ratio, e);
  let [x, y, u, v, t] = [LIGHT_AT_M, LIGHT_AT_M + GAP_M, 0.0, -b.speed_m_s, 0.0];
  const out: BlocksRun = {
    times_s: [],
    at_wall: [],
    light_m: [],
    heavy_m: [],
    light_m_s: [],
    heavy_m_s: [],
    outcome: "beyond",
  };
  let atWall = false;
  while (out.times_s.length < MOST_HITS) {
    if (atWall) {
      // The light block reaches the wall; rounding never sends the clock back.
      const dt = Math.max(0.0, x / -u);
      [t, y, x, u] = [t + dt, y + v * dt, 0.0, -e * u];
    } else {
      const dt = Math.max(0.0, (y - x) / (u - v));
      [t, x] = [t + dt, x + u * dt];
      y = x;
      [u, v] = hit(u, v, ratio, e);
    }
    out.times_s.push(t);
    out.at_wall.push(atWall);
    out.light_m.push(x);
    out.heavy_m.push(y);
    out.light_m_s.push(u);
    out.heavy_m_s.push(v);
    if (pinch && y < PINCH_M) {
      out.outcome = "pinched";
      break;
    }
    if (!pinch && apart(u, v, ratio, atWall)) {
      out.outcome = "apart";
      break;
    }
    atWall = !atWall;
  }
  return out;
}

/** The engine's `BlocksFigures`. */
export interface BlocksFigures {
  angle_rad: number;
  hits: number | null;
  formula_hits: number;
  estimate: number;
  lap_rad: number | null;
  collapses: boolean;
  collapse_below: number;
  outcome: Outcome;
  last_s: number;
  turn_s: number | null;
  nearest_m: number;
  fastest_m_s: number;
  shortest_s: number;
  light_end_m_s: number;
  heavy_end_m_s: number;
  kept: number;
}

/** The page's numbers for `b` from its run `course`. */
export function figures(b: Blocks, course: BlocksRun): BlocksFigures {
  const times = course.times_s;
  const turn = course.heavy_m_s.findIndex((v) => v >= 0);
  const last = times.length - 1;
  const [u, v] = [course.light_m_s[last], course.heavy_m_s[last]];
  let [nearest, fastest, shortest] = [Infinity, 0, Infinity];
  for (let i = 0; i <= last; i++) {
    nearest = Math.min(nearest, course.heavy_m[i]);
    fastest = Math.max(fastest, Math.abs(course.light_m_s[i]));
    if (i > 0) shortest = Math.min(shortest, times[i] - times[i - 1]);
  }
  return {
    angle_rad: angleRad(b.ratio),
    hits: course.outcome === "apart" ? times.length : null,
    formula_hits: formulaHits(b.ratio),
    estimate: Math.PI * Math.sqrt(b.ratio),
    lap_rad: lapRad(b.ratio, b.restitution),
    collapses: collapses(b.ratio, b.restitution),
    collapse_below: collapseRestitution(b.ratio),
    outcome: course.outcome,
    last_s: times[last],
    turn_s: turn < 0 ? null : times[turn],
    nearest_m: nearest,
    fastest_m_s: fastest,
    shortest_s: shortest,
    light_end_m_s: u,
    heavy_end_m_s: v,
    kept: (u * u + b.ratio * v * v) / (b.ratio * b.speed_m_s ** 2),
  };
}

function checkDigits(n: number): void {
  if (!(Number.isInteger(n) && n >= 0 && n <= MOST_DIGITS))
    throw new RangeError("the exact count takes M/m = 100^N for whole N from naught to 100");
}

/** `arctan(1/x)·scale` by its series, each term floored, and the bound on its error in units. */
function arctanInverse(x: bigint, scale: bigint): [bigint, bigint] {
  let [total, k, power] = [0n, 0n, x];
  for (;;) {
    const term = scale / (power * (2n * k + 1n));
    if (term === 0n) return [total, k + 1n];
    total += k % 2n === 1n ? -term : term;
    k += 1n;
    power *= x * x;
  }
}

/** The elastic count for `M/m = 100^n`, exactly: the whole part of `π/arctan(10^−n)`. */
export function digitsHits(n: number): bigint {
  checkDigits(n);
  if (n === 0) return 3n;
  let places = 2 * n + 20;
  for (;;) {
    const scale = 10n ** BigInt(places);
    const [five, err5] = arctanInverse(5n, scale);
    const [far, err239] = arctanInverse(239n, scale);
    const [pi, errPi] = [16n * five - 4n * far, 16n * err5 + 4n * err239];
    const [theta, errTheta] = arctanInverse(10n ** BigInt(n), scale);
    const low = (pi - errPi) / (theta + errTheta);
    if (low === (pi + errPi) / (theta - errTheta)) return low;
    places *= 2;
  }
}

/** `⌈π/arctan(10^−n)⌉ − 1`, the quotient in doubles and the one taken off in whole numbers, as the
 *  engine's Python does: right to `n = 14`, one short at 15 and 16, noise from 17. */
export function doublesHits(n: number): bigint {
  checkDigits(n);
  return BigInt(Math.ceil(Math.PI / Math.atan(Number(`1e-${n}`)))) - 1n;
}
