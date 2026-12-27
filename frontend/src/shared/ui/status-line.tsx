/**
 * The sentence under an exhibit's controls that says what is happening, for
 * those whose numbers run with the clock: each number keeps the width of the
 * widest it has had in that sentence, so the line breaks where it broke before
 * (Marcel, 2026-12-27: they jumped as a digit came or went).
 *
 * Deliberately not for a sentence that changes with the reader's hand only:
 * the gap before a shorter number would be there without a reason.
 */

import { Fragment, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { numberWidth, padNumber } from "@/shared/lib/format";

/** A number as the site writes it: its minus, its separators, its decimals. */
const NUMBER = /\u2212?\d+(?:['’.,\u00a0\u202f]\d+)*/g;

/**
 * How wide the running numbers of a page's sentences get: under the catalogue's key `at`, by sentence and by the value's name in
 * it, the widest number that the exhibit comes to from its start. By name, so that it holds in every language.
 */
export interface Room {
  at: string;
  widest: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** A catalogue sentence taken apart: its words and, between them, its values' names. */
const VALUE = /\{\{\s*([\w.]+)[^}]*\}\}/;

/**
 * The widest number `room` names for each place in `text` where one of `sentences` (raw, with their `{{values}}`) stands: from
 * the number's offset in `text`.
 */
export function roomIn(text: string, sentences: readonly (readonly [string, Readonly<Record<string, string>>])[]) {
  const found = new Map<number, string>();
  for (const [raw, widest] of sentences) {
    const pieces = raw.split(VALUE);
    const pattern = pieces
      .map((piece, i) => (i % 2 ? "(.+?)" : `(${piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`))
      .join("");
    // A sentence that ends in a value: up to the end, or its value would be one character.
    const match = new RegExp(pieces.at(-1) ? pattern : `${pattern}$`).exec(text);
    if (!match) continue;
    let offset = match.index;
    pieces.forEach((name, i) => {
      const part = match[i + 1];
      const number = i % 2 && name in widest ? part.search(NUMBER) : -1;
      if (number >= 0) found.set(offset + number, widest[name]);
      offset += part.length;
    });
  }
  return found;
}

type Widest = Readonly<Record<string, readonly string[]>>;

const wider = (a: string, b: string) => (numberWidth(a) > numberWidth(b) ? a : b);

/** `text`'s numbers beside the widest seen: the wider of the two in each place. */
function grown(seen: readonly string[] | undefined, numbers: readonly string[]): readonly string[] {
  if (!seen) return numbers;
  const next = numbers.map((n, i) => wider(n, seen[i]));
  return next.some((n, i) => n !== seen[i]) ? next : seen;
}

/**
 * `text` with each number filled up to the widest it has had in this sentence, or in one of `known`. The filling is drawn
 * (`::before`), not written: a screen reader and a copied sentence have the text as it is.
 */
export function useSteadyNumbers(text: string, known: readonly string[] = [], room?: Room): ReactNode {
  const { t } = useTranslation();
  const [seen, setSeen] = useState<Widest>({});
  let next = seen;
  for (const sentence of [...known, text]) {
    // The sentence without its numbers: another one starts afresh.
    const key = sentence.replace(NUMBER, "#");
    const now = grown(next[key], sentence.match(NUMBER) ?? []);
    if (now !== next[key]) next = { ...next, [key]: now };
  }
  // Set while rendering, as React has it for what follows from the last render: no frame is drawn with the old widths.
  if (next !== seen) setSeen(next);
  const widths = next[text.replace(NUMBER, "#")];
  const named = roomIn(
    text,
    Object.entries(room?.widest ?? {}).map(([key, by]) => [t(`${room?.at}.${key}`, { skipInterpolation: true }), by]),
  );
  const parts = text.split(NUMBER);
  return [...text.matchAll(NUMBER)].reduce<ReactNode[]>(
    (line, { 0: number, index }, i) => {
      const padding = padNumber(number, wider(named.get(index) ?? "", widths[i])).slice(0, -number.length);
      return [
        ...line,
        <Fragment key={i}>
          {padding && <span data-padding={padding} className="before:content-[attr(data-padding)]" />}
          {number}
          {parts[i + 1]}
        </Fragment>,
      ];
    },
    [parts[0]],
  );
}

export function StatusLine({
  children,
  className = "text-sm font-medium text-primary",
  widest: known = [],
  room,
  "aria-live": live,
}: {
  /** The sentence, or its parts one after the other. */
  children: string | readonly (string | false | null | undefined)[];
  className?: string;
  /** The same sentences with the widest numbers they will come to, where the page knows them. */
  widest?: readonly string[];
  room?: Room;
  "aria-live"?: "off" | "polite";
}) {
  const text = typeof children === "string" ? children : children.filter(Boolean).join("");
  const steady = useSteadyNumbers(text, known, room);
  return (
    <p className={`${className} tabular-nums`} role="status" aria-live={live}>
      {steady}
    </p>
  );
}
