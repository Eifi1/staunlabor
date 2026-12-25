/**
 * How the page of the light that bounces like a ball writes its figures: they span eleven powers of ten, so the unit and
 * the decimals follow the value, three digits that count. No physics.
 */

import { formatNumber } from "@/shared/lib/format";

/** The decimals that leave a value three digits that count. */
export const decimals = (value: number) => (value > 0 ? Math.max(0, 2 - Math.floor(Math.log10(value))) : 0);

/** An energy in the unit that suits it, from millionths of an electronvolt to thousands. */
export function energyIn(ev: number): { value: number; unit: string; digits: number } {
  const [value, unit]: [number, string] =
    ev >= 1000
      ? [ev / 1000, "keV"]
      : ev >= 1 || ev === 0
        ? [ev, "eV"]
        : ev >= 1e-3
          ? [ev * 1e3, "meV"]
          : [ev * 1e6, "µeV"];
  return { value, unit, digits: Math.min(2, decimals(value)) };
}

export function energyText(ev: number, locale: string): string {
  const { value, unit, digits } = energyIn(ev);
  return `${formatNumber(value, digits, locale)} ${unit}`;
}

/** A wavelength, pm: a tenth where it is short, whole ones for visible light. */
export const waveText = (pm: number, locale: string) => `${formatNumber(pm, pm < 1000 ? 1 : 0, locale)} pm`;
