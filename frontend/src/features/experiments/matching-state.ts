/**
 * What the reader sets on the page of who goes with whom and what becomes of
 * it: the lists, the places given by hand, and the round of asking with its
 * two halves, the asking and the answers.
 *
 * Apart from `matching-page.tsx` for the size limits (Marcel, 2026-12-11) and
 * because its tests go through the page alone. No drawing and no words; who
 * would rather have whom and the round itself are the port's
 * (`simulate/matching.ts`).
 */

import type { MatchingRequest } from "@/shared/types/experiments";
import type { CheckSetting } from "./check-setting";
import {
  answered,
  asks,
  begin,
  drawn,
  EXAMPLES,
  NOBODY,
  placingOf,
  toTheEnd,
  type Asking,
  type Placing,
  type Side,
  type Wishes,
} from "./simulate/matching";

export interface Someone {
  side: Side;
  who: number;
}

export interface Setup {
  wishes: Wishes;
  /** The seed the lists were drawn from; the next draw takes the one after it. */
  seed: number;
  ask: Side;
  /** The places given by hand; not used while the round stands. */
  hand: Placing;
  /** Whom the reader has tapped. */
  chosen: Someone | null;
  asking: Asking | null;
  /** The questions of the next round are put and not yet answered. */
  open: boolean;
}

const cleared = { chosen: null, asking: null, open: false } as const;
const nobodyPlaced = (n: number): Placing => begin(n).kept;

export const startOf = ({ n, seed, ask }: MatchingRequest): Setup => ({
  wishes: drawn(n, seed),
  seed,
  ask,
  hand: nobodyPlaced(n),
  ...cleared,
});

export const sizeOf = (setup: Setup): number => setup.wishes.firms.length;

/** The same lists, nobody placed. */
export const emptied = (setup: Setup): Setup => ({ ...setup, ...cleared, hand: nobodyPlaced(sizeOf(setup)) });

/** Other lists for as many, or for `n`. */
export const redrawn = (setup: Setup, seed: number, n = sizeOf(setup)): Setup =>
  startOf({ n, seed: seed >>> 0, ask: setup.ask });

/** Who has whom, however it came about. */
export const placingNow = ({ ask, asking, hand }: Setup): Placing => (asking ? placingOf(ask, asking) : hand);

/** The questions on the table. */
export const questions = ({ wishes, ask, asking, open }: Setup): [asker: number, asked: number][] =>
  open && asking ? asks(wishes, ask, asking) : [];

export const isDone = ({ wishes, ask, asking }: Setup): boolean =>
  asking !== null && asks(wishes, ask, asking).length === 0;

/** The round stopped where it is: the places so far stay. */
const byHand = (setup: Setup): Setup => ({ ...setup, ...cleared, hand: placingNow(setup) });

/** A tap on someone: the first chooses, the second, across, gives the two each other or parts them. */
export function tapped(setup: Setup, side: Side, who: number): Setup {
  const { chosen } = setup;
  const next = byHand(setup);
  if (chosen?.side === side) return { ...next, chosen: chosen.who === who ? null : { side, who } };
  if (!chosen) return { ...next, chosen: { side, who } };
  const [apprentice, firm] = side === "firms" ? [chosen.who, who] : [who, chosen.who];
  const parted = next.hand[apprentice] === firm;
  return {
    ...next,
    hand: next.hand.map((had, a) => (a === apprentice ? (parted ? NOBODY : firm) : had === firm ? NOBODY : had)),
  };
}

/** `other` moved to the top of someone's list; the places stay, the round is over. */
export function preferred(setup: Setup, { side, who }: Someone, other: number): Setup {
  const lists = setup.wishes[side].map((list, k) =>
    k === who ? [other, ...list.filter((name) => name !== other)] : list,
  );
  return { ...byHand(setup), chosen: { side, who }, wishes: { ...setup.wishes, [side]: lists } };
}

/** Half a round on: the questions put, or answered. A round that is over begins anew. */
export function halfOn(setup: Setup): Setup {
  const { wishes, ask } = setup;
  const asking = setup.asking && !isDone(setup) ? setup.asking : begin(sizeOf(setup));
  return setup.open
    ? { ...setup, asking: answered(wishes, ask, asking), open: false }
    : { ...setup, chosen: null, asking, open: true };
}

/** To the answers of the next round, or of this one. */
export const roundOn = (setup: Setup): Setup => (setup.open ? halfOn(setup) : halfOn(halfOn(setup)));

/** The lists a check case asks for, asked through to the end. */
export function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  const wishes = EXAMPLES[setting.lists] ?? setup.wishes;
  const ask: Side = setting.ask === "firms" ? "firms" : "apprentices";
  const n = wishes.firms.length;
  return { ...setup, ...cleared, wishes, ask, hand: nobodyPlaced(n), asking: toTheEnd(wishes, ask) };
}
