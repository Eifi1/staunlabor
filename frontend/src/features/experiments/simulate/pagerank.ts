/**
 * Important, seen from where, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/trusted_start.py` — the two webs, the
 * link farm and the page taken in, each page's share from the start pages, the
 * view from every single page, the figures and the seeded run of the dice —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader presses pages while the surfer runs at some thousand
 * clicks a second, and the shares follow each press. The linear solve is the
 * inverted pendulum's port, the dice the colour words'. A change to the model
 * is made in Python first.
 */

import { solve } from "./cartpole-matrix";
import { draw } from "./stroop";

type Links = readonly (readonly number[])[];
export type WebName = "town" | "four";

/** For each page, from A on, the pages it links to. */
export const WEBS: Record<WebName, Links> = {
  town: [[1, 5], [2], [1, 3], [1], [2, 3], [6], [5, 7], [0, 5, 8], [6], [0]],
  four: [[1, 2], [0], [3], [2]],
};
export const CAUGHT_PAGE = 2;
export const MOST_FARM = 10;
export const LEAST_D = 0.5;
export const MOST_D = 0.95;
export const MOST_CLICKS = 100_000;
/** A share under this is naught: no way of links leads there. */
export const NOTHING = 1e-12;

/** The engine's `Web`: what the reader sets; `homes` are the start pages, none for every page. */
export interface Web {
  web: WebName;
  d: number;
  farm: number;
  caught: boolean;
  homes: readonly number[];
}

/** The engine's `Figures`. */
export interface PagerankFigures {
  shares: number[];
  everywhere: number[];
  first: number;
  level: number;
  place: number;
  place_everywhere: number;
  entering: number;
  boost: number | null;
  never: number;
  restart: number;
}

/** The engine's `Walk`: a run so far. */
export interface Walk {
  seed: number;
  clicks: number;
  page: number;
  came_from: number;
  jumped: boolean;
  jumps: number;
  visits: readonly number[];
}

function check(web: Web): void {
  if (!(web.web in WEBS)) throw new Error("the web is town or four");
  if (!(web.d >= LEAST_D && web.d <= MOST_D))
    throw new Error(`d, the probability of following a link, is ${LEAST_D} to ${MOST_D}`);
  if (!Number.isInteger(web.farm) || web.farm < 0 || web.farm > MOST_FARM)
    throw new Error(`a link farm has 0 to ${MOST_FARM} pages`);
  if (web.web !== "town" && (web.farm > 0 || web.caught))
    throw new Error("only the town's web has a shop with a link farm");
  const own = WEBS[web.web].length;
  const inOrder = web.homes.every((page, k) => k === 0 || page > web.homes[k - 1]);
  if (!inOrder || web.homes.some((page) => !Number.isInteger(page) || page < 0 || page >= own))
    throw new Error("the start pages are pages of the web, each once, in order");
}

/** The web with the farm's pages after its own, and the link of the page taken in. */
export function links(web: Web): Links {
  check(web);
  const out = [...WEBS[web.web]];
  const shop = out.length - 1;
  if (web.caught) out[CAUGHT_PAGE] = [...out[CAUGHT_PAGE], shop];
  if (web.farm > 0) {
    out[shop] = Array.from({ length: web.farm }, (_, k) => shop + 1 + k);
    for (let k = 0; k < web.farm; k++) out.push([shop]);
  }
  return out;
}

/** The pages the surfer starts over on: the chosen ones, or all, the farm's too. */
function starts(web: Web): readonly number[] {
  return web.homes.length ? web.homes : Array.from({ length: WEBS[web.web].length + web.farm }, (_, page) => page);
}

/** How often the surfer is on each page in the long run: `(I − d·M)·x = (1 − d)·v`. */
function shares(web: Web): number[] {
  const out = links(web);
  const from = starts(web);
  const rows = out.map((_, i) => out.map((__, j) => (i === j ? 1 : 0)));
  out.forEach((targets, page) => {
    for (const to of targets) rows[to][page] -= web.d / targets.length;
  });
  return solve(
    rows,
    out.map((_, page) => (from.includes(page) ? (1 - web.d) / from.length : 0)),
  );
}

/** The shares seen from each single page of the web's own, then, if there is a farm, from one of its pages. */
export function views(web: Web): number[][] {
  const own = WEBS[web.web].length;
  const seen = WEBS[web.web].map((_, page) => shares({ ...web, homes: [page] }));
  // One farm page's view is the shop's turned by one click.
  if (web.farm > 0) seen.push(seen[own - 1].map((v, page) => web.d * v + (page === own ? 1 - web.d : 0)));
  return seen;
}

const placeOf = (x: readonly number[], page: number) => 1 + x.filter((v) => v > x[page] + 1e-9).length;

export function figures(web: Web): PagerankFigures {
  const out = links(web);
  const x = shares(web);
  const every = shares({ ...web, homes: [] });
  const own = WEBS[web.web].length;
  const shop = own - 1;
  const mine = x.slice(0, own);
  const top = Math.max(...mine);
  const from = starts(web);
  let entering = 0;
  for (let page = 0; page < shop; page++)
    if (out[page].includes(shop)) entering += (web.d * x[page]) / out[page].length;
  if (from.includes(shop)) entering += (1 - web.d) / from.length;
  return {
    shares: x,
    everywhere: every,
    first: mine.findIndex((v) => v > top - 1e-9),
    level: mine.filter((v) => v > top - 1e-9).length,
    place: placeOf(mine, shop),
    place_everywhere: placeOf(every.slice(0, own), shop),
    entering,
    boost: web.farm > 0 ? 1 / (1 - web.d ** 2) : null,
    never: mine.filter((v) => v < NOTHING).length,
    restart: 1 / (1 - web.d),
  };
}

/** The surfer on the start page the first draw gives him, before the first click. */
export function begin(web: Web, seed: number): Walk {
  check(web);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  const from = starts(web);
  const page = from[Math.floor(draw(seed, 0) * from.length)];
  const visits = new Array<number>(WEBS[web.web].length + web.farm).fill(0);
  return { seed, clicks: 0, page, came_from: page, jumped: false, jumps: 0, visits };
}

/** The run gone on by `clicks` clicks, up to `MOST_CLICKS` in all; one draw a click. */
export function surf(web: Web, walk: Walk, clicks: number): Walk {
  const out = links(web);
  const from = starts(web);
  if (!(clicks >= 0) || walk.visits.length !== out.length) throw new Error("a run goes on, on the web it began on");
  const visits = [...walk.visits];
  let { page, came_from, jumped, jumps, clicks: done } = walk;
  const last = Math.min(MOST_CLICKS, walk.clicks + clicks);
  while (done < last) {
    done += 1;
    const u = draw(walk.seed, done);
    came_from = page;
    jumped = u >= web.d;
    const among = jumped ? from : out[page];
    const part = jumped ? (u - web.d) / (1 - web.d) : u / web.d;
    page = among[Math.min(among.length - 1, Math.floor(part * among.length))];
    if (jumped) jumps += 1;
    visits[page] += 1;
  }
  return { seed: walk.seed, clicks: done, page, came_from, jumped, jumps, visits };
}
