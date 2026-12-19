/**
 * The prisoner's dilemma, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dilemma.py` — the payoffs and their
 * checks, the seven strategies, the mistakes, a match solved exactly, the round
 * robin, the population generation by generation, the seeded generator
 * (Mulberry32, any draw at once), the reader's game and the duels — held to it
 * by `simulate.test.ts`.
 *
 * Why here: a press plays a round at once, and every slider redraws the round
 * robin (49 matches, each four linear equations) and up to 2000 generations of
 * seven shares, some 10⁵ multiplications, well under a millisecond. The
 * generator works on 32-bit integers (`Math.imul`, `>>>`), so a seed gives
 * the same game here as in the engine, bit for bit, and the solve takes the
 * engine's steps in the engine's order. There is no route; a change is made
 * in Python first. Not ported: the page's start, which comes with the defaults.
 */

/** A move: cooperate or defect. */
export type Move = "C" | "D";
export type Strategy = "allc" | "alld" | "tft" | "gtft" | "wsls" | "grim" | "random";
/** The seven strategies, in the page's order. */
export const STRATEGIES: readonly Strategy[] = ["allc", "alld", "tft", "gtft", "wsls", "grim", "random"];

/** Axelrod's second round: the chance that a move is not the last. */
export const AXELROD_W = 0.99654;
/** The most `w`: a game of 10 000 rounds on average. */
export const MOST_W = 0.9999;
/** The most a move goes wrong: at a half every move is a coin. */
export const MOST_MISTAKE = 0.5;
/** The largest payoff the engine takes. */
export const MOST_PAYOFF = 100.0;
/** The longest game the reader plays, and the longest duel. */
export const MOST_ROUNDS = 1000;
/** The most generations the population is followed. */
export const MOST_GENERATIONS = 2000;
/** A share under a thousandth counts as died out, for the page's words. */
export const GONE = 1e-3;
/** Two points a round closer than this count as equal. */
export const TIE = 1e-12;
/** The trick's duels: 16 rounds, the first player slipping in the fourth. */
export const DUEL_ROUNDS = 16;
export const DUEL_SLIP = 3;

const STEP = 0x6d2b79f5;
/** The four states of a round, the player's own move first, and as the other sees them. */
const STATES: readonly (readonly [Move, Move])[] = [
  ["C", "C"],
  ["C", "D"],
  ["D", "C"],
  ["D", "D"],
];
const SEEN_BY_OTHER = [0, 2, 1, 3];

/** The engine's `Payoffs`: T, R, P, S. */
export interface Payoffs {
  temptation: number;
  reward: number;
  punishment: number;
  sucker: number;
}

/** The engine's `Rule`: the chance to cooperate first, and after CC, CD, DC, DD. */
export interface Rule {
  first: number;
  after: [number, number, number, number];
}

/** The engine's `Match`: each player's points a round. */
export interface Match {
  first: number;
  second: number;
}

/** The engine's `Tournament`. */
export interface Tournament {
  names: Strategy[];
  table: number[][];
  scores: number[];
  ranks: number[];
  never_behind: boolean[];
  never_ahead: boolean[];
}

/** The engine's `Round`. */
export interface Round {
  meant: Move;
  mine: Move;
  their_meant: Move;
  theirs: Move;
  my_points: number;
  their_points: number;
}

/** The engine's `Game`. */
export interface Game {
  rounds: Round[];
  over: boolean;
  mine: number;
  theirs: number;
}

/** The engine's `DilemmaFigures`. */
export interface DilemmaFigures {
  tournament: Tournament;
  shares: number[];
  gone_at: (number | null)[];
  leader: Strategy;
  generosity: number;
}

// ── checks ───────────────────────────────────────────────────────────────────

/** The engine's `Payoffs.__post_init__`. */
export function checkPayoffs(p: Payoffs): void {
  const { temptation: t, reward: r, punishment: q, sucker: s } = p;
  if (![t, r, q, s].every((v) => Number.isFinite(v) && Math.abs(v) <= MOST_PAYOFF))
    throw new Error(`a payoff is a number up to ${MOST_PAYOFF}`);
  if (!(t > r && r > q && q > s && s >= 0)) throw new Error("a dilemma needs T > R > P > S ≥ 0");
  if (!(2 * r > t + s)) throw new Error("taking turns to exploit must pay less than cooperating: 2R > T + S");
}

function points(p: Payoffs, state: number): number {
  return [p.reward, p.sucker, p.temptation, p.punishment][state];
}

function checkMistake(eps: number): void {
  if (!(eps >= 0 && eps <= MOST_MISTAKE)) throw new Error(`a mistake's chance is naught to ${MOST_MISTAKE}`);
}

function checkGoOn(w: number): void {
  if (!(w >= 0 && w <= MOST_W)) throw new Error(`the chance of another round is naught to ${MOST_W}`);
}

function checkWhole(n: number, most: number, what: string): void {
  if (!Number.isInteger(n) || n < 0 || n > most) throw new Error(`${what} are naught to ${most} whole ones`);
}

function checkStrategy(name: string): void {
  if (!(STRATEGIES as readonly string[]).includes(name)) throw new Error(`no strategy '${name}'`);
}

function checkNames(names: readonly string[]): Strategy[] {
  names.forEach(checkStrategy);
  if (names.length === 0 || new Set(names).size !== names.length)
    throw new Error("one to seven different strategies take part");
  return [...names] as Strategy[];
}

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
}

// ── the strategies ───────────────────────────────────────────────────────────

/** `g = min{1 − (T − R)/(R − S), (R − P)/(T − P)}`: generous tit for tat's forgiveness. */
export function generosity(p: Payoffs): number {
  // Every calculation asks for the forgiveness (`rule`, `figures`), so the
  // payoffs are checked here, as the engine's `Payoffs` checks itself.
  checkPayoffs(p);
  const { temptation: t, reward: r, punishment: q, sucker: s } = p;
  return Math.min(1 - (t - r) / (r - s), (r - q) / (t - q));
}

/** The strategy `name` as a first move and a response to the last round. */
export function rule(name: Strategy, p: Payoffs): Rule {
  checkStrategy(name);
  const g = generosity(p);
  const rules: Record<Strategy, Rule> = {
    allc: { first: 1.0, after: [1.0, 1.0, 1.0, 1.0] },
    alld: { first: 0.0, after: [0.0, 0.0, 0.0, 0.0] },
    tft: { first: 1.0, after: [1.0, 0.0, 1.0, 0.0] },
    gtft: { first: 1.0, after: [1.0, g, 1.0, g] },
    wsls: { first: 1.0, after: [1.0, 0.0, 0.0, 1.0] },
    grim: { first: 1.0, after: [1.0, 0.0, 0.0, 0.0] },
    random: { first: 0.5, after: [0.5, 0.5, 0.5, 0.5] },
  };
  return rules[name];
}

/** `ε + (1 − 2ε)·x`: the rule as played when each move goes wrong with chance `ε`. */
export function trembling(r: Rule, eps: number): Rule {
  checkMistake(eps);
  const blur = (x: number) => eps + (1 - 2 * eps) * x;
  const a = r.after;
  return { first: blur(r.first), after: [blur(a[0]), blur(a[1]), blur(a[2]), blur(a[3])] };
}

// ── a match, exactly ─────────────────────────────────────────────────────────

function pair(x: number, y: number): number[] {
  return [x * y, x * (1 - y), (1 - x) * y, (1 - x) * (1 - y)];
}

/** `a·z = b` by Gauss's elimination without exchanging rows, as the engine's `_solve`. */
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    for (let r = c + 1; r < n; r++) {
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  const z = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let known = 0;
    for (let k = r + 1; k < n; k++) known += m[r][k] * z[k];
    z[r] = (m[r][n] - known) / m[r][r];
  }
  return z;
}

function solvedMatch(one: Rule, other: Rule, p: Payoffs, w: number): Match {
  const start = pair(one.first, other.first);
  const step = [0, 1, 2, 3].map((s) => pair(one.after[s], other.after[SEEN_BY_OTHER[s]]));
  const a = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1.0 : 0.0) - w * step[j][i]));
  const z = solve(a, start);
  let first = 0;
  let second = 0;
  for (let s = 0; s < 4; s++) first += z[s] * points(p, s);
  for (let s = 0; s < 4; s++) second += z[s] * points(p, SEEN_BY_OTHER[s]);
  return { first: (1 - w) * first, second: (1 - w) * second };
}

// ── the tournament and the population ────────────────────────────────────────

/** Every strategy of `names` against every one, itself too; each pair solved once. */
export function tournament(names: readonly string[], p: Payoffs, eps: number, w: number): Tournament {
  const kept = checkNames(names);
  checkMistake(eps);
  checkGoOn(w);
  const rules = kept.map((n) => trembling(rule(n, p), eps));
  const k = kept.length;
  const table = kept.map(() => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      const m = solvedMatch(rules[i], rules[j], p, w);
      table[i][j] = m.first;
      table[j][i] = j !== i ? m.second : m.first;
    }
  }
  const scores = table.map((row) => row.reduce((sum, v) => sum + v, 0) / k);
  const all = [...Array(k).keys()];
  return {
    names: kept,
    table,
    scores,
    ranks: scores.map((s) => 1 + scores.filter((other) => other > s + TIE).length),
    never_behind: all.map((i) => all.every((j) => table[i][j] >= table[j][i] - TIE)),
    never_ahead: all.map((i) => all.every((j) => table[i][j] <= table[j][i] + TIE)),
  };
}

/** One generation: `p_i* = p_i·V_i/V`. */
export function grow(table: number[][], shares: number[]): number[] {
  const k = shares.length;
  const scores = shares.map((_, i) => {
    let v = 0;
    for (let j = 0; j < k; j++) v += table[i][j] * shares[j];
    return v;
  });
  let mean = 0;
  for (let i = 0; i < k; i++) mean += shares[i] * scores[i];
  return shares.map((x, i) => (x * scores[i]) / mean);
}

/** The shares from equal ones, generation by generation: `generations + 1` rows. */
export function ecology(names: readonly string[], p: Payoffs, eps: number, w: number, generations: number): number[][] {
  checkWhole(generations, MOST_GENERATIONS, "generations");
  const t = tournament(names, p, eps, w);
  let shares = t.names.map(() => 1 / t.names.length);
  const out = [shares];
  for (let g = 0; g < generations; g++) {
    shares = grow(t.table, shares);
    out.push(shares);
  }
  return out;
}

/** The tournament and where the population stands after `generations`. */
export function figures(
  names: readonly string[],
  p: Payoffs,
  eps: number,
  w: number,
  generations: number,
): DilemmaFigures {
  const t = tournament(names, p, eps, w);
  const series = ecology(names, p, eps, w, generations);
  const last = series[series.length - 1];
  const gone = t.names.map((_, i) => {
    const g = series.findIndex((row) => row[i] < GONE);
    return g < 0 ? null : g;
  });
  let lead = 0;
  for (let i = 1; i < last.length; i++) if (last[i] > last[lead]) lead = i;
  return { tournament: t, shares: last, gone_at: gone, leader: t.names[lead], generosity: generosity(p) };
}

// ── the reader's game and a duel, seeded ─────────────────────────────────────

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
export function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function stateIndex(a: Move, b: Move): number {
  return STATES.findIndex(([x, y]) => x === a && y === b);
}

function meantMove(r: Rule, last: readonly [Move, Move] | null, u: number): Move {
  const chance = last === null ? r.first : r.after[stateIndex(last[0], last[1])];
  return u < chance ? "C" : "D";
}

function played(move: Move, u: number, eps: number): Move {
  if (u < eps) return move === "C" ? "D" : "C";
  return move;
}

function roundOf(meant: Move, mine: Move, theirMeant: Move, theirs: Move, p: Payoffs): Round {
  const state = stateIndex(mine, theirs);
  return {
    meant,
    mine,
    their_meant: theirMeant,
    theirs,
    my_points: points(p, state),
    their_points: points(p, SEEN_BY_OTHER[state]),
  };
}

/** The reader's `moves` against `opponent`; moves after the game's end are not played. */
export function game(
  opponent: Strategy,
  moves: readonly Move[],
  p: Payoffs,
  eps: number,
  w: number,
  seed: number,
): Game {
  checkMistake(eps);
  checkGoOn(w);
  checkSeed(seed);
  if (moves.length > MOST_ROUNDS || moves.some((m) => m !== "C" && m !== "D"))
    throw new Error(`a game is up to ${MOST_ROUNDS} moves, each C or D`);
  const r = rule(opponent, p);
  const rounds: Round[] = [];
  let over = false;
  for (let i = 0; i < moves.length; i++) {
    const meant = moves[i];
    const before = rounds[rounds.length - 1];
    const last = before ? ([before.theirs, before.mine] as const) : null;
    const theirMeant = meantMove(r, last, draw(seed, 4 * i));
    const theirs = played(theirMeant, draw(seed, 4 * i + 1), eps);
    const mine = played(meant, draw(seed, 4 * i + 2), eps);
    rounds.push(roundOf(meant, mine, theirMeant, theirs, p));
    if (draw(seed, 4 * i + 3) >= w || rounds.length === MOST_ROUNDS) {
      over = true;
      break;
    }
  }
  let mine = 0;
  let theirs = 0;
  for (const x of rounds) mine += x.my_points;
  for (const x of rounds) theirs += x.their_points;
  return { rounds, over, mine, theirs };
}

/** `rounds` rounds of two strategies; in the rounds `slips` the first's move goes wrong on top. */
export function duel(
  first: Strategy,
  second: Strategy,
  rounds: number,
  p: Payoffs,
  eps: number,
  seed: number,
  slips: readonly number[] = [],
): Round[] {
  checkMistake(eps);
  checkSeed(seed);
  checkWhole(rounds, MOST_ROUNDS, "rounds");
  if (slips.some((s) => !Number.isInteger(s) || s < 0 || s >= rounds))
    throw new Error("a slip is in one of the rounds played");
  const one = rule(first, p);
  const other = rule(second, p);
  const out: Round[] = [];
  for (let i = 0; i < rounds; i++) {
    const before = out[out.length - 1];
    const mineLast = before ? ([before.mine, before.theirs] as const) : null;
    const theirsLast = before ? ([before.theirs, before.mine] as const) : null;
    const meant = meantMove(one, mineLast, draw(seed, 4 * i));
    let mine = played(meant, draw(seed, 4 * i + 1), eps);
    if (slips.includes(i)) mine = mine === "C" ? "D" : "C";
    const theirMeant = meantMove(other, theirsLast, draw(seed, 4 * i + 2));
    const theirs = played(theirMeant, draw(seed, 4 * i + 3), eps);
    out.push(roundOf(meant, mine, theirMeant, theirs, p));
  }
  return out;
}
