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
import { padNumber } from "@/shared/lib/format";

/** A number as the site writes it: its minus, its separators, its decimals. */
const NUMBER = /\u2212?\d+(?:['’.,\u00a0\u202f]\d+)*/g;

type Widest = Readonly<Record<string, readonly string[]>>;

/** `text`'s numbers beside the widest seen: the longer of the two in each place. */
function grown(seen: readonly string[] | undefined, numbers: readonly string[]): readonly string[] {
  if (!seen) return numbers;
  return numbers.some((n, i) => n.length > seen[i].length)
    ? numbers.map((n, i) => (n.length > seen[i].length ? n : seen[i]))
    : seen;
}

/**
 * `text` with each number filled up to the widest it has had in this sentence, or in one of `known`. The filling is drawn
 * (`::before`), not written: a screen reader and a copied sentence have the text as it is.
 */
export function useSteadyNumbers(text: string, known: readonly string[] = []): ReactNode {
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
  const parts = text.split(NUMBER);
  return (text.match(NUMBER) ?? []).reduce<ReactNode[]>(
    (line, number, i) => {
      const padding = padNumber(number, widths[i]).slice(0, -number.length);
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
  "aria-live": live,
}: {
  /** The sentence, or its parts one after the other. */
  children: string | readonly (string | false | null | undefined)[];
  className?: string;
  /** The same sentences with the widest numbers they will come to, where the page knows them. */
  widest?: readonly string[];
  "aria-live"?: "off" | "polite";
}) {
  const text = typeof children === "string" ? children : children.filter(Boolean).join("");
  const steady = useSteadyNumbers(text, known);
  return (
    <p className={`${className} tabular-nums`} role="status" aria-live={live}>
      {steady}
    </p>
  );
}
