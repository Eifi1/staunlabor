/**
 * The chain fountain, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chain_fountain.py` — the steady
 * fountain of Biggins and Warner (its height, speed, energy and forces), the
 * three-bead link's push, and Biggins' start from rest stepped by Runge–Kutta
 * every millisecond, its stiff first steps cut finer — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader lets the chain go and moves the sliders, and the
 * drawing and the chart follow at once; a run is a few thousand steps. Not
 * ported: the page's start, which the page takes from the defaults. A change
 * to the model is made in Python first.
 */

import { G } from "./constants";
import { roundHalfEven } from "./python";

export const STEP_S = 1e-3;
export const SAMPLES_PER_S = 50;
export const MOST_S = 300.0;
export const CUT = 0.5;
export const LAMBDA_KG_M = 0.034;
export const FIT_ALPHA = 0.12;
export const FIT_BETA = 0.11;
export const LEAST_ALPHA = 0.01;
export const THREE_BEADS = 2 * (1 / 3) * 0.5 ** 2;

/** The engine's `Fountain`: the drop from the pile to the floor, the pile's push α, the floor's pull β, the chain's length. */
export interface Fountain {
  drop_m: number;
  alpha: number;
  beta: number;
  chain_m: number;
}

/** The engine's `Moment`: the height over the beaker, both legs' speeds, the chain on the floor. */
export interface Moment {
  t_s: number;
  height_m: number;
  rise_m_s: number;
  fall_m_s: number;
  fallen_m: number;
}

/** The engine's `FountainRun`: samples `SAMPLES_PER_S` a second, the last moment, when the beaker was empty. */
export interface FountainRun {
  t_s: number[];
  height_m: number[];
  rise_m_s: number[];
  fall_m_s: number[];
  fallen_m: number[];
  end: Moment;
  empty_s: number | null;
}

/** The engine's `ChainFigures`. */
export interface ChainFigures {
  speed_m_s: number;
  height_m: number;
  free_fall_m_s: number;
  speed_share: number;
  energy_share: number;
  lost_share: number;
  push_n: number;
  top_n: number;
  pot_n: number;
  floor_n: number;
  rising_weight_n: number;
  time_scale_s: number;
  lead: number;
}

const START: Moment = { t_s: 0, height_m: 0, rise_m_s: 0, fall_m_s: 0, fallen_m: 0 };

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Fountain.__post_init__`: the same bounds, the same refusals. */
function checkFountain(f: Fountain): void {
  if (!(finite(f.drop_m) && f.drop_m >= 0.25 && f.drop_m <= 10)) {
    throw new Error("the beaker stands 0.25 to 10 m above the floor");
  }
  if (!(finite(f.alpha) && (f.alpha === 0 || (f.alpha >= LEAST_ALPHA && f.alpha <= 0.5)))) {
    throw new Error("the push α is naught or 0.01 to 0.5");
  }
  if (!(finite(f.beta) && f.beta >= 0 && f.beta <= 0.5)) throw new Error("the floor's pull β is naught to 0.5");
  if (f.alpha + f.beta > 0.5) {
    throw new Error("α + β is at most ½: the chain cannot gain more energy than it loses");
  }
  if (!(finite(f.chain_m) && f.chain_m >= 10 && f.chain_m <= 200 && f.chain_m >= f.drop_m + 1)) {
    throw new Error("the chain is 10 to 200 m long, a metre more than the drop at least");
  }
}

const speedMS = (f: Fountain) => Math.sqrt((f.drop_m * G) / (1 - f.alpha - f.beta));
const heightM = (f: Fountain) => (f.drop_m * f.alpha) / (1 - f.alpha - f.beta);
const freeFallMS = (f: Fountain) => Math.sqrt(2 * G * f.drop_m);

/** The engine's `link_alpha`: `α = ½·(1 − I/(¼mb²))` for a rigid link with `I = share·m·b²`. */
export function linkAlpha(share: number): number {
  if (!(finite(share) && share >= 0 && share <= 0.25)) throw new Error("a link's I/(m·b²) is naught to ¼");
  return 0.5 * (1 - 4 * share);
}

/** The engine's `lead`: `K`, `2(1 − α)K² = K + 1`. */
function lead(alpha: number): number {
  return (1 + Math.sqrt(1 + 8 * (1 - alpha))) / (4 * (1 - alpha));
}

type State = [number, number, number, number];

/** The engine's `_rates`: Biggins' eqs. 10–12 and the chain laid down. */
function rates(f: Fountain, y: State): State {
  const [h2, v1, v2] = y;
  const turn = 0.25 * (v1 + v2) ** 2;
  const fall = (G * (f.drop_m + h2) - turn + f.beta * v2 * v2) / (f.drop_m + h2);
  if (f.alpha === 0) return [0.0, fall, fall, v2];
  const rise = (-G * h2 + turn - (1 - f.alpha) * v1 * v1) / h2;
  return [0.5 * (v1 - v2), rise, fall, v2];
}

/** The engine's `_rk4`, each sum in its order. */
function rk4(f: Fountain, y: State, h: number): State {
  const k1 = rates(f, y);
  const k2 = rates(f, [y[0] + (h / 2) * k1[0], y[1] + (h / 2) * k1[1], y[2] + (h / 2) * k1[2], y[3] + (h / 2) * k1[3]]);
  const k3 = rates(f, [y[0] + (h / 2) * k2[0], y[1] + (h / 2) * k2[1], y[2] + (h / 2) * k2[2], y[3] + (h / 2) * k2[3]]);
  const k4 = rates(f, [y[0] + h * k3[0], y[1] + h * k3[1], y[2] + h * k3[2], y[3] + h * k3[3]]);
  return [
    y[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    y[2] + (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    y[3] + (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
  ];
}

/** The engine's `cuts`: one, or as many parts as the rising leg's stiffness asks. */
function cuts(f: Fountain, m: Moment): number {
  if (f.alpha === 0 || m.height_m === 0) return 1;
  const rate = Math.abs(0.5 * (m.rise_m_s + m.fall_m_s) - 2 * (1 - f.alpha) * m.rise_m_s) / m.height_m;
  return Math.max(1, Math.ceil((STEP_S * rate) / CUT));
}

/** The engine's `step`: the first by the leading order from rest, the rest by Runge–Kutta in `cuts` parts. */
function step(f: Fountain, m: Moment): Moment {
  const n = roundHalfEven(m.t_s / STEP_S) + 1;
  if (n === 1) {
    const t = STEP_S;
    const k = lead(f.alpha);
    return {
      t_s: t,
      height_m: 0.25 * (k - 1) * G * t * t,
      rise_m_s: k * G * t,
      fall_m_s: G * t,
      fallen_m: 0.5 * G * t * t,
    };
  }
  const parts = cuts(f, m);
  let y: State = [m.height_m, m.rise_m_s, m.fall_m_s, m.fallen_m];
  for (let i = 0; i < parts; i++) y = rk4(f, y, STEP_S / parts);
  return { t_s: n * STEP_S, height_m: y[0], rise_m_s: y[1], fall_m_s: y[2], fallen_m: y[3] };
}

/** The engine's `picked_m`: what lies on the floor plus both legs' growth. */
export const pickedM = (m: Moment) => m.fallen_m + 2 * m.height_m;

/** The engine's `run`: the fountain from the start for `durationS`, or until the beaker is empty. */
export function run(f: Fountain, durationS: number = MOST_S): FountainRun {
  checkFountain(f);
  if (!(finite(durationS) && durationS > 0 && durationS <= MOST_S)) {
    throw new Error(`a run lasts more than naught and at most ${MOST_S} s`);
  }
  const every = roundHalfEven(1 / (SAMPLES_PER_S * STEP_S));
  const last = roundHalfEven(durationS / STEP_S);
  const need = f.chain_m - f.drop_m;
  let m = START;
  let empty: number | null = null;
  const samples: Moment[] = [m];
  for (let n = 1; n <= last; n++) {
    const before = m;
    m = step(f, m);
    if (n % every === 0) samples.push(m);
    if (pickedM(m) >= need) {
      const share = (need - pickedM(before)) / (pickedM(m) - pickedM(before));
      empty = before.t_s + share * STEP_S;
      if (n % every) samples.push(m);
      break;
    }
  }
  return {
    t_s: samples.map((s) => s.t_s),
    height_m: samples.map((s) => s.height_m),
    rise_m_s: samples.map((s) => s.rise_m_s),
    fall_m_s: samples.map((s) => s.fall_m_s),
    fallen_m: samples.map((s) => s.fallen_m),
    end: m,
    empty_s: empty,
  };
}

/** The engine's `figures`: the steady fountain's numbers, the page's chain at `LAMBDA_KG_M`. */
export function figures(f: Fountain): ChainFigures {
  checkFountain(f);
  const v = speedMS(f);
  const h2 = heightM(f);
  const flux = LAMBDA_KG_M * v * v;
  const share = (0.5 * v ** 2) / (G * f.drop_m);
  return {
    speed_m_s: v,
    height_m: h2,
    free_fall_m_s: freeFallMS(f),
    speed_share: v / freeFallMS(f),
    energy_share: share,
    lost_share: 1 - share,
    push_n: f.alpha * flux,
    top_n: flux,
    pot_n: (1 - f.alpha) * flux,
    floor_n: f.beta * flux,
    rising_weight_n: LAMBDA_KG_M * G * h2,
    time_scale_s: Math.sqrt(f.drop_m / G),
    lead: lead(f.alpha),
  };
}
