/**
 * Saturn's rings, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/saturn_rings.py`, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the pieces go round sixty times a second under the reader's hand. Closed forms, no time steps. A change to the model is made
 * in Python first.
 */

export type Kind = "pieces" | "disc";

const GM = 3.7931e16;
export const SATURN_KM = 60_268;
const SATURN_H = 10.656;
const NEAREST_KM = 1.2055e9;
export const INNER_KM = 74_658;
export const OUTER_KM = 136_780;
const MIDDLE_KM = (INNER_KM + OUTER_KM) / 2;
export const PAPER_MM = 0.1;
const BOUNCE = 0.45;
const TILT_DEG = 1;
export const LAST_H = 48;

export const RADIUS_KM = [75_000, 136_500] as const;
export const LOOK_DEG = [0, 90] as const;
export const THICK_M = [5, 30] as const;
export const MODEL_KM = [0.1, 3] as const;

/** The engine's `Setup`. */
export interface Setup {
  kind: Kind;
  radius_km: number;
  look_deg: number;
  thick_m: number;
  model_km: number;
}

/** The engine's `RingFigures`. */
export interface RingFigures {
  speed_km_s: number;
  sight_km_s: number;
  round_h: number;
  inner_km_s: number;
  outer_km_s: number;
  ahead_rounds: number;
  ball_km_s: number;
  opening_km: number;
  model_mm: number;
  paper_km: number;
  sheet_from_km: number;
  bob_mm_s: number;
  knocks: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's refusals, `Setup.__post_init__`. */
function check(setup: Setup): void {
  if (setup.kind !== "pieces" && setup.kind !== "disc") throw new RangeError("the ring is of pieces or one disc");
  if (!within(setup.radius_km, RADIUS_KM)) {
    throw new RangeError("the piece goes round 75,000 to 136,500 km from the middle");
  }
  if (!within(setup.look_deg, LOOK_DEG)) throw new RangeError("one looks down at 0 to 90 degrees");
  if (!within(setup.thick_m, THICK_M)) throw new RangeError("the ring is 5 to 30 m thick");
  if (!within(setup.model_km, MODEL_KM)) throw new RangeError("the model is 0.1 to 3 km wide");
}

/** Radians a second: a piece's own, or the disc's, which is that of its middle radius. */
const rate = (kind: Kind, radiusKm: number) => Math.sqrt(GM / (1000 * (kind === "disc" ? MIDDLE_KM : radiusKm)) ** 3);

export const speedKmS = (kind: Kind, radiusKm: number) => radiusKm * rate(kind, radiusKm);

/** How far round a place in the ring has come, degrees. */
export const turnedDeg = (kind: Kind, radiusKm: number, hours: number) => degrees(3600 * hours * rate(kind, radiusKm));

/** Of the height it started with, how high a piece is after so many degrees of its way: a knock at each crossing of the plane. */
export const heightShare = (deg: number) => BOUNCE ** Math.floor(deg / 180) * Math.abs(Math.sin(radians(deg)));

function knocksTo(radiusKm: number, thickM: number): number {
  const start = 1000 * radiusKm * Math.sin(radians(TILT_DEG));
  let count = 0;
  while (start * heightShare(180 * count + 90) > thickM / 2) count++;
  return count;
}

export function figures(setup: Setup): RingFigures {
  check(setup);
  const { kind, radius_km: radius, thick_m: thick } = setup;
  const look = radians(setup.look_deg);
  const speed = speedKmS(kind, radius);
  return {
    speed_km_s: speed,
    sight_km_s: speed * Math.cos(look),
    round_h: 360 / turnedDeg(kind, radius, 1),
    inner_km_s: speedKmS(kind, INNER_KM),
    outer_km_s: speedKmS(kind, OUTER_KM),
    ahead_rounds: (turnedDeg(kind, INNER_KM, LAST_H) - turnedDeg(kind, OUTER_KM, LAST_H)) / 360,
    ball_km_s: ((2 * Math.PI * SATURN_KM) / (3600 * SATURN_H)) * Math.cos(look),
    opening_km: 2 * OUTER_KM * Math.sin(look),
    model_mm: (1000 * thick * setup.model_km) / (2 * OUTER_KM),
    paper_km: (2 * OUTER_KM * PAPER_MM) / (1000 * thick),
    sheet_from_km: (NEAREST_KM * PAPER_MM) / (1000 * thick),
    bob_mm_s: (1000 * rate("pieces", radius) * thick) / 2,
    knocks: knocksTo(radius, thick),
  };
}
