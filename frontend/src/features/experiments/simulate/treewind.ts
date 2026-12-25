/**
 * The tree in the wind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tree_in_wind.py` — the crown, its drag, the load at the foot, what trunk and
 * roots hold and the wind the tree stands — held to it by `simulate.test.ts`.
 *
 * Why here: the trees lean and fall as the wind rises under the reader's hand. A change to the model is made in Python
 * first.
 */

type Pair = readonly [number, number];
export const AIR = 1.2226;
export const WEIGHT = 1.136;
export const FOLDS_MS: Pair = [10.0, 25.0];
export const BREAST_M = 1.3;
export const HEIGHT_M: Pair = [10.0, 35.0];
export const DIAMETER_CM: Pair = [15.0, 60.0];
export const WIND_MS: Pair = [0.0, 50.0];

/** The engine's `Species`. */
interface Species {
  width: Pair;
  depth: Pair;
  strength_pa: number;
  knots: number;
  drag: Pair;
  volume: readonly [number, number, number];
  density: number;
  roots: Pair;
}

export const SPECIES: Readonly<Record<"pine" | "spruce", Species>> = {
  pine: {
    width: [0.7005, 0.1198],
    depth: [1.3424, 0.3156],
    strength_pa: 46e6,
    knots: 0.85,
    drag: [3.07, 0.75],
    volume: [8.6e-5, 1.634205, 1.079539],
    density: 850.0,
    roots: [140.1, 162.9],
  },
  spruce: {
    width: [0.8524, 0.115],
    depth: [0.4206, 0.4368],
    strength_pa: 36e6,
    knots: 0.9,
    drag: [2.35, 0.51],
    volume: [6.8e-5, 1.827421, 0.981362],
    density: 850.0,
    roots: [126.0, 146.6],
  },
};

/** The engine's `Tree`. */
export interface Tree {
  species: "pine" | "spruce";
  roots: "shallow" | "deep";
  height_m: number;
  diameter_cm: number;
  wind_ms: number;
}

/** The engine's `TreeFigures`. */
export interface TreeFigures {
  width_m: number;
  depth_m: number;
  area_m2: number;
  lever_m: number;
  drag: number;
  stiff_drag: number;
  push_n: number;
  load_nm: number;
  stiff_load_nm: number;
  snap_nm: number;
  uproot_nm: number;
  limit_nm: number;
  snaps: boolean;
  stem_kg: number;
  stands_ms: number;
  stiff_stands_ms: number;
}

/** The engine's `Tree.__post_init__`: the same bounds, the same refusals. */
function checkTree(tree: Tree): void {
  if (!Object.keys(SPECIES).includes(tree.species)) throw new Error("a pine or a spruce stands in the wind");
  if (!["shallow", "deep"].includes(tree.roots)) throw new Error("its roots are shallow or deep");
  const bounded: readonly (readonly [number, Pair, string])[] = [
    [tree.height_m, HEIGHT_M, "the height in metres"],
    [tree.diameter_cm, DIAMETER_CM, "the diameter in centimetres"],
    [tree.wind_ms, WIND_MS, "the wind in metres a second"],
  ];
  for (const [value, [low, high], name] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name}: ${low} to ${high}`);
  }
}

/** The crown's width and depth, m, its area, m², and its middle's height, m. */
function crown(tree: Tree): readonly [number, number, number, number] {
  const s = SPECIES[tree.species];
  const width = s.width[0] + s.width[1] * tree.diameter_cm;
  const depth = s.depth[0] + s.depth[1] * tree.height_m;
  return [width, depth, (width * depth) / 2, tree.height_m - depth / 2];
}

function drag(species: Tree["species"], wind: number): number {
  const [c, n] = SPECIES[species].drag;
  const [low, high] = FOLDS_MS;
  return c * Math.min(Math.max(wind, low), high) ** -n;
}

/** The load at the tree's foot, N m, in a `wind` in m/s; `stiff`: the crown keeps its coefficient of 10 m/s. */
export function load(tree: Tree, wind: number, stiff: boolean): number {
  const [, , area, lever] = crown(tree);
  const coefficient = drag(tree.species, stiff ? 0 : wind);
  return WEIGHT * 0.5 * AIR * coefficient * area * wind ** 2 * lever;
}

export function figures(tree: Tree): TreeFigures {
  checkTree(tree);
  const s = SPECIES[tree.species];
  const [width, depth, area, lever] = crown(tree);
  const skin = (Math.PI / 32) * s.knots * s.strength_pa * (tree.diameter_cm / 100) ** 3;
  const snap = (skin * lever) / (lever - BREAST_M);
  const stem = s.density * s.volume[0] * tree.diameter_cm ** s.volume[1] * tree.height_m ** s.volume[2];
  const uproot = s.roots[tree.roots === "deep" ? 1 : 0] * stem;
  const limit = Math.min(snap, uproot);

  // The stiff twin's load grows as the wind squared, so one load gives its limit.
  const [low, high] = FOLDS_MS;
  const stiff = low * Math.sqrt(limit / load(tree, low, true));
  const n = s.drag[1];
  let stands = stiff;
  if (stiff > low) {
    stands = low * (stiff / low) ** (2 / (2 - n));
    if (stands > high) stands = stiff * (high / low) ** (n / 2);
  }

  const now = drag(tree.species, tree.wind_ms);
  return {
    width_m: width,
    depth_m: depth,
    area_m2: area,
    lever_m: lever,
    drag: now,
    stiff_drag: drag(tree.species, 0),
    push_n: 0.5 * AIR * now * area * tree.wind_ms ** 2,
    load_nm: load(tree, tree.wind_ms, false),
    stiff_load_nm: load(tree, tree.wind_ms, true),
    snap_nm: snap,
    uproot_nm: uproot,
    limit_nm: limit,
    snaps: snap <= uproot,
    stem_kg: stem,
    stands_ms: stands,
    stiff_stands_ms: stiff,
  };
}
