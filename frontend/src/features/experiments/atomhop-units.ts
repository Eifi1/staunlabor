/**
 * The atoms' page's lengths and times in the unit each reads best in: from a nanometre to a metre, from a microsecond to half a year.
 *
 * Apart from the views and the page because both use it; units only, no physics.
 */

interface Reading {
  value: number;
  digits: number;
  unit: string;
}

const reading = (value: number, unit: string): Reading => ({ value, digits: value < 9.95 ? 1 : 0, unit });

/** A depth in nanometres, micrometres or millimetres. */
export function depthReading(mm: number): Reading {
  if (mm < 0.001) return reading(mm * 1e6, "nm");
  return mm < 1 ? reading(mm * 1000, "µm") : reading(mm, "mm");
}

/** The time units, the longest first, s. */
const TIMES = [
  [86400, "d"],
  [3600, "h"],
  [60, "min"],
  [1, "s"],
  [1e-3, "ms"],
] as const;

/** A time in the longest unit it fills. */
export function timeReading(seconds: number): Reading {
  const fits = TIMES.find(([length]) => seconds >= length);
  return fits ? reading(seconds / fits[0], fits[1]) : reading(seconds * 1e6, "µs");
}
