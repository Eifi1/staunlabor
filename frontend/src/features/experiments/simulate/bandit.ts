/**
 * Which machine pays more, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/learning_bandit.py` — the test's wrong
 * pick exactly, what every test length gives away, a round's hidden machines,
 * the four rules, a hundred players of each lasting rule and the two bounds —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the visitor puts in coin after coin, moves the sliders and lets a
 * hundred players play at a press. Sums and a count, no time loop; the
 * generator's 32-bit steps (`Math.imul`, `>>>`) give the engine's coins, bit
 * for bit. A change to the model is made in Python first.
 */

export const LEAST_CHANCE = 0.01;
export const MOST_CHANCE = 0.99;
export const FEWEST_COINS = 10;
export const MOST_COINS = 1000;

export const RULES = ["test", "greedy", "epsilon", "ucb"] as const;
export type Rule = (typeof RULES)[number];
/** The rules the hundred players compare: those that need not know the coins beforehand. */
export const LASTING = ["greedy", "epsilon", "ucb"] as const;
export type Lasting = (typeof LASTING)[number];
export const EPSILON = 0.1;

export const ROUND_COINS = 50;
export const ROUND_TRIES = 7;
export const WORSE_FROM_PCT = 10;
export const WORSE_STEPS = 41;
export const GAP_FROM_PCT = 10;
export const GAP_STEPS = 26;

export const LONG_RUN = 10_000;
export const PLAYERS = 100;
export const MARKS = [
  2, 5, 10, 20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10_000,
];

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;
/** The first draws of a seed set its hidden machines; the coins' draws follow, four for each number. */
const COINS_FROM = 3;

/** The two machines' chances, A's and B's. */
export type Chances = readonly [number, number];

/** The engine's `Setup`: the machines, the coins, how many test each machine, and the players' seed. */
export interface Setup {
  chance_a: number;
  chance_b: number;
  coins: number;
  tries: number;
  seed: number;
}

/** The engine's `BanditFigures`, in points where not said otherwise. */
export interface BanditFigures {
  gap: number;
  /** The chance that the test picks the worse machine. */
  wrong: number;
  testing: number;
  picking: number;
  waste: number;
  points: number;
  best_tries: number;
  best_waste: number;
}

/** What each test length gives away, from none to half the coins. */
export interface Bill {
  wrong: number[];
  testing: number[];
  picking: number[];
  waste: number[];
}

/** What a player has seen: the coins put into each machine and the points each gave. */
export interface Tally {
  coins_a: number;
  coins_b: number;
  points_a: number;
  points_b: number;
}

/** One rule's players: the points given away after each of `MARKS` coins, and the share that stayed with the worse. */
interface Players {
  waste: number[];
  stuck: number;
}

/** Lai and Robbins' growth and Auer's bound for UCB1, in points. */
interface Bounds {
  floor: number;
  ceiling: number;
}

export const NONE_YET: Tally = { coins_a: 0, coins_b: 0, points_a: 0, points_b: 0 };

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

function checkChance(value: number): void {
  if (!(value >= LEAST_CHANCE && value <= MOST_CHANCE)) {
    throw new Error(`a machine's chance is from ${LEAST_CHANCE} to ${MOST_CHANCE}`);
  }
}

function check(setup: Setup): void {
  checkChance(setup.chance_a);
  checkChance(setup.chance_b);
  whole(setup.coins, FEWEST_COINS, MOST_COINS, "the coins");
  if (setup.coins % 2) throw new Error("the coins are an even number");
  whole(setup.tries, 0, setup.coins / 2, "the coins to test each machine");
  whole(setup.seed, 0, MASK, "a seed");
}

/** The distribution of the points after one more coin. */
function oneMore(shares: readonly number[], chance: number): number[] {
  const out = new Array<number>(shares.length + 1);
  for (let k = 0; k <= shares.length; k++) {
    out[k] = (k < shares.length ? shares[k] * (1 - chance) : 0) + (k > 0 ? shares[k - 1] * chance : 0);
  }
  return out;
}

/** The chance that a test of `m` coins in each machine picks the worse, `m = 0 … most`; a tie counts half. */
function wrongPicks(better: number, worse: number, most: number): number[] {
  let good = [1];
  let bad = [1];
  const out: number[] = [];
  for (let m = 0; m <= most; m++) {
    let under = 0;
    let wrong = 0;
    for (let k = 0; k <= m; k++) {
      wrong += bad[k] * (under + good[k] / 2);
      under += good[k];
    }
    out.push(wrong);
    good = oneMore(good, better);
    bad = oneMore(bad, worse);
  }
  return out;
}

export function bill(setup: Setup): Bill {
  check(setup);
  const better = Math.max(setup.chance_a, setup.chance_b);
  const worse = Math.min(setup.chance_a, setup.chance_b);
  const gap = better - worse;
  const wrong = wrongPicks(better, worse, setup.coins / 2);
  const testing = wrong.map((_, m) => gap * m);
  const picking = wrong.map((p, m) => gap * (setup.coins - 2 * m) * p);
  return { wrong, testing, picking, waste: testing.map((t, m) => t + picking[m]) };
}

/** The page's numbers; `lengths` is the setup's own `bill`, handed in where the page already has it. */
export function figures(setup: Setup, lengths: Bill = bill(setup)): BanditFigures {
  check(setup);
  const m = setup.tries;
  const best = lengths.waste.reduce((least, w, i) => (w < lengths.waste[least] ? i : least), 0);
  const better = Math.max(setup.chance_a, setup.chance_b);
  return {
    gap: better - Math.min(setup.chance_a, setup.chance_b),
    wrong: lengths.wrong[m],
    testing: lengths.testing[m],
    picking: lengths.picking[m],
    waste: lengths.waste[m],
    points: better * setup.coins - lengths.waste[m],
    best_tries: best,
    best_waste: lengths.waste[best],
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A round's hidden chances, A's and B's: 10 to 35 points in a hundred apart. */
export function machines(seed: number): Chances {
  whole(seed, 0, MASK, "a seed");
  const worse = WORSE_FROM_PCT + Math.floor(draw(seed, 0) * WORSE_STEPS);
  const better = worse + GAP_FROM_PCT + Math.floor(draw(seed, 1) * GAP_STEPS);
  return draw(seed, 2) < 0.5 ? [better / 100, worse / 100] : [worse / 100, better / 100];
}

/** Whether machine 0 (A) or 1 (B) pays for its coin `number` (from 0). */
function pays(seed: number, machine: number, number: number, chance: number): boolean {
  return draw(seed, COINS_FROM + 4 * number + machine) < chance;
}

function betterSoFar(tally: Tally, toss: number): number {
  const lead = tally.points_a * tally.coins_b - tally.points_b * tally.coins_a;
  if (lead === 0) return toss < 0.5 ? 0 : 1;
  return lead > 0 ? 0 : 1;
}

/** Auer's UCB1: the machine with the higher mean plus `√(2 ln n / n_j)`. */
function ucb(tally: Tally, toss: number): number {
  const spread = 2 * Math.log(tally.coins_a + tally.coins_b);
  const a = tally.points_a / tally.coins_a + Math.sqrt(spread / tally.coins_a);
  const b = tally.points_b / tally.coins_b + Math.sqrt(spread / tally.coins_b);
  if (a === b) return toss < 0.5 ? 0 : 1;
  return a > b ? 0 : 1;
}

/** The machine `rule` puts the next coin into: 0 (A) or 1 (B). The test rule tests with `ROUND_TRIES` each. */
export function pick(rule: Rule, tally: Tally, seed: number): number {
  if (!RULES.includes(rule)) throw new Error(`a rule is one of ${RULES.join(", ")}`);
  const first = rule === "test" ? ROUND_TRIES : 1;
  if (Math.min(tally.coins_a, tally.coins_b) < first) return tally.coins_a <= tally.coins_b ? 0 : 1;
  const number = COINS_FROM + 4 * (tally.coins_a + tally.coins_b);
  const toss = draw(seed, number + 3);
  if (rule === "ucb") return ucb(tally, toss);
  if (rule === "epsilon" && draw(seed, number + 2) < EPSILON) return toss < 0.5 ? 0 : 1;
  return betterSoFar(tally, toss);
}

/** The tally after one more coin into `machine`. */
export function putIn(tally: Tally, machine: number, seed: number, chances: Chances): Tally {
  const { coins_a, coins_b, points_a, points_b } = tally;
  if (machine === 0) {
    const won = pays(seed, 0, coins_a, chances[0]) ? 1 : 0;
    return { coins_a: coins_a + 1, coins_b, points_a: points_a + won, points_b };
  }
  const won = pays(seed, 1, coins_b, chances[1]) ? 1 : 0;
  return { coins_a, coins_b: coins_b + 1, points_a, points_b: points_b + won };
}

/** `count` players of one rule, player `i` from the seed `seed + i`. */
export function players(rule: Rule, chances: Chances, seed: number, count: number, coins: number = LONG_RUN): Players {
  chances.forEach(checkChance);
  whole(seed, 0, MASK, "a seed");
  whole(count, 1, PLAYERS, "the players");
  whole(coins, MARKS[0], LONG_RUN, "the coins");
  const marks = MARKS.filter((mark) => mark <= coins);
  const gap = Math.abs(chances[0] - chances[1]);
  const inWorse = (tally: Tally) => (chances[0] >= chances[1] ? tally.coins_b : tally.coins_a);
  const lost = new Array<number>(marks.length).fill(0);
  let stuck = 0;
  for (let i = 0; i < count; i++) {
    const own = (seed + i) >>> 0;
    let tally = NONE_YET;
    let at = 0;
    for (let n = 1; n <= coins; n++) {
      tally = putIn(tally, pick(rule, tally, own), own, chances);
      if (n === marks[at]) {
        lost[at] += inWorse(tally);
        at += 1;
      }
    }
    if (2 * inWorse(tally) > coins) stuck += 1;
  }
  return { waste: lost.map((x) => (gap * x) / count), stuck: gap > 0 ? stuck / count : 0 };
}

/** The two bounds after `coins` coins; none is needed where nothing can be given away. */
export function bounds(chances: Chances, coins: number): Bounds {
  chances.forEach(checkChance);
  whole(coins, 1, LONG_RUN, "the coins");
  const better = Math.max(...chances);
  const worse = Math.min(...chances);
  const gap = better - worse;
  if (gap === 0) return { floor: 0, ceiling: 0 };
  const distance = worse * Math.log(worse / better) + (1 - worse) * Math.log((1 - worse) / (1 - better));
  const growth = Math.log(coins);
  return { floor: (gap * growth) / distance, ceiling: (8 * growth) / gap + (1 + Math.PI ** 2 / 3) * gap };
}
