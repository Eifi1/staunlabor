/**
 * The tippe top, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tippe_top.py` — the ball with its
 * centre of mass off its middle, Newton and Euler with the table's push and
 * Coulomb's friction softened as Ueda, Sasaki and Watanabe do, stepped by the
 * classical Runge–Kutta step of `numerics.ts`; Jellett's integral, the energy,
 * the three kinds and their spins, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the top is spun again at once,
 * 24 000 steps for the page's twelve seconds. Not ported: the page's top,
 * which the page takes from the defaults. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const SOFT_M_S = 0.01;
export const STEP_S = 5e-4;
export const STIFF = 2.0;
export const RUN_S = 12.0;
export const SAMPLE_S = 0.002;
export const MOST_S = 60.0;
export const OVER_DEG = 150.0;
export const UP_DEG = 30.0;

export type Kind = "stays" | "turns" | "part";
export type Outcome = "over" | "part" | "up" | "lifted";
export type Vector = [number, number, number];

/** The engine's `Top`: radius and mass, α, C/(M·R²), A/C, μ, the spin at the start and the axis's tilt then. */
export interface Top {
  radius_m: number;
  mass_kg: number;
  offset: number;
  axial: number;
  ratio: number;
  friction: number;
  spin_rad_s: number;
  tilt_rad: number;
}

/** The engine's `State`: the axis towards the stem, a mark across it, ω, G's sideways velocity and place. */
export interface State {
  t_s: number;
  axis: Vector;
  mark: Vector;
  omega: Vector;
  velocity: [number, number];
  place: [number, number];
}

/** The engine's `Run`. */
export interface TippeRun {
  times_s: number[];
  tilts_rad: number[];
  heights_m: number[];
  own_rad_s: number[];
  vertical_rad_s: number[];
  energies_j: number[];
  axes: Vector[];
  marks: Vector[];
  places_m: [number, number][];
  half_s: number | null;
  lifted_s: number | null;
  least_push: number;
  last: State;
}

/** The engine's `TippeFigures`. */
export interface TippeFigures {
  kind: Kind;
  upright_rad_s: number | null;
  energy_rad_s: number;
  inverted_rad_s: number | null;
  limit_rad: number | null;
  end_spin_rad_s: number;
  rise_m: number;
  start_j: number;
  end_j: number;
}

/** What the steps need of the top: R, a, M, A, C, μ. */
interface Body {
  r: number;
  a: number;
  m: number;
  bigA: number;
  bigC: number;
  mu: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

/** The engine's `Top.__post_init__`: the same bounds, the same refusals. */
export function checkTop(top: Top): void {
  if (!within(top.radius_m, 0.005, 0.1)) throw new Error("the ball is 5 mm to 10 cm in radius");
  if (!within(top.mass_kg, 0.001, 1)) throw new Error("the top weighs 1 g to 1 kg");
  if (!within(top.offset, 0.01, 0.5))
    throw new Error("the centre of mass lies 0.01 to 0.5 of the radius off the middle");
  if (!within(top.axial, 0.1, 1)) throw new Error("C is 0.1 to 1 times M·R²");
  if (!within(top.ratio, 0.5, 2)) throw new Error("A/C is 0.5 to 2");
  if (!within(top.friction, 0.01, 1)) throw new Error("the friction coefficient is 0.01 to 1");
  if (!within(top.spin_rad_s, 0, 500)) throw new Error("the top is spun at naught to 500 rad/s");
  if (!within(top.tilt_rad, 0.001, 1)) throw new Error("the axis starts 0.001 to 1 rad off the vertical");
}

function bodyOf(top: Top): Body {
  checkTop(top);
  const c = top.axial * top.mass_kg * top.radius_m * top.radius_m;
  return {
    r: top.radius_m,
    a: top.offset * top.radius_m,
    m: top.mass_kg,
    bigA: top.ratio * c,
    bigC: c,
    mu: top.friction,
  };
}

/** The run's step: `STEP_S`, or the largest whole fraction of it with `h·κ ≤ STIFF`. */
export function stepS(top: Top): number {
  checkTop(top);
  const reach = 1 + top.offset;
  const kappa = ((top.friction * G) / SOFT_M_S) * (1 + (reach * reach) / (top.axial * top.ratio));
  return STEP_S / Math.ceil((STEP_S * kappa) / STIFF);
}

/** `I⁻¹·x` about G, `I = A·1 + (C − A)·k·kᵀ`. */
function inverse(b: Body, k: Vector, x: Vector): Vector {
  const d = (1 / b.bigC - 1 / b.bigA) * (x[0] * k[0] + x[1] * k[1] + x[2] * k[2]);
  return [x[0] / b.bigA + d * k[0], x[1] / b.bigA + d * k[1], x[2] / b.bigA + d * k[2]];
}

/** The table's push `N`, `ω̇ = β + N·γ`'s two parts and the slip's direction, softened. */
function contact(b: Body, y: readonly number[]): [number, Vector, Vector, number, number] {
  const [kx, ky, kz, wx, wy, wz, vx, vy] = y;
  const w3 = wx * kx + wy * ky + wz * kz;
  const lx = b.bigA * wx + (b.bigC - b.bigA) * w3 * kx;
  const ly = b.bigA * wy + (b.bigC - b.bigA) * w3 * ky;
  const lz = b.bigA * wz + (b.bigC - b.bigA) * w3 * kz;
  const dkx = wy * kz - wz * ky;
  const dky = wz * kx - wx * kz;
  const rx = b.a * kx;
  const ry = b.a * ky;
  const rz = b.a * kz - b.r;
  const sx = vx + (wy * rz - wz * ry);
  const sy = vy + (wz * rx - wx * rz);
  const soft = Math.sqrt(sx * sx + sy * sy + SOFT_M_S * SOFT_M_S);
  const ux = sx / soft;
  const uy = sy / soft;
  const k: Vector = [kx, ky, kz];
  const beta = inverse(b, k, [wz * ly - wy * lz, wx * lz - wz * lx, wy * lx - wx * ly]);
  // The torque of a push N·(ẑ − μ·u) at P, per newton of N.
  const fx = -b.mu * ux;
  const fy = -b.mu * uy;
  const gamma = inverse(b, k, [ry - rz * fy, rz * fx - rx, rx * fy - ry * fx]);
  // z̈_G = −a·((ω̇ × k)_z + (ω × k̇)_z) and M·z̈_G = N − M·g.
  const tiltB = beta[0] * ky - beta[1] * kx;
  const tiltC = gamma[0] * ky - gamma[1] * kx;
  const swing = wx * dky - wy * dkx;
  const n = (G - b.a * (tiltB + swing)) / (1 / b.m + b.a * tiltC);
  return [n, beta, gamma, ux, uy];
}

/** `(k̇, ω̇, v̇_G, ė, ẋ_G)` for `y = (k, ω, v_G, e, x_G)`. */
function rates(b: Body, y: readonly number[]): number[] {
  const [kx, ky, kz, wx, wy, wz] = y;
  const ex = y[8];
  const ey = y[9];
  const ez = y[10];
  const [n, beta, gamma, ux, uy] = contact(b, y);
  const push = (b.mu * n) / b.m;
  return [
    wy * kz - wz * ky,
    wz * kx - wx * kz,
    wx * ky - wy * kx,
    beta[0] + n * gamma[0],
    beta[1] + n * gamma[1],
    beta[2] + n * gamma[2],
    -push * ux,
    -push * uy,
    wy * ez - wz * ey,
    wz * ex - wx * ez,
    wx * ey - wy * ex,
    y[6],
    y[7],
  ];
}

/** Spun at `n₀` about its axis, tilted `θ₀` towards `x`, G at rest. */
function start(top: Top): State {
  const s = Math.sin(top.tilt_rad);
  const c = Math.cos(top.tilt_rad);
  const n0 = top.spin_rad_s;
  return {
    t_s: 0.0,
    axis: [s, 0.0, c],
    mark: [c, 0.0, -s],
    omega: [n0 * s, 0.0, n0 * c],
    velocity: [0, 0],
    place: [0, 0],
  };
}

const packed = (s: State) => [...s.axis, ...s.omega, ...s.velocity, ...s.mark, ...s.place];

const unpacked = (t: number, y: readonly number[]): State => ({
  t_s: t,
  axis: [y[0], y[1], y[2]],
  mark: [y[8], y[9], y[10]],
  omega: [y[3], y[4], y[5]],
  velocity: [y[6], y[7]],
  place: [y[11], y[12]],
});

function tiltRad(s: State): number {
  const k = s.axis;
  return Math.acos(Math.max(-1.0, Math.min(1.0, k[2] / Math.sqrt(k[0] * k[0] + k[1] * k[1] + k[2] * k[2]))));
}

const heightM = (top: Top, s: State) => top.radius_m - top.offset * top.radius_m * s.axis[2];

const ownRadS = (s: State) => s.omega[0] * s.axis[0] + s.omega[1] * s.axis[1] + s.omega[2] * s.axis[2];

/** `½·M·v_G² + ½·ω·L + M·g·z_G`. */
function energyJ(top: Top, s: State): number {
  const b = bodyOf(top);
  const k = s.axis;
  const w = s.omega;
  const w3 = ownRadS(s);
  const vz = -b.a * (w[0] * k[1] - w[1] * k[0]);
  const v2 = s.velocity[0] * s.velocity[0] + s.velocity[1] * s.velocity[1] + vz * vz;
  const spin = b.bigA * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]) + (b.bigC - b.bigA) * w3 * w3;
  return 0.5 * b.m * v2 + 0.5 * spin + b.m * G * heightM(top, s);
}

/** `λ = −L·r = R·L_z − a·L·k`: constant whatever the friction. */
function jellett(top: Top, s: State): number {
  const b = bodyOf(top);
  const k = s.axis;
  const w = s.omega;
  const w3 = ownRadS(s);
  const lz = b.bigA * w[2] + (b.bigC - b.bigA) * w3 * k[2];
  const lk = b.bigA * w3 + (b.bigC - b.bigA) * w3 * (k[0] * k[0] + k[1] * k[1] + k[2] * k[2]);
  return b.r * lz - b.a * lk;
}

/** The top spun and stepped for `durationS` at `stepS`, sampled every whole number of steps nearest `everyS`. */
export function run(top: Top, durationS = RUN_S, everyS = SAMPLE_S): TippeRun {
  if (!(Number.isFinite(durationS) && durationS > 0 && durationS <= MOST_S)) {
    throw new Error(`a run lasts more than nothing and at most ${MOST_S} s`);
  }
  const h = stepS(top);
  if (!(Number.isFinite(everyS) && h <= everyS && everyS <= durationS)) {
    throw new Error("a run is sampled at most every step, at least once");
  }
  const b = bodyOf(top);
  const steps = Math.round(durationS / h);
  const stride = Math.round(everyS / h);
  const f = (_t: number, z: readonly number[]) => rates(b, z);
  let y = packed(start(top));
  const rows: State[] = [];
  let half: number | null = null;
  let lifted: number | null = null;
  let least = contact(b, y)[0];
  for (let i = 0; i <= steps; i++) {
    if (i % stride === 0 || lifted !== null) rows.push(unpacked(i * h, y));
    if (i === steps || lifted !== null) break;
    const after = rk4(f, i * h, y, h);
    if (half === null && y[2] > 0 && 0 >= after[2]) half = i * h + (h * y[2]) / (y[2] - after[2]);
    const push = contact(b, after)[0];
    least = Math.min(least, push);
    if (push <= 0) lifted = (i + 1) * h;
    y = after;
  }
  return {
    times_s: rows.map((s) => s.t_s),
    tilts_rad: rows.map(tiltRad),
    heights_m: rows.map((s) => heightM(top, s)),
    own_rad_s: rows.map(ownRadS),
    vertical_rad_s: rows.map((s) => s.omega[2]),
    energies_j: rows.map((s) => energyJ(top, s)),
    axes: rows.map((s) => s.axis),
    marks: rows.map((s) => s.mark),
    places_m: rows.map((s) => s.place),
    half_s: half,
    lifted_s: lifted,
    least_push: least / (top.mass_kg * G),
    last: rows[rows.length - 1],
  };
}

function kindOf(top: Top): Kind {
  if (top.ratio <= 1 - top.offset) return "stays";
  if (top.ratio >= 1 + top.offset) return "part";
  return "turns";
}

/** Ueda et al.'s `n₁`: spun faster, the upright top is unstable. */
function uprightRadS(top: Top): number | null {
  if (kindOf(top) === "stays") return null;
  const b = bodyOf(top);
  return (1 - top.offset) * Math.sqrt((b.m * G * b.a) / (b.bigC * (top.ratio - (1 - top.offset))));
}

/** Ueda et al.'s `n₄`: spun faster at the start, the top turned fully over is stable. */
function invertedRadS(top: Top): number | null {
  if (kindOf(top) === "part") return null;
  const b = bodyOf(top);
  const al = top.offset;
  return (((1 + al) * (1 + al)) / (1 - al)) * Math.sqrt((b.m * G * b.a) / (b.bigC * (1 + al - top.ratio)));
}

/** Jellett's spin about the vertical once fully over, `λ/(C·(R + a))`. */
function endSpinRadS(top: Top): number {
  const b = bodyOf(top);
  return jellett(top, start(top)) / (b.bigC * (b.r + b.a));
}

/** The least start spin whose energy pays for the climb, Jellett's integral given (derived). */
function energyRadS(top: Top): number {
  const b = bodyOf(top);
  const q = (Math.cos(top.tilt_rad) - top.offset) / (1 + top.offset);
  return Math.sqrt((2 * b.m * G * b.a * (1 + Math.cos(top.tilt_rad))) / (b.bigC * (1 - q * q)));
}

/** `arccos(α/(1 − A/C))`: Ueda et al.'s `θ_c` or `θ_f`; none for a top that turns fully over. */
function limitRad(top: Top): number | null {
  if (kindOf(top) === "turns") return null;
  // On a kind's very edge the quotient is ±1 and may round past it.
  return Math.acos(Math.max(-1.0, Math.min(1.0, top.offset / (1 - top.ratio))));
}

/** The page's closed forms for `top`. */
export function figures(top: Top): TippeFigures {
  const b = bodyOf(top);
  const end = endSpinRadS(top);
  const s0 = start(top);
  return {
    kind: kindOf(top),
    upright_rad_s: uprightRadS(top),
    energy_rad_s: energyRadS(top),
    inverted_rad_s: invertedRadS(top),
    limit_rad: limitRad(top),
    end_spin_rad_s: end,
    rise_m: b.r + b.a - heightM(top, s0),
    start_j: energyJ(top, s0),
    end_j: 0.5 * b.bigC * end * end + b.m * G * (b.r + b.a),
  };
}

/** How a run ends: lifted off, turned over, still up, or part way. */
export function outcome(r: TippeRun): Outcome {
  if (r.lifted_s !== null) return "lifted";
  const tilt = r.tilts_rad[r.tilts_rad.length - 1] * (180 / Math.PI);
  if (tilt >= OVER_DEG) return "over";
  return tilt <= UP_DEG ? "up" : "part";
}
