/**
 * The engine's disc with two spiral arms (`spiral_density_wave.py`), line for line: where every star stands, how the ovals turn, how far the
 * arm has wound up; held to the engine by `simulate.test.ts`.
 *
 * Why here: the stars run at 60 frames a second. A change to the model is made in Python first.
 */

export type Mode = "material" | "ovals" | "wave";
export const MODES: readonly Mode[] = ["material", "ovals", "wave"];

/** The engine's `Disc`. */
export interface Disc {
  mode: Mode;
  speed_km_s: number;
  pitch_deg: number;
  oval_percent: number;
  pattern_km_s_kpc: number;
  radius_kpc: number;
  myr: number;
}

/** The engine's `Star`. */
export interface Star {
  r_kpc: number;
  angle: number;
  first: boolean;
  now: boolean;
}

/** The engine's `Figures`. */
export interface SpiralFigures {
  pitch_deg: number;
  gap_kpc: number;
  lap_myr: number;
  corotation_kpc: number;
  passing_myr: number | null;
  passed: number;
  still_percent: number;
  closest_percent: number;
}

/** The sliders' ends, the engine's bounds. */
export const RANGES: Record<Exclude<keyof Disc, "mode">, [number, number]> = {
  speed_km_s: [150, 300],
  pitch_deg: [10, 40],
  oval_percent: [2, 8],
  pattern_km_s_kpc: [15, 45],
  radius_kpc: [3, 15],
  myr: [0, 10000],
};

export const INNER_KPC = 2;
export const OUTER_KPC = 15.5;
const RAD_PER_MYR = (1e6 * 365.25 * 86400) / 3.0856775814913673e16;
const ARMS = 2;
const STARS = 1400;
const SEED = 1964;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

const cot = (deg: number) => 1 / Math.tan((deg * Math.PI) / 180);

function check(disc: Disc): void {
  if (!MODES.includes(disc.mode)) throw new Error(`mode must be one of ${MODES.join(", ")}`);
  for (const key of Object.keys(RANGES) as (keyof typeof RANGES)[]) {
    const [low, high] = RANGES[key];
    if (!(disc[key] >= low && disc[key] <= high)) throw new Error(`${key} must be ${low} to ${high}`);
  }
}

function turning(disc: Disc, guide: number): number {
  const around = disc.speed_km_s / guide;
  if (disc.mode === "material") return around;
  if (disc.mode === "ovals") return around - (Math.sqrt(2) * around) / 2;
  return disc.pattern_km_s_kpc;
}

function cotPitch(disc: Disc, guide: number): number {
  return cot(disc.pitch_deg) + (disc.mode === "wave" ? 0 : turning(disc, guide) * RAD_PER_MYR * disc.myr);
}

/** The arm's pitch angle on the ring `guide`, degrees. */
export const pitchDeg = (disc: Disc, guide: number) => (Math.atan(1 / cotPitch(disc, guide)) * 180) / Math.PI;

/** From one arm to the next, straight outwards, kpc. */
export const gapKpc = (disc: Disc, guide: number) => (2 * Math.PI * guide) / ARMS / cotPitch(disc, guide);

/** Where the oval of the ring `guide` is narrowest now, rad anticlockwise. */
export const axis = (disc: Disc, guide: number) =>
  -Math.log(guide) * cot(disc.pitch_deg) + turning(disc, guide) * RAD_PER_MYR * disc.myr;

/** The place on an oval, as θ, where the ovals crowd most at the start. */
export const crowded = (disc: Disc) => -Math.atan(2 * cot(disc.pitch_deg));

/** How far from the middle a star at `theta` on the oval of the ring `guide` stands, kpc. */
export const ovalKpc = (disc: Disc, guide: number, theta: number) =>
  guide * (1 - (disc.oval_percent / 100) * Math.cos(theta));

/** The star that stood at `startAngle` on the ring's oval at the start. */
export function star(disc: Disc, guide: number, startAngle: number): Star {
  const angle = startAngle + (disc.speed_km_s / guide) * RAD_PER_MYR * disc.myr;
  const before = ARMS * (startAngle + Math.log(guide) * cot(disc.pitch_deg));
  const theta = disc.mode === "material" ? before : ARMS * (angle - axis(disc, guide));
  const middle = crowded(disc);
  const [first, now] = [before, theta].map((place) => Math.cos(place - middle) >= 0.5);
  return { r_kpc: ovalKpc(disc, guide, theta), angle, first, now };
}

/** Mulberry32's draw `index` (from 0) from `SEED`, in [0, 1). */
function draw(index: number): number {
  const state = (SEED + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Every drawn star's ring, kpc, and its angle at the start, rad. */
const PLACES = Array.from(
  { length: STARS },
  (_, k) => [INNER_KPC + (OUTER_KPC - INNER_KPC) * draw(2 * k), 2 * Math.PI * draw(2 * k + 1)] as const,
);

/** The drawn stars, scattered at random over rings and angles. */
export function stars(disc: Disc): Star[] {
  check(disc);
  return PLACES.map(([ring, angle]) => star(disc, ring, angle));
}

/** The arms and the reader's star at the disc's moment; `drawn` are the disc's stars. */
export function figures(disc: Disc, drawn: readonly Star[]): SpiralFigures {
  const began = drawn.filter((one) => one.first);
  const radius = disc.radius_kpc;
  const around = disc.speed_km_s / radius;
  const ahead = Math.abs(around - turning(disc, radius)) * RAD_PER_MYR;
  const far = ahead * RANGES.myr[1] < (2 * Math.PI) / ARMS;
  const squeezed = (disc.oval_percent / 100) * Math.hypot(1, 2 * cotPitch(disc, radius));
  return {
    pitch_deg: pitchDeg(disc, radius),
    gap_kpc: gapKpc(disc, radius),
    lap_myr: (2 * Math.PI) / (around * RAD_PER_MYR),
    corotation_kpc: disc.speed_km_s / disc.pattern_km_s_kpc,
    passing_myr: far ? null : (2 * Math.PI) / ARMS / ahead,
    passed: Math.floor((ahead * disc.myr * ARMS) / (2 * Math.PI)),
    still_percent: (100 * began.filter((one) => one.now).length) / began.length,
    closest_percent: 100 * Math.max(0, 1 - squeezed),
  };
}
