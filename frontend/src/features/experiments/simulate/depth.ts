/**
 * The depth amplifier, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/depth_amplifier.py` — the angle
 * between the lines of sight, the distance and the size the brain reads from
 * it, how far stereo vision reaches and the smallest depth it sees — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader slides the mirrors apart and the scene's things nearer
 * and farther with a finger, and every readout, both drawings and the chart
 * follow each step. Closed forms, no route; a change to the model is made in
 * Python first.
 */

export const EYES_M = 0.065;
export const ARCSEC_RAD = Math.PI / 648_000;
export const BASE_MIN_M = EYES_M;
export const BASE_MAX_M = 3.0;
export const ACUITY_MIN_ARCSEC = 5.0;
export const ACUITY_MAX_ARCSEC = 300.0;
export const NEAREST_M = 2.0;
export const FARTHEST_M = 50_000.0;
export const KINDS = ["post", "tree", "house", "tower", "mountain"] as const;
export const CURVE_LOW = 0.0;
export const CURVE_HIGH = 5.0;
export const CURVE_PER_DECADE = 12;
export const REACH_POINTS = 41;

export type Kind = (typeof KINDS)[number];

/** The engine's `Thing`: what it is, how far away, how tall, m. */
export interface Thing {
  kind: Kind;
  distance_m: number;
  height_m: number;
}

/** The engine's `Device`: the viewpoints' distance, m, and the stereoacuity, ″. */
export interface Device {
  base_m: number;
  acuity_arcsec: number;
}

/** The engine's `Seen`: one thing through the mirrors and with the eyes alone. */
export interface Seen {
  kind: Kind;
  distance_m: number;
  height_m: number;
  vergence_rad: number;
  eyes_vergence_rad: number;
  seen_distance_m: number;
  seen_height_m: number;
  step_m: number;
  eyes_step_m: number;
  stands_out: boolean;
  eyes_stand_out: boolean;
}

/** The engine's `DepthFigures`. */
export interface DepthFigures {
  scale: number;
  farthest_m: number;
  eyes_farthest_m: number;
  things: Seen[];
}

export function acuityRad(acuityArcsec: number): number {
  return acuityArcsec * ARCSEC_RAD;
}

/** The angle between the two lines of sight to an object straight ahead, `2·atan(b/(2D))`. */
export function vergenceRad(baseM: number, distanceM: number): number {
  if (baseM <= 0 || distanceM <= 0) throw new RangeError("the base and the distance are more than nothing");
  return 2 * Math.atan(baseM / (2 * distanceM));
}

/** How large the world seems against how large it is, `e/b`. */
export function scale(baseM: number): number {
  return EYES_M / baseM;
}

/** Where the brain puts an object: `e/(2·tan(γ/2))`, which is `D·e/b`. */
export function seenDistanceM(baseM: number, distanceM: number): number {
  return EYES_M / (2 * Math.tan(vergenceRad(baseM, distanceM) / 2));
}

/** How tall the brain takes a thing to be: `h·D_s/D`. */
export function seenHeightM(baseM: number, thing: Thing): number {
  return (thing.height_m * seenDistanceM(baseM, thing.distance_m)) / thing.distance_m;
}

/** The farthest an object stands out from the horizon: `b/(2·tan(η/2))`. */
export function farthestM(baseM: number, acuityArcsec: number): number {
  return baseM / (2 * Math.tan(acuityRad(acuityArcsec) / 2));
}

/** The narrowest base at which an object this far away stands out: `2·D·tan(η/2)`. */
export function baseForM(distanceM: number, acuityArcsec: number): number {
  return 2 * distanceM * Math.tan(acuityRad(acuityArcsec) / 2);
}

/** How much nearer a second object must stand to be seen in front: `D − b/(2·tan((γ + η)/2))`. */
export function stepM(baseM: number, acuityArcsec: number, distanceM: number): number {
  const angle = vergenceRad(baseM, distanceM) + acuityRad(acuityArcsec);
  if (angle >= Math.PI) throw new RangeError("no object stands near enough to be seen in front");
  return distanceM - baseM / (2 * Math.tan(angle / 2));
}

export function seen(device: Device, thing: Thing): Seen {
  const acuity = acuityRad(device.acuity_arcsec);
  const through = vergenceRad(device.base_m, thing.distance_m);
  const eyes = vergenceRad(EYES_M, thing.distance_m);
  return {
    kind: thing.kind,
    distance_m: thing.distance_m,
    height_m: thing.height_m,
    vergence_rad: through,
    eyes_vergence_rad: eyes,
    seen_distance_m: seenDistanceM(device.base_m, thing.distance_m),
    seen_height_m: seenHeightM(device.base_m, thing),
    step_m: stepM(device.base_m, device.acuity_arcsec, thing.distance_m),
    eyes_step_m: stepM(EYES_M, device.acuity_arcsec, thing.distance_m),
    stands_out: through >= acuity,
    eyes_stand_out: eyes >= acuity,
  };
}

export function figures(device: Device, scene: readonly Thing[]): DepthFigures {
  return {
    scale: scale(device.base_m),
    farthest_m: farthestM(device.base_m, device.acuity_arcsec),
    eyes_farthest_m: farthestM(EYES_M, device.acuity_arcsec),
    things: scene.map((thing) => seen(device, thing)),
  };
}

/** The disparity against the horizon over distance: the distances, m, and
 *  the angle through the mirrors and with the eyes alone, ″. */
export function disparityCurve(baseM: number): [number[], number[], number[]] {
  const count = Math.round((CURVE_HIGH - CURVE_LOW) * CURVE_PER_DECADE);
  const distances = Array.from({ length: count + 1 }, (_, k) => 10 ** (CURVE_LOW + k / CURVE_PER_DECADE));
  const through = distances.map((d) => vergenceRad(baseM, d) / ARCSEC_RAD);
  const eyes = distances.map((d) => vergenceRad(EYES_M, d) / ARCSEC_RAD);
  return [distances, through, eyes];
}

/** How far stereo vision reaches against the base: the bases, m, evenly on a
 *  log scale, and the farthest each tells from the horizon, m. */
export function reachCurve(acuityArcsec: number): [number[], number[]] {
  const ratio = BASE_MAX_M / BASE_MIN_M;
  const bases = Array.from({ length: REACH_POINTS }, (_, k) => BASE_MIN_M * ratio ** (k / (REACH_POINTS - 1)));
  return [bases, bases.map((b) => farthestM(b, acuityArcsec))];
}
