/**
 * How the page about antimatter writes its numbers, which span twenty-two powers of ten: a mass, an energy in watt hours, a time, a large count. The
 * numbers themselves are the port's (`simulate/antimatter.ts`).
 */

import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";

const NBSP = "\u00a0";

/** A value ready to be shown: with its unit and its decimals. */
interface Shown {
  value: number;
  digits: number;
  unit: string;
}

type Units = ReadonlyArray<readonly [string, number]>;

/** `value` in the first of the units it is at least one of, else in the last; a decimal below a hundred, unless it is naught. */
function inUnits(value: number, units: Units): Shown {
  // A power of ten a rounding short of its unit counts as the unit.
  const [unit, size] = units.find(([, s]) => value >= s * (1 - 1e-9)) ?? units[units.length - 1];
  const here = value / size;
  return { value: here, digits: here < 99.95 && Math.abs(here - Math.round(here)) > 0.005 ? 1 : 0, unit };
}

const MASSES: Units = [
  ["g", 1],
  ["mg", 1e-3],
  ["µg", 1e-6],
  ["ng", 1e-9],
  ["pg", 1e-12],
];
const ENERGIES: Units = [
  ["GWh", 3.6e12],
  ["MWh", 3.6e9],
  ["kWh", 3.6e6],
  ["Wh", 3600],
  ["mWh", 3.6],
];
const DAY = 86400;
/** The words come from the page's `units`, the symbols stand for themselves. */
const TIMES: Units = [
  ["years", 365.25 * DAY],
  ["days", DAY],
  ["h", 3600],
  ["min", 60],
  ["s", 1],
  ["ms", 1e-3],
  ["µs", 1e-6],
  ["ns", 1e-9],
];

export const energy = (joules: number) => inUnits(joules, ENERGIES);
export const time = (seconds: number) => inUnits(seconds, TIMES);

/** The number and its unit held together. */
export const written = ({ value, digits, unit }: Shown, locale: string) =>
  `${formatNumber(value, digits, locale)}${NBSP}${unit}`;

/** A mass: "5.9 pg", or "1.5·10⁻²² g" where no unit reaches. */
export function massText(grams: number, locale: string): string {
  if (grams >= 0.99e-12) return written(inUnits(grams, MASSES), locale);
  const { mantissa, exponent } = splitPowerOfTen(grams);
  return `${formatNumber(mantissa, 1, locale)}·10${superscriptNumber(exponent)}${NBSP}g`;
}

/** A large number for a tile: whole from a hundred on, from ten thousand on its first digits with a power of ten before the unit. */
export function large(value: number, unit: string): Shown {
  if (value < 1e4) return { value, digits: value < 99.95 ? 1 : 0, unit };
  const { mantissa, exponent } = splitPowerOfTen(value);
  return { value: mantissa, digits: 1, unit: `·10${superscriptNumber(exponent)}${NBSP}${unit}` };
}
