/**
 * The engine's lens in steps (`fresnel_lens.py`), line for line: where every ray from the flame leaves the glass, the rings, their
 * weight and the beam; held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawing and the figures follow the sliders at once. A change to the model is made in Python first.
 */

/** The engine's `Look`. */
export interface Look {
  steps: number;
  angle_deg: number;
  focal_mm: number;
  edge_mm: number;
  murk_percent: number;
  flame_mm: number;
}

/** The engine's `Ring`. */
export interface Ring {
  from_rad: number;
  to_rad: number;
  axis_mm: number;
  from_mm: number;
  to_mm: number;
}

/** The engine's `Figures`. */
export interface LensFigures {
  width_mm: number;
  kg: number;
  whole_kg: number;
  saved_percent: number;
  thickest_mm: number;
  whole_mm: number;
  gain: number;
  whole_gain: number;
  lost_percent: number;
  slope_deg: number;
  beam_deg: number;
  caught_percent: number;
}

export const MAX_STEPS = 40;

/** The sliders' ends, the engine's bounds. */
export const RANGES: Record<keyof Look, [number, number]> = {
  steps: [1, MAX_STEPS],
  angle_deg: [20, 80],
  focal_mm: [150, 1330],
  edge_mm: [3, 20],
  murk_percent: [0, 30],
  flame_mm: [10, 100],
};

const INDEX = 1.51;
const DENSITY_KG_M3 = 2530;
const SAMPLE_MM = 40;
const PANELS = 32;
const HALVINGS = 60;

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function check(look: Look): void {
  for (const key of Object.keys(RANGES) as (keyof Look)[]) {
    const [low, high] = RANGES[key];
    if (!(look[key] >= low && look[key] <= high)) throw new Error(`${key} must be ${low} to ${high}`);
  }
  if (!Number.isInteger(look.steps)) throw new Error("steps must be a whole number");
}

const inside = (u: number) => Math.asin(Math.sin(u) / INDEX);

function axisMm(look: Look, u: number): number {
  const lead = look.focal_mm * (1 / Math.cos(u) - 1);
  return (look.edge_mm * (INDEX / Math.cos(inside(u)) - 1) + lead) / (INDEX - 1);
}

/** Where the ray `u` leaves a face `axis` thick on the axis: the glass's thickness there, and how far from the axis. */
export function ray(look: Look, axis: number, u: number): [depth: number, out: number] {
  const v = inside(u);
  const depth = ((INDEX - 1) * axis - look.focal_mm * (1 / Math.cos(u) - 1)) / (INDEX / Math.cos(v) - 1);
  return [depth, look.focal_mm * Math.tan(u) + depth * Math.tan(v)];
}

function edge(look: Look, axis: number, outermost: number): number {
  let low = 0;
  let high = outermost;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (axisMm(look, middle) < axis) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The lens's rings from the middle outwards. */
export function rings(look: Look): Ring[] {
  check(look);
  const outermost = radians(look.angle_deg) / 2;
  const rise = (axisMm(look, outermost) - look.edge_mm) / look.steps;
  const found: Ring[] = [];
  let start = 0;
  for (let number = 1; number <= look.steps; number += 1) {
    const axis = look.edge_mm + number * rise;
    const end = number === look.steps ? outermost : edge(look, axis, outermost);
    found.push({
      from_rad: start,
      to_rad: end,
      axis_mm: axis,
      from_mm: ray(look, axis, start)[1],
      to_mm: ray(look, axis, end)[1],
    });
    start = end;
  }
  return found;
}

function through(look: Look, u: number, depth: number): number {
  const v = inside(u);
  const slope = Math.atan2(INDEX * Math.sin(v), INDEX * Math.cos(v) - 1);
  let share = (1 - look.murk_percent / 100) ** (depth / Math.cos(v) / SAMPLE_MM);
  for (const [outside, within] of [
    [u, v],
    [slope, slope - v],
  ]) {
    const near = Math.cos(outside);
    const far = Math.cos(within);
    const across = ((near - INDEX * far) / (near + INDEX * far)) ** 2;
    const along = ((INDEX * near - far) / (INDEX * near + far)) ** 2;
    share *= 1 - (across + along) / 2;
  }
  return share;
}

/** Glass, mm³; the shining face, mm²; and that face with every bit weighed by the light that comes through it, mm². */
function sums(look: Look, all: readonly Ring[]): { glass: number; face: number; bright: number } {
  let glass = 0;
  let face = 0;
  let bright = 0;
  for (const ring of all) {
    const step = (ring.to_rad - ring.from_rad) / PANELS;
    for (let i = 0; i <= PANELS; i += 1) {
      const u = ring.from_rad + i * step;
      const v = inside(u);
      const [depth, out] = ray(look, ring.axis_mm, u);
      const ends = i === 0 || i === PANELS;
      const weight = (step / 3) * (ends ? 1 : i % 2 ? 4 : 2) * 2 * Math.PI;
      const height = look.focal_mm * Math.tan(u);
      const heightU = look.focal_mm / Math.cos(u) ** 2;
      const lean = Math.tan(v);
      const leanU = Math.cos(u) / (INDEX * Math.cos(v) ** 3);
      const slope = (INDEX * Math.sin(v)) / (INDEX * Math.cos(v) - 1);
      const outU = (heightU + depth * leanU) / (1 + slope * lean);
      glass +=
        weight *
        (height * heightU * depth +
          ((height * leanU + lean * heightU) * depth ** 2) / 2 +
          (lean * leanU * depth ** 3) / 3);
      face += weight * out * outU;
      bright += weight * out * outU * through(look, u, depth);
    }
  }
  return { glass, face, bright };
}

/** The lens in steps and the whole one: glass, beam and what is lost. */
export function figures(look: Look): LensFigures {
  const whole = { ...look, steps: 1 };
  const [cut, solid] = [rings(look), rings(whole)];
  const { glass, face, bright } = sums(look, cut);
  const all = sums(whole, solid);
  const half = radians(look.angle_deg) / 2;
  const v = inside(half);
  const flame = (Math.PI * look.flame_mm ** 2) / 4;
  return {
    width_mm: 2 * cut[cut.length - 1].to_mm,
    kg: glass * 1e-9 * DENSITY_KG_M3,
    whole_kg: all.glass * 1e-9 * DENSITY_KG_M3,
    saved_percent: 100 * (1 - glass / all.glass),
    thickest_mm: cut[0].axis_mm,
    whole_mm: solid[0].axis_mm,
    gain: bright / flame,
    whole_gain: all.bright / flame,
    lost_percent: 100 * (1 - bright / face),
    slope_deg: degrees(Math.atan2(INDEX * Math.sin(v), INDEX * Math.cos(v) - 1)),
    beam_deg: 2 * degrees(Math.asin(look.flame_mm / 2 / look.focal_mm)),
    caught_percent: 50 * (1 - Math.cos(half)),
  };
}
