/**
 * Why a brilliant sparkles, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/brilliant_cut.py`: rays through
 * the section of a cut stone, what leaves at each facet by Fresnel's formulas, the shares that come back out at the front and that are lost
 * through the bottom, and how far the marked ray's colours part; held to it by `simulate.test.ts`.
 *
 * Why here: the lamp swings frame by frame, and every frame needs its rays. A change to the model is made in Python first.
 */

const TABLE = 0.53;
const CROWN_DEG = 34.5;
const STONES: Record<Stone, readonly [number, number]> = {
  diamond: [2.417, 0.044],
  zirconia: [2.15, 0.06],
  glass: [1.52, 0.019],
};
export const SODIUM_NM = 589.3;
export const RED_NM = 686.7;
export const VIOLET_NM = 430.8;

const PLACES = 40;
const LEAST = 1e-4;
const MOST_HITS = 60;
const MARK_X = -0.05;
const LAMPS_DEG = [0, 4, 8, 12, 16, 20];

export const PAVILION_DEG: readonly [number, number] = [30, 55];
export const LIGHT_DEG: readonly [number, number] = [-50, 50];

export type Stone = "diamond" | "zirconia" | "glass";

/** The engine's `Setup`. */
export interface Setup {
  pavilion_deg: number;
  light_deg: number;
  stone: Stone;
}

/** The engine's `Facet`. */
interface Facet {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number;
  ny: number;
  offset: number;
}

/** The engine's `Hit`. */
interface Hit {
  facet: number;
  x: number;
  y: number;
  angle_deg: number;
  leaves: number;
  out_x: number;
  out_y: number;
}

/** The engine's `Path`. */
export interface Path {
  x: number;
  y: number;
  gloss: number;
  hits: Hit[];
}

/** The engine's `CutFigures`. */
export interface CutFigures {
  height_pct: number;
  critical_deg: number;
  front: number;
  bottom: number;
  gloss: number;
  first_deg: number;
  second_deg: number;
  exit_hit: number;
  exit_front: boolean;
  exit_share: number;
  out_deg: number;
  spread_deg: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the pavilion's angle", s.pavilion_deg, PAVILION_DEG],
    ["the lamp's angle", s.light_deg, LIGHT_DEG],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most} degrees`);
  }
  if (!Object.hasOwn(STONES, s.stone)) throw new Error(`the stone must be one of ${Object.keys(STONES).join(", ")}`);
}

export function indexAt(stone: Stone, nm: number): number {
  const [n, spread] = STONES[stone];
  const b = spread / (1 / VIOLET_NM ** 2 - 1 / RED_NM ** 2);
  return n + b * (1 / nm ** 2 - 1 / SODIUM_NM ** 2);
}

export function facets(pavilionDeg: number): Facet[] {
  const crown = radians(CROWN_DEG);
  const pavilion = radians(pavilionDeg);
  const half = TABLE / 2;
  const up = (0.5 - TABLE / 2) * Math.tan(crown);
  const down = -0.5 * Math.tan(pavilion);
  const cx = Math.sin(crown);
  const cy = Math.cos(crown);
  const px = Math.sin(pavilion);
  const py = -Math.cos(pavilion);
  return [
    { x1: -half, y1: up, x2: half, y2: up, nx: 0, ny: 1, offset: up },
    { x1: half, y1: up, x2: 0.5, y2: 0, nx: cx, ny: cy, offset: 0.5 * cx },
    { x1: -0.5, y1: 0, x2: -half, y2: up, nx: -cx, ny: cy, offset: 0.5 * cx },
    { x1: 0, y1: down, x2: 0.5, y2: 0, nx: px, ny: py, offset: 0.5 * px },
    { x1: -0.5, y1: 0, x2: 0, y2: down, nx: -px, ny: py, offset: 0.5 * px },
  ];
}

/** Fresnel's shares thrown back, across the plane and in it, and the cosine behind the surface. */
function surface(ratio: number, cosIn: number): [number, number, number] {
  const sinOut = ratio * Math.sqrt(Math.max(0, 1 - cosIn * cosIn));
  if (sinOut >= 1) return [1, 1, 0];
  const cosOut = Math.sqrt(1 - sinOut * sinOut);
  const across = (ratio * cosIn - cosOut) / (ratio * cosIn + cosOut);
  const within = (cosIn - ratio * cosOut) / (cosIn + ratio * cosOut);
  return [across * across, within * within, cosOut];
}

function betweenDeg(ax: number, ay: number, bx: number, by: number): number {
  return degrees(Math.atan2(Math.abs(ax * by - ay * bx), ax * bx + ay * by));
}

export function trace(sides: Facet[], lightDeg: number, n: number, facet: number, place: number): Path {
  let side = sides[facet];
  const tilt = radians(lightDeg);
  let x = side.x1 + place * (side.x2 - side.x1);
  let y = side.y1 + place * (side.y2 - side.y1);
  let dx = -Math.sin(tilt);
  let dy = -Math.cos(tilt);
  let cosIn = -(dx * side.nx + dy * side.ny);
  let [across, within, cosOut] = surface(1 / n, cosIn);
  const entry = { x, y, gloss: (across + within) / 2 };
  let s = (1 - across) / 2;
  let p = (1 - within) / 2;
  let turn = cosIn / n - cosOut;
  dx = dx / n + turn * side.nx;
  dy = dy / n + turn * side.ny;
  const hits: Hit[] = [];
  while (s + p > LEAST && hits.length < MOST_HITS) {
    let way = Infinity;
    let k = 0;
    for (let i = 0; i < sides.length; i += 1) {
      const f = sides[i];
      const towards = dx * f.nx + dy * f.ny;
      if (towards <= 1e-12) continue;
      const far = Math.max(0, (f.offset - x * f.nx - y * f.ny) / towards);
      if (far < way) {
        way = far;
        k = i;
      }
    }
    side = sides[k];
    x += way * dx;
    y += way * dy;
    cosIn = dx * side.nx + dy * side.ny;
    [across, within, cosOut] = surface(n, cosIn);
    const leaves = s * (1 - across) + p * (1 - within);
    turn = cosOut - n * cosIn;
    hits.push({
      facet: k,
      x,
      y,
      angle_deg: betweenDeg(dx, dy, side.nx, side.ny),
      leaves,
      out_x: leaves > 0 ? n * dx + turn * side.nx : 0,
      out_y: leaves > 0 ? n * dy + turn * side.ny : 0,
    });
    s *= across;
    p *= within;
    dx -= 2 * cosIn * side.nx;
    dy -= 2 * cosIn * side.ny;
  }
  return { ...entry, hits };
}

/** The light on the crown, in the stone's width, and of it what leaves at the front, through the bottom, and never gets in. */
function shares(sides: Facet[], lightDeg: number, n: number): [number, number, number, number] {
  const tilt = radians(lightDeg);
  let falls = 0;
  let front = 0;
  let bottom = 0;
  let gloss = 0;
  for (let k = 0; k < 3; k += 1) {
    const side = sides[k];
    const facing = Math.sin(tilt) * side.nx + Math.cos(tilt) * side.ny;
    const catches = (Math.hypot(side.x2 - side.x1, side.y2 - side.y1) * facing) / PLACES;
    if (catches <= 0) continue;
    for (let i = 0; i < PLACES; i += 1) {
      const path = trace(sides, lightDeg, n, k, (i + 0.5) / PLACES);
      falls += catches;
      gloss += catches * path.gloss;
      for (const hit of path.hits) {
        if (hit.facet < 3) front += catches * hit.leaves;
        else bottom += catches * hit.leaves;
      }
    }
  }
  return [falls, front, bottom, gloss];
}

export function meanFront(stone: Stone, pavilionDeg: number): number {
  const sides = facets(pavilionDeg);
  const n = indexAt(stone, SODIUM_NM);
  let falls = 0;
  let front = 0;
  for (const lamp of LAMPS_DEG) {
    const [sent, back] = shares(sides, lamp, n);
    const both = lamp ? 2 : 1;
    falls += both * sent;
    front += both * back;
  }
  return front / falls;
}

export function marked(setup: Setup, nm: number): Path {
  return trace(facets(setup.pavilion_deg), setup.light_deg, indexAt(setup.stone, nm), 0, 0.5 + MARK_X / TABLE);
}

function spreadDeg(setup: Setup, at: number): number | null {
  const red = marked(setup, RED_NM).hits.slice(0, at + 1);
  const violet = marked(setup, VIOLET_NM).hits.slice(0, at + 1);
  if (red.length !== violet.length || red.some((hit, i) => hit.facet !== violet[i].facet)) return null;
  const a = red[red.length - 1];
  const b = violet[violet.length - 1];
  if (!(a.leaves > 0 && b.leaves > 0)) return null;
  return betweenDeg(a.out_x, a.out_y, b.out_x, b.out_y);
}

export function figures(setup: Setup): CutFigures {
  checkSetup(setup);
  const sides = facets(setup.pavilion_deg);
  const n = indexAt(setup.stone, SODIUM_NM);
  const [falls, front, bottom, gloss] = shares(sides, setup.light_deg, n);
  const ray = marked(setup, SODIUM_NM);
  let at = 0;
  ray.hits.forEach((hit, i) => {
    if (hit.leaves > ray.hits[at].leaves) at = i;
  });
  const way = ray.hits[at];
  const side = sides[way.facet];
  return {
    height_pct: 100 * (sides[0].y1 - sides[3].y1),
    critical_deg: degrees(Math.asin(1 / n)),
    front: front / falls,
    bottom: bottom / falls,
    gloss: gloss / falls,
    first_deg: ray.hits[0].angle_deg,
    second_deg: ray.hits[1].angle_deg,
    exit_hit: at + 1,
    exit_front: way.facet < 3,
    exit_share: way.leaves,
    out_deg: betweenDeg(way.out_x, way.out_y, side.nx, side.ny),
    spread_deg: spreadDeg(setup, at),
  };
}
