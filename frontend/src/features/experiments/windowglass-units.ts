/**
 * How the old pane's page writes lengths from a billionth of an atom to a
 * metre and times from a second to a hundred ages of the universe: the value,
 * its digits and its unit, with a power of ten where no usual unit fits.
 */

import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { YEAR_S } from "./simulate/windowglass";

export interface Amount {
  value: number;
  digits: number;
  unit: string;
}

const HOUR_S = 3600;
const DAY_S = 86_400;

/** A number too large or too small for a usual unit, in powers of ten of `unit`. */
export function powers(value: number, unit: string): Amount {
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)} ${unit}` };
}

/** A length in the unit that suits it. */
export function length(m: number): Amount {
  if (m >= 0.01) return { value: m * 100, digits: 1, unit: "cm" };
  if (m >= 1e-4) return { value: m * 1e3, digits: 2, unit: "mm" };
  if (m >= 1e-7) return { value: m * 1e6, digits: 2, unit: "µm" };
  if (m >= 1e-10) return { value: m * 1e9, digits: 2, unit: "nm" };
  if (m >= 1e-14) return { value: m * 1e12, digits: 2, unit: "pm" };
  return powers(m, "m");
}

/** A time in the unit that suits it; `words` are the reader's for days and years. */
export function duration(s: number, words: { days: string; years: string }): Amount {
  if (s < 60) return { value: s, digits: 1, unit: "s" };
  if (s < HOUR_S) return { value: s / 60, digits: 1, unit: "min" };
  if (s < 4 * DAY_S) return { value: s / HOUR_S, digits: 1, unit: "h" };
  if (s < YEAR_S) return { value: s / DAY_S, digits: 0, unit: words.days };
  if (s < 1e4 * YEAR_S) return { value: s / YEAR_S, digits: 0, unit: words.years };
  return powers(s / YEAR_S, words.years);
}

/** An amount as a line of text, its unit never on a line of its own. */
export function written({ value, digits, unit }: Amount, locale: string): string {
  return `${formatNumber(value, digits, locale)} ${unit}`.replaceAll(" ", "\u00a0");
}
