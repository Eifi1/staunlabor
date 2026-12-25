/**
 * What the rope into space's page and drawings share: the four materials to choose from, and how a figure that may have
 * thirty digits is written.
 */

import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";

/** Steel wire, Kevlar and the hoped-for nanotubes as in Aravind's Table II; the nanotube bundles as Bai and others
 *  measured them in 2018. GPa and kg/m³. */
export const MATERIALS: { key: string; strength_gpa: number; density: number }[] = [
  { key: "steel", strength_gpa: 5, density: 7900 },
  { key: "kevlar", strength_gpa: 3.6, density: 1440 },
  { key: "bundle", strength_gpa: 43, density: 1300 },
  { key: "hoped", strength_gpa: 130, density: 1300 },
];

/** A figure ready for a tile: its number, its digits, and its unit with a power of ten before it where it is vast. */
export interface Amount {
  value: number;
  digits: number;
  unit: string;
}

export function amount(value: number, unit: string): Amount {
  if (value < 1e6) return { value, digits: value < 100 ? 1 : 0, unit };
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)} ${unit}`.trimEnd() };
}

/** A rope's thickness: millimetres up to ten metres, metres beyond. */
export function thickness(metres: number): Amount {
  return metres < 10 ? { ...amount(1000 * metres, "mm"), digits: metres < 0.01 ? 2 : 0 } : amount(metres, "m");
}

export function written({ value, digits, unit }: Amount, locale: string): string {
  return `${formatNumber(value, digits, locale)} ${unit}`.trimEnd();
}
