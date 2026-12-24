/**
 * The chain falling on a scale, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chain_scale.py` — the pan carrying the
 * pile and stopping the arriving links (Hamm and Géminard's eq. 1), a real
 * chain's curl pulling the hanging part down with its pull fading over the last
 * link, the speed in closed form, the time by Simpson's sums on two pieces, the
 * height at a moment by halving, the chart's samples and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the clock asks for the chain's height sixty times a second, and the
 * reader changes the chain while it falls. Not ported: the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

import { G } from "./constants";

export const BALL_LINK_M = 4.46e-3;
export const BALL_GAMMA = 0.83;
export const HG_LENGTH_M = 1.898;
export const HG_MASS_KG = 29.6e-3;
export const BOUND_GAMMA = 0.5;
export const CHAINS = { ideal: [1.0, 0.0], ball: [BALL_GAMMA, BALL_LINK_M] } as const;
export type ChainKind = keyof typeof CHAINS;
export const START_CHAIN: ChainKind = "ideal";
export const LEAST_LENGTH_M = 0.1;
export const MOST_LENGTH_M = 5.0;
export const LEAST_MASS_KG = 1e-3;
export const MOST_MASS_KG = 10.0;
export const MOST_LINK_M = 0.05;
export const SIMPSON_N = 128;
export const HALVINGS = 60;
export const W_MID = 0.5;
export const SAMPLES = 120;
export const TAIL = 24;

/** The engine's `Chain`: its length and mass, γ, and the link over which the curl's pull fades. */
export interface Chain {
  length_m: number;
  mass_kg: number;
  gamma: number;
  link_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  hanging_m: number;
  speed_m_s: number;
  landed: boolean;
  reading_n: number;
  pile_n: number;
  push_n: number;
  ball_m: number;
}

/** The engine's `Samples`: along the fall, each in the chain's weights. */
export interface Samples {
  t_s: number[];
  reading: number[];
  pile: number[];
  push: number[];
}

/** The engine's `ChainScaleFigures`. */
export interface ChainScaleFigures {
  mu_kg_m: number;
  weight_n: number;
  rest_g: number;
  free_s: number;
  fall_s: number;
  early_s: number;
  share: number;
  end_speed_m_s: number;
  free_speed_m_s: number;
  end_n: number;
  end_weights: number;
  end_g: number;
  half_ratio: number;
  ball_gap_m: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Chain.__post_init__`: the same bounds, the same refusals. */
export function checkChain(c: Chain): void {
  if (!(finite(c.length_m) && LEAST_LENGTH_M <= c.length_m && c.length_m <= MOST_LENGTH_M)) {
    throw new Error(`a chain is ${LEAST_LENGTH_M} to ${MOST_LENGTH_M} m long`);
  }
  if (!(finite(c.mass_kg) && LEAST_MASS_KG <= c.mass_kg && c.mass_kg <= MOST_MASS_KG)) {
    throw new Error(`a chain weighs 1 g to ${MOST_MASS_KG} kg`);
  }
  if (!(finite(c.gamma) && BOUND_GAMMA <= c.gamma && c.gamma <= 1)) {
    throw new Error("γ lies between ½ (the energy kept) and 1 (the ideal chain)");
  }
  if (!(finite(c.link_m) && c.link_m >= 0 && c.link_m <= MOST_LINK_M)) {
    throw new Error("a link is naught to 5 cm long");
  }
  if (c.gamma < 1 && c.link_m <= 0) {
    throw new Error("a chain whose curl pulls needs links: its pull fades over the last one");
  }
}

/** One of the page's chains, checked. */
export function chainOf(kind: ChainKind = START_CHAIN, lengthM = 1.0, massKg = 0.1): Chain {
  const [gamma, link] = CHAINS[kind];
  const c = { length_m: lengthM, mass_kg: massKg, gamma, link_m: link };
  checkChain(c);
  return c;
}

function checkHeight(c: Chain, y: number): void {
  if (!(finite(y) && y >= 0 && y <= c.length_m)) throw new Error("the hanging part is naught to the whole chain");
}

export const mu = (c: Chain) => c.mass_kg / c.length_m;
export const weightN = (c: Chain) => c.mass_kg * G;
export const freeS = (c: Chain) => Math.sqrt((2 * c.length_m) / G);
const power = (c: Chain) => 2 * (1 - c.gamma);

/** `ẏ² = 2g/(a + 1)·((L + ℓ)^(a+1)/(y + ℓ)^a − (y + ℓ))`, the ideal chain's `2g·(L − y)`. */
export function speedSq(c: Chain, y: number): number {
  checkHeight(c, y);
  if (c.gamma === 1) return 2 * G * (c.length_m - y);
  const a = power(c);
  const top = c.length_m + c.link_m;
  const z = y + c.link_m;
  return Math.max(0.0, ((2 * G) / (a + 1)) * (top * (top / z) ** a - z));
}

/** `Γ = (1 − γ)·μ·ẏ²·y/(y + ℓ)`: the curl's pull on the hanging part. */
export function tensionN(c: Chain, y: number): number {
  if (c.gamma === 1) {
    checkHeight(c, y);
    return 0.0;
  }
  return ((1 - c.gamma) * mu(c) * speedSq(c, y) * y) / (y + c.link_m);
}

export const pushN = (c: Chain, y: number) => mu(c) * speedSq(c, y) - tensionN(c, y);

export function pileN(c: Chain, y: number): number {
  checkHeight(c, y);
  return mu(c) * G * (c.length_m - y);
}

export const readingN = (c: Chain, y: number) => pileN(c, y) + pushN(c, y);

function simpson(f: (x: number) => number, lo: number, hi: number): number {
  const h = (hi - lo) / SIMPSON_N;
  let total = f(lo) + f(hi);
  for (let i = 1; i < SIMPSON_N; i++) total += (i % 2 ? 4 : 2) * f(lo + i * h);
  return (total * h) / 3;
}

/** From the top, `w = 1 − s²`: `2s·w^(a/2)/√(1 − w^(a+1))`, `2/√(a + 1)` at the start. */
const fromTop = (a: number) => (s: number) => {
  if (s === 0) return 2 / Math.sqrt(a + 1);
  const gone = -Math.expm1((a + 1) * Math.log1p(-s * s));
  return (2 * s * (1 - s * s) ** (a / 2)) / Math.sqrt(gone);
};

/** Towards the pan, `w = u^k`, `k = 2/(a + 2)`: `k/√(1 − u^(k(a+1)))`. */
const towardsPan = (a: number) => {
  const k = 2 / (a + 2);
  return (u: number) => k / Math.sqrt(1 - u ** (k * (a + 1)));
};

/** The time from the release until only `y` of the chain hangs. */
export function timeAt(c: Chain, y: number): number {
  checkHeight(c, y);
  if (c.gamma === 1) return Math.sqrt((2 * (c.length_m - y)) / G);
  const a = power(c);
  const top = c.length_m + c.link_m;
  const w = (y + c.link_m) / top;
  const scale = Math.sqrt((top * (a + 1)) / (2 * G));
  if (w >= W_MID) return scale * simpson(fromTop(a), 0.0, Math.sqrt((c.length_m - y) / top));
  const k = 2 / (a + 2);
  const upper = simpson(fromTop(a), 0.0, Math.sqrt(1 - W_MID));
  return scale * (upper + simpson(towardsPan(a), w ** (1 / k), W_MID ** (1 / k)));
}

export const fallS = (c: Chain) => timeAt(c, 0.0);

/** How much of the chain still hangs `t` after the release. */
export function heightAt(c: Chain, t: number): number {
  if (!finite(t)) throw new Error("a moment is a finite time");
  if (t <= 0) return c.length_m;
  if (c.gamma === 1) return Math.max(0.0, c.length_m - (G * t * t) / 2);
  if (t >= fallS(c)) return 0.0;
  let lo = 0.0;
  let hi = c.length_m;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (timeAt(c, mid) > t) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The chain `t` after the release; at rest before, on the pan after. */
export function moment(c: Chain, t: number): Moment {
  const ball = finite(t) ? Math.max(0.0, c.length_m - (G * Math.max(t, 0.0) ** 2) / 2) : 0.0;
  const y = heightAt(c, t);
  if (t > 0 && (y <= 0 || t >= fallS(c))) {
    const rest = weightN(c);
    return {
      hanging_m: 0.0,
      speed_m_s: 0.0,
      landed: true,
      reading_n: rest,
      pile_n: rest,
      push_n: 0.0,
      ball_m: ball,
    };
  }
  return {
    hanging_m: y,
    speed_m_s: Math.sqrt(speedSq(c, y)),
    landed: false,
    reading_n: readingN(c, y),
    pile_n: pileN(c, y),
    push_n: pushN(c, y),
    ball_m: ball,
  };
}

/** The fall, sampled at `y = L·(1 − s²)` and then in a tail to the pan. */
export function samples(c: Chain): Samples {
  const heights = Array.from({ length: SAMPLES }, (_, i) => c.length_m * (1 - (i / SAMPLES) ** 2));
  const last = heights[heights.length - 1];
  for (let j = 1; j <= TAIL; j++) heights.push(last * (1 - j / TAIL) ** 2);
  const weight = weightN(c);
  return {
    t_s: heights.map((y) => timeAt(c, y)),
    reading: heights.map((y) => readingN(c, y) / weight),
    pile: heights.map((y) => pileN(c, y) / weight),
    push: heights.map((y) => pushN(c, y) / weight),
  };
}

/** The page's numbers for `c`. */
export function figures(c: Chain): ChainScaleFigures {
  checkChain(c);
  const weight = weightN(c);
  const fall = fallS(c);
  const free = freeS(c);
  const end = readingN(c, 0.0);
  const half = c.length_m / 2;
  return {
    mu_kg_m: mu(c),
    weight_n: weight,
    rest_g: c.mass_kg * 1000,
    free_s: free,
    fall_s: fall,
    early_s: free - fall,
    share: fall / free,
    end_speed_m_s: Math.sqrt(speedSq(c, 0.0)),
    free_speed_m_s: Math.sqrt(2 * G * c.length_m),
    end_n: end,
    end_weights: end / weight,
    end_g: (end / G) * 1000,
    half_ratio: readingN(c, half) / pileN(c, half),
    ball_gap_m: Math.max(0.0, c.length_m - (G * fall * fall) / 2),
  };
}
