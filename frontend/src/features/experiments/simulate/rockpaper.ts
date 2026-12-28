/**
 * Rock, paper, scissors against a reader of habits, in the browser: a port of
 * `backend/staunlabor/domain/experiments/rock_paper_scissors.py`, held to it by `simulate.test.ts`: the notebook of what the reader
 * throws after a draw, a win and a loss, the computer's best reply to it, the stand-in, and many games of the two.
 *
 * Why here: a throw is answered at once, and nothing of it leaves the browser. A change to the model is made in Python first.
 */

/** The three throws, each beating the one before it, the first the last. */
export const ITEMS = ["rock", "paper", "scissors"] as const;
/** How a round ends for the reader, by (reader's throw - computer's) modulo 3. */
export const RESULTS = ["draw", "win", "loss"] as const;
/** A throw after another, by their difference modulo 3. */
export const STEPS = ["same", "up", "down"] as const;
/** The stand-in's habitual step after a draw, a win and a loss. */
const HABIT = [1, 0, 2] as const;
export const HABIT_PCT: readonly [number, number] = [0, 100];
export const ROUNDS = 30;
const GAMES = 2000;

/** The engine's `Setup`: the stand-in's habit, %, and the seed of all lots. */
export interface Setup {
  habit_pct: number;
  seed: number;
}

/** The engine's `GameFigures`. */
export interface GameFigures {
  lead: number;
  computer_ahead: number;
  you_ahead: number;
}

type Throws = readonly number[];
/** The counts, or the points, of the three steps. */
type Row = readonly number[];

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ habit_pct, seed }: Setup): void {
  if (!Number.isInteger(habit_pct) || habit_pct < HABIT_PCT[0] || habit_pct > HABIT_PCT[1]) {
    throw new Error("the habit is a whole number from 0 to 100 %");
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error("a seed is a whole number from 0 to 2^32 - 1");
  }
}

/** The lot with this number, from 0 to under 1: mulberry32, jumped to its place. */
function lotOf(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The difference of two throws, 0 to 2. */
const apart = (a: number, b: number) => (a - b + 3) % 3;

/** How a round ends for the reader, a place in `RESULTS`. */
export const result = apart;

/** How often each step came after a draw, a win and a loss. */
export function notebook(you: Throws, computer: Throws): Row[] {
  const book = RESULTS.map(() => [0, 0, 0]);
  for (let n = 1; n < you.length; n += 1) {
    book[result(you[n - 1], computer[n - 1])][apart(you[n], you[n - 1])] += 1;
  }
  return book;
}

/** What the computer would have won against the steps in `row` with the reader's last throw, the one up from it, and the one down. */
const points = ([same, up, down]: Row): Row => [down - up, same - down, up - same];

function choose(row: Row, last: number, lot: number): number {
  const won = points(row);
  const most = Math.max(...won);
  const best = [0, 1, 2].filter((step) => won[step] === most);
  return (last + best[Math.floor(lot * best.length)]) % 3;
}

/** The computer's next throw, chosen from the rounds so far alone. `book` is their notebook, where it is at hand. */
export function reply(you: Throws, computer: Throws, seed: number, book = notebook(you, computer)): number {
  const lot = lotOf(seed, 2 * you.length);
  const last = you.length - 1;
  return last < 0 ? Math.floor(3 * lot) : choose(book[result(you[last], computer[last])], you[last], lot);
}

/** The stand-in's next throw. */
function standIn(you: Throws, computer: Throws, { habit_pct, seed }: Setup): number {
  const lot = lotOf(seed, 2 * you.length + 1);
  const habit = habit_pct / 100;
  const last = you.length - 1;
  if (last < 0) return Math.floor(3 * lot);
  if (lot < habit) return (you[last] + HABIT[result(you[last], computer[last])]) % 3;
  return Math.min(2, Math.floor((3 * (lot - habit)) / (1 - habit)));
}

/** A game as the page keeps it: the reader's throws and the computer's. */
export interface Game {
  you: Throws;
  computer: Throws;
}

/** `rounds` rounds more of the stand-in against the computer, both choosing before either sees the other's throw. */
export function playOn(game: Game, setup: Setup, rounds: number): Game {
  checkSetup(setup);
  const you = [...game.you];
  const computer = [...game.computer];
  // Kept up round by round instead of counted anew: the same counts.
  const book = notebook(you, computer).map((row) => [...row]);
  for (let i = 0; i < rounds; i += 1) {
    const yours = standIn(you, computer, setup);
    const its = reply(you, computer, setup.seed, book);
    const last = you.length - 1;
    if (last >= 0) book[result(you[last], computer[last])][apart(yours, you[last])] += 1;
    you.push(yours);
    computer.push(its);
  }
  return { you, computer };
}

/** The computer's lead after every round, from naught before the first: its rounds won, less the reader's. */
export function leads({ you, computer }: Game): number[] {
  const course = [0];
  you.forEach((yours, n) => {
    const end = result(yours, computer[n]);
    course.push(course[n] + (end === 2 ? 1 : 0) - (end === 1 ? 1 : 0));
  });
  return course;
}

/** Two standard deviations of the lead after so many rounds of pure chance. */
export const luck = (rounds: number) => 2 * Math.sqrt((2 * rounds) / 3);

/** The stand-in against the computer, many games, each on the lots of a seed of its own. */
export function figures(setup: Setup): GameFigures {
  checkSetup(setup);
  let sum = 0;
  let computer_ahead = 0;
  let you_ahead = 0;
  for (let game = 0; game < GAMES; game += 1) {
    const seed = (setup.seed + game) >>> 0;
    const end = leads(playOn({ you: [], computer: [] }, { ...setup, seed }, ROUNDS))[ROUNDS];
    sum += end;
    if (end > 0) computer_ahead += 1;
    if (end < 0) you_ahead += 1;
  }
  return { lead: sum / GAMES, computer_ahead: computer_ahead / GAMES, you_ahead: you_ahead / GAMES };
}
