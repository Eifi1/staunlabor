/**
 * The magnet on the sun, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/zeeman_splitting.py` —
 * the field at a place on the slit, how far it moves a line's parts, how the gas blurs them, the light around the line, how
 * many dark lines stand out, and the field read back from a distance — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves a slider and the spectrum follows at once. No route. A change to the model is made in Python
 * first.
 */

export type Line = "fe6302" | "fe5250" | "fe15648" | "fe5434";
export type Filter = "none" | "one" | "other";

const ELECTRON_KG = 9.1093837139e-31;
const UNIT_KG = 1.66053906892e-27;
const CHARGE_C = 1.602176634e-19;
const LIGHT_M_S = 299_792_458.0;
const BOLTZMANN_J_K = 1.380649e-23;
const IRON_U = 55.845;

export const LINE_NM: Record<Line, number> = {
  fe6302: 630.24932,
  fe5250: 525.02086,
  fe15648: 1564.8514,
  fe5434: 543.45232,
};
export const LINE_G: Record<Line, number> = { fe6302: 2.5, fe5250: 3.0, fe15648: 3.0, fe5434: 0.0 };
const LINE_DEPTH: Record<Line, number> = { fe6302: 0.656, fe5250: 0.715, fe15648: 0.3, fe5434: 0.86 };
export const WINDOW_PM: Record<Line, number> = { fe6302: 45.0, fe5250: 45.0, fe15648: 250.0, fe5434: 45.0 };
const FILTER: Record<Filter, number> = { none: 0.0, one: 1.0, other: -1.0 };

export const FIELD_T = [0.0, 0.65] as const;
export const ANGLE_DEG = [0.0, 180.0] as const;
export const KELVIN = [3000.0, 6000.0] as const;
export const MOTION_KM_S = [0.0, 5.0] as const;
export const ACROSS = [-1.5, 1.5] as const;

const STANDS_OUT = 0.02;
const POINTS = 601;

/** The engine's `Spot`: the line, the field in the middle and its angle, the gas's heat and unrest, the place, the filter. */
export interface Spot {
  line: Line;
  field_t: number;
  angle_deg: number;
  kelvin: number;
  motion_km_s: number;
  across: number;
  filter: Filter;
}

/** The engine's `Spot.__post_init__`: the same bounds, the same refusals. */
function checkSpot(spot: Spot): void {
  if (!(spot.line in LINE_NM)) throw new Error("the line is one of the four of iron");
  if (!(spot.filter in FILTER)) throw new Error("the filter is none, one or other");
  const bounds: [number, readonly [number, number], string][] = [
    [spot.field_t, FIELD_T, "the field is 0 to 0.65 T"],
    [spot.angle_deg, ANGLE_DEG, "the angle is 0 to 180 degrees"],
    [spot.kelvin, KELVIN, "the gas is 3000 to 6000 K hot"],
    [spot.motion_km_s, MOTION_KM_S, "the other unrest is 0 to 5 km/s"],
    [spot.across, ACROSS, "the slit reaches 1.5 radii to either side"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
  }
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function perTeslaPm(line: Line): number {
  const perMetre = CHARGE_C / (4 * Math.PI * ELECTRON_KG * LIGHT_M_S);
  return perMetre * LINE_G[line] * (LINE_NM[line] * 1e-9) ** 2 * 1e12;
}

function fieldHere(spot: Spot): number {
  return Math.abs(spot.across) <= 1 ? spot.field_t / (1 + spot.across ** 2) : 0;
}

export function shiftPm(spot: Spot): number {
  return perTeslaPm(spot.line) * fieldHere(spot);
}

export function widthPm(spot: Spot): number {
  const heat = (2 * BOLTZMANN_J_K * spot.kelvin) / (IRON_U * UNIT_KG);
  return (LINE_NM[spot.line] * 1000 * Math.sqrt(heat + (spot.motion_km_s * 1000) ** 2)) / LIGHT_M_S;
}

export function light(spot: Spot, offsetPm: number): number {
  const cos = Math.cos(radians(spot.angle_deg));
  const [shift, width, sense] = [shiftPm(spot), widthPm(spot), FILTER[spot.filter]];
  const part = (centre: number) => Math.exp(-(((offsetPm - centre) / width) ** 2));
  const middle = ((1 - cos ** 2) / 2) * part(0);
  const red = ((1 + cos ** 2) / 4 + (sense * cos) / 2) * part(shift);
  const blue = ((1 + cos ** 2) / 4 - (sense * cos) / 2) * part(-shift);
  return 1 - LINE_DEPTH[spot.line] * (middle + red + blue);
}

function linesSeen(spot: Spot): number {
  const window = WINDOW_PM[spot.line];
  let [seen, falling, turn] = [0, false, 1];
  for (let k = 0; k < POINTS; k += 1) {
    const now = light(spot, -window + (2 * window * k) / (POINTS - 1));
    if (falling) {
      turn = Math.min(turn, now);
      if (now >= turn + STANDS_OUT) [seen, falling, turn] = [seen + 1, false, now];
    } else {
      turn = Math.max(turn, now);
      if (now <= turn - STANDS_OUT) [falling, turn] = [true, now];
    }
  }
  return seen;
}

export function rulerT(line: Line, apartPm: number): number | null {
  if (!(line in LINE_NM)) throw new Error("the line is one of the four of iron");
  if (!(Number.isFinite(apartPm) && apartPm >= 0)) throw new Error("the distance is a number from naught");
  const perTesla = perTeslaPm(line);
  return perTesla ? apartPm / (2 * perTesla) : null;
}

/** The engine's `ZeemanFigures`. */
export interface ZeemanFigures {
  here_t: number;
  apart_pm: number;
  wide_pm: number;
  seen: number;
  jump_pm: number;
  parts_from_t: number | null;
}

export function figures(spot: Spot): ZeemanFigures {
  checkSpot(spot);
  const [shift, width] = [shiftPm(spot), widthPm(spot)];
  return {
    here_t: fieldHere(spot),
    apart_pm: 2 * shift,
    wide_pm: 2 * Math.sqrt(Math.log(2)) * width,
    seen: linesSeen(spot),
    jump_pm: 2 * shift * Math.cos(radians(spot.angle_deg)),
    parts_from_t: rulerT(spot.line, Math.SQRT2 * width),
  };
}
