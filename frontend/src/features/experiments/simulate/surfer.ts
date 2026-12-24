/**
 * The surfer who throws dice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/page_rank.py` — the webs the page
 * offers, a link put in or taken out, the link farm, each page's share by
 * elimination, the rounds that near it, the seeded run of the dice and its
 * distance from the shares — held to it by `simulate.test.ts`.
 *
 * Why here: the reader draws links while the surfer runs at some thousand
 * clicks a second, and the shares follow each link. The generator is 32-bit
 * integer steps and the rest sums, products and quotients, so the port lands on
 * the engine's pages click for click. Not ported: the page's start, which comes
 * with the defaults. A change to the model is made in Python first.
 */

export type Links = readonly (readonly number[])[];
export type Network = "eleven" | "three" | "ring";

/** For each page, from A on, the pages it links to: Wikipedia's eleven, the paper's three, a ring of six. */
export const NETWORKS: Record<Network, Links> = {
  eleven: [[], [2], [1], [0, 1], [1, 3, 5], [1, 4], [1, 4], [1, 4], [1, 4], [4], [4]],
  three: [[1, 2], [2], [0]],
  ring: [[1], [2], [3], [4], [5], [0]],
};
const MOST_PAGES = 32;
export const MOST_FARM = 12;
export const MOST_CLICKS = 100_000;
export const MOST_ROUNDS = 200;
/** Where a run writes down how far its counts are from the shares: these times a power of ten. */
const CHECKPOINTS = [10, 15, 20, 30, 50, 70];

/** `d = 1` is taken this far short of it. */
const SHORT_OF_ONE = 1e-9;
const STEP = 0x6d2b79f5;

/** The engine's `Walk`: a run so far. */
export interface Walk {
  seed: number;
  clicks: number;
  page: number;
  came_from: number;
  jumped: boolean;
  jumps: number;
  visits: readonly number[];
  trail: readonly (readonly [number, number])[];
}

/** The engine's `Figures`: the shares, the links to each page, the pages by share, the rounds needed. */
export interface WebFigures {
  shares: number[];
  links_in: number[];
  order: number[];
  rounds: number | null;
}

function checkLinks(links: Links): void {
  const n = links.length;
  if (n < 2 || n > MOST_PAGES) throw new Error(`a web has 2 to ${MOST_PAGES} pages`);
  links.forEach((out, page) => {
    if (out.some((to) => !Number.isInteger(to) || to < 0 || to >= n))
      throw new Error("a link leads to a page of the web");
    if (out.includes(page)) throw new Error("a page does not link to itself");
    if (new Set(out).size !== out.length) throw new Error("a page links to another once");
  });
}

function checkD(d: number): void {
  if (!(d >= 0 && d <= 1)) throw new Error("d is a probability, 0 to 1");
}

/** The web with the link from `page` to `to` put in, or taken out if it was there. */
export function toggle(links: Links, page: number, to: number): Links {
  checkLinks(links);
  const out = links[page];
  if (!out) throw new Error("a link starts from a page of the web");
  const changed = out.includes(to) ? out.filter((k) => k !== to) : [...out, to].sort((a, b) => a - b);
  const after = links.map((o, k) => (k === page ? changed : o));
  checkLinks(after);
  return after;
}

/** The web with a link farm of `farm` pages for its last page. */
export function web(links: Links, farm: number): Links {
  checkLinks(links);
  if (!Number.isInteger(farm) || farm < 0 || farm > MOST_FARM)
    throw new Error(`a link farm has 0 to ${MOST_FARM} pages`);
  if (farm === 0) return links;
  const n = links.length;
  const pages = Array.from({ length: farm }, (_, k) => n + k);
  return [...links.slice(0, -1), pages, ...pages.map(() => [n - 1])];
}

/** The long run's share of each page, by elimination; its columns' diagonals outweigh the rest. */
export function shares(links: Links, d: number): number[] {
  checkLinks(links);
  checkD(d);
  const n = links.length;
  const keep = Math.min(d, 1 - SHORT_OF_ONE);
  const rows = links.map((_, i) => [...links.map((_, j) => (i === j ? 1 : 0)), (1 - keep) / n]);
  const all = links.map((_, i) => i);
  links.forEach((out, j) => {
    const targets = out.length ? out : all;
    for (const i of targets) rows[i][j] -= keep / targets.length;
  });
  for (let k = 0; k < n; k++)
    for (let i = k + 1; i < n; i++) {
      const factor = rows[i][k] / rows[k][k];
      for (let j = k; j <= n; j++) rows[i][j] -= factor * rows[k][j];
    }
  const x = new Array<number>(n).fill(0);
  for (let k = n - 1; k >= 0; k--) {
    let rest = rows[k][n];
    for (let j = k + 1; j < n; j++) rest -= rows[k][j] * x[j];
    x[k] = rest / rows[k][k];
  }
  const total = x.reduce((a, b) => a + b, 0);
  return x.map((v) => v / total);
}

/** One round: every page hands its share on along its links, the bored part to all alike. */
function handOn(links: Links, d: number, held: readonly number[]): number[] {
  const n = links.length;
  let spread = 0;
  links.forEach((out, page) => {
    if (!out.length) spread += held[page];
  });
  const after = new Array<number>(n).fill((1 - d + d * spread) / n);
  links.forEach((out, page) => {
    for (const to of out) after[to] += (d * held[page]) / out.length;
  });
  return after;
}

/** How much of the share lies on the wrong page: half the differences' sum. */
function distance(one: readonly number[], other: readonly number[]): number {
  return one.reduce((sum, a, k) => sum + Math.abs(a - other[k]), 0) / 2;
}

/** How much lies wrong after 0, 1, … `most` rounds from equal shares. */
export function rounds(links: Links, d: number, most: number): number[] {
  if (!(most >= 0 && most <= MOST_ROUNDS)) throw new Error(`0 to ${MOST_ROUNDS} rounds`);
  const end = shares(links, d);
  let held = links.map(() => 1 / links.length);
  const out = [distance(held, end)];
  for (let k = 0; k < most; k++) {
    held = handOn(links, d, held);
    out.push(distance(held, end));
  }
  return out;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function checkpoint(clicks: number): boolean {
  let power = 1;
  while (clicks >= 100 * power) power *= 10;
  return clicks % power === 0 && CHECKPOINTS.includes(clicks / power);
}

/** The surfer on the page the first draw gives them, before the first click. */
export function begin(links: Links, seed: number): Walk {
  checkLinks(links);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  const page = Math.floor(draw(seed, 0) * links.length);
  return {
    seed,
    clicks: 0,
    page,
    came_from: page,
    jumped: false,
    jumps: 0,
    visits: links.map(() => 0),
    trail: [],
  };
}

/** The run gone on by `clicks` clicks, up to `MOST_CLICKS` in all; one draw a click. */
export function surf(links: Links, d: number, walk: Walk, clicks: number): Walk {
  checkLinks(links);
  checkD(d);
  if (!(clicks >= 0) || walk.visits.length !== links.length) throw new Error("a run goes on, on the web it began on");
  const n = links.length;
  const end = shares(links, d);
  const visits = [...walk.visits];
  const trail = [...walk.trail];
  let { page, came_from, jumped, jumps, clicks: done } = walk;
  const last = Math.min(MOST_CLICKS, walk.clicks + clicks);
  while (done < last) {
    done += 1;
    const u = draw(walk.seed, done);
    const out = links[page];
    came_from = page;
    jumped = !out.length || u >= d;
    if (!out.length) page = Math.floor(u * n);
    else if (u < d) page = out[Math.min(out.length - 1, Math.floor((u / d) * out.length))];
    else page = Math.min(n - 1, Math.floor(((u - d) / (1 - d)) * n));
    if (jumped) jumps += 1;
    visits[page] += 1;
    if (checkpoint(done)) {
      const at = done;
      trail.push([
        at,
        distance(
          visits.map((v) => v / at),
          end,
        ),
      ]);
    }
  }
  return { seed: walk.seed, clicks: done, page, came_from, jumped, jumps, visits, trail };
}

/** What the page shows of a web without a throw. */
export function figures(links: Links, d: number): WebFigures {
  const x = shares(links, d);
  const linksIn = links.map(() => 0);
  for (const out of links) for (const to of out) linksIn[to] += 1;
  const wrong = rounds(links, d, MOST_ROUNDS);
  // Rounded, so pages alike by the model are not parted by the last digit.
  const rank = x.map((v) => Math.round(v * 1e9));
  const found = wrong.findIndex((w) => w < 1e-3);
  return {
    shares: x,
    links_in: linksIn,
    order: x.map((_, page) => page).sort((a, b) => rank[b] - rank[a] || a - b),
    rounds: found < 0 ? null : found,
  };
}
