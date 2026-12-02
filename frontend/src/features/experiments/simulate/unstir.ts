/**
 * Unstirring, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/unstir.py` — the Couette profile and
 * each ring's share of the turn, the Reynolds and Taylor numbers, the ink's
 * diffusion, the drop as put in and its step frame by frame — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page turns the inner cylinder under the reader's hand, and
 * every frame moves each of the drop's points by its ring's share of the turn
 * and kicks it by diffusion. The kicks come from the engine's own generator
 * (Mulberry32, on 32-bit integers with `Math.imul` and `>>>`), so a seed gives
 * the same kicks here as in the engine, bit for bit. There is no route; a
 * change is made in Python first.
 */

/** Boltzmann's constant, J/K (exact since 2019). */
export const K_B = 1.380649e-23;
/** The room, 20 °C, in kelvin. */
export const ROOM_K = 293.15;
/** The ink's molecule as a sphere, its radius in m (assumed). */
export const INK_RADIUS_M = 0.5e-9;
/** Glycerine at 20 °C. */
export const GLYCERINE_PA_S = 1.412;
export const GLYCERINE_KG_M3 = 1261.0;
/** Water at 20 °C. */
export const WATER_PA_S = 1.0016e-3;
/** Honey at 20 °C, the thick end of its 2 to 10 Pa·s. */
export const HONEY_PA_S = 10.0;
/** What the page's slider spans, Pa·s. */
export const THINNEST_PA_S = 1e-3;
export const THICKEST_PA_S = 10.0;
/** The exhibit's pace: a turn in four seconds. */
export const PACE_RAD_S = (2 * Math.PI) / 4;
export const TURNS = 4;
export const FRAME_S = 1 / 60;
export const MOST_STEP_S = 0.05;
export const MOST_PARTICLES = 4000;
export const TAYLOR_CRITICAL = 1708.0;
/** The sunflower's angle between one point and the next, π·(3 − √5). */
export const GOLDEN_RAD = Math.PI * (3 - Math.sqrt(5));

/** The engine's `Couette`: the cylinders, the liquid, the drop. */
export interface Couette {
  inner_m: number;
  outer_m: number;
  viscosity_pa_s: number;
  density_kg_m3: number;
  drop_m: number;
  particles: number;
  seed: number;
}

/** The engine's `Ink`: the drop's points and how far the cylinder has turned. */
export interface Ink {
  r_m: number[];
  theta: number[];
  turned_rad: number;
  t_s: number;
  state: number;
}

/** The engine's `Figures`. */
export interface UnstirFigures {
  gap_m: number;
  middle_m: number;
  middle_share: number;
  inner_share: number;
  outer_share: number;
  spread_turns: number;
  reynolds: number;
  taylor: number;
  settle_s: number;
  diffusivity_m2_s: number;
  minute_m: number;
}

/** A step: the cylinder's turn, rad, and how long it took, s. */
export type Move = [number, number];

export function gapM(c: Couette): number {
  return c.outer_m - c.inner_m;
}

export function middleM(c: Couette): number {
  return (c.inner_m + c.outer_m) / 2;
}

/** The Couette profile's A and B with the outer cylinder at rest. */
export function coefficients(c: Couette, rate: number): [number, number] {
  const inner2 = c.inner_m ** 2;
  const outer2 = c.outer_m ** 2;
  return [(-rate * inner2) / (outer2 - inner2), (rate * inner2 * outer2) / (outer2 - inner2)];
}

/** The liquid's speed round the axis at `r`: v = A·r + B/r. */
export function speedMS(c: Couette, rate: number, r: number): number {
  if (!(c.inner_m <= r && r <= c.outer_m)) throw new Error("the place lies in the gap");
  const [a, b] = coefficients(c, rate);
  return a * r + b / r;
}

/** The share of the cylinder's turn a ring of liquid at `r` makes. */
export function share(c: Couette, r: number): number {
  const inner2 = c.inner_m ** 2;
  const outer2 = c.outer_m ** 2;
  return (inner2 * (outer2 - r * r)) / (r * r * (outer2 - inner2));
}

export function kinematicM2S(c: Couette): number {
  return c.viscosity_pa_s / c.density_kg_m3;
}

/** Re = ρ·Ω·R₁·d/η. */
export function reynolds(c: Couette, rate: number): number {
  return (c.density_kg_m3 * Math.abs(rate) * c.inner_m * gapM(c)) / c.viscosity_pa_s;
}

/** Taylor's number in the narrow gap's form: 2·Ω²·R₁²·d³/((R₁ + R₂)·ν²). */
export function taylor(c: Couette, rate: number): number {
  const nu = kinematicM2S(c);
  return (2 * rate * rate * c.inner_m ** 2 * gapM(c) ** 3) / ((c.inner_m + c.outer_m) * nu * nu);
}

/** d²/ν: how long friction takes to cross the gap. */
export function settleS(c: Couette): number {
  return gapM(c) ** 2 / kinematicM2S(c);
}

/** The ink's D = k_B·T/(6π·η·a). */
export function diffusivityM2S(c: Couette): number {
  return (K_B * ROOM_K) / (6 * Math.PI * c.viscosity_pa_s * INK_RADIUS_M);
}

/** √(2·D·t): how far the ink wanders in `t` s, each way. */
export function wanderM(c: Couette, t: number): number {
  if (t < 0) throw new Error("a time is not negative");
  return Math.sqrt(2 * diffusivityM2S(c) * t);
}

export function figures(c: Couette): UnstirFigures {
  const middle = middleM(c);
  const innerShare = share(c, middle - c.drop_m);
  const outerShare = share(c, middle + c.drop_m);
  return {
    gap_m: gapM(c),
    middle_m: middle,
    middle_share: share(c, middle),
    inner_share: innerShare,
    outer_share: outerShare,
    spread_turns: TURNS * (innerShare - outerShare),
    reynolds: reynolds(c, PACE_RAD_S),
    taylor: taylor(c, PACE_RAD_S),
    settle_s: settleS(c),
    diffusivity_m2_s: diffusivityM2S(c),
    minute_m: wanderM(c, 60.0),
  };
}

/** One Mulberry32 draw: the next state and a number in [0, 1). */
export function uniform(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return [next, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** A point kicked through a wall, bounced back off it into the gap. */
export function reflect(r: number, inner: number, outer: number): number {
  let out = r;
  if (out < inner) out = 2 * inner - out;
  else if (out > outer) out = 2 * outer - out;
  return Math.min(Math.max(out, inner), outer);
}

/** The drop as put in: a disc in the middle of the gap, at angle 0, its points on a sunflower's spiral. */
export function start(c: Couette): Ink {
  const middle = middleM(c);
  const rs: number[] = [];
  const thetas: number[] = [];
  for (let k = 0; k < c.particles; k++) {
    const rho = c.drop_m * Math.sqrt((k + 0.5) / c.particles);
    const phi = k * GOLDEN_RAD;
    const x = middle + rho * Math.cos(phi);
    const y = rho * Math.sin(phi);
    rs.push(Math.sqrt(x * x + y * y));
    thetas.push(Math.atan2(y, x));
  }
  return { r_m: rs, theta: thetas, turned_rad: 0.0, t_s: 0.0, state: c.seed };
}

/** The cylinder turned by `turn` over `dt`: every point turned by its ring's share, then kicked by diffusion. */
export function step(c: Couette, ink: Ink, turn: number, dt: number): Ink {
  if (!(0 <= dt && dt <= MOST_STEP_S)) throw new Error(`a step lasts 0 to ${MOST_STEP_S} s`);
  const thetas = ink.theta.map((th, i) => th + share(c, ink.r_m[i]) * turn);
  const rs = ink.r_m.slice();
  let state = ink.state;
  if (dt > 0) {
    // Uniform on ±√3·σ has the variance σ² = 2·D·Δt.
    const reach = Math.sqrt(3 * 2 * diffusivityM2S(c) * dt);
    for (let i = 0; i < rs.length; i++) {
      let u: number;
      let w: number;
      [state, u] = uniform(state);
      [state, w] = uniform(state);
      const across = rs[i] + reach * (2 * u - 1);
      const along = reach * (2 * w - 1);
      rs[i] = reflect(Math.sqrt(across * across + along * along), c.inner_m, c.outer_m);
      thetas[i] += Math.atan2(along, across);
    }
  }
  return { r_m: rs, theta: thetas, turned_rad: ink.turned_rad + turn, t_s: ink.t_s + dt, state };
}

/** The drop through `moves`, from `ink` or from the drop as put in. */
export function run(c: Couette, moves: readonly Move[], ink?: Ink): Ink {
  let now = ink ?? start(c);
  for (const [turn, dt] of moves) now = step(c, now, turn, dt);
  return now;
}

/** The cylinder turned by `turns` at a steady pace, frame by frame: whole frames, and the rest in a shorter one. */
export function cranked(turns: number, pace = PACE_RAD_S, frame = FRAME_S): Move[] {
  if (pace <= 0 || !(0 < frame && frame <= MOST_STEP_S)) throw new Error("a pace is positive and a frame 0 to 50 ms");
  const total = turns * 2 * Math.PI;
  const per = (total < 0 || Object.is(total, -0) ? -1 : 1) * pace * frame;
  const whole = Math.floor(Math.abs(total) / Math.abs(per));
  const moves: Move[] = Array.from({ length: whole }, () => [per, frame]);
  const rest = total - whole * per;
  if (rest !== 0) moves.push([rest, Math.abs(rest) / pace]);
  return moves;
}

/** How far the points of two inks are from each other, root mean square. */
export function apartM(a: Ink, b: Ink): number {
  if (a.r_m.length !== b.r_m.length) throw new Error("two inks of the same drop");
  let total = 0.0;
  for (let i = 0; i < a.r_m.length; i++) {
    const r1 = a.r_m[i];
    const r2 = b.r_m[i];
    total += Math.max(0.0, r1 * r1 + r2 * r2 - 2 * r1 * r2 * Math.cos(a.theta[i] - b.theta[i]));
  }
  return Math.sqrt(total / a.r_m.length);
}

/** How far the points have wandered, each way, root mean square. */
export function wanderedM(a: Ink, b: Ink): number {
  return apartM(a, b) / Math.sqrt(2);
}
