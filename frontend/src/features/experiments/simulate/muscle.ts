/**
 * Heavy goes slowly, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/muscle_force.py` — Hill's hyperbola between a muscle's pull and
 * its speed, the power, its top, the pulls near the top and the gear — held to it by `simulate.test.ts`.
 *
 * Why here: the lift is drawn as it runs, and the curves follow the sliders at once. A change to the
 * model is made in Python first.
 */

export const HILL_A_G = 14.35;
export const HILL_B_CM_S = 1.03;
export const HILL_PRODUCT = 87.6;
export const HOLD_G = HILL_PRODUCT / HILL_B_CM_S - HILL_A_G;
export const RATIO = HILL_A_G / HOLD_G;
export const FASTEST_CM_S = (HILL_B_CM_S * HOLD_G) / HILL_A_G;
export const LENGTH_CM = 3.8;
export const SHORTENS_CM = 0.56;
/** The circles of Hill's figure 12: the weight, g, and the speed, cm/s. */
export const READINGS: readonly (readonly [number, number])[] = [
  [2.4, 4.05],
  [8.0, 2.94],
  [16.1, 1.82],
  [27.1, 1.14],
  [40.6, 0.58],
  [51.7, 0.28],
  [66.0, 0.01],
];
export const MW_PER_G_CM_S = 0.0980665;
export const GEARS: readonly number[] = [2.0, 1.0, 0.5, 0.25, 0.125];
export const GOOD_SHARE = 0.9;

/** The engine's `Setup`: the weight, g, the weight's way over the muscle's, and `a/F0`. */
export interface Setup {
  weight_g: number;
  gear: number;
  ratio: number;
}

/** The engine's `MuscleFigures`. */
export interface MuscleFigures {
  pull_g: number;
  pull_share: number;
  moves: boolean;
  speed_cm_s: number;
  rises_cm_s: number;
  rise_cm: number;
  lift_s: number;
  work_mj: number;
  power_mw: number;
  top_mw: number;
  share: number;
  best_pull_g: number;
  best_weight_g: number;
  best_gear: number;
  good_from_g: number;
  good_to_g: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
export function checkSetup(s: Setup): void {
  if (!(s.weight_g >= 0.5 && s.weight_g <= 1000)) throw new Error("the weight is 0.5 to 1000 grams");
  if (!(s.gear >= 0.05 && s.gear <= 5)) throw new Error("the gear is 0.05 to 5");
  ratioOk(s.ratio);
}

function ratioOk(ratio: number): void {
  if (!(ratio >= 0.05 && ratio <= 100)) throw new Error("a/F0 is 0.05 to 100");
}

export function speedCmS(pullG: number, ratio: number = RATIO): number {
  ratioOk(ratio);
  if (!(Number.isFinite(pullG) && pullG >= 0)) throw new Error("a pull is naught or more");
  if (pullG >= HOLD_G) return 0;
  return (ratio * FASTEST_CM_S * (HOLD_G - pullG)) / (pullG + ratio * HOLD_G);
}

export function powerMw(pullG: number, ratio: number = RATIO): number {
  return pullG * speedCmS(pullG, ratio) * MW_PER_G_CM_S;
}

export function bestG(ratio: number = RATIO): number {
  ratioOk(ratio);
  return ratio * HOLD_G * (Math.sqrt(1 + 1 / ratio) - 1);
}

export function spanG(share: number, ratio: number = RATIO): [number, number] {
  if (!(share > 0 && share <= 1)) throw new Error("a share is above naught and at most one");
  const best = bestG(ratio);
  const pOverB = (share * best * speedCmS(best, ratio)) / (ratio * FASTEST_CM_S);
  const half = (HOLD_G - pOverB) / 2;
  const root = Math.sqrt(Math.max(0, half * half - pOverB * ratio * HOLD_G));
  return [half - root, half + root];
}

export function figures(s: Setup): MuscleFigures {
  checkSetup(s);
  const pull = s.gear * s.weight_g;
  const v = speedCmS(pull, s.ratio);
  const moves = v > 0;
  const best = bestG(s.ratio);
  const [power, top] = [powerMw(pull, s.ratio), powerMw(best, s.ratio)];
  const [goodFrom, goodTo] = spanG(GOOD_SHARE, s.ratio);
  return {
    pull_g: pull,
    pull_share: pull / HOLD_G,
    moves,
    speed_cm_s: v,
    rises_cm_s: s.gear * v,
    rise_cm: moves ? s.gear * SHORTENS_CM : 0,
    lift_s: moves ? SHORTENS_CM / v : 0,
    work_mj: moves ? pull * SHORTENS_CM * MW_PER_G_CM_S : 0,
    power_mw: power,
    top_mw: top,
    share: power / top,
    best_pull_g: best,
    best_weight_g: best / s.gear,
    best_gear: best / s.weight_g,
    good_from_g: goodFrom,
    good_to_g: goodTo,
  };
}
