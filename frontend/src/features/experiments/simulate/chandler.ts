/**
 * The pole goes for a walk, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/chandler_wobble.py` (the
 * page's name is `chandler`): the free wobble and the yearly swing added, their beat, and the measured path of 1985 to 2005, held to
 * the engine by `simulate.test.ts`.
 *
 * Why here: the year runs on and the sliders answer at once. Closed forms, no time loop. Not ported: the page's start, which comes with
 * the defaults. A change to the model is made in Python first.
 */

import type { ChandlerRequest } from "@/shared/types/experiments";

/** `axial_precession.py`'s share of the bulge in the Earth's moment of inertia. */
const ELLIPTICITY = 0.003273763;
const SIDEREAL_D = 86_164.0905 / 86_400;
const YEAR_D = 365.25;
const MONTHS = 12;
const POLAR_RADIUS_M = 6_356_752.3;
const MAS_M = (POLAR_RADIUS_M * Math.PI) / 648_000_000;
export const FIRST_YEAR = 1985;
export const LAST_YEAR = 2005;
export const STEP_Y = 0.1;
export const MOST_YIELDING_PCT = 50;
export const MOST_CHANDLER_M = 8;
export const MOST_YEARLY_M = 4;
const CHANDLER_DEG = 69.9;
const YEARLY_DEG = 118.8;
const MIDDLE_MAS = [41.8, -322.8] as const;
const DRIFT_MAS = [0.44, -2.96] as const;
const LONGEST_BEAT_Y = 100;
/** IERS EOP C01 every tenth of a year from 1985.0: x (towards Greenwich) and y (towards 90° west) in turn, mas. */
const PATH_MAS = [
  44, 23, -78, 65, -184, 158, -198, 298, -140, 419, -45, 482, 76, 493, 182, 445, 228, 348, 227, 252, 187, 170, 99, 120,
  -5, 121, -76, 174, -104, 248, -72, 326, -16, 377, 40, 398, 85, 390, 123, 359, 146, 313, 130, 266, 110, 224, 73, 205,
  30, 198, -7, 207, -31, 236, -43, 273, -63, 319, -57, 371, -25, 412, 44, 433, 105, 428, 149, 378, 174, 322, 168, 252,
  140, 181, 66, 137, -49, 140, -138, 209, -161, 315, -118, 399, -28, 467, 84, 482, 170, 445, 238, 365, 259, 255, 218,
  147, 98, 83, -39, 87, -132, 163, -203, 276, -186, 412, -103, 524, 25, 574, 166, 542, 276, 440, 312, 310, 259, 180,
  157, 96, 25, 71, -103, 110, -194, 215, -214, 359, -149, 487, -28, 563, 119, 561, 217, 487, 261, 373, 247, 263, 182,
  168, 82, 120, -36, 127, -115, 203, -157, 291, -141, 383, -78, 460, 14, 506, 102, 494, 170, 444, 206, 361, 205, 266,
  157, 194, 63, 164, -5, 177, -64, 211, -91, 267, -99, 338, -82, 404, -41, 448, 11, 477, 99, 467, 157, 422, 184, 357,
  181, 281, 135, 211, 68, 172, -17, 179, -108, 232, -152, 321, -153, 417, -109, 495, -22, 547, 93, 555, 210, 497, 282,
  379, 273, 238, 191, 135, 67, 86, -68, 101, -175, 192, -223, 312, -196, 449, -102, 552, 40, 597, 182, 546, 269, 438,
  290, 296, 227, 171, 109, 97, -20, 95, -123, 157, -187, 264, -175, 397, -98, 498, 23, 536, 141, 504, 216, 430, 226,
  330, 190, 236, 104, 175, -4, 173, -81, 219, -114, 302, -108, 383, -65, 441, 18, 478, 98, 466, 149, 418, 156, 351, 140,
  296, 100, 253, 55, 241, 1, 248, -23, 282, -31, 312, -16, 345, 2, 371, 16, 383, 33, 378, 42, 378, 61, 373, 73, 357, 83,
  343, 98, 322, 109, 280, 82, 249, 26, 241, -36, 263, -78, 325, -74, 397, -33, 452, 44, 487, 138, 478, 216, 409, 253,
  305, 221, 200, 125, 133, 1, 121, -102, 181, -178, 291, -163, 407, -88, 513, 29, 554, 143, 534, 229, 458, 257, 349,
  236, 243, 152, 165, 23, 142, -89, 187, -148, 278, -156, 384, -94, 487, 2, 543, 135, 537, 232, 465, 265, 357, 227, 251,
  147, 174, 32, 154, -57, 193, -127, 269, -135, 375, -91, 459, -6, 511, 90, 515, 177, 471, 205, 389, 203, 307, 152, 239,
];

/** The engine's `Setup`: how far the Earth yields, in per cent of a liquid one, and the two swings' radii, m. */
export type Setup = ChandlerRequest;

/** The engine's `Place`: from the middle of the path, m. */
export interface Place {
  greenwich_m: number;
  east_m: number;
  distance_m: number;
}

/** The engine's `ChandlerFigures`. */
export interface ChandlerFigures {
  rigid_d: number;
  period_d: number;
  period_months: number;
  beat_y: number | null;
  widest_m: number;
  narrowest_m: number;
  widest_arcsec: number;
  miss_m: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function place(greenwich_m: number, east_m: number): Place {
  return { greenwich_m, east_m, distance_m: Math.hypot(greenwich_m, east_m) };
}

const periodD = (yielding_pct: number) => ((1 / ELLIPTICITY - 1) * SIDEREAL_D) / (1 - yielding_pct / 100);

function check(setup: Setup): void {
  const { yielding_pct, chandler_m, yearly_m } = setup;
  if (!(yielding_pct >= 0 && yielding_pct <= MOST_YIELDING_PCT))
    throw new Error("the Earth yields by 0 to 50 per cent");
  if (!(chandler_m >= 0 && chandler_m <= MOST_CHANDLER_M)) throw new Error("the free wobble is 0 to 8 m wide");
  if (!(yearly_m >= 0 && yearly_m <= MOST_YEARLY_M)) throw new Error("the yearly swing is 0 to 4 m wide");
}

/** The setup's pole at a moment of the path's years: two circles added. */
export function pole(setup: Setup, year: number): Place {
  check(setup);
  if (!(year >= FIRST_YEAR && year <= LAST_YEAR)) throw new Error("the path runs from 1985 to 2005");
  const since = year - FIRST_YEAR;
  const free = radians(CHANDLER_DEG) + (2 * Math.PI * since * YEAR_D) / periodD(setup.yielding_pct);
  const yearly = radians(YEARLY_DEG) + 2 * Math.PI * since;
  return place(
    setup.chandler_m * Math.cos(free) + setup.yearly_m * Math.cos(yearly),
    setup.chandler_m * Math.sin(free) + setup.yearly_m * Math.sin(yearly),
  );
}

/** The measured pole every tenth of a year, its middle and its drift taken off. */
function measured(): Place[] {
  const half = (LAST_YEAR - FIRST_YEAR) / 2;
  return Array.from({ length: PATH_MAS.length / 2 }, (_, k) => {
    const off = k * STEP_Y - half;
    return place(
      (PATH_MAS[2 * k] - MIDDLE_MAS[0] - DRIFT_MAS[0] * off) * MAS_M,
      (-PATH_MAS[2 * k + 1] - MIDDLE_MAS[1] - DRIFT_MAS[1] * off) * MAS_M,
    );
  });
}

/** The measured path, worked out once: it never changes. */
export const MEASURED: readonly Place[] = measured();

function missM(setup: Setup): number {
  const total = MEASURED.reduce((sum, seen, k) => {
    const here = pole(setup, FIRST_YEAR + k / 10);
    return sum + (here.greenwich_m - seen.greenwich_m) ** 2 + (here.east_m - seen.east_m) ** 2;
  }, 0);
  return Math.sqrt(total / MEASURED.length);
}

/** The periods, the beat, the circle's widest and narrowest, and how far the setup misses the measured path. */
export function figures(setup: Setup): ChandlerFigures {
  check(setup);
  const period = periodD(setup.yielding_pct);
  const apart = Math.abs(1 / period - 1 / YEAR_D) * YEAR_D;
  const widest = setup.chandler_m + setup.yearly_m;
  return {
    rigid_d: periodD(0),
    period_d: period,
    period_months: (period / YEAR_D) * MONTHS,
    beat_y: apart * LONGEST_BEAT_Y > 1 ? 1 / apart : null,
    widest_m: widest,
    narrowest_m: Math.abs(setup.chandler_m - setup.yearly_m),
    widest_arcsec: widest / MAS_M / 1000,
    miss_m: missM(setup),
  };
}
