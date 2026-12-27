import { formatNumber as kitFormatNumber } from "@eifi1/ui-kit";

/**
 * Number formatting for the figures and readouts.
 *
 * Everything here is a physical quantity with a unit, so the decision is only
 * ever "how many decimals" — and that is a property of the QUANTITY, not of the
 * value. The sphere's frequencies want two, its depths in centimetres one:
 * printing the cannon's 2.4 m climb as 2.4137 m would claim a precision its
 * guessed restitution does not have.
 */

/** Locale-aware fixed-decimal formatting: `@eifi1/ui-kit`'s `formatNumber`, in
 *  the positional form the call sites here use. A value that is not finite
 *  prints "—" (the kit's rule since 0.13.1), because "∞ m" is not an answer. */
export function formatNumber(value: number, digits: number, locale: string): string {
  return kitFormatNumber(value, { digits, locale });
}

/** A number as a reader would write it: up to four significant digits, the
 *  reader's separators, no trailing zeros — and a negative's minus the one the
 *  rest of the site prints (U+2212, ui-kit 0.49), which a bare `Intl` writes as a
 *  hyphen; the course's `parseEntry` reads either back. */
export function formatSig(value: number, locale: string, significant = 4): string {
  return kitFormatNumber(value, { significant, locale });
}

/** The spaces that stand in for a digit or a minus and for a separator: neither lets a line break. */
const FIGURE_SPACE = "\u2007";
const NARROW_SPACE = "\u202f";

/** How wide a formatted number is drawn, in halves of a digit: a digit and a minus two, a separator one. */
export function numberWidth(text: string): number {
  return [...text].reduce((sum, c) => sum + (/[\d\u2212]/.test(c) ? 2 : 1), 0);
}

/**
 * `text`, a formatted number, filled up in front to the width of `widest`, so
 * that a sentence whose numbers run keeps its line breaks. Only as good as its
 * figures are equally wide: the sentence wants `tabular-nums`.
 */
export function padNumber(text: string, widest: string): string {
  const missing = Math.max(0, numberWidth(widest) - numberWidth(text));
  return FIGURE_SPACE.repeat(Math.floor(missing / 2)) + NARROW_SPACE.repeat(missing % 2) + text;
}
