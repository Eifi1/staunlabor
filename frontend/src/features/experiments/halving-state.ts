/**
 * What the reader sets on the halving page and what becomes of it: who thinks
 * of the number, how many there are, the questions so far and where the next
 * one cuts.
 *
 * Apart from `halving-page.tsx` for the size limits (Marcel, 2026-12-11) and
 * because its tests go through the page alone. No drawing and no words; the
 * cut, the answers and the counting are the port's (`simulate/halving.ts`).
 */

import type { HalvingRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import { answered, dodged, middle, sizeOf, type Span } from "./simulate/halving";

/** Who has the number: the reader, the page, or nobody, the page dodging every question. */
export const WHO = ["reader", "page", "dodge"] as const;
export type Who = (typeof WHO)[number];

/** The numbers offered: `1 … n`. */
export const SIZES = [16, 1000, 1e6, 1e9, 1e10] as const;

/** One question: what was possible before it, where it cut, and the answer. */
export interface Question {
  before: Span;
  cut: number;
  greater: boolean;
}

export interface Setup extends HalvingRequest {
  who: Who;
  asked: readonly Question[];
  /** The page's number; none while the reader has it or the page dodges. */
  secret: number | null;
  /** Where the reader's own question cuts, as a share of what is left. It stays from
   *  question to question, so whoever has found the middle halves on. */
  at: number;
}

/** The reader's first cut: not the middle, which is theirs to find. */
const FIRST_AT = 0.25;

export function begun({ who, numbers, share }: Pick<Setup, "who" | "numbers" | "share">): Setup {
  const secret = who === "page" ? 1 + Math.floor(Math.random() * numbers) : null;
  return { who, numbers, share, asked: [], secret, at: FIRST_AT };
}

/** What one question leaves. */
const after = ({ before, cut, greater }: Question): Span => answered(before, cut, greater);

/** What is still possible. */
export const leftOf = ({ numbers, asked }: Setup): Span =>
  asked.length ? after(asked[asked.length - 1]) : { low: 1, high: numbers };

/** The next question's `m`, or null once the number is found. */
export function cutOf(setup: Setup): number | null {
  const left = leftOf(setup);
  const size = sizeOf(left);
  if (size < 2) return null;
  if (setup.who === "reader") return middle(left, setup.share);
  return left.low + Math.min(size - 1, Math.max(1, Math.round(size * setup.at))) - 1;
}

/** The reader's own cut set to `cut`. */
export function cutAt(setup: Setup, cut: number): Setup {
  const left = leftOf(setup);
  const last = Math.min(left.high - 1, Math.max(left.low, Math.round(cut)));
  return { ...setup, at: (last - left.low + 1) / sizeOf(left) };
}

export const halved = (setup: Setup): Setup => ({ ...setup, at: 0.5 });

/** One question answered: by the reader, whose answer it is, or by the page. */
export function questioned(setup: Setup, reply = false): Setup {
  const cut = cutOf(setup);
  if (cut === null) return setup;
  const before = leftOf(setup);
  const greater = setup.who === "reader" ? reply : setup.secret === null ? dodged(before, cut) : setup.secret > cut;
  return { ...setup, asked: [...setup.asked, { before, cut, greater }] };
}

export const undone = (setup: Setup): Setup => ({ ...setup, asked: setup.asked.slice(0, -1) });

/** What a check case asks for: the numbers and the cut, and for the page that dodges the
 *  whole game, halved to its end. */
export function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  let next = begun({
    who: WHO.find((who) => who === setting.who) ?? setup.who,
    numbers: settingNumber(setting, "numbers", setup.numbers),
    share: settingNumber(setting, "share", setup.share),
  });
  if (setting.until !== "end") return next;
  next = halved(next);
  while (cutOf(next) !== null) next = questioned(next);
  return next;
}
