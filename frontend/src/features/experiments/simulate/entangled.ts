/**
 * Two coins that made no agreement, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bell_inequality.py` — the sixteen pairs of plans,
 * the entangled pair behind four filters (the outcomes worked out from its state, mixed
 * with noise), the straight line two notes would give, the laboratories' shares, the rounds
 * drawn from a seed (Mulberry32), the best plan's luck and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every turn of a filter and every round shows at once. Not ported: Delft's counts,
 * which only the check compares, and the page's start, which comes with the defaults. A change
 * to the model is made in Python first.
 */

export const HEADS = "H";
export const TAILS = "T";
/** Every pair of plans: the left partner's coin at the circle and at the star, then the right one's. */
export const PLANS: readonly string[] = Array.from({ length: 16 }, (_, i) =>
  [8, 4, 2, 1].map((bit) => (i & bit ? TAILS : HEADS)).join(""),
);
/** The four pairs of cards, left then right: 0 the circle, 1 the star. */
export const CARDS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
export const PLAN_WIN = 0.75;
export const MOST_DEG = 90.0;
export const MOST_ROUNDS = 10_000;
const TELL_ERRORS = 3;
const ROUNDING = 1e-12;

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;
const DRAWS = 3;

/** The engine's `Game`. */
export interface Game {
  partners: "plan" | "pair";
  plan: string;
  left_circle_deg: number;
  left_star_deg: number;
  right_circle_deg: number;
  right_star_deg: number;
  purity: number;
}

/** The engine's `LABS`. */
export const LABS = {
  delft: { s: 2.42, error: 0.2, metres: 1280.0 },
  zurich: { s: 2.0747, error: 0.0033, metres: 30.0 },
} as const;
export type Lab = keyof typeof LABS;

type Four = [number, number, number, number];

/** The engine's `EntangledFigures`. */
export interface EntangledFigures {
  wins: Four;
  win: number;
  s: number;
  left_heads: number;
  right_heads: number;
  signal: number;
  tell: number | null;
}

/** The engine's `Round`. */
export interface Round {
  left_card: number;
  right_card: number;
  left_coin: string;
  right_coin: string;
  won: boolean;
}

/** The engine's `Tally`. */
export interface Tally {
  played: Four;
  won: Four;
  left_heads: number;
  right_heads: number;
  running: number[];
}

function checked(game: Game): void {
  if (game.partners !== "plan" && game.partners !== "pair") throw new Error("the partners have a plan or a pair");
  if (!PLANS.includes(game.plan)) throw new Error(`a plan is four coins, each ${HEADS} or ${TAILS}`);
  const angles = [game.left_circle_deg, game.left_star_deg, game.right_circle_deg, game.right_star_deg];
  if (!angles.every((angle) => -MOST_DEG <= angle && angle <= MOST_DEG))
    throw new Error(`a filter stands between -${MOST_DEG} and ${MOST_DEG} degrees`);
  if (!(game.purity >= 0 && game.purity <= 1)) throw new Error("a pair's purity is a share, 0 to 1");
}

function whole(value: number, low: number, high: number, what: string): void {
  if (!Number.isInteger(value) || value < low || value > high)
    throw new Error(`${what} is a whole number from ${low} to ${high}`);
}

/** The rule: the same coins, except where both cards are stars. */
const wins = (left: string, right: string, x: number, y: number) => (left === right) !== (x === 1 && y === 1);

/** How many of the four pairs of cards a plan wins: three or one. */
export function planWins(plan: string): number {
  if (!PLANS.includes(plan)) throw new Error(`a plan is four coins, each ${HEADS} or ${TAILS}`);
  return CARDS.filter(([x, y]) => wins(plan[x], plan[2 + y], x, y)).length;
}

/** The chances of heads-heads, heads-tails, tails-heads and tails-tails at the cards `x`, `y`. */
function outcomes(game: Game, x: number, y: number): Four {
  if (game.partners === "plan") {
    const laid = game.plan[x] + game.plan[2 + y];
    return ["HH", "HT", "TH", "TT"].map((both) => (laid === both ? 1 : 0)) as Four;
  }
  const alpha = ((x ? game.left_star_deg : game.left_circle_deg) * Math.PI) / 180;
  const beta = ((y ? game.right_star_deg : game.right_circle_deg) * Math.PI) / 180;
  const left = [
    [Math.cos(alpha), Math.sin(alpha)],
    [-Math.sin(alpha), Math.cos(alpha)],
  ];
  const right = [
    [Math.cos(beta), Math.sin(beta)],
    [-Math.sin(beta), Math.cos(beta)],
  ];
  return left.flatMap((u) =>
    right.map((v) => {
      // The state (|00> + |11>)/sqrt 2 seen along u on the left and v on the right.
      const amplitude = (u[0] * v[0] + u[1] * v[1]) / Math.sqrt(2);
      return game.purity * amplitude * amplitude + (1 - game.purity) / 4;
    }),
  ) as Four;
}

/** How often a pair's two coins are the same with `deg` degrees between the filters. */
export function sameChance(deg: number, purity = 1): number {
  return (1 + purity * Math.cos((2 * deg * Math.PI) / 180)) / 2;
}

/** The same for two notes with one direction drawn by chance: a straight line, 1 at 0° to 0 at 90°. */
export function noteSame(deg: number): number {
  if (!(deg >= 0 && deg <= MOST_DEG)) throw new Error(`the filters stand 0 to ${MOST_DEG} degrees apart`);
  return 1 - deg / MOST_DEG;
}

/** A laboratory's share of rounds won and its standard error, from its `S`. */
export function labWin(lab: Lab): [number, number] {
  return [0.5 + LABS[lab].s / 8, LABS[lab].error / 8];
}

function tell(win: number): number | null {
  const lead = win - PLAN_WIN;
  if (lead <= ROUNDING) return null;
  return Math.ceil((TELL_ERRORS * TELL_ERRORS * PLAN_WIN * (1 - PLAN_WIN)) / (lead * lead));
}

/** The page's figures for a game. */
export function figures(game: Game): EntangledFigures {
  checked(game);
  const all = CARDS.map(([x, y]) => outcomes(game, x, y));
  const same = all.map(([hh, , , tt]) => hh + tt);
  const four: Four = [same[0], same[1], same[2], 1 - same[3]];
  const win = (four[0] + four[1] + four[2] + four[3]) / 4;
  const left = all.map(([hh, ht]) => hh + ht);
  const right = all.map(([hh, , th]) => hh + th);
  const changes = [left[0] - left[1], left[2] - left[3], right[0] - right[2], right[1] - right[3]];
  return {
    wins: four,
    win,
    s: 8 * win - 4,
    left_heads: (left[0] + left[1] + left[2] + left[3]) / 4,
    right_heads: (right[0] + right[1] + right[2] + right[3]) / 4,
    signal: Math.max(...changes.map(Math.abs)),
    tell: tell(win),
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function playedRound(chances: readonly Four[], seed: number, index: number): Round {
  const x = draw(seed, DRAWS * index) < 0.5 ? 0 : 1;
  const y = draw(seed, DRAWS * index + 1) < 0.5 ? 0 : 1;
  const [hh, ht, th] = chances[2 * x + y];
  const u = draw(seed, DRAWS * index + 2);
  const left = u < hh + ht ? HEADS : TAILS;
  const right = u < hh || (hh + ht <= u && u < hh + ht + th) ? HEADS : TAILS;
  return { left_card: x, right_card: y, left_coin: left, right_coin: right, won: wins(left, right, x, y) };
}

const chancesOf = (game: Game) => CARDS.map(([x, y]) => outcomes(game, x, y));

/** Round `index` (from 0) of the game drawn from `seed`. */
export function roundAt(game: Game, seed: number, index: number): Round {
  checked(game);
  whole(seed, 0, MASK, "a seed");
  whole(index, 0, MOST_ROUNDS - 1, "a round");
  return playedRound(chancesOf(game), seed, index);
}

/** The first `rounds` rounds of the game drawn from `seed`, counted. */
export function tally(game: Game, seed: number, rounds: number): Tally {
  checked(game);
  whole(seed, 0, MASK, "a seed");
  whole(rounds, 0, MOST_ROUNDS, "the rounds");
  const chances = chancesOf(game);
  const out: Tally = { played: [0, 0, 0, 0], won: [0, 0, 0, 0], left_heads: 0, right_heads: 0, running: [] };
  let won = 0;
  for (let index = 0; index < rounds; index++) {
    const r = playedRound(chances, seed, index);
    const at = 2 * r.left_card + r.right_card;
    out.played[at] += 1;
    if (r.won) {
      out.won[at] += 1;
      won += 1;
    }
    if (r.left_coin === HEADS) out.left_heads += 1;
    if (r.right_coin === HEADS) out.right_heads += 1;
    out.running.push(won);
  }
  return out;
}

/** The chance that the best plan wins `won` of `rounds` rounds or more. */
export function luck(won: number, rounds: number): number {
  whole(rounds, 0, MOST_ROUNDS, "the rounds");
  whole(won, 0, rounds, "the rounds won");
  const mode = Math.min(rounds, Math.floor((rounds + 1) * PLAN_WIN));
  const odds = PLAN_WIN / (1 - PLAN_WIN);
  const weights = new Array<number>(rounds + 1).fill(0);
  weights[mode] = 1;
  for (let k = mode; k < rounds; k++) weights[k + 1] = ((weights[k] * (rounds - k)) / (k + 1)) * odds;
  for (let k = mode; k > 0; k--) weights[k - 1] = (weights[k] * k) / (rounds - k + 1) / odds;
  let total = 0;
  let above = 0;
  for (let k = rounds; k >= 0; k--) {
    total += weights[k];
    if (k >= won) above += weights[k];
  }
  return above / total;
}
