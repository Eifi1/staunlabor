/**
 * Two losing games that win, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/parrondo.py` — the three coins, a
 * round on the chances of the capital's three remainders, the course from a
 * capital of naught, the cycle's matrix and its stationary remainders, the
 * long-run gain per round, the share of B's bad tosses, the ε at which a
 * pattern stops winning, how fast the start is forgotten, the page's figures,
 * and the crowd of seeded players round by round — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves ε and the pattern and the chart and the figures
 * follow at once, and the crowd plays round by round as the clock runs, a
 * frame at a time. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export const MODULUS = 3;
export const COIN_A = 0.5;
export const COIN_BAD = 0.1;
export const COIN_GOOD = 0.75;
export const CYCLES = {
  A: "A",
  B: "B",
  AB: "AB",
  AABB: "AABB",
  AAABB: "AAABB",
  ABB: "ABB",
  ABABB: "ABABB",
  random: "R",
} as const;
export const MIX = 0.5;
export const MOST_EPSILON = 0.1;
export const MOST_ROUNDS = 1000;
export const MOST_PLAYERS = 10_000;
export const HALVINGS = 60;
export const NONE_GAINED = 1e-12;
export const FORGOTTEN = 0.01;

const MASK = 0xffffffff;
/** Mulberry32's step, added to the state for every draw. */
const STEP = 0x6d2b79f5;

export type Pattern = keyof typeof CYCLES;
export const PATTERNS = Object.keys(CYCLES) as Pattern[];
export type Shares = [number, number, number];

/** The engine's `Games`: what each coin is made worse by, and the pattern of games. */
export interface Games {
  epsilon: number;
  pattern: Pattern;
}

/** The engine's `Course`: the expected capital and the remainders' chances after naught, one, … rounds. */
export interface Course {
  means: number[];
  shares: Shares[];
}

/** The engine's `ParrondoFigures`. */
export interface ParrondoFigures {
  coin_a: number;
  coin_bad: number;
  coin_good: number;
  share_a: number;
  rate: number;
  rate_a: number;
  rate_b: number;
  mean: number;
  stationary: Shares;
  bad_share: number | null;
  break_even: number;
  critical: number | null;
  critical_rounds: number | null;
  forgetting: number;
  forgotten_rounds: number;
}

/** The crowd between rounds: each player's Mulberry32 state and capital, and the rounds played. */
export interface CrowdState {
  round: number;
  states: number[];
  capitals: number[];
}

/** The engine's `Games.__post_init__`: the same bounds, the same refusals. */
export function checkGames(g: Games): void {
  if (!(Number.isFinite(g.epsilon) && g.epsilon >= 0 && g.epsilon <= MOST_EPSILON)) {
    throw new Error(`ε is naught to ${MOST_EPSILON}`);
  }
  if (!Object.hasOwn(CYCLES, g.pattern)) {
    throw new Error(`the games are played as one of ${PATTERNS.join(", ")}`);
  }
}

function roundsOk(rounds: number): void {
  if (!Number.isInteger(rounds) || rounds < 0 || rounds > MOST_ROUNDS) {
    throw new Error(`the games are played naught to ${MOST_ROUNDS} whole rounds`);
  }
}

/** The three coins' chances to win: A's ½ − ε, B's bad 1/10 − ε and good 3/4 − ε. */
export function coins(epsilon: number): Shares {
  return [COIN_A - epsilon, COIN_BAD - epsilon, COIN_GOOD - epsilon];
}

/** The chance to win a round of `game` ("A", "B", or "R" for a fair coin choosing) at `remainder`. */
export function chance(game: string, remainder: number, epsilon: number): number {
  const [a, bad, good] = coins(epsilon);
  const b = remainder === 0 ? bad : good;
  if (game === "A") return a;
  if (game === "B") return b;
  if (game === "R") return MIX * a + (1 - MIX) * b;
  throw new Error("a round is game A, game B, or a coin choosing");
}

/** One round on the remainders' chances: where they are after it, and the round's expected gain. */
function step(shares: Shares, game: string, epsilon: number): [Shares, number] {
  const after: Shares = [0, 0, 0];
  let gain = 0;
  for (let r = 0; r < MODULUS; r++) {
    const p = chance(game, r, epsilon);
    after[(r + 1) % MODULUS] += shares[r] * p;
    after[(r + MODULUS - 1) % MODULUS] += shares[r] * (1 - p);
    gain += shares[r] * (2 * p - 1);
  }
  return [after, gain];
}

/** s_{n+1} = P_g·s_n from the capital naught, `rounds` rounds, the expected gains added up. */
export function course(g: Games, rounds: number): Course {
  checkGames(g);
  roundsOk(rounds);
  const cycle = CYCLES[g.pattern];
  let shares: Shares = [1, 0, 0];
  let mean = 0;
  const means = [mean];
  const all = [shares];
  for (let n = 0; n < rounds; n++) {
    const [next, gain] = step(shares, cycle[n % cycle.length], g.epsilon);
    shares = next;
    mean += gain;
    means.push(mean);
    all.push(shares);
  }
  return { means, shares: all };
}

/** The expected capital after `rounds` rounds from naught, as `course` adds it up. */
function meanAfter(g: Games, rounds: number): number {
  roundsOk(rounds);
  const cycle = CYCLES[g.pattern];
  let shares: Shares = [1, 0, 0];
  let mean = 0;
  for (let n = 0; n < rounds; n++) {
    const [next, gain] = step(shares, cycle[n % cycle.length], g.epsilon);
    shares = next;
    mean += gain;
  }
  return mean;
}

/** T = P_{g_L}···P_{g_1}: column r the remainders' chances one cycle after starting at r. */
export function cycleMatrix(g: Games): [Shares, Shares, Shares] {
  checkGames(g);
  const cycle = CYCLES[g.pattern];
  const columns: Shares[] = [];
  for (let r = 0; r < MODULUS; r++) {
    let shares: Shares = [r === 0 ? 1 : 0, r === 1 ? 1 : 0, r === 2 ? 1 : 0];
    for (const game of cycle) shares = step(shares, game, g.epsilon)[0];
    columns.push(shares);
  }
  return [
    [columns[0][0], columns[1][0], columns[2][0]],
    [columns[0][1], columns[1][1], columns[2][1]],
    [columns[0][2], columns[1][2], columns[2][2]],
  ];
}

/** π = T·π: each remainder's chance at a cycle's start in the long run, from the principal minors of I − T. */
export function stationary(g: Games): Shares {
  const t = cycleMatrix(g);
  const a = t.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - v));
  const minors: Shares = [
    a[1][1] * a[2][2] - a[1][2] * a[2][1],
    a[0][0] * a[2][2] - a[0][2] * a[2][0],
    a[0][0] * a[1][1] - a[0][1] * a[1][0],
  ];
  const total = minors[0] + minors[1] + minors[2];
  return [minors[0] / total, minors[1] / total, minors[2] / total];
}

/** The long-run gain per round: the gains of one cycle from `stationary`, over its length. */
export function rate(g: Games): number {
  const cycle = CYCLES[g.pattern];
  let shares = stationary(g);
  let total = 0;
  for (const game of cycle) {
    const [next, gain] = step(shares, game, g.epsilon);
    shares = next;
    total += gain;
  }
  return total / cycle.length;
}

/** The share of game B's tosses made with the bad coin in the long run; null where B is never played. */
export function badShare(g: Games): number | null {
  const cycle = CYCLES[g.pattern];
  let shares = stationary(g);
  let bad = 0;
  let tosses = 0;
  for (const game of cycle) {
    if (game !== "A") {
      bad += shares[0];
      tosses += 1;
    }
    shares = step(shares, game, g.epsilon)[0];
  }
  return tosses ? bad / tosses : null;
}

/** (p₂ − ½)/(p₂ − p₁): the share of bad tosses at which B's tosses neither win nor lose. */
export function breakEven(epsilon: number): number {
  const [, bad, good] = coins(epsilon);
  return (good - 0.5) / (good - bad);
}

/** How many of the rounds are game A's. */
export function shareA(pattern: Pattern): number {
  const cycle: string = CYCLES[pattern];
  return cycle === "R" ? MIX : [...cycle].filter((game) => game === "A").length / cycle.length;
}

/** The ε at which `pattern` stops winning, in the long run or after `rounds` rounds from naught, by halving. */
export function criticalEpsilon(pattern: Pattern, rounds: number | null = null): number | null {
  if (rounds !== null) roundsOk(rounds);
  const gain = (epsilon: number) => {
    const g: Games = { epsilon, pattern };
    checkGames(g);
    return rounds === null ? rate(g) : meanAfter(g, rounds);
  };
  if (gain(0) <= NONE_GAINED || gain(MOST_EPSILON) > 0) return null;
  let low = 0;
  let high = MOST_EPSILON;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (gain(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** By what a round shrinks what is left of the start: |λ₂|^(1/L). */
function forgetting(g: Games): number {
  const t = cycleMatrix(g);
  const trace = t[0][0] + t[1][1] + t[2][2];
  const det =
    t[0][0] * (t[1][1] * t[2][2] - t[1][2] * t[2][1]) -
    t[0][1] * (t[1][0] * t[2][2] - t[1][2] * t[2][0]) +
    t[0][2] * (t[1][0] * t[2][1] - t[1][1] * t[2][0]);
  const s = trace - 1;
  const disc = s * s - 4 * det;
  let modulus: number;
  if (disc < 0) {
    modulus = Math.sqrt(det);
  } else {
    const root = Math.sqrt(disc);
    modulus = Math.max(Math.abs(s + root), Math.abs(s - root)) / 2;
  }
  return modulus ** (1 / CYCLES[g.pattern].length);
}

/** The page's numbers for `g` played `rounds` rounds. */
export function figures(g: Games, rounds: number): ParrondoFigures {
  checkGames(g);
  const [a, bad, good] = coins(g.epsilon);
  const fade = forgetting(g);
  return {
    coin_a: a,
    coin_bad: bad,
    coin_good: good,
    share_a: shareA(g.pattern),
    rate: rate(g),
    rate_a: rate({ epsilon: g.epsilon, pattern: "A" }),
    rate_b: rate({ epsilon: g.epsilon, pattern: "B" }),
    mean: meanAfter(g, rounds),
    stationary: stationary(g),
    bad_share: badShare(g),
    break_even: breakEven(g.epsilon),
    critical: criticalEpsilon(g.pattern),
    critical_rounds: rounds > 0 ? criticalEpsilon(g.pattern, rounds) : null,
    forgetting: fade,
    forgotten_rounds: Math.log(FORGOTTEN) / Math.log(fade),
  };
}

// ── the crowd ────────────────────────────────────────────────────────────────

/** Mulberry32's next state and its draw in [0, 1). */
function draw(state: number): [number, number] {
  const next = (state + STEP) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return [next, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** `players` players at a capital of naught, player j drawing from `seed + j`. */
export function crowdStart(players: number, seed: number): CrowdState {
  if (!Number.isInteger(players) || players < 1 || players > MOST_PLAYERS) {
    throw new Error(`a crowd is 1 to ${MOST_PLAYERS} whole players`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  return {
    round: 0,
    states: Array.from({ length: players }, (_, j) => (seed + j) % 4294967296),
    capitals: new Array<number>(players).fill(0),
  };
}

/** One more round for every player: a draw that chooses the game where the pattern is random, a draw that tosses. */
export function crowdRound(crowd: CrowdState, g: Games): CrowdState {
  checkGames(g);
  if (crowd.round >= MOST_ROUNDS) throw new Error(`the games are played naught to ${MOST_ROUNDS} whole rounds`);
  const cycle = CYCLES[g.pattern];
  const game = cycle[crowd.round % cycle.length];
  const states = crowd.states.slice();
  const capitals = crowd.capitals.slice();
  for (let j = 0; j < states.length; j++) {
    const [first, choose] = draw(states[j]);
    const [second, toss] = draw(first);
    states[j] = second;
    const played = game !== "R" ? game : choose < MIX ? "A" : "B";
    const p = chance(played, ((capitals[j] % MODULUS) + MODULUS) % MODULUS, g.epsilon);
    capitals[j] += toss < p ? 1 : -1;
  }
  return { round: crowd.round + 1, states, capitals };
}

/** The crowd's mean capital, the share above its start, and the shares at the remainders 0, 1, 2. */
export function crowdStats(crowd: CrowdState): { mean: number; ahead: number; remainders: Shares } {
  const players = crowd.capitals.length;
  const counts: Shares = [0, 0, 0];
  let sum = 0;
  let ahead = 0;
  for (const c of crowd.capitals) {
    sum += c;
    if (c > 0) ahead += 1;
    counts[((c % MODULUS) + MODULUS) % MODULUS] += 1;
  }
  return {
    mean: sum / players,
    ahead: ahead / players,
    remainders: [counts[0] / players, counts[1] / players, counts[2] / players],
  };
}
