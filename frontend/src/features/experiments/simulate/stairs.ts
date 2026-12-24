/**
 * The echo that chirps, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/staircase_echo.py` — the way from the
 * ear to every step's point, when its echo is back, the tone two neighbouring
 * echoes make and its harmonics, the chirp of them all, how high a step is seen,
 * the far rule of the step projected on the line of sight, its two limits and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and claps, and the drawing, the chart
 * and the sound follow at once. Closed forms, no time loop. Not ported: the
 * exhibit's stairs, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

export const SOUND_M_S = 343.0;
export const MOST_STEPS = 200;

/** The engine's `Stairs`: a step's tread and riser, m; the steps; the clapper's distance and the ear's height, m. */
export interface Stairs {
  tread_m: number;
  riser_m: number;
  steps: number;
  distance_m: number;
  ear_m: number;
}

/** The engine's `StairsFigures`. */
export interface StairsFigures {
  first_s: number;
  last_s: number;
  span_s: number;
  mean_gap_s: number;
  first_hz: number;
  last_hz: number;
  level_hz: number;
  slope_hz: number;
  slope_deg: number;
  height_m: number;
  depth_m: number;
}

const finite = (x: number) => Number.isFinite(x);
/** Python's `math.degrees` and `math.radians` multiply by the constant, so the port does: an
 *  elevation at the slope must compare equal to the slope on both sides. */
const degrees = (rad: number) => rad * (180 / Math.PI);

/** The engine's `Stairs.__post_init__`: the same bounds, the same refusals. */
export function checkStairs(s: Stairs): void {
  if (!(finite(s.tread_m) && s.tread_m >= 0.1 && s.tread_m <= 1)) throw new Error("a step is 10 cm to 1 m deep");
  if (!(finite(s.riser_m) && s.riser_m >= 0.05 && s.riser_m <= 0.5)) throw new Error("a step is 5 to 50 cm high");
  if (!Number.isInteger(s.steps) || s.steps < 2 || s.steps > MOST_STEPS) {
    throw new Error(`the stairs have 2 to ${MOST_STEPS} whole steps`);
  }
  if (!(finite(s.distance_m) && s.distance_m >= 0.5 && s.distance_m <= 100)) {
    throw new Error("the clapper stands 0.5 to 100 m in front of the stairs");
  }
  if (!(finite(s.ear_m) && s.ear_m >= 0 && s.ear_m <= 3)) throw new Error("the ear is naught to 3 m above the ground");
  if (s.distance_m * s.tread_m < s.ear_m * s.riser_m) {
    throw new Error("the clapper stands so close that a step above the foot is nearer than the foot");
  }
}

function stepOk(s: Stairs, k: number): void {
  if (!Number.isInteger(k) || k < 0 || k >= s.steps) throw new Error(`a step is one of 0 to ${s.steps - 1}`);
}

function pairOk(s: Stairs, k: number): void {
  if (!Number.isInteger(k) || k < 0 || k >= s.steps - 1) {
    throw new Error(`a pair of echoes is one of 0 to ${s.steps - 2}`);
  }
}

function harmonicOk(m: number): void {
  if (!Number.isInteger(m) || m < 1 || m > 8) throw new Error("a harmonic is one of 1 to 8");
}

/** `r_k = √((x + k·T)² + (k·H − y)²)`: from the ear to step `k`'s point, the foot's being step 0. */
export function pathM(s: Stairs, k: number): number {
  stepOk(s, k);
  return Math.hypot(s.distance_m + k * s.tread_m, k * s.riser_m - s.ear_m);
}

/** `t_k = 2·r_k/c`: when step `k`'s echo is back at the ear, after the clap. */
export function arrivalS(s: Stairs, k: number): number {
  return (2 * pathM(s, k)) / SOUND_M_S;
}

/** Every step's echo, from the foot up. */
export function arrivalsS(s: Stairs): number[] {
  checkStairs(s);
  return Array.from({ length: s.steps }, (_, k) => arrivalS(s, k));
}

/** `f_m = m/τ_k`, `τ_k = t_{k+1} − t_k`: the tone two neighbouring echoes make, its `harmonic`-th. */
export function pitchHz(s: Stairs, k: number, harmonic = 1): number {
  pairOk(s, k);
  harmonicOk(harmonic);
  return harmonic / (arrivalS(s, k + 1) - arrivalS(s, k));
}

/** The chirp: for every two neighbouring echoes, from the foot up, the moment its tone is heard,
 *  halfway between them, s, and the tone, Hz. */
export function glide(s: Stairs): [number, number][] {
  checkStairs(s);
  return Array.from({ length: s.steps - 1 }, (_, k) => [(arrivalS(s, k) + arrivalS(s, k + 1)) / 2, pitchHz(s, k)]);
}

/** How far above the ear's level a point `k` steps up is seen, in degrees. */
export function elevationDeg(s: Stairs, k: number): number {
  if (!(finite(k) && k >= 0 && k <= s.steps - 1)) {
    throw new Error(`a point on the stairs is 0 to ${s.steps - 1} steps up`);
  }
  return degrees(Math.atan2(k * s.riser_m - s.ear_m, s.distance_m + k * s.tread_m));
}

/** `φ = atan(H/T)`: how steep the stairs rise. */
export function slopeDeg(s: Stairs): number {
  return degrees(Math.atan2(s.riser_m, s.tread_m));
}

/** `f = m·c/(2·(T·cos θ + H·sin θ))`: two steps seen far off at `elevation` degrees (derived). */
export function farPitchHz(s: Stairs, elevation: number, harmonic = 1): number {
  const slope = slopeDeg(s);
  if (!(finite(elevation) && slope - 90 < elevation && elevation <= slope)) {
    throw new Error("the stairs are seen from less than a right angle below their slope up to it");
  }
  harmonicOk(harmonic);
  const a = elevation * (Math.PI / 180);
  return (harmonic * SOUND_M_S) / (2 * (s.tread_m * Math.cos(a) + s.riser_m * Math.sin(a)));
}

/** `c/(2T)`: steps seen at the ear's height. */
export function levelHz(s: Stairs, harmonic = 1): number {
  return farPitchHz(s, 0, harmonic);
}

/** `c/(2·√(T² + H²))`: steps seen along the stairs. */
export function slopeHz(s: Stairs, harmonic = 1): number {
  return (harmonic * SOUND_M_S) / (2 * Math.hypot(s.tread_m, s.riser_m));
}

/** The page's numbers for `s`. */
export function figures(s: Stairs): StairsFigures {
  const times = arrivalsS(s);
  const tones = glide(s);
  const first = times[0];
  const last = times[times.length - 1];
  return {
    first_s: first,
    last_s: last,
    span_s: last - first,
    mean_gap_s: (last - first) / (s.steps - 1),
    first_hz: tones[0][1],
    last_hz: tones[tones.length - 1][1],
    level_hz: levelHz(s),
    slope_hz: slopeHz(s),
    slope_deg: slopeDeg(s),
    height_m: s.steps * s.riser_m,
    depth_m: s.steps * s.tread_m,
  };
}
