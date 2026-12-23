/**
 * What the reader sets on the bar code's page and what becomes of it: the number
 * as printed, the digits as typed, what a tap does, and a number typed anew.
 *
 * Apart from `barcode-page.tsx` for the size limits (Marcel, 2026-12-11) and
 * because its tests go through the page alone. No drawing and no words; the sum
 * is the port's (`simulate/barcode.ts`). Nothing here is sent or kept.
 */

import { settingNumber, type CheckSetting } from "./check-setting";
import { DIGITS, NUMBERS, passes, swapped, type Digits, type NumberName } from "./simulate/barcode";

export type Tap = "one" | "swap";

export interface Setup {
  name: NumberName | "own";
  /** The number as printed: slips are counted from here. */
  printed: Digits;
  /** The number as the till has it. */
  typed: Digits;
  /** The places touched last, counted from 0: their bars are marked. */
  touched: readonly number[];
  tap: Tap;
  /** The last tap changed two equal digits over: nothing moved. */
  equal: boolean;
  /** A number of the reader's own while it is not complete. */
  draft: string | null;
}

export function opened(name: NumberName): Setup {
  const digits = NUMBERS[name];
  return { name, printed: digits, typed: digits, touched: [], tap: "one", equal: false, draft: null };
}

const typedIs = (setup: Setup, typed: Digits, touched: readonly number[]): Setup => ({
  ...setup,
  typed,
  touched,
  equal: false,
  draft: null,
});

export const unslipped = (setup: Setup): Setup => typedIs(setup, setup.printed, []);
export const isChanged = ({ printed, typed }: Setup): boolean => typed.some((digit, k) => digit !== printed[k]);

const changedOver = (setup: Setup, place: number): Setup => ({
  ...typedIs(setup, swapped(setup.typed, place), [place, place + 1]),
  equal: setup.typed[place] === setup.typed[place + 1],
});

/** A tap on a digit: one more, 0 after 9, or changed over with the one on its right. */
export function tapped(setup: Setup, place: number): Setup {
  if (setup.tap === "swap") return changedOver(setup, place);
  return typedIs(
    setup,
    setup.typed.map((digit, k) => (k === place ? (digit + 1) % 10 : digit)),
    [place],
  );
}

const drawn = (below: number) => Math.floor(Math.random() * below);

/** One slip of the finger on the number as printed: half of them a wrong digit, half two unlike neighbours. */
export function slipped(setup: Setup): Setup {
  const { printed } = setup;
  const unlike = printed.slice(1).flatMap((digit, k) => (digit === printed[k] ? [] : [k]));
  if (unlike.length && drawn(2)) return changedOver(unslipped(setup), unlike[drawn(unlike.length)]);
  const place = drawn(DIGITS);
  const digit = (printed[place] + 1 + drawn(9)) % 10;
  return typedIs(
    setup,
    printed.map((old, k) => (k === place ? digit : old)),
    [place],
  );
}

/** A number typed anew: taken over once it has all its digits; spaces, dots and dashes do not count. */
export function written(setup: Setup, text: string): Setup {
  const draft = text.replace(/\D/g, "").slice(0, DIGITS);
  if (draft.length < DIGITS) return { ...setup, draft };
  const digits = [...draft].map(Number);
  return { ...typedIs(setup, digits, []), printed: digits };
}

/** What a check case asks for: a number, and two neighbours of it changed over. */
export function setupFrom(setting: CheckSetting): Setup {
  const fresh = opened(setting.number as NumberName);
  const place = settingNumber(setting, "swap", -1);
  return place < 0 ? fresh : changedOver(fresh, place);
}

export type Verdict = "missing" | "twelve" | "equal" | "fine" | "wrong" | "caught" | "missed";

/** What the till makes of it; a slip counts as one only from a number that was right. */
export function verdictOf(setup: Setup): Verdict {
  const { draft, equal, printed, typed } = setup;
  if (draft !== null) return draft.length === DIGITS - 1 ? "twelve" : "missing";
  if (equal) return "equal";
  const slip = isChanged(setup) && passes(printed);
  if (passes(typed)) return slip ? "missed" : "fine";
  return slip ? "caught" : "wrong";
}
