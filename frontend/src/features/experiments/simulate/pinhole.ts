/**
 * The spot of light that is a Sun, in the browser: a port of `backend/staunlabor/domain/experiments/pinhole_camera.py`: the widths
 * of the Sun's picture, the hole and the light's spreading, and the spot on the screen point by point, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the spot follows the screen as it moves away from the hole. Closed forms and one sum over strips, no time loop. A change
 * to the model is made in Python first.
 */

const SUN_DEG = 0.533;
const WAVE_MM = 550e-6;
const AIRY = 2.44;
const BELL = 0.42;
const CLEAR = 3;
const OWN_SHAPE = 1.5;
/** The picture's points along each side. */
export const CELLS = 80;
const STRIPS = 24;
export const HOLE_MM = [0.1, 30] as const;
export const DISTANCE_M = [0.1, 60] as const;
export const COVERED = [0, 0.95] as const;
export const SHAPES = ["triangle", "square", "round"] as const;

export type Shape = (typeof SHAPES)[number];
export type Shows = "washed" | "hole" | "soft" | "mixed" | "sun";

/** The engine's `Setup`: the hole's shape and width, how far the screen is, and how much of the Sun's width the Moon covers. */
export interface Setup {
  shape: Shape;
  hole_mm: number;
  distance_m: number;
  covered: number;
}

/** The engine's `PinholeFigures`. */
export interface PinholeFigures {
  sun_mm: number;
  spread_mm: number;
  blur_mm: number;
  spot_mm: number;
  details: number;
  even_m: number;
  best_mm: number;
  finest_mm: number;
  shining: number;
  shows: Shows;
}

/** The engine's `Picture`: a square field, row by row from the top, in shares of full sunlight. */
export interface Picture {
  half_mm: number;
  light: number[];
  peak: number;
}

const SUN_RAD = (SUN_DEG * Math.PI) / 180;

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(low <= value && value <= high)) throw new RangeError(`${name} is from ${low} to ${high}`);
}

function checkSetup(s: Setup): void {
  if (!SHAPES.includes(s.shape)) throw new RangeError("the hole is a triangle, a square or round");
  within("the hole's width", s.hole_mm, HOLE_MM);
  within("the distance", s.distance_m, DISTANCE_M);
  within("the covered share", s.covered, COVERED);
}

function showsOf(hole: number, sun: number, spread: number, details: number): Shows {
  if (spread > sun) return "washed";
  if (hole > OWN_SHAPE * sun) return "hole";
  if (details >= CLEAR) return "sun";
  return spread > hole ? "soft" : "mixed";
}

export function figures(setup: Setup): PinholeFigures {
  checkSetup(setup);
  const hole = setup.hole_mm;
  const away = 1000 * setup.distance_m;
  const sun = SUN_RAD * away;
  const spread = (AIRY * WAVE_MM * away) / hole;
  const blur = Math.hypot(hole, spread);
  // Two equal discs whose middles are 1 − m of their width apart share this much of either's face.
  const apart = 1 - setup.covered;
  const shared = (2 / Math.PI) * (Math.acos(apart) - apart * Math.sqrt(1 - apart * apart));
  return {
    sun_mm: sun,
    spread_mm: spread,
    blur_mm: blur,
    spot_mm: sun + hole,
    details: sun / blur,
    even_m: hole / SUN_RAD / 1000,
    best_mm: Math.sqrt(AIRY * WAVE_MM * away),
    finest_mm: Math.min(setup.covered, apart) * sun,
    shining: 1 - shared,
    shows: showsOf(hole, sun, spread, sun / blur),
  };
}

const chord = (radius: number, y: number) => Math.sqrt(Math.max(0, radius * radius - y * y));

/** The hole's lowest and highest point about its middle (the triangle's: its centre of gravity). */
function holeEnds(shape: Shape, hole: number): [number, number] {
  return shape === "triangle" ? [-hole / (2 * Math.sqrt(3)), hole / Math.sqrt(3)] : [-hole / 2, hole / 2];
}

/** Half the hole's width at the height `y`. */
function holeHalf(shape: Shape, hole: number, y: number): number {
  if (shape === "triangle") return Math.max(0, hole / Math.sqrt(3) - y) / Math.sqrt(3);
  return shape === "square" ? hole / 2 : chord(hole / 2, y);
}

/** A strip of the Sun as seen through the hole: its thickness, and half the width of the hole, the Sun and the Moon before it. */
type Strip = [thick: number, hole: number, disc: number, moon: number];

function stripsAt(setup: Setup, sun: number, height: number): Strip[] {
  const radius = sun / 2;
  const [bottom, top] = holeEnds(setup.shape, setup.hole_mm);
  const low = Math.max(bottom, height - radius);
  const high = Math.min(top, height + radius);
  if (low >= high) return [];
  const middle = (low + high) / 2;
  const half = (high - low) / 2;
  const moon = height + sun * (1 - setup.covered);
  return Array.from({ length: STRIPS }, (_, k): Strip => {
    const turn = Math.PI * ((k + 0.5) / STRIPS - 0.5);
    const y = middle + half * Math.sin(turn);
    const disc = chord(radius, y - height);
    return [
      (half * Math.cos(turn) * Math.PI) / STRIPS,
      holeHalf(setup.shape, setup.hole_mm, y),
      disc,
      Math.min(disc, chord(radius, y - moon)),
    ];
  });
}

/** How much of `x ± other` lies within `±half`. */
const overlap = (half: number, x: number, other: number) =>
  Math.max(0, Math.min(half, x + other) - Math.max(-half, x - other));

/** Each row smeared with a bell, and the result turned on its side: twice of it smears both ways. */
function blurred(field: Float64Array, spreadCells: number): Float64Array {
  const reach = Math.ceil(3 * spreadCells);
  const bell = Array.from({ length: 2 * reach + 1 }, (_, k) => Math.exp(-(((k - reach) / spreadCells) ** 2) / 2));
  const whole = bell.reduce((sum, value) => sum + value, 0);
  const smeared = new Float64Array(field.length);
  for (let j = 0; j < CELLS; j += 1)
    for (let i = 0; i < CELLS; i += 1) {
      let sum = 0;
      for (let k = Math.max(-reach, -i); k <= Math.min(reach, CELLS - 1 - i); k += 1)
        sum += field[j * CELLS + i + k] * bell[k + reach];
      smeared[i * CELLS + j] = sum / whole;
    }
  return smeared;
}

export function picture(setup: Setup): Picture {
  const sun = figures(setup).sun_mm;
  const sigma = (BELL * WAVE_MM * 1000 * setup.distance_m) / setup.hole_mm;
  const half = 0.54 * sun + 0.62 * setup.hole_mm + 2.5 * sigma;
  const cell = (2 * half) / CELLS;
  const face = (Math.PI * sun * sun) / 4;
  const place = (i: number) => (i + 0.5) * cell - half;
  const rays = new Float64Array(CELLS * CELLS);
  for (let j = 0; j < CELLS; j += 1) {
    const strips = stripsAt(setup, sun, place(CELLS - 1 - j));
    for (let i = 0; i < CELLS; i += 1) {
      const x = place(i);
      let seen = 0;
      for (const [thick, hole, disc, moon] of strips) seen += thick * (overlap(hole, x, disc) - overlap(hole, x, moon));
      rays[j * CELLS + i] = seen / face;
    }
  }
  const light = Array.from(blurred(blurred(rays, sigma / cell), sigma / cell));
  return { half_mm: half, light, peak: Math.max(...light) };
}
