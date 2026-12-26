/**
 * How the endless shore's page writes its lengths, from far below an atom to far beyond the Moon. The numbers themselves are the
 * port's (`simulate/kochisland.ts`).
 */

import { formatNumber } from "@/shared/lib/format";

/** A length ready to be shown: with its unit and its decimals. */
interface Shown {
  value: number;
  digits: number;
  unit: string;
}

/** The units and their size in mm; up to `MOST_KM` and down to `LEAST_NM` they do without a power of ten. */
const UNITS = [
  ["km", 1e6],
  ["m", 1e3],
  ["mm", 1],
  ["µm", 1e-3],
  ["nm", 1e-6],
] as const;
const MOST_KM = 1e6;
const LEAST_NM = 1e-3;

const SUPERSCRIPTS: Readonly<Record<string, string>> = {
  "-": "⁻",
  ...Object.fromEntries([..."⁰¹²³⁴⁵⁶⁷⁸⁹"].map((sign, n) => [String(n), sign])),
};
const powerOfTen = (n: number) => `10${[...String(n)].map((sign) => SUPERSCRIPTS[sign]).join("")}`;

/** The decimals that leave three digits standing. */
const digitsOf = (value: number) => Math.max(0, 2 - Math.floor(Math.log10(value)));

/** `value` of a unit as a number from 1 to 10 and a power of ten. */
function inPowers(value: number, unit: string): Shown {
  const power = Math.floor(Math.log10(value));
  return { value: value / 10 ** power, digits: 2, unit: `·${powerOfTen(power)} ${unit}` };
}

/** A length in the first unit it is at least one of, to three digits. */
export function length(mm: number): Shown {
  if (mm >= MOST_KM * 1e6) return inPowers(mm / 1e6, "km");
  if (mm < LEAST_NM * 1e-6) return inPowers(mm / 1e3, "m");
  const [unit, size] = UNITS.find(([, one]) => mm >= one) ?? UNITS[UNITS.length - 1];
  return { value: mm / size, digits: digitsOf(mm / size), unit };
}

/** "253 mm", "7.30·10¹¹ km": the number and its unit held together. */
export function written(mm: number, locale: string): string {
  const { value, digits, unit } = length(mm);
  const gap = unit.startsWith("·") ? "" : "\u00a0";
  return `${formatNumber(value, digits, locale)}${gap}${unit.replace(" ", "\u00a0")}`;
}
