/**
 * The dot that runs on, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/representational_momentum.py` — a run's twelve passes, how far ahead one
 * pointed, the mean with its range, the model that points in the reader's place, and the rule of a fixed time beside
 * what a laboratory measured — held to it by `simulate.test.ts`.
 *
 * Why here: the dot goes with the frames and a pointing is told at once. Closed forms and seeded draws, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

import { uniforms } from "./wander";

export const WIDTHS_AWAY = [0.8, 6.0] as const;
export const SPEED_PCT_S = [3.0, 130.0] as const;
export const RUN_ON_MS = [0.0, 60.0] as const;
export const SCATTER_PCT = [0.0, 3.0] as const;
export const RUN_SPEEDS = [25.0, 50.0, 100.0] as const;
export const REPEATS = 4;
export const WAY_PCT = 45.0;
const ENDS_PCT = [55.0, 85.0] as const;
export const BEFORE_MS = 600.0;
export const AFTER_MS = 500.0;
const T95: Record<number, number> = { 4: 3.182, 12: 2.201 };
/** Merz (2022): degrees a second, the mean shift and the persons' standard deviation, minutes of arc. */
const LABORATORY = [
  [1.98, 5.94, 34.43],
  [5.94, 17.34, 19.68],
  [11.88, 30.25, 31.55],
  [19.8, 30.89, 37.07],
  [29.7, 36.3, 45.79],
  [39.61, 43.49, 51.89],
  [49.51, 53.73, 49.91],
  [59.41, 58.48, 52.68],
  [69.31, 62.22, 46.8],
] as const;

/** The engine's `Setup`: how many picture widths away one sits, the dot's speed, percent of the width a second, how long
 *  it runs on, ms, and the scatter of the model's pointing, percent of the width. */
export interface Setup {
  widths_away: number;
  speed_pct_s: number;
  run_on_ms: number;
  scatter_pct: number;
}

/** The engine's `Pass`: the speed, 1 to the right or −1 to the left, and where the dot goes out. */
export interface Pass {
  speed_pct_s: number;
  heading: number;
  end_pct: number;
}

/** The engine's `Tally`: a mean and its 95 % range to either side. */
export interface Tally {
  mean: number;
  band: number;
}

/** The engine's `Measured`: one of the laboratory's speeds. */
export interface Measured {
  speed_deg_s: number;
  shift_arcmin: number;
  spread_arcmin: number;
  lead_ms: number;
}

/** The engine's `OvershootdotFigures`. */
export interface OvershootdotFigures {
  width_deg: number;
  speed_deg_s: number;
  ahead_pct: number;
  ahead_arcmin: number;
  laboratory_arcmin: number | null;
  laboratory_ms: number | null;
}

function refuseOutside(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} ${low} to ${high}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  refuseOutside("one sits", s.widths_away, WIDTHS_AWAY);
  refuseOutside("the dot goes", s.speed_pct_s, SPEED_PCT_S);
  refuseOutside("it runs on for", s.run_on_ms, RUN_ON_MS);
  refuseOutside("a pointing scatters by", s.scatter_pct, SCATTER_PCT);
}

/** A run's twelve passes, shuffled: every speed twice each way, the places drawn. */
export function plan(seed: number): Pass[] {
  const kinds = RUN_SPEEDS.flatMap((v) =>
    Array.from({ length: REPEATS }, (_, k) => [v, k % 2 === 0 ? 1 : -1] as const),
  );
  const draws = uniforms(seed, 2 * kinds.length);
  const order = kinds.map((_, i) => i).sort((a, b) => draws[a] - draws[b]);
  const [low, high] = ENDS_PCT;
  return order.map((i, k) => {
    const [speed_pct_s, heading] = kinds[i];
    const across = low + (high - low) * draws[kinds.length + k];
    return { speed_pct_s, heading, end_pct: heading === 1 ? across : 100 - across };
  });
}

/** How long the dot is seen on a way, ms. */
export function wayMs(way_pct: number, speed_pct_s: number): number {
  return (1000 * way_pct) / speed_pct_s;
}

/** How far ahead of where the dot went out one pointed, percent of the width; below naught too far back. */
export function shiftPct(heading: number, gone_pct: number, pointed_pct: number): number {
  return heading * (pointed_pct - gone_pct);
}

/** The mean of one speed's pointings or of a whole run's. */
export function tally(shifts: readonly number[]): Tally {
  const n = shifts.length;
  if (!(n in T95)) throw new Error("a mean is taken of one speed's 4 pointings or of a run's 12");
  const mean = shifts.reduce((sum, s) => sum + s, 0) / n;
  const scatter = Math.sqrt(shifts.reduce((sum, s) => sum + (s - mean) ** 2, 0) / (n - 1));
  return { mean, band: (T95[n] * scatter) / Math.sqrt(n) };
}

/** Where the model points in the reader's place. */
export function answers(s: Setup, passes: readonly Pass[], seed: number): number[] {
  checkSetup(s);
  const draws = uniforms(seed, 2 * passes.length);
  return passes.map((p, i) => {
    const normal = Math.sqrt(-2 * Math.log(1 - draws[2 * i])) * Math.cos(2 * Math.PI * draws[2 * i + 1]);
    return p.end_pct + (p.heading * p.speed_pct_s * s.run_on_ms) / 1000 + s.scatter_pct * normal;
  });
}

/** The angle a picture spans, seen from so many of its widths. */
export function widthDeg(widths_away: number): number {
  return (2 * Math.atan(1 / (2 * widths_away)) * 180) / Math.PI;
}

/** `d/v`: how much later the dot would have been where it was placed, ms. */
function leadMs(shift_arcmin: number, speed_deg_s: number): number {
  return (1000 * shift_arcmin) / 60 / speed_deg_s;
}

/** The study's nine speeds, and the time each shift comes to. */
export function laboratory(): Measured[] {
  return LABORATORY.map(([speed_deg_s, shift_arcmin, spread_arcmin]) => ({
    speed_deg_s,
    shift_arcmin,
    spread_arcmin,
    lead_ms: leadMs(shift_arcmin, speed_deg_s),
  }));
}

/** The laboratory's shift at a speed, straight between two measured ones; null beyond them. */
function between(speed_deg_s: number): number | null {
  for (let i = 1; i < LABORATORY.length; i += 1) {
    const [v0, d0] = LABORATORY[i - 1];
    const [v1, d1] = LABORATORY[i];
    if (v0 <= speed_deg_s && speed_deg_s <= v1) return d0 + ((d1 - d0) * (speed_deg_s - v0)) / (v1 - v0);
  }
  return null;
}

/** The page's numbers for one setting. */
export function figures(s: Setup): OvershootdotFigures {
  checkSetup(s);
  const width_deg = widthDeg(s.widths_away);
  const speed_deg_s = (width_deg * s.speed_pct_s) / 100;
  const found = between(speed_deg_s);
  return {
    width_deg,
    speed_deg_s,
    ahead_pct: (s.speed_pct_s * s.run_on_ms) / 1000,
    ahead_arcmin: (60 * speed_deg_s * s.run_on_ms) / 1000,
    laboratory_arcmin: found,
    laboratory_ms: found === null ? null : leadMs(found, speed_deg_s),
  };
}
