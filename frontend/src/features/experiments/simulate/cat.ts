/**
 * The cat that turns as it falls, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/falling_cat.py` — Kane and Scher's two
 * cylinders that bend at the waist and never twist, Montgomery's connection
 * `Γ = α·s/(c² + α·s²)`, the round of the bend stepped by Runge–Kutta every
 * millisecond with the step split where the round ends, the two halves' pose
 * and angular momentum, the fall and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader bends the cat while it turns, and every frame steps the
 * round on with the bend of that moment. Not ported: the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { degrees, radians, roundHalfEven } from "./python";

export const BODIES = ["cat", "astronaut"] as const;
export type Body = (typeof BODIES)[number];

export const CAT_KG = 4.0;
export const CAT_M = 0.46;
export const CAT_SLENDER = 2.0;
export const ASTRONAUT_KG = 75.0;
export const ASTRONAUT_M = 1.75;
export const ASTRONAUT_SLENDER = 3.0;
export const INCH_M = 0.0254;
export const DROP_M = 20 * INCH_M;
export const START_BEND_DEG = 60.0;
export const START_ROUND_S = 0.3;
export const FEET_DEG = 30.0;
export const STEP_S = 1e-3;
export const HALVINGS = 60;
export const END_SLACK = 1e-9;
export const LEAST_SLENDER = 0.25;
export const MOST_SLENDER = 10.0;
export const MOST_BEND_DEG = 170.0;
export const LEAST_ROUND_S = 0.05;
export const MOST_ROUND_S = 10.0;
export const LEAST_DROP_M = 0.05;
export const MOST_DROP_M = 10.0;
export const MOST_S = 60.0;

export type Vector = [number, number, number];

/** The engine's `Fall`: the body, each half's length over its thickness, the bend, °, a round, s, the drop, m. */
export interface Fall {
  body: Body;
  slender: number;
  bend_deg: number;
  round_s: number;
  drop_m: number;
}

/** The engine's `State`: the time since the release, the share of the round done, the turn, rad. */
export interface State {
  t_s: number;
  phase: number;
  turn_rad: number;
}

/** The engine's `Pose`: x along the cat's line to the front, z up, the centre of mass at naught. */
export interface Pose {
  joint: Vector;
  front_centre: Vector;
  back_centre: Vector;
  front_axis: Vector;
  back_axis: Vector;
  front_legs: Vector;
  back_legs: Vector;
  bend: Vector;
  bend_rad: number;
}

/** The engine's `CatRun`. */
export interface CatRun {
  t_s: number[];
  phase: number[];
  turn_deg: number[];
  end: State;
  round_end_s: number | null;
  land_s: number | null;
  landed_deg: number;
  space_deg: number;
  on_feet: boolean | null;
}

/** The engine's `CatFigures`. */
export interface CatFigures {
  alpha: number;
  axial_kg_m2: number;
  transverse_kg_m2: number;
  share: number;
  turn_deg: number;
  space_deg: number;
  flip_bend_deg: number;
  rounds_to_flip: number | null;
  round_drop_m: number;
  land_s: number | null;
  landed_deg: number;
  on_feet: boolean | null;
  peak_momentum: number;
}

const finite = Number.isFinite;

/** The engine's `Fall.__post_init__`: the bounds, as its words say them. */
export function checkFall(f: Fall): void {
  if (!(BODIES as readonly string[]).includes(f.body)) throw new Error(`the body is one of ${BODIES.join(", ")}`);
  if (!(finite(f.slender) && LEAST_SLENDER <= f.slender && f.slender <= MOST_SLENDER)) {
    throw new Error(`a half is ${LEAST_SLENDER} to ${MOST_SLENDER} times as long as thick`);
  }
  if (!(finite(f.bend_deg) && 0 <= f.bend_deg && f.bend_deg <= MOST_BEND_DEG)) {
    throw new Error(`the bend is naught to ${MOST_BEND_DEG}°`);
  }
  if (!(finite(f.round_s) && LEAST_ROUND_S <= f.round_s && f.round_s <= MOST_ROUND_S)) {
    throw new Error(`a round takes ${LEAST_ROUND_S} to ${MOST_ROUND_S} s`);
  }
  if (!(finite(f.drop_m) && LEAST_DROP_M <= f.drop_m && f.drop_m <= MOST_DROP_M)) {
    throw new Error(`the drop is ${LEAST_DROP_M} to ${MOST_DROP_M} m`);
  }
}

function checkState(s: State): void {
  if (!(finite(s.t_s) && 0 <= s.t_s && s.t_s <= MOST_S)) {
    throw new Error(`a moment is naught to ${MOST_S} s after the release`);
  }
  if (!(finite(s.phase) && 0 <= s.phase && s.phase <= 1)) throw new Error("the round's share is naught to one");
  if (!finite(s.turn_rad)) throw new Error("the turn is a finite angle");
}

/** The whole body's mass, kg. */
export function massKg(f: Fall): number {
  return f.body === "cat" ? CAT_KG : ASTRONAUT_KG;
}

/** The whole body's length, m: twice a half's. */
export function lengthM(f: Fall): number {
  return f.body === "cat" ? CAT_M : ASTRONAUT_M;
}

/** The astronaut floats; the cat falls. */
export function weightless(f: Fall): boolean {
  return f.body === "astronaut";
}

/** `α = A/C = 6/(3 + 4λ²)`. */
export function alpha(slender: number): number {
  if (!(finite(slender) && LEAST_SLENDER <= slender && slender <= MOST_SLENDER)) {
    throw new Error(`a half is ${LEAST_SLENDER} to ${MOST_SLENDER} times as long as thick`);
  }
  return 6 / (3 + 4 * slender * slender);
}

/** `A = ½·m·r²` and `C = m·(3r² + h²)/12`: one half's moments, kg·m². */
export function inertias(f: Fall): [number, number] {
  const m = massKg(f) / 2;
  const h = lengthM(f) / 2;
  const r = h / (2 * f.slender);
  return [(m * r * r) / 2, (m * (3 * r * r + h * h)) / 12];
}

/** `Γ = α·s/(c² + α·s²)`, `s = cos(δ/2)`, `c = sin(δ/2)`: the bend's round in space per round round the body. */
export function share(alphaValue: number, bendDeg: number): number {
  if (!(finite(alphaValue) && 0 < alphaValue && alphaValue <= 2)) throw new Error("α is above naught and at most 2");
  if (!(finite(bendDeg) && 0 <= bendDeg && bendDeg <= 180)) throw new Error("the bend is naught to 180°");
  const half = radians(bendDeg) / 2;
  const s = Math.cos(half);
  const c = Math.sin(half);
  return (alphaValue * s) / (c * c + alphaValue * s * s);
}

/** `360°·(1 − Γ)`: how far one round of the bend turns the body. */
export function turnPerRoundDeg(f: Fall): number {
  return 360 * (1 - share(alpha(f.slender), f.bend_deg));
}

/** The bend at which one round turns the body by half a turn, `Γ = ½`, found by halving. */
export function flipBendDeg(slender: number): number {
  const a = alpha(slender);
  let lo = 0.0;
  let hi = 180.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (share(a, mid) > 0.5) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** `ρ = 2π·(u − sin(2πu)/(2π))`: how far the bend has gone round the body, rad. */
export function roundAngle(phase: number): number {
  if (!(finite(phase) && 0 <= phase && phase <= 1)) throw new Error("the round's share is naught to one");
  return 2 * Math.PI * phase - Math.sin(2 * Math.PI * phase);
}

/** `ρ' = 2π·(1 − cos(2πu))/T`: how fast the bend goes round the body, rad/s. */
export function roundRate(phase: number, roundS: number): number {
  if (!(finite(phase) && 0 <= phase && phase <= 1)) throw new Error("the round's share is naught to one");
  if (phase >= 1) return 0.0;
  return (2 * Math.PI * (1 - Math.cos(2 * Math.PI * phase))) / roundS;
}

function rhs(f: Fall) {
  const gap = 1 - share(alpha(f.slender), f.bend_deg);
  return (_t: number, y: readonly number[]) => {
    const u = Math.min(Math.max(y[0], 0.0), 1.0);
    return [1 / f.round_s, gap * roundRate(u, f.round_s)];
  };
}

function step(f: Fall, s: State, h: number): State {
  if (s.phase >= 1) return { t_s: s.t_s + h, phase: 1.0, turn_rad: s.turn_rad };
  const left = (1 - s.phase) * f.round_s;
  // A round's end within a billionth of a step counts as reached, as in the engine.
  if (h >= left - END_SLACK * STEP_S) {
    const [, turn] = rk4(rhs(f), s.t_s, [s.phase, s.turn_rad], left);
    return { t_s: s.t_s + h, phase: 1.0, turn_rad: turn };
  }
  const [phase, turn] = rk4(rhs(f), s.t_s, [s.phase, s.turn_rad], h);
  return { t_s: s.t_s + h, phase: Math.min(phase, 1.0), turn_rad: turn };
}

/** The state `dt` seconds on: Runge–Kutta in equal steps of at most `STEP_S`, each split where the round ends. */
export function advance(f: Fall, s: State, dt: number): State {
  checkState(s);
  if (!(finite(dt) && dt >= 0 && s.t_s + dt <= MOST_S)) {
    throw new Error(`a step goes forward, to at most ${MOST_S} s after the release`);
  }
  const n = Math.max(1, Math.ceil(dt / STEP_S - 1e-9));
  const h = dt / n;
  let out = s;
  for (let i = 0; i < n; i++) out = step(f, out, h);
  return out;
}

function bendDir(beta: number): Vector {
  return [0.0, -Math.sin(beta), Math.cos(beta)];
}

/** Where the halves are: each turned from straight by `Rx(β)·Ry(±δ/2)·Rx(ρ)`, `β = χ − ρ`. */
export function pose(f: Fall, s: State): Pose {
  checkState(s);
  const theta = radians(f.bend_deg) / 2;
  const rho = roundAngle(s.phase);
  const beta = s.turn_rad - rho;
  const n = bendDir(beta);
  const [cb, sb] = [Math.cos(beta), Math.sin(beta)];
  const [ct, st] = [Math.cos(theta), Math.sin(theta)];
  const [cr, sr] = [Math.cos(rho), Math.sin(rho)];
  const ell = lengthM(f) / 4;
  const turned = (v: Vector): Vector => [v[0], v[1] * cb - v[2] * sb, v[1] * sb + v[2] * cb];
  return {
    joint: [0.0, -ell * st * n[1], -ell * st * n[2]],
    front_centre: [ell * ct, 0.0, 0.0],
    back_centre: [-ell * ct, 0.0, 0.0],
    front_axis: [ct, st * n[1], st * n[2]],
    back_axis: [-ct, st * n[1], st * n[2]],
    front_legs: turned([-st * cr, -sr, ct * cr]),
    back_legs: turned([st * cr, -sr, ct * cr]),
    bend: n,
    bend_rad: beta,
  };
}

/** The front half's angular momentum about its own middle, `C·tan(δ/2)·Γ·ρ'·n`, kg·m²/s; the back half's opposite. */
export function momentum(f: Fall, s: State): Vector {
  checkState(s);
  const [, bigC] = inertias(f);
  const gamma = share(alpha(f.slender), f.bend_deg);
  const theta = radians(f.bend_deg) / 2;
  const size = bigC * Math.tan(theta) * gamma * roundRate(s.phase, f.round_s);
  const n = bendDir(s.turn_rad - roundAngle(s.phase));
  return [0.0, size * n[1], size * n[2]];
}

/** `t = √(2h/g)`: when the cat reaches the floor; null for the astronaut. */
export function landS(f: Fall): number | null {
  return weightless(f) ? null : Math.sqrt((2 * f.drop_m) / G);
}

/** How high the cat still is, `h − ½·g·t²`, never below the floor; the astronaut floats where it is. */
export function heightM(f: Fall, tS: number): number {
  if (!(finite(tS) && 0 <= tS && tS <= MOST_S)) throw new Error(`a moment is naught to ${MOST_S} s after the release`);
  if (weightless(f)) return f.drop_m;
  return Math.max(0.0, f.drop_m - (G * tS * tS) / 2);
}

/** `math.remainder`: `x − n·y`, `n` the nearest whole number to `x/y`, a half to even. */
function remainder(x: number, y: number): number {
  return x - y * roundHalfEven(x / y);
}

/** Whether a cat turned by `turnDeg` lands within `FEET_DEG` of a half turn. */
export function onFeet(turnDeg: number): boolean {
  return Math.abs(remainder(turnDeg - 180, 360)) <= FEET_DEG;
}

/** The release, stepped every millisecond: to the landing (the cat), to the round's end (the astronaut). */
export function run(f: Fall): CatRun {
  const landing = landS(f);
  const endS = landing === null ? f.round_s : landing;
  let s: State = { t_s: 0.0, phase: 0.0, turn_rad: 0.0 };
  const tS = [0.0];
  const phase = [0.0];
  const turn = [0.0];
  let roundEnd: number | null = null;
  const n = Math.max(1, Math.ceil(endS / STEP_S - 1e-9));
  const h = endS / n;
  for (let i = 0; i < n; i++) {
    const before = s.phase;
    s = step(f, s, h);
    if (before < 1 && 1 <= s.phase) roundEnd = f.round_s;
    tS.push(s.t_s);
    phase.push(s.phase);
    turn.push(degrees(s.turn_rad));
  }
  const landed = degrees(s.turn_rad);
  return {
    t_s: tS,
    phase,
    turn_deg: turn,
    end: s,
    round_end_s: roundEnd,
    land_s: landing,
    landed_deg: landed,
    space_deg: degrees(roundAngle(s.phase) - s.turn_rad),
    on_feet: landing === null ? null : onFeet(landed),
  };
}

/** The page's numbers for `f`. */
export function figures(f: Fall): CatFigures {
  checkFall(f);
  const a = alpha(f.slender);
  const [bigA, bigC] = inertias(f);
  const gamma = share(a, f.bend_deg);
  const turn = turnPerRoundDeg(f);
  const course = run(f);
  const theta = radians(f.bend_deg) / 2;
  const peak = (bigC * Math.tan(theta) * gamma * 4 * Math.PI) / f.round_s;
  return {
    alpha: a,
    axial_kg_m2: bigA,
    transverse_kg_m2: bigC,
    share: gamma,
    turn_deg: turn,
    space_deg: 360 * gamma,
    flip_bend_deg: flipBendDeg(f.slender),
    rounds_to_flip: turn === 0 ? null : 180 / turn,
    round_drop_m: (G * f.round_s ** 2) / 2,
    land_s: course.land_s,
    landed_deg: course.landed_deg,
    on_feet: course.on_feet,
    peak_momentum: peak,
  };
}
