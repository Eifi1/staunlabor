/**
 * What the reader sets on the four colours' page and what becomes of it: the
 * map, the pot, the colouring, and the page's own painting step by step.
 *
 * Apart from `fourcolours-page.tsx` for the size limits (Marcel, 2026-12-11)
 * and because its tests go through the page alone. No drawing and no words;
 * the maps and the rules are the port's (`simulate/fourcolours.ts`).
 */

import type { FourColoursRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import {
  atlas,
  listedOrder,
  paintInOrder,
  peeledOrder,
  search,
  unluckyOrder,
  type Atlas,
  type Attempt,
  type MapName,
} from "./simulate/fourcolours";

/** How the page paints: by the rule of the first free colour in one of three orders, or taking back. */
export const WAYS = ["listed", "unlucky", "peeled", "search"] as const;
export type Way = (typeof WAYS)[number];

export interface Setup extends FourColoursRequest {
  way: Way;
  /** Each country's colour, 0 for none. */
  painted: readonly number[];
  /** The colour a tap paints with. */
  brush: number;
  /** The page's own painting and how many of its steps are done; none once the reader paints. */
  run: { attempt: Attempt; at: number } | null;
}

export const sheetOf = ({ name, countries, seed }: FourColoursRequest): Atlas => atlas(name, countries, seed);

const wiped = (request: FourColoursRequest) => sheetOf(request).net.map(() => 0);

export function startOf(start: FourColoursRequest): Setup {
  return { ...start, way: "listed", painted: wiped(start), brush: 1, run: null };
}

/** Another map, all white. */
export function mapped(setup: Setup, change: Partial<FourColoursRequest>): Setup {
  const next = { ...setup, ...change };
  return { ...next, painted: wiped(next), run: null };
}

/** More or fewer colours: what was painted with one no longer in the pot turns white. */
export function potted(setup: Setup, colours: number): Setup {
  return {
    ...setup,
    colours,
    brush: Math.min(setup.brush, colours),
    painted: setup.painted.map((c) => (c > colours ? 0 : c)),
    run: null,
  };
}

/** One country in the brush's colour, or white again if it has it already. */
export function touched(setup: Setup, country: number): Setup {
  const colour = setup.painted[country] === setup.brush ? 0 : setup.brush;
  return { ...setup, painted: setup.painted.map((c, k) => (k === country ? colour : c)), run: null };
}

export const wipe = (setup: Setup): Setup => ({ ...setup, painted: setup.painted.map(() => 0), run: null });

/** The page begins its own painting on the white map. */
export function begun(setup: Setup): Setup {
  const { net } = sheetOf(setup);
  const { way, colours } = setup;
  const order = { listed: listedOrder, unlucky: unluckyOrder, peeled: peeledOrder };
  const attempt = way === "search" ? search(net, colours) : paintInOrder(net, order[way](net), colours);
  return { ...wipe(setup), run: { attempt, at: 0 } };
}

export const atEnd = ({ run }: Setup): boolean => !run || run.at >= run.attempt.steps.length;

/** So many steps further. */
export function advanced(setup: Setup, steps: number): Setup {
  if (!setup.run) return setup;
  const { attempt, at } = setup.run;
  const next = Math.min(attempt.steps.length, at + steps);
  const painted = [...setup.painted];
  for (const [country, colour] of attempt.steps.slice(at, next)) painted[country] = colour;
  return { ...setup, painted, run: { attempt, at: next } };
}

/** The setup a check case asks for, painted to the end. */
export function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  const name = (setting.map ?? setup.name) as MapName;
  const way = (setting.way ?? "search") as Way;
  const colours = settingNumber(setting, "colours", setup.colours);
  return advanced(begun(potted(mapped({ ...setup, way }, { name }), colours)), Infinity);
}
