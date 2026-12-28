/**
 * Counting fish without catching them all, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/capture_recapture.py` — the estimate from the marks in a net, its range, one net drawn fish by
 * fish, the chances of every such net and what many of them do — held to it by `simulate.test.ts`.
 *
 * Why here: nets pass one after another, and every slider answers at once. The generator (Mulberry32) works on 32-bit integers, so a
 * seed gives the same nets here as in the engine. There is no route; a change is made in Python first.
 */

import type { CapturefishRequest } from "@/shared/types/experiments";

/** The bounds: the fish in the lake, those marked, those in the second net, how readily marked fish are caught, the marks lost, %. */
export const FISH: readonly [number, number] = [200, 2000];
export const MARKED: readonly [number, number] = [20, 500];
export const CAUGHT: readonly [number, number] = [20, 500];
export const READY: readonly [number, number] = [0.25, 2];
export const LOST_PCT: readonly [number, number] = [0, 50];
/** So many standard deviations either way hold 95 % of a bell curve; the rest is halved between the two sides. */
const Z95 = 1.96;
const TAIL = 0.025;

/** The nets' dice are this far apart. */
const NET_STEP = 7919;

/** One second net: the fish with a mark in it, and those that had one and lost it. */
export interface Haul {
  marked: number;
  lost: number;
}

/** Many nets of one lake: the marked fish in a net on average, the estimate which that average gives, the ends of the middle 95 % of the
 *  estimates (none above, if a net without marks is among them), the corrected estimates' average, and of 100 nets, how many have the
 *  lake's true number in their range. */
interface CapturefishFigures {
  mean_marked: number;
  centre: number;
  low: number;
  high: number | null;
  corrected_mean: number;
  held_pct: number;
}

function counted(marked: number, caught: number, found: number): void {
  if (!(marked >= 1 && caught >= 1 && found >= 0 && found <= Math.min(marked, caught)))
    throw new RangeError("at least one fish marked and one caught, and no more marks found than either");
}

/** How many of the marks are lost, once the setup is within its bounds. */
function checked({ fish, marked, caught, ready, lost_pct }: CapturefishRequest): number {
  const within = (value: number, low: number, high: number) => value >= low && value <= high;
  if (!(
    within(fish, ...FISH) &&
    within(marked, MARKED[0], Math.min(MARKED[1], fish)) &&
    within(caught, CAUGHT[0], Math.min(CAUGHT[1], fish))
  ))
    throw new RangeError(
      `${FISH[0]} to ${FISH[1]} fish, ${MARKED[0]} to ${MARKED[1]} of them marked and as many caught, no more than there are`,
    );
  if (!(within(ready, ...READY) && within(lost_pct, ...LOST_PCT)))
    throw new RangeError(
      `marked fish caught ${READY[0]} to ${READY[1]} times as readily, ${LOST_PCT[0]} to ${LOST_PCT[1]} % of the marks lost`,
    );
  return Math.floor((marked * lost_pct) / 100 + 0.5);
}

/** Petersen's `M·C/R`; none without a marked fish in the net. */
export function estimate(marked: number, caught: number, found: number): number | null {
  counted(marked, caught, found);
  return found ? (marked * caught) / found : null;
}

/** Chapman's `(M + 1)(C + 1)/(R + 1) − 1`. */
export function corrected(marked: number, caught: number, found: number): number {
  counted(marked, caught, found);
  return ((marked + 1) * (caught + 1)) / (found + 1) - 1;
}

/** The range of 95 %: the fish seen, and those never seen as `a·b/c` times and by `exp(1.96·σ)`. */
export function limits(marked: number, caught: number, found: number): readonly [number, number] {
  counted(marked, caught, found);
  const [a, b, c] = [caught - found + 0.5, marked - found + 0.5, found + 0.5];
  const spread = Math.exp(Z95 * Math.sqrt(1 / c + 1 / a + 1 / b + c / (a * b)));
  const [seen, unseen] = [marked + caught - found - 0.5, (a * b) / c];
  return [seen + unseen / spread, seen + unseen * spread];
}

/** Mulberry32: the same numbers in [0, 1) here and in the engine. */
export function drawsOf(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The second net of this number, fish by fish from those still in the lake. */
export function haul(s: CapturefishRequest, number: number): Haul {
  const bare = checked(s);
  const next = drawsOf(s.seed * 1_000_003 + number * NET_STEP);
  let [known, fresh, marked, lost] = [s.marked, s.fish - s.marked, 0, 0];
  for (let i = 0; i < s.caught; i++) {
    if (next() * (s.ready * known + fresh) >= s.ready * known) {
      fresh -= 1;
      continue;
    }
    // One of those caught before: with its mark, or without.
    if (next() * known < bare - lost) lost += 1;
    else marked += 1;
    known -= 1;
  }
  return { marked, lost };
}

/** The chance of 0, 1, 2 … marked fish in the net: first of those caught before, fish by fish, then the lost marks taken off one by one. */
export function chances(s: CapturefishRequest): number[] {
  const bare = checked(s);
  const [most, fresh] = [Math.min(s.marked, s.caught), s.fish - s.marked];
  const odds = [1, ...Array<number>(most).fill(0)];
  for (let taken = 0; taken < s.caught; taken++) {
    for (let k = Math.min(taken, most); k >= 0; k--) {
      const known = s.ready * (s.marked - k);
      const left = fresh - (taken - k);
      const share = left >= 0 && known + left > 0 ? known / (known + left) : 0;
      if (k < most) odds[k + 1] += odds[k] * share;
      odds[k] *= 1 - share;
    }
  }
  for (let gone = 0; gone < bare; gone++) {
    for (let k = 0; k <= most; k++) {
      const above = k < most ? (odds[k + 1] * (k + 1)) / (s.marked - gone) : 0;
      odds[k] = odds[k] * (1 - k / (s.marked - gone)) + above;
    }
  }
  return odds;
}

/** The first number of marked fish at which the chances so far pass the share. */
function quantile(odds: readonly number[], share: number): number {
  let total = 0;
  const at = odds.findIndex((chance) => (total += chance) > share);
  return at < 0 ? odds.length - 1 : at;
}

/** What many second nets do. */
export function figures(s: CapturefishRequest): CapturefishFigures {
  const odds = chances(s);
  let [mean, held, middle] = [0, 0, 0];
  odds.forEach((chance, k) => {
    const [low, high] = limits(s.marked, s.caught, k);
    mean += k * chance;
    held += low <= s.fish && s.fish <= high ? chance : 0;
    middle += chance * corrected(s.marked, s.caught, k);
  });
  const [fewest, most] = [quantile(odds, TAIL), quantile(odds, 1 - TAIL)];
  return {
    mean_marked: mean,
    centre: (s.marked * s.caught) / mean,
    low: (s.marked * s.caught) / Math.max(1, most),
    high: estimate(s.marked, s.caught, fewest),
    corrected_mean: middle,
    held_pct: 100 * held,
  };
}
