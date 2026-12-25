/**
 * Whoever has less is likelier to lose, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gamblers_ruin.py` — the chance to
 * empty the other's purse, one chip a round or everything, the page's figures,
 * and the drawn games round by round — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders, the curves and the games answer at once. The engine's
 * `games` is not ported: the page plays round by round, as it draws the way.
 * A change to the model is made in Python first.
 */

export const COINS = { fair: 0.5, zero: 18 / 37, zeros: 18 / 38 } as const;
export const STAKES = ["one", "all"] as const;
export const MOST_CHIPS = 100;
export const NEGLIGIBLE = 1e-18;
export const START_SEED = 1657;

const MASK = 0xffffffff;
/** Mulberry32's step, added to the state for every draw. */
const STEP = 0x6d2b79f5;

export type Coin = keyof typeof COINS;
export type Stake = (typeof STAKES)[number];

/** The engine's `Table`: both purses, the coin, and what is staked a round. */
export interface Table {
  mine: number;
  other: number;
  coin: Coin;
  stake: Stake;
}

/** The engine's `RuinFigures`. */
export interface RuinFigures {
  chance: number;
  ruin: number;
  share: number;
  rounds: number;
  staked: number;
  kept: number;
  lost: number;
  edge: number;
  ceiling: number | null;
}

/** The engine's `Run`: the game going on, and the count of those that ended. */
export interface Run {
  state: number;
  chips: number;
  rounds: number;
  games: number;
  won: number;
  played: number;
}

/** The engine's `Table.__post_init__`: the same bounds, the same refusals. */
function checkTable(table: Table): void {
  for (const chips of [table.mine, table.other]) {
    if (!Number.isInteger(chips) || chips < 1 || chips > MOST_CHIPS) {
      throw new Error(`a purse holds 1 to ${MOST_CHIPS} whole chips`);
    }
  }
  if (!Object.hasOwn(COINS, table.coin)) throw new Error(`the coin is one of ${Object.keys(COINS).join(", ")}`);
  if (!STAKES.includes(table.stake)) throw new Error(`the stake is one of ${STAKES.join(", ")}`);
}

/** Everything staked each round: the chance to end with every chip, the rounds and the chips staked, on average. */
function allIn(mine: number, total: number, p: number): [number, number, number] {
  let chance = mine === total ? 1 : 0;
  let rounds = 0;
  let staked = 0;
  let weight = 1;
  let x = mine;
  while (x > 0 && x < total && weight > NEGLIGIBLE) {
    rounds += weight;
    staked += weight * Math.min(x, total - x);
    if (2 * x < total) {
      // a loss empties the purse, a win doubles it
      weight *= p;
      x = 2 * x;
    } else {
      // a win ends the game, a loss leaves what was not staked
      chance += weight * p;
      weight *= 1 - p;
      x = 2 * x - total;
    }
  }
  return [chance, rounds, staked];
}

/** The chance to end with every chip; a purse may be empty here, for a curve's ends. */
export function chance(mine: number, other: number, coin: Coin, stake: Stake): number {
  const p = COINS[coin];
  const total = mine + other;
  if (stake === "all") return allIn(mine, total, p)[0];
  if (coin === "fair") return mine / total;
  const log = Math.log((1 - p) / p);
  return Math.expm1(mine * log) / Math.expm1(total * log);
}

/** The page's numbers for `table`. */
export function figures(table: Table): RuinFigures {
  checkTable(table);
  const p = COINS[table.coin];
  const total = table.mine + table.other;
  const edge = 1 - 2 * p;
  const won = chance(table.mine, table.other, table.coin, table.stake);
  let rounds: number;
  let staked: number;
  let ceiling: number | null;
  if (table.stake === "all") {
    [, rounds, staked] = allIn(table.mine, total, p);
    ceiling = null;
  } else {
    rounds = table.coin === "fair" ? table.mine * table.other : (table.mine - total * won) / edge;
    staked = rounds;
    ceiling = (p / (1 - p)) ** table.other;
  }
  return {
    chance: won,
    ruin: 1 - won,
    share: table.mine / total,
    rounds,
    staked,
    kept: total * won,
    lost: edge * staked,
    edge,
    ceiling,
  };
}

// ── the games ────────────────────────────────────────────────────────────────

/** The first game, before its first round. */
export function begin(table: Table, seed: number): Run {
  checkTable(table);
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) {
    throw new Error("a seed is a whole number from 0 to 2³² - 1");
  }
  return { state: seed, chips: table.mine, rounds: 0, games: 0, won: 0, played: 0 };
}

/** Whether the game has ended: one purse holds every chip. */
export function ended(table: Table, run: Run): boolean {
  return run.chips <= 0 || run.chips >= table.mine + table.other;
}

/** Mulberry32's next state and its draw in [0, 1). */
function draw(state: number): [number, number] {
  const next = (state + STEP) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return [next, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** One round; where the last one ended a game, the first of the next. */
export function toss(table: Table, run: Run): Run {
  const total = table.mine + table.other;
  const over = ended(table, run);
  const before = over ? table.mine : run.chips;
  const rounds = (over ? 0 : run.rounds) + 1;
  const [state, drawn] = draw(run.state);
  const stake = table.stake === "one" ? 1 : Math.min(before, total - before);
  const chips = before + (drawn < COINS[table.coin] ? stake : -stake);
  const done = chips <= 0 || chips >= total;
  return {
    state,
    chips,
    rounds,
    games: run.games + (done ? 1 : 0),
    won: run.won + (chips === total ? 1 : 0),
    played: run.played + (done ? rounds : 0),
  };
}
