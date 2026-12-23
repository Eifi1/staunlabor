/**
 * The camera, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/depth_of_field.py` — the hole, the discs by
 * rays with the glass in and out, the Airy disc, the limits of what counts as sharp, the
 * best stop and the time — held to it by `simulate.test.ts`.
 *
 * Why here: the picture follows the sliders. A change to the model is made in Python first.
 */

export type Camera = "large" | "phone";
export type Glass = "in" | "out";

export const WAVE_MM = 0.55e-3;
export const AIRY = 2.44;
export const FRAME_MM = [36, 24] as const;
export const SMALLER: Record<Camera, number> = { large: 1, phone: 6 };
export const GLASS: readonly Glass[] = ["in", "out"];
export const FRONT_M = 1.2;
export const FACE_M = 2.0;
export const LAMPS_M = 30.0;
export const FIRST_S = 0.001;
export const STOPS = [1, 16] as const;

/** The engine's `Shot`. */
export interface Shot {
  camera: Camera;
  glass: Glass;
  focal_mm: number;
  stop: number;
  focus_m: number;
  back_m: number;
  sharp_mm: number;
}

/** The engine's `Spot`. */
export interface Spot {
  distance_m: number;
  meets_mm: number | null;
  ray_mm: number;
  blur_mm: number;
}

/** The engine's `CameraFigures`. */
export interface CameraFigures {
  focal_mm: number;
  number: number;
  hole_mm: number;
  image_mm: number;
  sharp_mm: number;
  airy_mm: number;
  spots: Spot[];
  hyperfocal_m: number | null;
  near_m: number | null;
  far_m: number | null;
  best_number: number | null;
  best_mm: number | null;
  time_s: number;
  light: number;
  equal_number: number;
}

/** The engine's `Shot.__post_init__`: the same bounds, the same refusals. */
function checkShot(shot: Shot): void {
  if (!(shot.camera in SMALLER)) throw new Error(`the camera is one of ${Object.keys(SMALLER).join(", ")}`);
  if (!GLASS.includes(shot.glass)) throw new Error("the glass is in or out");
  if (!(Number.isInteger(shot.stop) && shot.stop >= STOPS[0] && shot.stop <= STOPS[1])) {
    throw new Error(`the stop is a whole one, ${STOPS[0]} to ${STOPS[1]}`);
  }
  const bounds: [string, number, number, number][] = [
    ["the focal length in mm", shot.focal_mm, 20, 135],
    ["the focus in metres", shot.focus_m, 0.7, 100],
    ["the place behind in metres", shot.back_m, 1, 100],
    ["the widest sharp spot in mm", shot.sharp_mm, 0.01, 0.1],
  ];
  for (const [name, value, least, most] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

const focalMm = (shot: Shot) => shot.focal_mm / SMALLER[shot.camera];

/** The f-number: √2 a stop, marked rounded on a lens. */
export function fNumber(stop: number): number {
  return 2 ** (stop / 2);
}

const holeMm = (shot: Shot) => focalMm(shot) / fNumber(shot.stop);

function imageMm(shot: Shot): number {
  const f = focalMm(shot);
  if (shot.glass === "out") return f;
  const s = 1000 * shot.focus_m;
  return (f * s) / (s - f);
}

function lack(shot: Shot, distanceM: number): number {
  const d = 1000 * distanceM;
  if (shot.glass === "out") return 1 / imageMm(shot) + 1 / d;
  return Math.abs(1 / d - 1 / (1000 * shot.focus_m));
}

const rayBlurMm = (shot: Shot, distanceM: number) => holeMm(shot) * imageMm(shot) * lack(shot, distanceM);

export const airyMm = (shot: Shot) => (AIRY * WAVE_MM * imageMm(shot)) / holeMm(shot);

export function blurMm(shot: Shot, distanceM: number): number {
  return Math.hypot(rayBlurMm(shot, distanceM), airyMm(shot));
}

function bestNumber(shot: Shot, distanceM: number): [number, number] | null {
  const missing = lack(shot, distanceM);
  if (missing < 1e-12) return null;
  const hole = Math.sqrt((AIRY * WAVE_MM) / missing);
  return [focalMm(shot) / hole, Math.sqrt(2) * hole * imageMm(shot) * missing];
}

function limitsM(shot: Shot): [number, number, number | null] | null {
  if (shot.glass === "out") return null;
  const f = focalMm(shot);
  const c = shot.sharp_mm / SMALLER[shot.camera];
  const s = 1000 * shot.focus_m;
  const h = (f * f) / (fNumber(shot.stop) * c) + f;
  const near = (s * (h - f)) / (h + s - 2 * f);
  return [h / 1000, near / 1000, s < h ? (s * (h - f)) / (h - s) / 1000 : null];
}

function spot(shot: Shot, distanceM: number): Spot {
  const [f, d] = [focalMm(shot), 1000 * distanceM];
  return {
    distance_m: distanceM,
    meets_mm: shot.glass === "in" ? (f * d) / (d - f) - imageMm(shot) : null,
    ray_mm: rayBlurMm(shot, distanceM),
    blur_mm: blurMm(shot, distanceM),
  };
}

export function figures(shot: Shot): CameraFigures {
  checkShot(shot);
  const [hyperfocal, near, far] = limitsM(shot) ?? [null, null, null];
  const [number, best] = bestNumber(shot, shot.back_m) ?? [null, null];
  const smaller = SMALLER[shot.camera];
  const doubled = 2 ** (shot.stop - 1);
  return {
    focal_mm: focalMm(shot),
    number: fNumber(shot.stop),
    hole_mm: holeMm(shot),
    image_mm: imageMm(shot),
    sharp_mm: shot.sharp_mm / smaller,
    airy_mm: airyMm(shot),
    spots: [FRONT_M, FACE_M, shot.back_m, LAMPS_M].map((d) => spot(shot, d)),
    hyperfocal_m: hyperfocal,
    near_m: near,
    far_m: far,
    best_number: number,
    best_mm: best,
    time_s: FIRST_S * doubled,
    light: 1 / doubled,
    equal_number: fNumber(shot.stop) * smaller,
  };
}
