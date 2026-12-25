/**
 * A hundred drawers, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hundred_drawers.py`:
 * the slips in the drawers and the loops they lie in, what each player opens with either plan, how many find their number
 * over all orders, and rounds in a row. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the page draws new orders at a press and a hundred rounds at once. The generator (Mulberry32) works on 32-bit
 * numbers, so a seed gives the same slips as in the engine. A change to the model is made in Python first.
 */

export const PEOPLE: readonly [number, number] = [10, 100];
export type Plan = "numbers" | "blind";
export const PLANS: readonly Plan[] = ["numbers", "blind"];
const SEEDS = 2 ** 32;

/** The engine's `Setup`. */
export interface Setup {
  people: number;
  tries: number;
  plan: Plan;
  seed: number;
  swap: boolean;
}

/** The engine's `DrawerFigures`. */
export interface DrawerFigures {
  found: number;
  longest: number;
  loops: number;
  swapped: number[];
  numbers_percent: number;
  blind_percent: number;
  average: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ people, tries, plan, seed }: Setup): void {
  if (![people, tries, seed].every(Number.isInteger)) {
    throw new Error("players, drawers and the seed are whole numbers");
  }
  if (!(PEOPLE[0] <= people && people <= PEOPLE[1])) throw new Error(`${PEOPLE[0]} to ${PEOPLE[1]} people play`);
  if (!(1 <= tries && tries <= people)) throw new Error("each opens at least one drawer and at most all of them");
  if (!PLANS.includes(plan)) throw new Error(`the plan is one of ${PLANS.join(", ")}`);
  if (!(0 <= seed && seed < SEEDS)) throw new Error("the seed is a whole number from 0 to 2³² − 1");
}

/** Mulberry32, draws in [0, 1): a stream of its own for the slips (`who` naught) and for every player. */
function uniforms({ seed }: Setup, who: number): () => number {
  let state = (Math.imul(seed, 101) + who) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / SEEDS;
  };
}

/** The numbers from 1 on in a random order, one at each call (Fisher and Yates). */
function shuffled(setup: Setup, who: number): () => number {
  const numbers = Array.from({ length: setup.people }, (_, i) => i + 1);
  const draw = uniforms(setup, who);
  return () => {
    const at = Math.floor(draw() * numbers.length);
    const last = numbers.length - 1;
    [numbers[at], numbers[last]] = [numbers[last], numbers[at]];
    return numbers.pop()!;
  };
}

/** The closed loops of the slips, the longest first; each from its lowest drawer on, in the order they are opened. */
function loopsOf(order: number[]): number[][] {
  const seen = new Set<number>();
  const found: number[][] = [];
  for (let start = 1; start <= order.length; start += 1) {
    const loop: number[] = [];
    let drawer = start;
    while (!seen.has(drawer)) {
      seen.add(drawer);
      loop.push(drawer);
      drawer = order[drawer - 1];
    }
    if (loop.length > 0) found.push(loop);
  }
  return found.sort((a, b) => b.length - a.length);
}

/** The slips as they were laid. */
function laid(setup: Setup): number[] {
  const next = shuffled(setup, 0);
  return Array.from({ length: setup.people }, () => next());
}

/** The two drawers whose slips change places: half the longest loop apart. */
function swappedOf(setup: Setup, order: number[]): number[] {
  if (!setup.swap) return [];
  const longest = loopsOf(order)[0];
  return longest.length > 1 ? [longest[Math.floor(longest.length / 2) - 1], longest[longest.length - 1]] : [];
}

/** The number in each drawer, the first drawer's first. */
export function slips(setup: Setup): number[] {
  checkSetup(setup);
  const order = laid(setup);
  const [a, b] = swappedOf(setup, order);
  if (a !== undefined) [order[a - 1], order[b - 1]] = [order[b - 1], order[a - 1]];
  return order;
}

/** The loops the slips lie in, the longest first. */
export const loops = (setup: Setup): number[][] => loopsOf(slips(setup));

function opened(setup: Setup, order: number[], person: number): number[] {
  const path: number[] = [];
  const next = setup.plan === "blind" ? shuffled(setup, person) : undefined;
  let drawer = next ? next() : person;
  while (path.length < setup.tries) {
    path.push(drawer);
    if (order[drawer - 1] === person || path.length === setup.tries) break;
    drawer = next ? next() : order[drawer - 1];
  }
  return path;
}

/** The drawers a player opens, one after another, until the own number turns up or no more may be opened. */
export function path(setup: Setup, person: number): number[] {
  if (!Number.isInteger(person) || person < 1 || person > setup.people) throw new Error("no such player");
  return opened(setup, slips(setup), person);
}

/** Whether each player finds the own number, the first player first. */
export function finders(setup: Setup): boolean[] {
  const order = slips(setup);
  return order.map((_, i) => order[opened(setup, order, i + 1).at(-1)! - 1] === i + 1);
}

/** The share of the orders of 0, 1 … `people` things that have loops from `least` to `most` only. */
function without(people: number, least: number, most: number): number[] {
  const share = [1];
  for (let size = 1; size <= people; size += 1) {
    let sum = 0;
    for (let length = least; length <= Math.min(most, size); length += 1) sum += share[size - length];
    share.push(sum / size);
  }
  return share;
}

/** The chance of each number of hits among `people` tries of chance `p`, %, from one to the next. */
function binomial(people: number, p: number): number[] {
  let ways = 1;
  return Array.from({ length: people + 1 }, (_, k) => {
    if (k > 0) ways = (ways * (people - k + 1)) / k;
    return 100 * ways * p ** k * (1 - p) ** (people - k);
  });
}

/** How likely it is that 0, 1 … all players find their number, %, over all orders of the slips. Without the swap. */
export function distribution(setup: Setup): number[] {
  checkSetup(setup);
  const { people, tries, plan } = setup;
  if (plan === "blind") return binomial(people, tries / people);
  const short = without(people, 1, tries);
  const long = without(people, tries + 1, people);
  return short.map((share, k) => 100 * share * long[people - k]);
}

/** The page's numbers for one order of the slips, and for all. */
export function figures(setup: Setup): DrawerFigures {
  const lie = loops(setup);
  const { people } = setup;
  return {
    found: finders(setup).filter(Boolean).length,
    longest: lie[0].length,
    loops: lie.length,
    swapped: swappedOf(setup, laid(setup)),
    numbers_percent: distribution({ ...setup, plan: "numbers" })[people],
    blind_percent: distribution({ ...setup, plan: "blind" })[people],
    average: distribution(setup).reduce((sum, percent, k) => sum + k * percent, 0) / 100,
  };
}

/** How many of the next `rounds` orders, those of the seeds that follow, the team wins. */
export function won(setup: Setup, rounds: number): number {
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 1000) throw new Error("1 to 1000 rounds at a time");
  const seeds = Array.from({ length: rounds }, (_, k) => (setup.seed + k + 1) % SEEDS);
  return seeds.filter((seed) => finders({ ...setup, seed }).every(Boolean)).length;
}
