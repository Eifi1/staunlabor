/**
 * How seeing sharply writes its numbers: a power with its sign, a distance in
 * centimetres or metres. Shared by the page, its drawings and its charts.
 */

import { formatNumber } from "@/shared/lib/format";

/** Dioptres with their sign, a plus included: a glass's or the lens's. */
export function dioptres(value: number, digits: number, locale: string): string {
  // A lens almost at rest is at rest: no "+0.0" on the last of its way.
  const shown = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
  const text = formatNumber(shown, digits, locale);
  return shown > 0 ? `+${text}` : text;
}

/** A distance as one says it: centimetres below a metre. */
export function distance(metres: number, locale: string): string {
  return metres < 0.995 ? `${formatNumber(100 * metres, 0, locale)} cm` : `${formatNumber(metres, 1, locale)} m`;
}
