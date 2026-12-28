/**
 * The quakes' figures as a reader would say them, for the page of the magnitudes: energies from megawatt-hours to terawatt-hours, slips from
 * centimetres to metres, and as many decimals as say something.
 */

import { formatNumber, formatSig } from "@/shared/lib/format";

/** A number with its unit and its decimals, as a tile takes it. */
interface Said {
  value: number;
  unit: string;
  digits: number;
}

/** About three digits: 554, 17.5, 1.60, 0.051. */
function digitsFor(value: number): number {
  if (value >= 100) return 0;
  if (value >= 10) return 1;
  return value >= 0.1 ? 2 : 3;
}

const said = (value: number, unit: string): Said => ({ value, unit, digits: digitsFor(value) });

/** An energy in joules as the electricity it would be. */
export function asEnergy(joules: number): Said {
  const megawattHours = joules / 3.6e9;
  if (megawattHours < 1000) return said(megawattHours, "MWh");
  if (megawattHours < 1e6) return said(megawattHours / 1000, "GWh");
  return said(megawattHours / 1e6, "TWh");
}

/** How far a fault slips. */
export function asSlip(metres: number): Said {
  return metres < 1 ? said(100 * metres, "cm") : said(metres, "m");
}

/** A fault's area. */
export function asArea(squareMetres: number): Said {
  return said(squareMetres / 1e6, "km²");
}

/** How many quakes a year. */
export function asYearly(count: number): Said {
  return said(count, "");
}

/** How many times: 10, 31.6, 1,000 or 22,387. */
export function times(ratio: number, locale: string): string {
  return ratio < 1000 ? formatSig(ratio, locale, 3) : formatNumber(ratio, 0, locale);
}

/** The number and its unit as words, with a space that never breaks. */
export function words({ value, unit, digits }: Said, locale: string): string {
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}
