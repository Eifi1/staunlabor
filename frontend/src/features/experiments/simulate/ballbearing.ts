/**
 * The ball bearing, in the browser: a line-for-line port of the engine's `ball_bearing.py`, held to it by `simulate/cases`
 * (`simulate.test.ts`). The page asks this file, not a route: the balls go round at every frame, and each carries another
 * load there. What the model is, where its numbers come from and what it leaves out stands in the engine's docstring.
 */
import { radians } from "./python";

export const PITCH_MM = 1.537 * 25.4;
export const SHAFT_MM = 12.5;
const WHEEL_M = 0.2;
const GRAVITY_M_S2 = 9.81;
const ROLLING = 0.0015;
const OILED = 0.03;
const DRY = 0.3;
const LEAST_SHARE = 1e-9;
export const BALL_MM = [3, 12] as const;
export const BALLS = [5, 16] as const;
export const MASS_KG = [50, 200] as const;
export const TURNS_MIN = [30, 600] as const;

export type Driven = "inner" | "outer";

/** The engine's `Bearing`: which ring turns, the balls' diameter and number, the wheel's mass, the turns a minute. */
export interface Bearing {
  driven: Driven;
  ball_mm: number;
  balls: number;
  mass_kg: number;
  turns_min: number;
}

/** The engine's `BearingFigures`. */
export interface BearingFigures {
  cage_ratio: number;
  ball_ratio: number;
  cage_min: number;
  ball_min: number;
  passes_hz: number;
  weight_n: number;
  heaviest_n: number;
  carrying: number;
  moment_nm: number;
  rolling_s: number;
  oiled_s: number;
  dry_s: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

export function mostBalls(ballMm: number): number {
  return Math.min(BALLS[1], Math.floor(Math.PI / Math.asin(ballMm / PITCH_MM)));
}

/** The engine's `Bearing.__post_init__`: the same bounds, the same refusals. */
function checkBearing(b: Bearing): void {
  if (b.driven !== "inner" && b.driven !== "outer") throw new Error("either the inner or the outer ring turns");
  if (!within(b.ball_mm, BALL_MM)) throw new Error("a ball is 3 to 12 mm across");
  if (!within(b.balls, BALLS)) throw new Error("there are 5 to 16 balls");
  if (!within(b.mass_kg, MASS_KG)) throw new Error("the wheel weighs 50 to 200 kg");
  if (!within(b.turns_min, TURNS_MIN)) throw new Error("the ring turns 30 to 600 times a minute");
  if (!Number.isInteger(b.balls)) throw new Error("the balls are a whole number");
  if (b.balls > mostBalls(b.ball_mm)) throw new Error("so many balls of this size do not fit on the circle");
}

function cageRatio(b: Bearing): number {
  const share = b.ball_mm / PITCH_MM;
  return b.driven === "inner" ? (1 - share) / 2 : (1 + share) / 2;
}

function ballRatio(b: Bearing): number {
  const share = b.ball_mm / PITCH_MM;
  return (1 - share ** 2) / (2 * share);
}

/** What each ball carries, N, with the first one `turnedDeg` past the load's direction. */
export function ballLoads(b: Bearing, turnedDeg: number): number[] {
  const shares = Array.from({ length: b.balls }, (_, k) => {
    const cosine = Math.cos(radians(turnedDeg + (360 * k) / b.balls));
    return cosine > LEAST_SHARE ? cosine ** 1.5 : 0;
  });
  const along = shares.reduce((sum, s) => sum + s ** (5 / 3), 0);
  const weight = b.mass_kg * GRAVITY_M_S2;
  return shares.map((s) => (weight * s) / along);
}

function frictionNm(b: Bearing, coefficient: number): number {
  return (coefficient * b.mass_kg * GRAVITY_M_S2 * SHAFT_MM) / 1000;
}

function coastS(b: Bearing, coefficient: number): number {
  const inertia = (b.mass_kg * WHEEL_M ** 2) / 2;
  return (inertia * 2 * Math.PI * b.turns_min) / 60 / frictionNm(b, coefficient);
}

export function figures(b: Bearing): BearingFigures {
  checkBearing(b);
  const [cage, ball] = [cageRatio(b), ballRatio(b)];
  const loads = ballLoads(b, 0);
  return {
    cage_ratio: cage,
    ball_ratio: ball,
    cage_min: cage * b.turns_min,
    ball_min: ball * b.turns_min,
    passes_hz: (b.balls * cage * b.turns_min) / 60,
    weight_n: b.mass_kg * GRAVITY_M_S2,
    heaviest_n: loads[0],
    carrying: loads.filter((load) => load > 0).length,
    moment_nm: frictionNm(b, ROLLING),
    rolling_s: coastS(b, ROLLING),
    oiled_s: coastS(b, OILED),
    dry_s: coastS(b, DRY),
  };
}
