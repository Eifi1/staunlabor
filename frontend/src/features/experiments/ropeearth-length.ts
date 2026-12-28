/**
 * A length as a reader would say it, for the page of a rope round the Earth, whose lengths go from a tenth of a millimetre to the Sun's girth:
 * the unit that suits it, and one decimal where that is more than noise.
 */

import { formatNumber } from "@/shared/lib/format";

/** The number, its unit and its decimals. */
export function asLength(metres: number): { value: number; unit: string; digits: number } {
  if (metres < 0.01) return { value: 1000 * metres, unit: "mm", digits: 1 };
  if (metres < 1) return { value: 100 * metres, unit: "cm", digits: 1 };
  if (metres < 10_000) return { value: metres, unit: "m", digits: metres < 1000 ? 1 : 0 };
  return { value: metres / 1000, unit: "km", digits: metres < 1e6 ? 1 : 0 };
}

/** The same as words, with a space that never breaks. */
export function lengthText(metres: number, locale: string): string {
  const { value, unit, digits } = asLength(metres);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}
