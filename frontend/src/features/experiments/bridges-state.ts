/**
 * What the reader sets on the bridges' page and what becomes of it: the net on
 * the sheet, the bridges built, the walk so far and the way the page is walking.
 *
 * Apart from `bridges-page.tsx` for the size limits (Marcel, 2026-12-11) and
 * because its tests go through the page alone. No drawing and no words; what a
 * net allows is the port's (`simulate/bridges.ts`). A bridge is named by its
 * site throughout, the port's nets by their place in the list built.
 */

import type { CheckSetting } from "./check-setting";
import {
  MOST_BRIDGES,
  netOf,
  NETS,
  odd,
  pieces,
  route,
  shortest,
  SITES,
  START,
  starts,
  type Net,
  type NetName,
} from "./simulate/bridges";

export type Tap = "walk" | "build";
/** What the last tap came to where it changed nothing. */
type Note = "blocked" | "taken" | "full" | null;

export interface Setup {
  net: NetName;
  /** The sites with a bridge, in turn. */
  built: readonly number[];
  start: number | null;
  /** The bridges walked over; one twice only where the page walks. */
  crossed: readonly number[];
  /** What the page still has to walk. */
  plan: readonly number[];
  tap: Tap;
  /** The first of two dots to be joined. */
  from: number | null;
  note: Note;
}

const FRESH = { start: null, crossed: [], plan: [], from: null, note: null } as const;

/** Königsberg stands on its river; the other nets are dots from the start. */
export const isTown = (net: NetName) => net === "old" || net === "today";

export const opened = (net: NetName): Setup => ({
  net,
  built: START[net],
  tap: START[net].length ? "walk" : "build",
  ...FRESH,
});

export const setupFrom = (setup: Setup, { net }: CheckSetting): Setup =>
  opened(NETS.find((name) => name === net) ?? setup.net);

const built = ({ net, built: sites }: Setup): Net => netOf(net, sites);

/** The place at the other end of a bridge. */
const across = (net: NetName, site: number, place: number) => SITES[net][site][0] + SITES[net][site][1] - place;

/** The places passed, from the start on. */
function passed({ net, start, crossed }: Setup): number[] {
  if (start === null) return [];
  const places = [start];
  for (const site of crossed) places.push(across(net, site, places[places.length - 1]));
  return places;
}

/** Where the walker stands, or null before the walk. */
export const here = (setup: Setup): number | null => passed(setup).at(-1) ?? null;

/** The bridges not walked over yet. */
export const left = ({ built: sites, crossed }: Setup): number[] => sites.filter((site) => !crossed.includes(site));

/** Those of them that begin where the walker stands. */
export function onward(setup: Setup): number[] {
  const place = here(setup);
  return place === null ? [] : left(setup).filter((site) => SITES[setup.net][site].includes(place));
}

export const isDone = (setup: Setup) =>
  setup.built.length > 0 && setup.start !== null && !setup.plan.length && !left(setup).length;

/** How many bridges were walked over twice. */
export const repeated = ({ crossed }: Setup) => crossed.length - new Set(crossed).size;

// ── the reader's taps ────────────────────────────────────────────────────────

/** Another tap by hand ends the page's own walk. */
const byHand = (setup: Setup): Setup => ({ ...setup, plan: [], note: null });

function crossedOver(setup: Setup, site: number | undefined): Setup {
  const next = byHand(setup);
  return site === undefined ? { ...next, note: "blocked" } : { ...next, crossed: [...setup.crossed, site] };
}

const rebuilt = (setup: Setup, sites: readonly number[]): Setup => ({
  ...setup,
  ...FRESH,
  built: [...sites].sort((a, b) => a - b),
});

/** A bridge tapped: walked over, or built or pulled down. */
export function tappedBridge(setup: Setup, site: number): Setup {
  if (setup.tap === "walk")
    return setup.start === null
      ? byHand(setup)
      : crossedOver(
          setup,
          onward(setup).find((s) => s === site),
        );
  if (setup.built.includes(site))
    return rebuilt(
      setup,
      setup.built.filter((s) => s !== site),
    );
  return setup.built.length < MOST_BRIDGES
    ? rebuilt(setup, [...setup.built, site])
    : { ...setup, from: null, note: "full" };
}

/** A line between two dots, on the first site of the two that is free. */
function joined(setup: Setup, a: number, b: number): Setup {
  const site = SITES[setup.net].findIndex(
    (pair, s) => pair.includes(a) && pair.includes(b) && !setup.built.includes(s),
  );
  return site < 0 ? { ...setup, from: null, note: "taken" } : tappedBridge(setup, site);
}

/** A place tapped: the walk begins there or goes there; or it is one end of a new line. */
export function tappedPlace(setup: Setup, place: number): Setup {
  if (setup.tap === "build") {
    if (isTown(setup.net)) return setup;
    if (setup.from === null) return { ...setup, from: place, note: null };
    return setup.from === place ? { ...setup, from: null } : joined(setup, setup.from, place);
  }
  if (!setup.crossed.length) {
    const beside = setup.start !== null && onward(setup).some((site) => SITES[setup.net][site].includes(place));
    if (!beside || place === setup.start) return { ...byHand(setup), start: place };
  }
  return crossedOver(
    setup,
    onward(setup).find((site) => place !== here(setup) && SITES[setup.net][site].includes(place)),
  );
}

/** One step back; from the first, off the net again. */
export function steppedBack(setup: Setup): Setup {
  const next = byHand(setup);
  return setup.crossed.length ? { ...next, crossed: setup.crossed.slice(0, -1) } : { ...next, start: null };
}

export const fromTheStart = (setup: Setup): Setup => ({ ...setup, ...FRESH });

// ── the page's own walk ──────────────────────────────────────────────────────

export const canWalk = (setup: Setup) => pieces(built(setup)) === 1;

/**
 * The way the page takes: on from where the reader stands if the rest can still
 * be walked from there; else from the beginning, over some bridges twice where
 * it cannot be helped.
 */
export function planned(setup: Setup): Setup {
  const next: Setup = { ...byHand(setup), tap: "walk", from: null };
  const place = here(setup);
  const rest = left(setup);
  const open = netOf(setup.net, rest);
  if (place !== null && starts(open).includes(place))
    return { ...next, plan: route(open, place).bridges.map((k) => rest[k]) };
  const net = built(setup);
  const from = setup.start !== null && starts(net).includes(setup.start) ? setup.start : starts(net)[0];
  const walk = odd(net).length > 2 ? shortest(net) : route(net, from);
  return { ...next, start: walk.start, crossed: [], plan: walk.bridges.map((k) => setup.built[k]) };
}

/** So many bridges further along the page's way. */
export const advanced = (setup: Setup, steps: number): Setup => ({
  ...setup,
  crossed: [...setup.crossed, ...setup.plan.slice(0, steps)],
  plan: setup.plan.slice(steps),
});
