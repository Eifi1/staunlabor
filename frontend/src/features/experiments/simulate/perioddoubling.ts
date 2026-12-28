/**
 * One knob between beat and chaos, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/logistic_map.py`: the years
 * after the start, the years long after it, the beat they settle on and the forks where it doubles; held to it by `simulate.test.ts`.
 *
 * Why here: the years follow the knob at every step of a finger. The order of the factors in `next` is the engine's: in chaos another order of
 * rounding is another course. A change to the model is made in Python first.
 */

export const KNOB = [2.4, 4] as const;
const FIRST = 0.2;
export const YEARS = 60;
const SETTLE = 10_000;
export const WATCH = 1000;
export const MOST_BEAT = 64;
const FORKS = 7;
const ROUNDING = 1e-9;
const ARRIVED = 1e-13;

/** The engine's `Setup`. */
export interface Setup {
  growth: number;
}

/** The engine's `Beat`. */
export interface Beat {
  years: number;
  shares: number[];
  low: number;
  high: number;
  spread: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusal. */
function checkSetup(s: Setup): void {
  if (!(s.growth >= KNOB[0] && s.growth <= KNOB[1])) {
    throw new Error(`the growth factor is ${KNOB[0].toFixed(1)} to ${KNOB[1].toFixed(1)}`);
  }
}

const next = (growth: number, share: number) => growth * share * (1 - share);

/** The share in the first year and in each of the `YEARS` after it. */
export function course(s: Setup): number[] {
  checkSetup(s);
  const out = [FIRST];
  for (let k = 0; k < YEARS; k += 1) out.push(next(s.growth, out[k]));
  return out;
}

/** The shares of `WATCH` years, long after the start. */
export function seen(s: Setup): number[] {
  checkSetup(s);
  let share = FIRST;
  for (let k = 0; k < SETTLE; k += 1) share = next(s.growth, share);
  const out: number[] = [];
  for (let k = 0; k < WATCH; k += 1) {
    share = next(s.growth, share);
    out.push(share);
  }
  return out;
}

/** The share so many years on, and the slope of that many years as one step: the product of the slopes on the way. */
function round(growth: number, from: number, years: number): [number, number] {
  let [share, slope] = [from, 1];
  for (let k = 0; k < years; k += 1) {
    slope *= growth * (1 - 2 * share);
    share = next(growth, share);
  }
  return [share, slope];
}

/** A share that comes back after so many years and the slope there, by Newton's method from `near`; none if it does not arrive. */
function cycle(growth: number, near: number, years: number): [number, number] | null {
  let share = near;
  for (let k = 0; k < 30; k += 1) {
    const [after, slope] = round(growth, share, years);
    if (Math.abs(after - share) < ARRIVED) return [share, slope];
    if (slope === 1) return null;
    share -= (after - share) / (slope - 1);
    if (!(share > 0 && share < 1)) return null;
  }
  return null;
}

/** What the years settle on. */
export function beat(s: Setup): Beat {
  const watched = seen(s);
  for (let years = 1; years <= MOST_BEAT; years += 1) {
    const found = cycle(s.growth, watched[WATCH - 1], years);
    if (!found || Math.abs(found[1]) > 1 + ROUNDING) continue;
    const shares = [found[0]];
    for (let k = 1; k < years; k += 1) shares.push(next(s.growth, shares[k - 1]));
    const low = Math.min(...shares);
    const first = shares.indexOf(low);
    return {
      years,
      shares: [...shares.slice(first), ...shares.slice(0, first)],
      low,
      high: Math.max(...shares),
      spread: Math.abs(found[1]) ** (1 / years),
    };
  }
  const logs = watched.reduce((sum, share) => sum + Math.log(Math.abs(s.growth * (1 - 2 * share))), 0);
  return {
    years: 0,
    shares: [],
    low: Math.min(...watched),
    high: Math.max(...watched),
    spread: Math.exp(logs / WATCH),
  };
}

/** The growth factors at which the beat doubles, by halving the span in question. */
export function forks(): number[] {
  const out: number[] = [];
  for (let k = 0; k < FORKS; k += 1) {
    let [low, high] = [k ? out[k - 1] : KNOB[0], 3.57];
    while (high - low > 1e-10) {
      const middle = (low + high) / 2;
      const { years } = beat({ growth: middle });
      if (years > 0 && years <= 2 ** k) low = middle;
      else high = middle;
    }
    out.push((low + high) / 2);
  }
  return out;
}
