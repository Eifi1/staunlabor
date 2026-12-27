/**
 * How the plucked and touched string's page writes a place on the string and how much larger than life it draws the string:
 * shared by the page and its drawings, apart from both so that each file exports components alone.
 */

import { formatNumber } from "@/shared/lib/format";
import { swingM } from "./simulate/pluck";
import { dampingPerS, figures, HEIGHT_M, PARTIALS, type Setup } from "./simulate/pluckpoint";

/** The string is drawn this many times higher than it moves, against its length. */
export const TALLER = 36;
/** The drawing's magnifications on top of that. */
const ZOOMS = [10, 5, 2] as const;

/** A share as a reader would say it: "1/3" where one of the partials counted has a node there, else in per cent. */
export function shareText(share: number, locale: string): string {
  for (let parts = 2; parts <= PARTIALS; parts++) {
    const k = Math.round(share * parts);
    if (Math.abs(share * parts - k) < 1e-9) return `${k}/${parts}`;
  }
  return `${formatNumber(share * 100, 1, locale)}\u00a0%`;
}

/** How many times larger the string is drawn: what the finger leaves of it swings a fraction of a millimetre. The furthest the
 *  partials can swing together, less what the finger has taken, stays within the drawing; a string it silences is not enlarged. */
export function zoomOf(setup: Setup, touchedS: number): number {
  if (figures(setup).left.length === 0) return 1;
  const pluck = { at: setup.pluck_at, height_m: HEIGHT_M, stop: 1 };
  let most = 0;
  for (let n = 1; n <= PARTIALS; n++) {
    most += Math.abs(swingM(pluck, n)) * Math.exp(-dampingPerS(n, setup.touch_at) * touchedS);
  }
  return ZOOMS.find((zoom) => zoom * most <= HEIGHT_M) ?? 1;
}
