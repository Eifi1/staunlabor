import { formatNumber } from "@/shared/lib/format";

/** From here on a count is said in words ("1.07 billion"), not in all its digits. */
const IN_WORDS = 1e6;

/** A count of copies as a reader would say it: with a decimal while an average is
 *  under ten, whole up to a million, then three digits and the language's word. */
export function formatCopies(copies: number, locale: string): string {
  // The starters used up make four copies 3.9999999999: a whole number all the same.
  const whole = Math.abs(copies - Math.round(copies)) < 0.05;
  if (copies < IN_WORDS) return formatNumber(copies, copies < 9.95 && !whole ? 1 : 0, locale);
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumSignificantDigits: 3,
  }).format(copies);
}
