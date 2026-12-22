/**
 * When to take it, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/secretary.py` — what taking an
 * applicant is worth by its place so far, a rule's chance stage by stage, the
 * chance it waits for the last, the best rule by backward induction, the
 * limits for very many, a round shuffled by Mulberry32 and Fisher–Yates, the
 * places so far, the rule's play, many rounds and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader plays round after round, moves the sliders and runs a
 * thousand rounds at a press, and the queue, the chart and the tally follow at
 * once. Sums and a backward pass, no time loop; the generator's 32-bit integer
 * steps (`Math.imul`, `>>>`) give the same rounds as the engine, bit for bit.
 * Not ported: the exhibit's start (its applicants, rule, goal and seed), which
 * comes with the defaults. A change to the model is made in Python first.
 */

export const GOALS = ["best", "two"] as const;
export type Goal = (typeof GOALS)[number];
const PLACES: Record<Goal, number> = { best: 1, two: 2 };

export const MOST_APPLICANTS = 10_000;
export const ROUNDS_A_PRESS = 1_000;
export const MOST_ROUNDS = 10_000;
export const TIE = 1e-12;
export const BISECTIONS = 200;

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** The engine's `Rule`: the applicants, those only looked at, those before a second best counts. */
export interface Rule {
  applicants: number;
  look: number;
  look_two: number;
}

/** The engine's `SecretaryFigures`. */
export interface SecretaryFigures {
  applicants: number;
  look: number;
  looked_share: number;
  chance: number;
  chance_best: number;
  chance_two: number;
  reach_last: number;
  best_look: number;
  best_look_two: number;
  best_chance: number;
  limit: number;
}

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

function checkGoal(goal: Goal): void {
  if (!GOALS.includes(goal)) throw new Error(`a goal is one of ${GOALS.join(", ")}`);
}

/** The engine's `Rule.__post_init__`: the applicants, then the two thresholds within them. */
export function checkRule(rule: Rule): Rule {
  whole(rule.applicants, 1, MOST_APPLICANTS, "the applicants");
  whole(rule.look, 0, rule.applicants - 1, "those only looked at");
  whole(rule.look_two, rule.look, rule.applicants, "those before a second best counts");
  return rule;
}

/** How many places so far the rule takes at applicant `k` (from 1); every place at the last. */
export function accepted(rule: Rule, k: number): number {
  whole(k, 1, rule.applicants, "an applicant");
  if (k === rule.applicants) return k;
  if (k <= rule.look) return 0;
  return k <= rule.look_two ? 1 : Math.min(2, k);
}

/** `P(place among all ≤ g | place x among the first k)`: taking applicant `k`, `x`-th best so far. */
export function worth(n: number, k: number, x: number, goal: Goal): number {
  checkGoal(goal);
  whole(n, 1, MOST_APPLICANTS, "the applicants");
  whole(k, 1, n, "an applicant");
  whole(x, 1, k, "a place so far");
  if (x === 1) {
    const best = k / n;
    return goal === "best" || n === 1 ? best : best + (k * (n - k)) / (n * (n - 1));
  }
  if (x === 2 && goal === "two") return (k * (k - 1)) / (n * (n - 1));
  return 0;
}

function taken(n: number, k: number, places: number, goal: Goal): number {
  let total = 0;
  for (let x = 1; x <= Math.min(places, PLACES[goal]); x++) total += worth(n, k, x, goal);
  return total;
}

/** The rule's chance of the goal, summed stage by stage. */
export function chance(rule: Rule, goal: Goal): number {
  checkGoal(goal);
  checkRule(rule);
  const n = rule.applicants;
  let reach = 1;
  let total = 0;
  for (let k = 1; k <= n; k++) {
    const a = accepted(rule, k);
    if (a) {
      total += (reach * taken(n, k, a, goal)) / k;
      reach *= 1 - a / k;
    }
  }
  return total;
}

/** The chance the rule gets to the last applicant, who is then taken. */
export function reachLast(rule: Rule): number {
  checkRule(rule);
  let reach = 1;
  for (let k = 1; k < rule.applicants; k++) reach *= 1 - accepted(rule, k) / k;
  return reach;
}

/** The best rule for `n` applicants and its chance, by backward induction. */
export function bestRule(n: number, goal: Goal): [Rule, number] {
  checkGoal(goal);
  whole(n, 1, MOST_APPLICANTS, "the applicants");
  const places = PLACES[goal];
  const goingOn = new Array<number>(n + 1).fill(0);
  let mean = Math.min(places, n) / n;
  for (let k = n - 1; k >= 1; k--) {
    goingOn[k] = mean;
    const counted = Math.min(places, k);
    let total = 0;
    for (let x = 1; x <= counted; x++) total += Math.max(worth(n, k, x, goal), mean);
    mean = (total + (k - counted) * mean) / k;
  }
  let look = n - 1;
  let lookTwo = n;
  for (let k = n - 1; k >= 1; k--) {
    if (worth(n, k, 1, goal) >= goingOn[k] * (1 - TIE)) look = k - 1;
    if (k >= 2 && worth(n, k, 2, goal) >= goingOn[k] * (1 - TIE)) lookTwo = k - 1;
  }
  return [{ applicants: n, look, look_two: Math.max(look, lookTwo) }, mean];
}

/** Ferguson's exercise 3(d) with a = b = 1: y = 2/3 and the x with ln x = x − 1 + ln y. */
export function twoLimitShares(): [number, number] {
  const y = 2 / 3;
  let lo = 0;
  let hi = y;
  for (let i = 0; i < BISECTIONS; i++) {
    const mid = (lo + hi) / 2;
    if (mid > 0 && Math.log(mid) - mid + 1 - Math.log(y) < 0) lo = mid;
    else hi = mid;
  }
  return [(lo + hi) / 2, y];
}

/** The best chance for very many applicants: 1/e, or Ferguson's limit for one of the best two. */
export function limit(goal: Goal): number {
  checkGoal(goal);
  if (goal === "best") return Math.exp(-1);
  const [x, y] = twoLimitShares();
  return 2 * x * (Math.log(y / x) + 1 - y) - x * (y - x);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A round: each applicant's place among all (1 the best) in the order they come. */
export function order(n: number, seed: number): number[] {
  whole(n, 1, MOST_APPLICANTS, "the applicants");
  whole(seed, 0, MASK, "a seed");
  const places = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i >= 1; i--) {
    const j = Math.floor(draw(seed, n - 1 - i) * (i + 1));
    [places[i], places[j]] = [places[j], places[i]];
  }
  return places;
}

/** Each applicant's place among those come so far, itself included. */
export function placesSoFar(places: readonly number[]): number[] {
  const seen: number[] = [];
  return places.map((p) => {
    let lo = 0;
    let hi = seen.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (seen[mid] < p) lo = mid + 1;
      else hi = mid;
    }
    seen.splice(lo, 0, p);
    return lo + 1;
  });
}

/** Whether the rule takes applicant `k` (from 1), `x`-th best so far. */
export function takes(rule: Rule, k: number, x: number): boolean {
  whole(x, 1, k, "a place so far");
  return x <= accepted(rule, k);
}

/** The applicant (from 1) the rule takes in a round: the first it takes, the last if none before. */
export function play(rule: Rule, places: readonly number[]): number {
  if (places.length !== rule.applicants) throw new Error("a round has as many places as the rule has applicants");
  let best = rule.applicants + 1;
  let second = rule.applicants + 1;
  for (let k = 1; k <= places.length; k++) {
    const p = places[k - 1];
    const x = p < best ? 1 : p < second ? 2 : Math.min(3, k);
    if (takes(rule, k, x)) return k;
    if (p < best) [best, second] = [p, best];
    else second = Math.min(second, p);
  }
  throw new Error("the last applicant is always taken");
}

/** `count` rounds played by the rule, round `i` from the seed `seed + i`: who was taken, their place. */
export function rounds(rule: Rule, seed: number, count: number): [number, number][] {
  whole(seed, 0, MASK, "a seed");
  whole(count, 0, MOST_ROUNDS, "the rounds");
  checkRule(rule);
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const places = order(rule.applicants, (seed + i) >>> 0);
    const k = play(rule, places);
    out.push([k, places[k - 1]]);
  }
  return out;
}

/** The page's numbers for `rule` and `goal`. */
export function figures(rule: Rule, goal: Goal): SecretaryFigures {
  checkRule(rule);
  const [best, bestValue] = bestRule(rule.applicants, goal);
  return {
    applicants: rule.applicants,
    look: rule.look,
    looked_share: rule.look / rule.applicants,
    chance: chance(rule, goal),
    chance_best: chance(rule, "best"),
    chance_two: chance(rule, "two"),
    reach_last: reachLast(rule),
    best_look: best.look,
    best_look_two: best.look_two,
    best_chance: bestValue,
    limit: limit(goal),
  };
}
