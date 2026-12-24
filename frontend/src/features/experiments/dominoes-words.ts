/**
 * How the dominoes' page writes sizes that run from millimetres to kilometres and energies that run
 * over twenty powers of ten: a value, its digits and its unit, for a tile or for a sentence.
 */

import { formatNumber } from "@/shared/lib/format";

export interface Quantity {
  value: number;
  digits: number;
  unit: string;
}

const RAISED: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴" };
const RAISED_ON: Record<string, string> = { "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

/** `10⁻⁸`, its exponent in raised figures. */
export const powerOfTen = (exponent: number) =>
  `10${[...String(exponent)].map((c) => RAISED[c] ?? RAISED_ON[c]).join("")}`;

/** Two decimals under ten, one under a hundred, none above. */
const digitsOf = (value: number) => (value < 10 ? 2 : value < 100 ? 1 : 0);

/** A stone's height: in mm under 10 cm, in m to a kilometre, in km above. */
export function sizeOf(metres: number): Quantity {
  if (metres < 0.1) return { value: metres * 1000, digits: metres < 0.01 ? 1 : 0, unit: "mm" };
  const value = metres < 1000 ? metres : metres / 1000;
  return { value, digits: digitsOf(value), unit: metres < 1000 ? "m" : "km" };
}

/** A stone's mass: in g under a kilogram, in kg to ten tonnes, in t above. */
export function massOf(kg: number): Quantity {
  if (kg < 1) return { value: kg * 1000, digits: digitsOf(kg * 1000), unit: "g" };
  const value = kg < 10_000 ? kg : kg / 1000;
  if (value >= 1e6) return powerOf(value, "t");
  return { value, digits: digitsOf(value), unit: kg < 10_000 ? "kg" : "t" };
}

/** A value as a figure times a power of ten: `2.1` and `· 10¹⁰`. */
export function powerOf(value: number, unit = ""): Quantity {
  const exponent = Math.floor(Math.log10(value));
  const figure = value / 10 ** exponent;
  // 9.97 would be written "10.0 · 10⁴".
  const over = figure >= 9.95;
  const power = `· ${powerOfTen(over ? exponent + 1 : exponent)}`;
  return { value: over ? figure / 10 : figure, digits: 1, unit: unit ? `${power} ${unit}` : power };
}

export const written = ({ value, digits, unit }: Quantity, locale: string) =>
  `${formatNumber(value, digits, locale)} ${unit}`;
