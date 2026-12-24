/**
 * Three counts, three winners, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/voting_paradox.py` — the same ballots counted by most votes,
 * by a run-off and by points, the duels, the worth of a second place, and how often elections by lot
 * go round in a circle, exactly and drawn — held to it by `simulate.test.ts`.
 *
 * Why here: the counts follow the sliders at once. Whole numbers and one recurrence, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

import { draw } from "./dilemma";

/** The six orders three choices can stand in, 0, 1 and 2 for A, B and C. */
export const ORDERS: readonly (readonly number[])[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
/** Each choice's duel with the next one round. */
export const DUELS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 0],
];
export const MOST_BALLOTS = 40;
export const MOST_VOTERS = 101;
export const BATCH = 100;
export const MOST_ELECTIONS = 10_000;
export const SEED = 1785;
/** What the share of circles tends to for ever more voters by lot. */
export const LIMIT = (3 * Math.acos(1 / 3)) / (2 * Math.PI) - 1 / 2;

/** The engine's `Setup`. */
export interface Setup {
  votes: number[];
  voters: number;
}

/** The engine's `VoteFigures`. */
export interface VoteFigures {
  ballots: number;
  firsts: number[];
  seconds: number[];
  ahead: number[];
  points: number[];
  by_most: number | null;
  by_runoff: number | null;
  by_points: number | null;
  finalists: number[];
  champion: number | null;
  circle: number;
  turns_at: number | null;
}

const CHOICES = [0, 1, 2] as const;
const sum = (values: readonly number[]) => values.reduce((all, n) => all + n, 0);

function checkVoters(voters: number): void {
  if (!Number.isInteger(voters) || voters < 3 || voters > MOST_VOTERS || voters % 2 === 0) {
    throw new Error(`an odd number of voters from 3 to ${MOST_VOTERS}`);
  }
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ votes, voters }: Setup): void {
  if (votes.length !== ORDERS.length || votes.some((n) => !Number.isInteger(n) || n < 0 || n > MOST_BALLOTS)) {
    throw new Error(`there are six orders of 0 to ${MOST_BALLOTS} ballots each`);
  }
  if (sum(votes) < 1) throw new Error("there is at least one ballot");
  checkVoters(voters);
}

/** Who has the highest score, if only one has it. */
function alone(scores: readonly number[]): number | null {
  const best = Math.max(...scores);
  return scores.filter((s) => s === best).length === 1 ? scores.indexOf(best) : null;
}

/** Ballots that have `one` above `other`. */
function above(votes: readonly number[], one: number, other: number): number {
  return sum(votes.filter((_, k) => ORDERS[k].indexOf(one) < ORDERS[k].indexOf(other)));
}

/** The two that meet, and who wins. */
function runoff(votes: readonly number[], firsts: readonly number[]): [number[], number | null] {
  const leader = alone(firsts);
  if (leader !== null && 2 * firsts[leader] > sum(votes)) return [[], leader];
  const out = alone(firsts.map((n) => -n));
  if (out === null) return [[], null];
  const [one, other] = CHOICES.filter((k) => k !== out);
  const lead = 2 * above(votes, one, other) - sum(votes);
  return [[one, other], lead === 0 ? null : lead > 0 ? one : other];
}

function turnsAt(firsts: readonly number[], seconds: readonly number[]): number | null {
  const leader = alone(firsts);
  if (leader === null) return null;
  const level = CHOICES.filter((k) => {
    const behind = firsts[leader] - firsts[k];
    return behind > 0 && seconds[k] - seconds[leader] >= behind;
  }).map((k) => (firsts[leader] - firsts[k]) / (seconds[k] - seconds[leader]));
  return level.length > 0 ? Math.min(...level) : null;
}

export function figures(setup: Setup): VoteFigures {
  checkSetup(setup);
  const { votes } = setup;
  const [firsts, seconds] = [0, 1].map((place) =>
    CHOICES.map((k) => sum(votes.filter((_, order) => ORDERS[order][place] === k))),
  );
  const ballots = sum(votes);
  const ahead = DUELS.map(([one, other]) => above(votes, one, other));
  const leads = ahead.map((n) => 2 * n - ballots);
  const points = CHOICES.map((k) => 2 * firsts[k] + seconds[k]);
  const [finalists, byRunoff] = runoff(votes, firsts);
  return {
    ballots,
    firsts,
    seconds,
    ahead,
    points,
    by_most: alone(firsts),
    by_runoff: byRunoff,
    by_points: alone(points),
    finalists,
    champion: CHOICES.find((k) => leads[k] > 0 && leads[(k + 2) % 3] < 0) ?? null,
    circle: Math.min(...leads) > 0 ? 1 : Math.max(...leads) < 0 ? -1 : 0,
    turns_at: turnsAt(firsts, seconds),
  };
}

/** What A, B and C score at one point for a first place and `g` for a second: rows of `g` and the scores. */
export function weighted(setup: Setup): number[][] {
  const f = figures(setup);
  return Array.from({ length: 21 }, (_, g) => [g / 20, ...f.firsts.map((a, k) => a + (g / 20) * f.seconds[k])]);
}

/** The share of elections that go round in a circle when each voter draws one of the six orders. */
export function cycleShare(voters: number): number {
  checkVoters(voters);
  // ahead[i][j]: the chance that i of the voters so far have A above B, and j have B above C.
  let ahead = [[1]];
  for (let n = 1; n <= voters; n++) {
    const before = ahead;
    ahead = Array.from({ length: n + 1 }, (_, i) =>
      Array.from(
        { length: n + 1 },
        (_, j) =>
          (i < n && j < n ? before[i][j] : 0) / 6 +
          (i > 0 && j < n ? before[i - 1][j] : 0) / 3 +
          (i < n && j > 0 ? before[i][j - 1] : 0) / 3 +
          (i > 0 && j > 0 ? before[i - 1][j - 1] : 0) / 6,
      ),
    );
  }
  const more = Math.floor(voters / 2) + 1;
  return 3 * sum(ahead.slice(more).flatMap((row) => row.slice(more))) - 1 / 2;
}

/** How many of the `BATCH` elections number `batch` (from 0) go round in a circle, their voters drawn by lot. */
export function cyclesDrawn(voters: number, batch: number): number {
  checkVoters(voters);
  if (!Number.isInteger(batch) || batch < 0 || batch >= MOST_ELECTIONS / BATCH) {
    throw new Error(`at most ${MOST_ELECTIONS} elections are drawn`);
  }
  let circles = 0;
  for (let election = batch * BATCH; election < (batch + 1) * BATCH; election++) {
    const votes = ORDERS.map(() => 0);
    for (let voter = 0; voter < voters; voter++) {
      votes[Math.floor(draw(SEED, election * voters + voter) * ORDERS.length)] += 1;
    }
    const ahead = DUELS.map(([one, other]) => 2 * above(votes, one, other) > voters);
    if (ahead.every(Boolean) || !ahead.some(Boolean)) circles += 1;
  }
  return circles;
}
