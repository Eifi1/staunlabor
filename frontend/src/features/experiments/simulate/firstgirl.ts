/**
 * How many children until a girl?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stopping_rule.py` — families drawn from a seed, each stopping by the same rule or at a
 * ceiling, what they come to counted child by child and family by family, and the same worked out exactly — held to it by
 * `simulate.test.ts`.
 *
 * Why here: a family more, a hundred thousand of them or another rule answers at once. The generator (Mulberry32) works on 32-bit
 * integers, so a seed gives the same children here as in the engine. There is no route; a change is made in Python first.
 */

/** When a family stops: at its first girl, once it has more girls than boys, once it has a girl and a boy, after two children. */
export const RULES = ["girl", "ahead", "both", "two"] as const;
export type Rule = (typeof RULES)[number];
/** The bounds of the ceiling, children a family. */
export const MOST_LOW = 2;
export const MOST_HIGH = 20;
/** The bounds of a girl's chance, per cent. */
export const GIRL_LOW = 30;
export const GIRL_HIGH = 70;
/** The most families of a village. */
export const MOST_FAMILIES = 100_000;
/** The numbers of families at which the shares are kept: eight to every doubling. */
export const STEPS: readonly number[] = [
  ...new Set(Array.from({ length: 134 }, (_, j) => Math.min(MOST_FAMILIES, Math.round(2 ** (j / 8))))),
].sort((a, b) => a - b);
/** How many of the first births, second births and so on are counted apart. */
const ORDERS = 8;

/** The seed of the draws, the families, their rule, the most children of a family and a girl's chance, %. */
export interface Setup {
  seed: number;
  families: number;
  rule: Rule;
  most: number;
  girl_pct: number;
}

/** What families come to: the children of a family; the girls among all children, the average of the families' own shares of girls
 *  and the families with more girls than boys, each from 0 to 1; and the siblings a girl and a boy have on average. */
export interface Shares {
  size: number;
  by_child: number;
  by_family: number;
  ahead: number;
  girl_siblings: number | null;
  boy_siblings: number | null;
}

/** Drawn families: their children and the girls among them, the shares, the girls and boys among the first births, the second ones
 *  and so on, and the share by child and by family after some of the families, the last one among them. */
export interface Village {
  children: number;
  girls: number;
  shares: Shares;
  births: [number, number][];
  trail: [number, number, number][];
}

function check({ families, rule, most, girl_pct }: Omit<Setup, "seed">): void {
  if (!RULES.includes(rule)) throw new RangeError(`a rule of ${RULES.join(", ")}`);
  if (!(families >= 1 && families <= MOST_FAMILIES && Number.isInteger(families)))
    throw new RangeError(`1 to ${MOST_FAMILIES} families`);
  if (!(most >= MOST_LOW && most <= MOST_HIGH && Number.isInteger(most)))
    throw new RangeError(`at most ${MOST_LOW} to ${MOST_HIGH} children`);
  if (!(girl_pct >= GIRL_LOW && girl_pct <= GIRL_HIGH))
    throw new RangeError(`a girl's chance of ${GIRL_LOW} to ${GIRL_HIGH} per cent`);
}

/** Mulberry32's draw `index` (from 0) from `seed`, 32 bits. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** Whether a family with so many girls and boys stops by its rule. */
function done(rule: Rule, girls: number, boys: number): boolean {
  if (rule === "girl") return girls > 0;
  if (rule === "ahead") return girls > boys;
  if (rule === "both") return girls > 0 && boys > 0;
  return girls + boys === 2;
}

/** The children of family `family` (from 1) in their order, true for a girl. */
export function children({ seed, rule, most, girl_pct }: Omit<Setup, "families">, family: number): boolean[] {
  const below = (girl_pct / 100) * 2 ** 32;
  const born: boolean[] = [];
  let girls = 0;
  while (born.length < most && !done(rule, girls, born.length - girls)) {
    const girl = draw(seed, (family - 1) * MOST_HIGH + born.length) < below;
    born.push(girl);
    if (girl) girls += 1;
  }
  return born;
}

/** The first `setup.families` families of the seed. */
export function village(setup: Setup): Village {
  check(setup);
  const births = Array.from({ length: ORDERS }, (): [number, number] => [0, 0]);
  const trail: [number, number, number][] = [];
  let [born, girls, ahead, at, girlSiblings, boySiblings, own] = [0, 0, 0, 0, 0, 0, 0];
  for (let family = 1; family <= setup.families; family++) {
    const row = children(setup, family);
    const size = row.length;
    let g = 0;
    for (let i = 0; i < size; i++) {
      if (row[i]) g += 1;
      if (i < ORDERS) births[i][row[i] ? 0 : 1] += 1;
    }
    born += size;
    girls += g;
    own += g / size;
    if (2 * g > size) ahead += 1;
    girlSiblings += g * (size - 1);
    boySiblings += (size - g) * (size - 1);
    if (family === STEPS[at] || family === setup.families) {
      trail.push([family, girls / born, own / family]);
      at += 1;
    }
  }
  const boys = born - girls;
  const shares: Shares = {
    size: born / setup.families,
    by_child: girls / born,
    by_family: own / setup.families,
    ahead: ahead / setup.families,
    girl_siblings: girls ? girlSiblings / girls : null,
    boy_siblings: boys ? boySiblings / boys : null,
  };
  return { children: born, girls, shares, births, trail };
}

/** What endlessly many families come to: the chances of all the families there can be, grown child by child. */
export function expected(rule: Rule, most: number, girlPct: number): Shares {
  check({ families: 1, rule, most, girl_pct: girlPct });
  const p = girlPct / 100;
  let [size, girls, own, ahead, withGirl, withBoy] = [0, 0, 0, 0, 0, 0];
  // The chance that a family has so many girls after `n` children and goes on.
  let going = [1];
  for (let n = 1; n <= most; n++) {
    const after = new Array<number>(n + 1).fill(0);
    going.forEach((chance, g) => {
      after[g] += chance * (1 - p);
      after[g + 1] += chance * p;
    });
    after.forEach((chance, g) => {
      if (n < most && !done(rule, g, n - g)) return;
      size += chance * n;
      girls += chance * g;
      own += (chance * g) / n;
      if (2 * g > n) ahead += chance;
      withGirl += chance * g * (n - 1);
      withBoy += chance * (n - g) * (n - 1);
      after[g] = 0;
    });
    going = after;
  }
  return {
    size,
    by_child: girls / size,
    by_family: own,
    ahead,
    girl_siblings: withGirl / girls,
    boy_siblings: withBoy / (size - girls),
  };
}
