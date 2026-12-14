/**
 * The three doors, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/monty_hall.py` — every game counted
 * in equally likely cases, the chances it comes to, the standard error of a
 * share, the seeded generator (Mulberry32, any draw at once) and the games it
 * deals — held to it by `simulate.test.ts`.
 *
 * Why here: a click must open the host's door at once, a press plays a
 * thousand games, and the trick's chart counts every door count the page
 * offers. The generator works on 32-bit integers (`Math.imul`, `>>>`), so a
 * seed gives the same games here as in the engine, bit for bit, and the count
 * stays in whole numbers below 2⁵³ (4 410 000 cases at most). There is no
 * route; a change is made in Python first. Not ported: the exhibit's first
 * setting and seed, which come with the defaults the page fetches.
 */

/** Who the host is: one who knows where the car is, or one who opens at random. */
export type Host = "knows" | "random";
/** The doors the page offers. */
export const FEWEST_DOORS = 3;
export const MOST_DOORS = 10;
/** The most games of one run. */
export const MOST_GAMES = 10_000;

/** The engine's `Count`. */
export interface Count {
  stay: number;
  switch: number;
  void: number;
  cases: number;
}

/** The engine's `Chances`. */
export interface Chances {
  stay: number;
  switch: number;
  void: number;
}

/** The engine's `Game`, the doors numbered from 0. */
export interface Game {
  car: number;
  pick: number;
  opened: number[];
  closed: number[];
  switch: number;
  void: boolean;
}

/** The engine's `Run`. */
export interface Run {
  stay: number[];
  switch: number[];
  counted: number[];
}

/** `n` choose `k`, in whole numbers. */
function comb(n: number, k: number): number {
  let out = 1;
  for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
  return out;
}

/** Every set of `size` of `items`, in the order Python's `itertools.combinations` lists them. */
function combinations(items: readonly number[], size: number): number[][] {
  if (size === 0) return [[]];
  const out: number[][] = [];
  for (let i = 0; i <= items.length - size; i++) {
    for (const rest of combinations(items.slice(i + 1), size - 1)) out.push([items[i], ...rest]);
  }
  return out;
}

/** The sets of `opened` doors the host may open: of those not picked, for a host who knows none of them the car's. */
function openable(doors: number, opened: number, host: Host, car: number, pick: number): number[][] {
  const others: number[] = [];
  for (let d = 0; d < doors; d++) if (d !== pick && (host === "random" || d !== car)) others.push(d);
  return combinations(others, opened);
}

/** Every game of `doors` doors, `opened` of them opened by the host, counted in equally likely cases. */
export function count(doors: number, opened: number, host: Host): Count {
  const closed = doors - 1 - opened;
  const split = comb(doors - 1, opened) * comb(doors - 2, opened) * closed;
  let stay = 0;
  let toSwitch = 0;
  let shownCar = 0;
  for (let car = 0; car < doors; car++) {
    for (let pick = 0; pick < doors; pick++) {
      const sets = openable(doors, opened, host, car, pick);
      const share = split / sets.length;
      for (const shown of sets) {
        if (shown.includes(car)) shownCar += share;
        else if (car === pick) stay += share;
        else toSwitch += share / closed;
      }
    }
  }
  return { stay, switch: toSwitch, void: shownCar, cases: doors * doors * split };
}

/** The chances staying and switching win, among the games showing only goats, and the share showing the car. */
export function chances(doors: number, opened: number, host: Host): Chances {
  const c = count(doors, opened, host);
  const shown = c.cases - c.void;
  return { stay: c.stay / shown, switch: c.switch / shown, void: c.void / c.cases };
}

/** How far the share of `games` won scatters about the chance `p` of one: √(p·(1 − p)/N). */
export function standardError(p: number, games: number): number {
  return Math.sqrt((p * (1 - p)) / games);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Game `index` (from 0) of the run from `seed`: its `opened + 3` draws from `(opened + 3)·index` on, the reader's `pick` in place of the second. */
export function game(doors: number, opened: number, host: Host, seed: number, index: number, pick?: number): Game {
  const first = (opened + 3) * index;
  const car = Math.floor(draw(seed, first) * doors);
  const mine = pick ?? Math.floor(draw(seed, first + 1) * doors);
  const left: number[] = [];
  for (let d = 0; d < doors; d++) if (d !== mine && (host === "random" || d !== car)) left.push(d);
  const shown: number[] = [];
  for (let j = 0; j < opened; j++) shown.push(left.splice(Math.floor(draw(seed, first + 2 + j) * left.length), 1)[0]);
  const closed: number[] = [];
  for (let d = 0; d < doors; d++) if (d !== mine && !shown.includes(d)) closed.push(d);
  const toSwitch = closed[Math.floor(draw(seed, first + 2 + opened) * closed.length)];
  return {
    car,
    pick: mine,
    opened: [...shown].sort((a, b) => a - b),
    closed,
    switch: toSwitch,
    void: shown.includes(car),
  };
}

/** `games` games from `seed`, each scored for staying and for switching; a game showing the car is not counted. */
export function play(doors: number, opened: number, host: Host, games: number, seed: number): Run {
  const stay: number[] = [];
  const toSwitch: number[] = [];
  const counted: number[] = [];
  let wonStaying = 0;
  let wonSwitching = 0;
  let shown = 0;
  for (let i = 0; i < games; i++) {
    const g = game(doors, opened, host, seed, i);
    if (!g.void) {
      shown += 1;
      if (g.car === g.pick) wonStaying += 1;
      if (g.car === g.switch) wonSwitching += 1;
    }
    stay.push(wonStaying);
    toSwitch.push(wonSwitching);
    counted.push(shown);
  }
  return { stay, switch: toSwitch, counted };
}
