/**
 * How the faint smell's page writes its very large and very small numbers: an amount, a length, a count of molecules. The
 * numbers themselves are the port's (`simulate/faintsmell.ts`).
 */

import { formatNumber, formatSig } from "@/shared/lib/format";

/** A value ready to be shown: with its unit and its decimals. */
interface Shown {
  value: number;
  digits: number;
  unit: string;
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** From a million on a count is said in words, from a thousand million million on as a power of ten. */
const WORDS = 1e6;
const POWERS = 1e15;

/** "10¹²". */
export const powerOfTen = (n: number) => `10${[...String(n)].map((d) => SUPERSCRIPTS[Number(d)]).join("")}`;

/** `value` in the first of the units it is at least one of, else in the last: to two digits below ten, whole above. */
function inUnits(value: number, units: ReadonlyArray<readonly [string, number]>): Shown {
  // A power of ten a rounding short of its unit counts as the unit.
  const [unit, size] = units.find(([, s]) => value >= s * (1 - 1e-9)) ?? units[units.length - 1];
  const here = value / size;
  return { value: here, digits: here < 9.95 && Math.abs(here - Math.round(here)) > 0.05 ? 1 : 0, unit };
}

export const amount = (g: number) =>
  inUnits(g, [
    ["g", 1],
    ["mg", 1e-3],
    ["µg", 1e-6],
    ["ng", 1e-9],
    ["pg", 1e-12],
  ]);

export const length = (um: number) =>
  inUnits(um, [
    ["cm", 1e4],
    ["mm", 1e3],
    ["µm", 1],
    ["nm", 1e-3],
  ]);

/** "1.1 µg", the number and its unit held together. */
export const written = ({ value, digits, unit }: Shown, locale: string) =>
  `${formatNumber(value, digits, locale)}\u00a0${unit}`;

/** A count for a tile: whole below ten thousand, else its first digits with a power of ten as the unit. */
export function molecules(n: number): Shown {
  if (n < 1e4) return { value: n, digits: 0, unit: "" };
  const power = Math.floor(Math.log10(n));
  return { value: n / 10 ** power, digits: 1, unit: `·${powerOfTen(power)}` };
}

/** A count to three digits: "1940", "42.8 billion", "2.7·10¹⁷". */
export function count(n: number, locale: string): string {
  if (n >= POWERS) {
    const { value, digits, unit } = molecules(n);
    return `${formatNumber(value, digits, locale)}${unit}`;
  }
  if (n < WORDS) return formatSig(n, locale, 3);
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumSignificantDigits: 3,
  }).format(n);
}
