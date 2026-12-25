/**
 * Six numbers and a lucky one, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lottery_odds.py`
 * — the draws one after another, the odds of the eight ranks, the chance by then and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader's tip plays up to a million draws a second, and the drawing follows. The page's start comes with the
 * defaults. A change to the model is made in Python first.
 */

export const POOL = 42;
export const MARKS = 6;
export const LUCKY = 6;
export const DRAWS_A_YEAR = 104;
const TIP_CHF = 2.5;
/** The ranks: how many numbers must be right, and whether the lucky one too. */
export const RANKS: readonly (readonly [number, boolean])[] = [
  [6, true],
  [6, false],
  [5, true],
  [5, false],
  [4, true],
  [4, false],
  [3, true],
  [3, false],
];
export const PRIZES_CHF: readonly number[] = [0, 1_000_000, 10_000, 1_000, 150, 75, 25, 10];

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** The engine's `Tip`: what is marked, and the seed the draws come from. */
export interface Tip {
  numbers: readonly number[];
  lucky: number;
  seed: number;
}

/** The engine's `Play`. */
export interface Play {
  draws: number;
  hits: readonly number[];
  drawn: readonly number[];
  drawn_lucky: number;
  state: number;
}

/** The engine's `LotteryFigures`. */
export interface LotteryFigures {
  years: number;
  staked_chf: number;
  won_chf: number;
  expected_chf: number;
  jackpot_chance: number;
}

/** The engine's `Tip.__post_init__`: the same bounds, the same refusals. */
function checkTip(tip: Tip): void {
  const whole = (value: number, from: number, to: number) => Number.isInteger(value) && value >= from && value <= to;
  if (tip.numbers.length !== MARKS || new Set(tip.numbers).size !== MARKS)
    throw new Error("a tip has six different numbers");
  if (!tip.numbers.every((n) => whole(n, 1, POOL))) throw new Error("the numbers are from 1 to 42");
  if (!whole(tip.lucky, 1, LUCKY)) throw new Error("the lucky number is from 1 to 6");
  if (!whole(tip.seed, 0, MASK)) throw new Error("the seed is a whole number of 32 bits");
}

export function fresh(tip: Tip): Play {
  checkTip(tip);
  return { draws: 0, hits: RANKS.map(() => 0), drawn: [], drawn_lucky: 0, state: tip.seed };
}

/** Mulberry32's number in [0, 1) for a state. */
function share(state: number): number {
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The play `draws` draws later, or at the jackpot, whichever comes first; after it nothing is drawn any more. */
export function advance(tip: Tip, play: Play, draws: number): Play {
  checkTip(tip);
  if (!(Number.isInteger(draws) && draws >= 0)) throw new Error("draws are counted in whole numbers");
  const mine = new Uint8Array(POOL + 1);
  for (const n of tip.numbers) mine[n] = 1;
  // The round in which each ball was last drawn, instead of the engine's list: a million draws a second leave no time for one.
  const drawnIn = new Int32Array(POOL + 1);
  const hits = [...play.hits];
  let lucky = play.drawn_lucky;
  let state = play.state;
  let done = 0;
  while (done < draws && hits[0] === 0) {
    done += 1;
    let right = 0;
    for (let top = POOL - MARKS + 1; top <= POOL; top += 1) {
      state = (state + STEP) >>> 0;
      let ball = 1 + Math.floor(share(state) * top);
      if (drawnIn[ball] === done) ball = top;
      drawnIn[ball] = done;
      right += mine[ball];
    }
    state = (state + STEP) >>> 0;
    lucky = 1 + Math.floor(share(state) * LUCKY);
    if (right >= 3) hits[2 * (MARKS - right) + (lucky === tip.lucky ? 0 : 1)] += 1;
  }
  const last = Array.from({ length: POOL }, (_, i) => i + 1).filter((n) => drawnIn[n] === done);
  return { draws: play.draws + done, hits, drawn: done > 0 ? last : play.drawn, drawn_lucky: lucky, state };
}

/** In how many ways `k` of `n` can be chosen. */
function choose(n: number, k: number): number {
  let ways = 1;
  for (let i = 1; i <= k; i += 1) ways = (ways * (n - k + i)) / i;
  return ways;
}

/** For each rank, one tip in how many wins in it. */
export function odds(): number[] {
  const tips = choose(POOL, MARKS) * LUCKY;
  return RANKS.map(
    ([right, lucky]) => tips / (choose(MARKS, right) * choose(POOL - MARKS, MARKS - right) * (lucky ? 1 : LUCKY - 1)),
  );
}

/** One tip in how many has `right` numbers or more, whatever the lucky number. */
export function atLeast(right: number): number {
  const chances = odds();
  return 1 / RANKS.reduce((sum, [needs], i) => (needs >= right ? sum + 1 / chances[i] : sum), 0);
}

/** The chance that what happens once in `oneIn` draws has happened at least once in `draws`. */
export function byThen(oneIn: number, draws: number): number {
  return -Math.expm1(draws * Math.log1p(-1 / oneIn));
}

export function figures(play: Play): LotteryFigures {
  const chances = odds();
  const back = PRIZES_CHF.reduce((sum, prize, i) => (i < 2 ? sum : sum + prize / chances[i]), 0);
  return {
    years: play.draws / DRAWS_A_YEAR,
    staked_chf: play.draws * TIP_CHF,
    won_chf: play.hits.reduce((sum, count, i) => sum + count * PRIZES_CHF[i], 0),
    expected_chf: play.draws * back,
    jackpot_chance: byThen(chances[0], play.draws),
  };
}
