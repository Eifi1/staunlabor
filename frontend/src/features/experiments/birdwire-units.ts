/**
 * A voltage, a current or a resistance with the prefix that suits it: on this page the same quantity runs from
 * millionths to thousands, and a fixed unit would print naught or a row of digits.
 */

import { formatNumber } from "@/shared/lib/format";

const PREFIXES = [
  { from: 1e3, sign: "k" },
  { from: 1, sign: "" },
  { from: 1e-3, sign: "m" },
  { from: 1e-6, sign: "µ" },
] as const;

/** The number, its digits and its unit apart, for a tile. */
export function scaled(value: number, unit: string): { value: number; digits: number; unit: string } {
  if (value === 0) return { value, digits: 0, unit };
  const { from, sign } = PREFIXES.find((p) => value >= p.from) ?? { from: 1e-9, sign: "n" };
  const shown = value / from;
  return { value: shown, digits: shown >= 100 ? 0 : shown >= 10 ? 1 : 2, unit: `${sign}${unit}` };
}

/** The same as one word, a non-breaking space before the unit. */
export function quantity(value: number, unit: string, locale: string): string {
  const s = scaled(value, unit);
  return `${formatNumber(s.value, s.digits, locale)}\u00a0${s.unit}`;
}
