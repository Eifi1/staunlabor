/**
 * Foam that falls by the clock in the browser: Leike's three beers, the law of halves and the straight line laid through
 * them, how well each fits, and the half time that fits best.
 *
 * A port of `backend/staunlabor/domain/experiments/beer_foam.py`, held to it by `simulate/cases/beerfoam.json`
 * (`scripts/write-experiments-cases.py`): change both sides together. The sources and what is left out stand there.
 */

export type Beer = "erdinger" | "augustiner" | "budvar";
export type Law = "halves" | "same";

/** When the foam was read, s. */
export const SECONDS = [0, 15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360] as const;
/** The heights and their errors, cm, at those times (Leike 2002, Table 1). */
export const BEERS: Record<Beer, readonly [heights: readonly number[], errors: readonly number[]]> = {
  erdinger: [
    [17.0, 16.1, 14.9, 14.0, 13.2, 12.5, 11.9, 11.2, 10.7, 9.7, 8.9, 8.3, 7.5, 6.3, 5.2],
    [0.0, 0.3, 0.4, 0.4, 0.4, 0.6, 0.4, 0.4, 0.4, 0.4, 0.3, 0.4, 0.4, 0.5, 0.5],
  ],
  augustiner: [
    [14.0, 11.8, 10.5, 9.3, 8.5, 7.7, 7.1, 6.5, 6.0, 5.3, 4.4, 3.5, 2.9, 1.3, 0.7],
    [0.0, 0.3, 0.3, 0.5, 0.6, 0.6, 0.7, 0.8, 0.8, 1.1, 1.2, 0.9, 1.1, 0.7, 0.5],
  ],
  budvar: [
    [14.0, 12.1, 10.9, 10.0, 9.3, 8.6, 8.0, 7.5, 7.0, 6.2, 5.5, 4.5, 3.5, 2.0, 0.9],
    [0.0, 0.4, 0.4, 0.4, 0.4, 0.4, 0.3, 0.3, 0.3, 0.3, 0.4, 0.4, 0.5, 0.5, 0.4],
  ],
};
export const LAWS: readonly Law[] = ["halves", "same"];
/** The slider's ends: the time until half is gone, and how long it was measured, s. */
export const HALF_S = [40, 300] as const;
export const TIME_S = [0, 360] as const;
/** The free readings: 14 points after the start, one number fitted. */
const FREE = 13;

/** The engine's `Setup`: the beer, the law, the time until half of the foam is gone, and the moment looked at, s. */
export interface Setup {
  beer: Beer;
  law: Law;
  half_s: number;
  time_s: number;
}

/** The engine's `Figures`. */
export interface BeerfoamFigures {
  start_cm: number;
  height_cm: number;
  left: number;
  lifetime_s: number;
  misfit: number;
  fits: boolean;
  best_half_s: number;
  best_misfit: number;
}

function check(beer: Beer, law: Law, halfS: number): void {
  if (!(beer in BEERS)) throw new Error("the beer is one of the three measured");
  if (!LAWS.includes(law)) throw new Error("the law is halves or same");
  if (!(halfS >= HALF_S[0] && halfS <= HALF_S[1])) {
    throw new Error("half of the foam is gone after 40 to 300 seconds");
  }
}

function height(law: Law, startCm: number, halfS: number, timeS: number): number {
  if (law === "halves") return startCm * 2 ** (-timeS / halfS);
  return startCm * Math.max(0, 1 - timeS / (2 * halfS));
}

/** The law's height of the foam, cm, so many seconds after the start. */
export function heightCm(s: Setup, timeS: number): number {
  check(s.beer, s.law, s.half_s);
  if (!(timeS >= TIME_S[0] && timeS <= TIME_S[1])) throw new Error("the foam was watched from 0 to 360 seconds");
  return height(s.law, BEERS[s.beer][0][0], s.half_s, timeS);
}

/** `χ²`: the squared distances of the points after the start from the curve, each in units of its error. */
function misfit(beer: Beer, law: Law, halfS: number): number {
  const [heights, errors] = BEERS[beer];
  let sum = 0;
  for (let i = 1; i < SECONDS.length; i++) {
    sum += ((heights[i] - height(law, heights[0], halfS, SECONDS[i])) / errors[i]) ** 2;
  }
  return sum;
}

/** Whether `χ²` still falls with a longer half time. */
function tooLow(beer: Beer, law: Law, halfS: number): boolean {
  const [heights, errors] = BEERS[beer];
  let pull = 0;
  for (let i = 1; i < SECONDS.length; i++) {
    const here = height(law, heights[0], halfS, SECONDS[i]);
    const steady = here > 0 ? heights[0] : 0;
    const moves = law === "halves" ? here : steady;
    pull += ((heights[i] - here) * SECONDS[i] * moves) / errors[i] ** 2;
  }
  return pull > 0;
}

/** The half time whose curve passes the readings most closely, s. */
export function bestHalfS(beer: Beer, law: Law): number {
  let low: number = HALF_S[0];
  let high: number = HALF_S[1];
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (tooLow(beer, law, middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers. */
export function figures(s: Setup): BeerfoamFigures {
  const here = heightCm(s, s.time_s);
  const start = BEERS[s.beer][0][0];
  const off = misfit(s.beer, s.law, s.half_s);
  const best = bestHalfS(s.beer, s.law);
  return {
    start_cm: start,
    height_cm: here,
    left: here / start,
    lifetime_s: s.half_s / Math.LN2,
    misfit: off,
    fits: off <= FREE + Math.sqrt(2 * FREE),
    best_half_s: best,
    best_misfit: misfit(s.beer, s.law, best),
  };
}
