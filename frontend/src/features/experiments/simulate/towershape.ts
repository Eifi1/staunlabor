/**
 * The tower the wind has drawn, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tower_shape.py` — the wind's force and bending moment above a cut,
 * summed from the top down, the legs' width and lean for the visitor's own curve and for the real tower's 29
 * panels, and what the lean carries of the wind — held to it by `simulate.test.ts`.
 *
 * Why here: the tower, its cut and the turned curve follow the sliders at once. No time loop. A change to the
 * model is made in Python first.
 */

export const G0 = 9.80665;
export const EVEN_KG = 300;
export const FOOT_KG = 200;
export const SUMMIT_KG = 400;
export const DEPTHS_M = [
  0, 11.28, 17.113, 23.278, 29.795, 36.683, 43.963, 51.658, 59.791, 68.387, 77.473, 87.076, 97.076, 107.076, 117.576,
  128.076, 138.676, 149.376, 160.676, 165.576, 175.576, 185.776, 196.776, 207.776, 218.776, 225.776, 236.776, 247.776,
  258.776, 269.776,
];
export const HALVES_M = [
  5, 5, 5.284, 5.585, 5.903, 6.239, 6.594, 6.969, 7.365, 7.784, 8.227, 8.696, 9.245, 9.999, 10.79, 11.786, 12.88,
  14.303, 15.806, 16.925, 19.21, 21.583, 24.365, 27.415, 30.919, 33.697, 38.637, 43.578, 48.519, 53.459,
];
export const HEIGHT_M = DEPTHS_M[DEPTHS_M.length - 1];
export const SHAPES = ["own", "eiffel"] as const;
export const WINDS = ["even", "growing"] as const;
export const TOP_M = [1, 30] as const;
export const BASE_M = [40, 160] as const;
export const BOW = [-2, 6] as const;
export const LEVEL_M = [0, 260] as const;
export const STRETCHES = 60;
export const GAUSS = [
  [-Math.sqrt(0.6), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(0.6), 5 / 9],
] as const;

export type Shape = (typeof SHAPES)[number];
export type Wind = (typeof WINDS)[number];

/** The engine's `Tower`. */
export interface Tower {
  shape: Shape;
  top_m: number;
  base_m: number;
  bow: number;
  tip: boolean;
  wind: Wind;
  level_m: number;
}

/** The engine's `Level`. */
interface Level {
  level_m: number;
  width_m: number;
  turned_m: number;
  lean_share: number;
}

/** The engine's `TowerFigures`. */
export interface TowerFigures {
  width_m: number;
  force_n: number;
  moment_nm: number;
  centre_m: number;
  apex_m: number | null;
  lean_share: number;
  trellis_n: number;
  leg_n: number;
  mean_share: number;
  wind_bow: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && lo <= v && v <= hi;

/** The engine's `Tower.__post_init__`: the same bounds, the same refusals. */
function check(tower: Tower): void {
  if (!SHAPES.includes(tower.shape)) throw new Error("the tower is one's own or Eiffel's");
  if (!WINDS.includes(tower.wind)) throw new Error("the wind is even or growing");
  if (!within(tower.top_m, TOP_M)) throw new Error("the top is 1 to 30 m wide");
  if (!within(tower.base_m, BASE_M)) throw new Error("the foot is 40 to 160 m wide");
  if (!within(tower.bow, BOW)) throw new Error("the curve is -2 to 6");
  if (!within(tower.level_m, LEVEL_M)) throw new Error("the cut is 0 to 260 m above the foot");
}

function panel(depth: number): number {
  const i = DEPTHS_M.findIndex((end, k) => k > 0 && depth <= end);
  return i < 0 ? DEPTHS_M.length - 1 : i;
}

export function halfWidth(tower: Tower, depth: number): number {
  if (tower.shape === "eiffel") {
    const i = panel(depth);
    return HALVES_M[i - 1] + lean(tower, depth) * (depth - DEPTHS_M[i - 1]);
  }
  const top = tower.top_m / 2;
  const base = tower.base_m / 2;
  const at = depth / HEIGHT_M;
  const share = tower.bow === 0 ? at : Math.expm1(tower.bow * at) / Math.expm1(tower.bow);
  return top + (base - top) * share;
}

function lean(tower: Tower, depth: number): number {
  if (tower.shape === "eiffel") {
    const i = panel(depth);
    return (HALVES_M[i] - HALVES_M[i - 1]) / (DEPTHS_M[i] - DEPTHS_M[i - 1]);
  }
  const straight = (tower.base_m - tower.top_m) / 2 / HEIGHT_M;
  if (tower.bow === 0) return straight;
  return (straight * tower.bow * Math.exp((tower.bow * depth) / HEIGHT_M)) / Math.expm1(tower.bow);
}

export function pressurePa(tower: Tower, depth: number): number {
  if (tower.wind === "even") return EVEN_KG * G0;
  return (SUMMIT_KG + ((FOOT_KG - SUMMIT_KG) * depth) / HEIGHT_M) * G0;
}

export function windBow(tower: Tower): number {
  return Math.log(tower.base_m / tower.top_m);
}

function tipLoad(tower: Tower): [number, number] {
  if (tower.shape === "eiffel" || !tower.tip) return [0, 0];
  const gamma = windBow(tower) / HEIGHT_M;
  const force = (pressurePa(tower, 0) * tower.top_m) / gamma;
  return [force, force / gamma];
}

function nodes(tower: Tower): number[] {
  const ends =
    tower.shape === "eiffel" ? DEPTHS_M : Array.from({ length: STRETCHES + 1 }, (_, k) => (HEIGHT_M * k) / STRETCHES);
  const out = [ends[0]];
  for (let k = 1; k < ends.length; k++) out.push((ends[k - 1] + ends[k]) / 2, ends[k]);
  return out;
}

function loads(tower: Tower, depths: number[]): [number, number][] {
  let [force, moment] = tipLoad(tower);
  const out: [number, number][] = [[force, moment]];
  for (let k = 1; k < depths.length; k++) {
    const [a, b] = [depths[k - 1], depths[k]];
    moment += force * (b - a);
    for (const [place, weight] of GAUSS) {
      const t = (a + b) / 2 + (place * (b - a)) / 2;
      const push = (pressurePa(tower, t) * 2 * halfWidth(tower, t) * weight * (b - a)) / 2;
      force += push;
      moment += push * (b - t);
    }
    out.push([force, moment]);
  }
  return out;
}

function leanShare(tower: Tower, depth: number, force: number, moment: number): number {
  if (force === 0) return 0;
  return ((moment / force) * lean(tower, depth)) / halfWidth(tower, depth);
}

export function profile(tower: Tower): Level[] {
  check(tower);
  const depths = nodes(tower);
  const summed = loads(tower, depths);
  const foot = (2 * halfWidth(tower, HEIGHT_M)) / summed[summed.length - 1][1];
  return depths.map((x, i) => {
    const [force, moment] = summed[i];
    return {
      level_m: HEIGHT_M - x,
      width_m: 2 * halfWidth(tower, x),
      turned_m: foot * moment,
      lean_share: leanShare(tower, x, force, moment),
    };
  });
}

function meanShare(tower: Tower): number {
  const depths = nodes(tower);
  const summed = loads(tower, depths);
  let left = 0;
  let whole = 0;
  for (let i = 1; i < depths.length; i += 2) {
    const long = depths[i + 1] - depths[i - 1];
    const [force, moment] = summed[i];
    left += long * force * Math.abs(1 - leanShare(tower, depths[i], force, moment));
    whole += long * force;
  }
  return left / whole;
}

export function figures(tower: Tower): TowerFigures {
  check(tower);
  const depth = HEIGHT_M - tower.level_m;
  const summed = loads(tower, [...nodes(tower).filter((x) => x < depth), depth]);
  const [force, moment] = summed[summed.length - 1];
  const width = 2 * halfWidth(tower, depth);
  const slope = lean(tower, depth);
  const share = leanShare(tower, depth, force, moment);
  return {
    width_m: width,
    force_n: force,
    moment_nm: moment,
    centre_m: moment / force,
    apex_m: slope > 0 ? width / 2 / slope : null,
    lean_share: share,
    trellis_n: force * (1 - share),
    leg_n: moment / width,
    mean_share: meanShare(tower),
    wind_bow: windBow(tower),
  };
}
