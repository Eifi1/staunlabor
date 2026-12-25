/**
 * How fast one forgets, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/forgetting_curve.py`, what
 * is saved when one learns again (Ebbinghaus) and the share known after one repeat (Cepeda and others' surface), its best gap,
 * its half and the day a gap overtakes none, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the cards and curves follow at once. Closed forms and one halving, no time loop.
 * A change to the model is made in Python first.
 */

export const K = 1.84;
export const POWER = 1.25;
export const SCALE = 0.011;
export const FLOOR = 0.76;
export const FADE = 0.017;
export const BEND = 0.092;
export const MIDDLE = 3.453;
export const GAP_D = [0, 105] as const;
export const DELAY_D = [7, 350] as const;
export const FACTS = 32;
export const AFTER_H = [0.1, 744] as const;
/** Hours after learning, and the share saved by Ebbinghaus, Mack, Seitz and Dros. */
export const SAVINGS = [
  [1 / 3, 0.582, 0.544, 0.442, 0.472],
  [1, 0.442, 0.432, 0.325, 0.373],
  [9, 0.358, 0.285, 0.27, 0.276],
  [24, 0.337, 0.316, 0.27, 0.317],
  [48, 0.278, 0.365, 0.286, 0.23],
  [144, 0.254, 0.309, 0.205, 0.168],
  [744, 0.211, 0.258, 0.201, 0.041],
] as const;
/** The delays, and the best gaps read from the measured points, days. */
export const MEASURED_BEST_D = [
  [7, 3],
  [35, 8],
  [70, 12],
  [350, 27],
] as const;

/** The engine's `Plan`: the gap before the repeat and the delay after it, days; for the first card the hours since learning. */
export interface Plan {
  gap_d: number;
  delay_d: number;
  after_h: number;
}

/** The engine's `Figures`. */
export interface ForgettingFigures {
  saved: number;
  recall: number;
  recall_none: number;
  recall_best: number;
  best_d: number;
  half_d: number;
  half_none_d: number;
  overtakes_d: number | null;
}

function checkPlan(p: Plan): void {
  if (!(p.gap_d >= GAP_D[0] && p.gap_d <= GAP_D[1])) {
    throw new Error("the repeat comes 0 to 105 days after learning");
  }
  if (!(p.delay_d >= DELAY_D[0] && p.delay_d <= DELAY_D[1])) {
    throw new Error("the test comes 7 to 350 days after the repeat");
  }
}

/** The share of the learning time saved so many hours after learning. */
export function saved(afterH: number): number {
  if (!(afterH >= 0 && afterH <= AFTER_H[1])) throw new Error("learned at most 31 days ago");
  return K / (Math.log10(60 * afterH + 1) ** POWER + K);
}

/** The share known right after a repeat that came so many days after learning. */
function fresh(gapD: number): number {
  return FLOOR + (1 - FLOOR) * Math.exp(-FADE * gapD);
}

/** How fast it is forgotten after that repeat. */
function rate(gapD: number): number {
  return 1 + BEND * (Math.log(gapD + 1) - MIDDLE) ** 2;
}

/** The share recalled `day` days after a repeat that came `gapD` days after learning. */
export function recall(gapD: number, day: number): number {
  if (!(gapD >= 0 && day >= 0)) throw new Error("a gap and a day are naught or more");
  return fresh(gapD) * (SCALE * day + 1) ** -rate(gapD);
}

/** The gap with the highest recall so many days after the repeat. */
export function bestGap(delayD: number): number {
  const stretch = Math.log(SCALE * delayD + 1);
  let low = 0;
  let high = Math.exp(MIDDLE) - 1;
  for (let i = 0; i < 60; i++) {
    const g = (low + high) / 2;
    const lost = ((1 - FLOOR) * FADE * Math.exp(-FADE * g)) / fresh(g);
    const won = ((2 * BEND * (MIDDLE - Math.log(g + 1))) / (g + 1)) * stretch;
    if (won > lost) low = g;
    else high = g;
  }
  return (low + high) / 2;
}

function halfLife(gapD: number): number {
  return ((2 * fresh(gapD)) ** (1 / rate(gapD)) - 1) / SCALE;
}

/** Days after the repeat from which this gap beats none. */
export function overtakes(gapD: number): number | null {
  if (gapD <= 0) return null;
  return (fresh(gapD) ** (1 / (rate(gapD) - rate(0))) - 1) / SCALE;
}

export function figures(p: Plan): ForgettingFigures {
  checkPlan(p);
  const best = bestGap(p.delay_d);
  return {
    saved: saved(p.after_h),
    recall: recall(p.gap_d, p.delay_d),
    recall_none: recall(0, p.delay_d),
    recall_best: recall(best, p.delay_d),
    best_d: best,
    half_d: halfLife(p.gap_d),
    half_none_d: halfLife(0),
    overtakes_d: overtakes(p.gap_d),
  };
}
