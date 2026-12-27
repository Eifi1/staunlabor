/**
 * The can on its edge, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/can_on_edge.py`: the
 * tilt at which a drinks can rests on the step round its bottom, the water's level in it, the common centre of mass, and how
 * much water it stands with, held to it by `simulate.test.ts`.
 *
 * Why here: the can is filled, let go and falls while the reader watches. `outline`, `anchor` and `curve` are the
 * drawings' own: the can's shape, where it stands at a tilt, and the centre over every filling, all from the port's own
 * functions. A change to the model is made in Python first.
 */

const INCH_MM = 25.4;
const SIDE = 1.3 * INCH_MM;
const STAND = 0.932 * INCH_MM;
const NOSE = 0.05 * INCH_MM;
const SHOULDER = 0.2 * INCH_MM;
const PROFILE = 0.378 * INCH_MM;
const DOME = 0.433 * INCH_MM;
const BALL = 1.905 * INCH_MM;
const NECK = 0.72 * INCH_MM;
const MOUTH = 1.0315 * INCH_MM;
const CHIME = (25 * Math.PI) / 180;
const SLOPE = (30 * Math.PI) / 180;

export type CanSize = "330" | "355" | "500";
/** The three cans: what is printed on them, ml, and their height, mm. */
export const CANS: Readonly<Record<CanSize, readonly [number, number]>> = {
  "330": [330, 115.2],
  "355": [355, 122.2248],
  "500": [500, 168],
};
const SLICES = 400;
const HALVINGS = 48;
/** The least and the most an empty can weighs here, g. */
export const SHELL_G: readonly [number, number] = [10, 60];

const OUT = SIDE - SHOULDER - STAND;
const UP = PROFILE - NOSE;
const TILT = Math.atan2(UP, OUT) - Math.asin((SHOULDER - NOSE) / Math.hypot(OUT, UP));
/** The tilt on the edge, degrees. */
export const TILT_DEG = (TILT * 180) / Math.PI;
const APART = Math.sqrt(OUT ** 2 + UP ** 2 - (SHOULDER - NOSE) ** 2);
const LEAVES = [STAND + NOSE * Math.cos(CHIME), NOSE - NOSE * Math.sin(CHIME)] as const;
const ARRIVES = [SIDE - SHOULDER + SHOULDER * Math.sin(SLOPE), PROFILE - SHOULDER * Math.cos(SLOPE)] as const;
const MEET =
  (LEAVES[0] - LEAVES[1] * Math.tan(CHIME) - ARRIVES[0] + ARRIVES[1] / Math.tan(SLOPE)) /
  (1 / Math.tan(SLOPE) - Math.tan(CHIME));

/** The engine's `Setup`. */
export interface Setup {
  can: CanSize;
  water_ml: number;
  shell_g: number;
}

/** The engine's `Pose`. */
interface Pose {
  level_mm: number;
  aside_mm: number;
  along_mm: number;
}

/** The engine's `EdgeFigures`. */
export interface EdgeFigures {
  lean_deg: number;
  contact_mm: number;
  centre_mm: number;
  stands: boolean;
  lowest_ml: number | null;
  highest_ml: number | null;
  share: number;
  brim_ml: number;
}

function checkSetup(s: Setup): void {
  if (!Object.hasOwn(CANS, s.can)) throw new Error("the can is one of 330, 355 or 500");
  if (!(s.water_ml >= 0 && s.water_ml <= CANS[s.can][0])) {
    throw new Error("the water is from none to what is printed on the can");
  }
  if (!(s.shell_g >= SHELL_G[0] && s.shell_g <= SHELL_G[1])) throw new Error("the empty can weighs from 10 to 60 g");
}

function outer(z: number, height: number): number {
  if (z < LEAVES[1]) return STAND + Math.sqrt(NOSE ** 2 - (z - NOSE) ** 2);
  if (z < MEET) return LEAVES[0] + (z - LEAVES[1]) * Math.tan(CHIME);
  if (z < ARRIVES[1]) return ARRIVES[0] - (ARRIVES[1] - z) / Math.tan(SLOPE);
  if (z < PROFILE) return SIDE - SHOULDER + Math.sqrt(SHOULDER ** 2 - (z - PROFILE) ** 2);
  if (z < height - NECK) return SIDE;
  return SIDE - ((SIDE - MOUTH) * (z - height + NECK)) / NECK;
}

function inner(z: number): number {
  if (z >= DOME) return 0;
  if (z < NOSE) return STAND - Math.sqrt(NOSE ** 2 - (z - NOSE) ** 2);
  return Math.min(STAND - NOSE, Math.sqrt(BALL ** 2 - (z - DOME + BALL) ** 2));
}

function cut(radius: number, off: number): [number, number] {
  if (off >= radius) return [0, 0];
  if (off <= -radius) return [Math.PI * radius ** 2, 0];
  const half = Math.sqrt(radius ** 2 - off ** 2);
  return [radius ** 2 * Math.acos(off / radius) - off * half, (2 / 3) * half ** 3];
}

function water(height: number, lean: number, level: number): [number, number, number] {
  const step = height / SLICES;
  let volume = 0;
  let aside = 0;
  let along = 0;
  for (let i = 0; i < SLICES; i++) {
    const z = (i + 0.5) * step;
    const off = (z * Math.cos(lean) - level) / Math.sin(lean);
    const [whole, moment] = cut(outer(z, height), off);
    const [dome, less] = cut(inner(z), off);
    volume += whole - dome;
    aside += moment - less;
    along += (whole - dome) * z;
  }
  const ml = step / 1000;
  return [volume * ml, aside * ml, along * ml];
}

function halve(below: (at: number) => boolean, from: number, to: number): number {
  let low = from;
  let high = to;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (below(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function ends(height: number, lean: number): [number, number] {
  const reach = SIDE * Math.sin(lean);
  return [-reach, height * Math.cos(lean) + reach];
}

function centreOf(height: number, shellG: number, lean: number, level: number): [number, number] {
  const [volume, aside, along] = water(height, lean, level);
  const whole = shellG + volume;
  return [aside / whole, ((shellG * height) / 2 + along) / whole];
}

export function pose(s: Setup, leanDeg: number): Pose {
  checkSetup(s);
  if (!(leanDeg >= TILT_DEG - 1e-9 && leanDeg <= 90)) throw new Error("the tilt is from the edge's to 90 degrees");
  const height = CANS[s.can][1];
  const lean = (leanDeg * Math.PI) / 180;
  const level = halve((at) => water(height, lean, at)[0] < s.water_ml, ...ends(height, lean));
  const [aside_mm, along_mm] = centreOf(height, s.shell_g, lean, level);
  return { level_mm: level, aside_mm, along_mm };
}

const fromFoot = (aside: number, along: number) => (aside - STAND) * Math.cos(TILT) + (along - NOSE) * Math.sin(TILT);

function range(can: CanSize, shellG: number): [number, number] | null {
  const [printed, height] = CANS[can];
  const centre = (level: number) => fromFoot(...centreOf(height, shellG, TILT, level));
  const [low, high] = ends(height, TILT);
  const golden = (Math.sqrt(5) - 1) / 2;
  let left = low;
  let right = high;
  for (let i = 0; i < HALVINGS; i++) {
    const a = right - golden * (right - left);
    const b = left + golden * (right - left);
    if (centre(a) < centre(b)) right = b;
    else left = a;
  }
  const nearest = (left + right) / 2;
  if (centre(nearest) >= APART) return null;
  const first = halve((at) => centre(at) >= APART, low, nearest);
  const last = halve((at) => centre(at) < APART, nearest, high);
  return [water(height, TILT, first)[0], Math.min(printed, water(height, TILT, last)[0])];
}

/** The last can's range, kept: the water's slider and the preview ask for the same one many times a second. */
let kept: { can: CanSize; shellG: number; found: [number, number] | null } | null = null;

function keptRange(can: CanSize, shellG: number): [number, number] | null {
  if (kept?.can !== can || kept.shellG !== shellG) kept = { can, shellG, found: range(can, shellG) };
  return kept.found;
}

export function figures(s: Setup): EdgeFigures {
  const now = pose(s, TILT_DEG);
  const [printed, height] = CANS[s.can];
  const centre = fromFoot(now.aside_mm, now.along_mm);
  const found = keptRange(s.can, s.shell_g);
  return {
    lean_deg: TILT_DEG,
    contact_mm: APART,
    centre_mm: centre,
    stands: centre > 0 && centre < APART,
    lowest_ml: found ? found[0] : null,
    highest_ml: found ? found[1] : null,
    share: found ? (found[1] - found[0]) / printed : 0,
    brim_ml: water(height, TILT, ends(height, TILT)[1])[0],
  };
}

/** The centre from the inner foot, mm, over the water in the can, ml: one point for each of `steps` + 1 levels. */
export function curve(can: CanSize, shellG: number, steps: number): [number, number][] {
  const height = CANS[can][1];
  const [low, high] = ends(height, TILT);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const level = low + ((high - low) * i) / steps;
    return [water(height, TILT, level)[0], fromFoot(...centreOf(height, shellG, TILT, level))];
  });
}

/** The can cut through its axis, a closed line of points: sideways from the axis and up it, mm. */
export function outline(can: CanSize): [number, number][] {
  const height = CANS[can][1];
  const bottom = Array.from({ length: 33 }, (_, i) => (PROFILE * i) / 32);
  const right = [...bottom, height - NECK, height].map((z): [number, number] => [outer(z, height), z]);
  const dome = Array.from({ length: 25 }, (_, i) => (DOME * i) / 24).map((z): [number, number] => [inner(z), z]);
  const mirrored = (points: [number, number][]) => points.map(([x, z]): [number, number] => [-x, z]);
  return [...right, ...mirrored(right).reverse(), ...mirrored(dome), ...dome.reverse()];
}

/** Where the can's foot is once it leans by `leanDeg`, mm from where its inner foot stood on the table: past the tilt of
 *  the edge it rolls on over its shoulder. */
export function anchor(leanDeg: number): { cos: number; sin: number; right: number; up: number } {
  const lean = (leanDeg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  const out = SIDE - SHOULDER;
  return {
    cos,
    sin,
    right: APART + SHOULDER * (lean - TILT) - (out * cos + PROFILE * sin),
    up: SHOULDER - (PROFILE * cos - out * sin),
  };
}
