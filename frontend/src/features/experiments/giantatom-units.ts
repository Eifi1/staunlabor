/**
 * The giant atom's page's lengths, times, energies, frequencies and fields, each in the unit it reads best in, on three significant
 * digits: they span up to seventeen powers of ten.
 *
 * Apart from the views and the page because both use it; units only, no physics.
 */

interface Reading {
  value: number;
  digits: number;
  unit: string;
}

/** Each unit's size, the largest first. */
type Units = readonly (readonly [number, string])[];

const LENGTHS: Units = [
  [1, "m"],
  [1e-2, "cm"],
  [1e-3, "mm"],
  [1e-6, "µm"],
  [1e-9, "nm"],
];
const TIMES: Units = [
  [1e-6, "µs"],
  [1e-9, "ns"],
  [1e-12, "ps"],
  [1e-15, "fs"],
];
const ENERGIES: Units = [
  [1, "eV"],
  [1e-3, "meV"],
  [1e-6, "µeV"],
];
const FREQUENCIES: Units = [
  [1e15, "PHz"],
  [1e12, "THz"],
  [1e9, "GHz"],
  [1e6, "MHz"],
];
const FIELDS: Units = [
  [1e9, "GV/m"],
  [1e6, "MV/m"],
  [1e3, "kV/m"],
  [1, "V/m"],
  [1e-3, "mV/m"],
];

/** In the largest unit it fills, or in the smallest there is. */
function inUnits(units: Units, amount: number): Reading {
  const [size, unit] = units.find(([one]) => amount >= 0.9995 * one) ?? units[units.length - 1];
  const value = amount / size;
  return { value, digits: value < 9.995 ? 2 : value < 99.95 ? 1 : 0, unit };
}

export const lengthReading = (m: number) => inUnits(LENGTHS, m);
export const timeReading = (s: number) => inUnits(TIMES, s);
export const energyReading = (ev: number) => inUnits(ENERGIES, ev);
export const frequencyReading = (hz: number) => inUnits(FREQUENCIES, hz);
export const fieldReading = (vM: number) => inUnits(FIELDS, vM);
