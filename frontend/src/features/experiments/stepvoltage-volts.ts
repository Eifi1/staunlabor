/**
 * What the page of the lightning in the ground and its drawings share: from which span on feet are hooves, and how a voltage
 * is written: from under a volt to thousands of kilovolts, so in volts or kilovolts with about three digits. One place, or a
 * tile and the line beside it would round apart.
 */

import { formatNumber } from "@/shared/lib/format";

/** Above this span, m, the feet are a cow's hooves, in the words as in the drawing. */
export const HOOVES_M = 1;

/** The number, its digits and its unit, as a figure's tile takes them. */
export function volts(v: number): { value: number; digits: number; unit: string } {
  if (v < 999.5) return { value: v, digits: v > 0.05 && v < 9.95 ? 1 : 0, unit: "V" };
  const kilo = v / 1000;
  return { value: kilo, digits: kilo < 9.995 ? 2 : kilo < 99.95 ? 1 : 0, unit: "kV" };
}

/** The voltage as a reader would write it. */
export function voltsText(v: number, locale: string): string {
  const { value, digits, unit } = volts(v);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** A round voltage, 1, 2 or 5 times a power of ten, without needless digits: "0.5 V", "200 V", "10 kV". */
export function roundVoltsText(v: number, locale: string): string {
  const [value, unit] = v < 999 ? [v, "V"] : [v / 1000, "kV"];
  return `${formatNumber(value, value < 0.9 ? 1 : 0, locale)}\u00a0${unit}`;
}
