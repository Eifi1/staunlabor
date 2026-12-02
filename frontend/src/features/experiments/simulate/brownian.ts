/**
 * Brownian motion, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/brownian.py` — water's viscosity,
 * Stokes, Einstein and Sutherland's `D`, the seeded generator (Mulberry32),
 * Marsaglia's polar method and a run's droplets — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page draws the droplets picture by picture in its frame loop,
 * and a new seed, radius or temperature must give its run at once. The
 * generator works on 32-bit integers (`Math.imul`, `>>>`), so a seed draws the
 * same numbers here as in the engine, bit for bit; the polar method's
 * logarithm may round its last bit otherwise than the engine's libm, so the
 * normals agree to a part in 10⁹, not to the bit. There is no route; a change
 * is made in Python first.
 */

export const BOLTZMANN_J_K = 1.380649e-23;
export const CELSIUS_ZERO_K = 273.15;
export const WATER_A_MPA_S = 0.02939;
export const WATER_B_K = 507.88;
export const WATER_C_K = 149.3;

export const EXHIBIT_RADIUS_UM = 0.5;
export const EXHIBIT_CELSIUS = 20.0;
export const SMALLEST_UM = 0.2;
export const LARGEST_UM = 2.0;
export const COLDEST_C = 10.0;
export const WARMEST_C = 90.0;

export const STEP_S = 0.05;
export const STEPS = 400;
export const DROPLETS = 500;
export const DRAWN = 40;
export const FIELD_UM = 40.0;
export const EXHIBIT_SEED = 1905;
export const MOST_DROPLETS = 2000;
export const MOST_STEPS = 2000;

/** The engine's `Figures`. */
export interface BrownianFigures {
  viscosity_mpa_s: number;
  diffusion_um2_s: number;
  step_um: number;
  second_um: number;
  run_um: number;
}

/** The engine's `Walk`: the starts as shares of the field, the ways in units
 *  of one step's spread. */
export interface Walk {
  starts: [number, number][];
  xs: number[][];
  ys: number[][];
}

export function kelvin(celsius: number): number {
  return celsius + CELSIUS_ZERO_K;
}

/** Water's dynamic viscosity, mPa·s, by Vogel, Fulcher and Tammann. */
export function viscosityMpaS(celsius: number): number {
  return WATER_A_MPA_S * Math.exp(WATER_B_K / (kelvin(celsius) - WATER_C_K));
}

/** `D = k_B·T/(6π·η·r)`, µm²/s. */
export function diffusionUm2S(radiusUm: number, celsius: number): number {
  const etaPaS = viscosityMpaS(celsius) * 1e-3;
  return ((BOLTZMANN_J_K * kelvin(celsius)) / (6 * Math.PI * etaPaS * radiusUm * 1e-6)) * 1e12;
}

/** `√(2·D·t)`, µm: the spread along one direction after `seconds`. */
export function spreadUm(radiusUm: number, celsius: number, seconds: number): number {
  return Math.sqrt(2 * diffusionUm2S(radiusUm, celsius) * seconds);
}

export function figures(radiusUm: number, celsius: number): BrownianFigures {
  const d = diffusionUm2S(radiusUm, celsius);
  return {
    viscosity_mpa_s: viscosityMpaS(celsius),
    diffusion_um2_s: d,
    step_um: Math.sqrt(2 * d * STEP_S),
    second_um: Math.sqrt(2 * d * 1.0),
    run_um: Math.sqrt(2 * d * STEPS * STEP_S),
  };
}

/** Mulberry32 from `seed`: each call the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Two standard normals by Marsaglia's polar method. */
function pair(draw: () => number): [number, number] {
  for (;;) {
    const u = 2 * draw() - 1;
    const v = 2 * draw() - 1;
    const s = u * u + v * v;
    if (s > 0 && s < 1) {
      const f = Math.sqrt((-2 * Math.log(s)) / s);
      return [u * f, v * f];
    }
  }
}

export function uniforms(seed: number, count: number): number[] {
  const draw = draws(seed);
  return Array.from({ length: count }, () => draw());
}

export function normals(seed: number, pairs: number): [number, number][] {
  const draw = draws(seed);
  return Array.from({ length: pairs }, () => pair(draw));
}

/** A run: every start first, then the droplets one after the other, a pair of
 *  normals per step. */
export function walk(droplets: number, steps: number, seed: number): Walk {
  const draw = draws(seed);
  const starts = Array.from({ length: droplets }, (): [number, number] => [draw(), draw()]);
  const xs: number[][] = [];
  const ys: number[][] = [];
  for (let i = 0; i < droplets; i++) {
    let x = 0.0;
    let y = 0.0;
    const pathX = [x];
    const pathY = [y];
    for (let j = 0; j < steps; j++) {
      const [dx, dy] = pair(draw);
      x += dx;
      y += dy;
      pathX.push(x);
      pathY.push(y);
    }
    xs.push(pathX);
    ys.push(pathY);
  }
  return { starts, xs, ys };
}

/** The run's mean of `x²` and `y²` over its droplets at every step, in units
 *  of one step's variance. */
export function squares(w: Walk): number[] {
  const count = w.xs.length;
  const steps = w.xs[0].length;
  const out: number[] = [];
  for (let j = 0; j < steps; j++) {
    let total = 0.0;
    for (let i = 0; i < count; i++) total += w.xs[i][j] ** 2 + w.ys[i][j] ** 2;
    out.push(total / (2 * count));
  }
  return out;
}

/** The run's `⟨x²⟩` at every step, µm². */
export function measuredUm2(radiusUm: number, celsius: number, w: Walk): number[] {
  const variance = 2 * diffusionUm2S(radiusUm, celsius) * STEP_S;
  return squares(w).map((m) => m * variance);
}
