/**
 * The hole in the pavement, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/anamorphic_floor.py` — the pit or block painted flat for one eye, what the true
 * thing covers of the pavement for the eye that has moved, and the leaning box the painting fits from there — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader walks round the painting, and the drawings follow at once.
 * A change to the model is made in Python first.
 */

export const WIDTH_M = 1.8;
export const LENGTH_M = 2.0;
export const BANDS = 4;
export const PIT_M: [number, number] = [0.2, 4.0];
export const BLOCK_M: [number, number] = [0.2, 1.0];
export const NEAR_M: [number, number] = [1.0, 4.0];
export const EYE_M: [number, number] = [1.4, 2.0];
export const ASIDE_M: [number, number] = [-3.0, 3.0];
export const BACK_M: [number, number] = [-0.5, 3.0];
export const VIEWER_M: [number, number] = [1.1, 2.0];

export type Kind = "pit" | "block";
export type Flat = [number, number];
export type Solid = [number, number, number];

/** The engine's `Painting`: the thing, its depth or height, its front edge and the painter's eye; the onlooker's place. */
export interface Painting {
  kind: Kind;
  size_m: number;
  near_m: number;
  eye_m: number;
  aside_m: number;
  back_m: number;
  viewer_m: number;
}

/** The engine's `Patch`: one painted piece of a face. */
export interface Patch {
  face: string;
  corners: Flat[];
}

export interface StreetpaintingFigures {
  stretch: number;
  front_m: number | null;
  length_m: number;
  far_width_m: number | null;
  floor_limit_m: number | null;
  read_size_m: number;
  shift_m: number;
  lean_deg: number;
}

const inside = (v: number, [lowest, highest]: [number, number]) => lowest <= v && v <= highest;

/** What the engine's `Painting` refuses. */
function checked(p: Painting): Painting {
  if (p.kind !== "pit" && p.kind !== "block") throw new Error("a pit or a block");
  if (!inside(p.size_m, p.kind === "pit" ? PIT_M : BLOCK_M)) {
    throw new Error("a pit of 0.2 to 4 m, a block of 0.2 to 1 m");
  }
  if (!inside(p.near_m, NEAR_M)) throw new Error("1 to 4 m to the front edge");
  if (!inside(p.eye_m, EYE_M)) throw new Error("a painter's eye 1.4 to 2 m up");
  if (!inside(p.aside_m, ASIDE_M)) throw new Error("at most 3 m aside");
  if (!inside(p.back_m, BACK_M)) throw new Error("0.5 m nearer to 3 m further back");
  if (!inside(p.viewer_m, VIEWER_M)) throw new Error("an onlooker's eye 1.1 to 2 m up");
  return p;
}

const levelOf = (p: Painting) => (p.kind === "pit" ? -p.size_m : p.size_m);

/** The box's corners on the pavement: front left, front right, back right, back left. */
export function rim(p: Painting): Flat[] {
  const [half, far] = [WIDTH_M / 2, p.near_m + LENGTH_M];
  return [
    [-half, p.near_m],
    [half, p.near_m],
    [half, far],
    [-half, far],
  ];
}

/** Where the line of sight from the eye over `foot` through a point meets the pavement. */
export function ontoFloor([x, y, z]: Solid, foot: Flat, eyeM: number): Flat {
  const k = eyeM / (eyeM - z);
  return [foot[0] + (x - foot[0]) * k, foot[1] + (y - foot[1]) * k];
}

/** The part of a polygon on one side of a line along an axis (Sutherland and Hodgman). */
function cut(corners: Flat[], axis: 0 | 1, limit: number, sign: number): Flat[] {
  const kept: Flat[] = [];
  corners.forEach((b, i) => {
    const a = corners[(i || corners.length) - 1];
    const [da, db] = [sign * (a[axis] - limit), sign * (b[axis] - limit)];
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      kept.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    if (db >= 0) kept.push(b);
  });
  return kept;
}

function area(corners: Flat[]): number {
  let twice = 0;
  corners.forEach((b, i) => {
    const a = corners[(i || corners.length) - 1];
    twice += a[0] * b[1] - b[0] * a[1];
  });
  return Math.abs(twice) / 2;
}

/** The faces an eye in front of the box sees, the upright ones in bands from the pavement on. */
function faces(p: Painting, footX: number): { face: string; solid: Solid[] }[] {
  const [corners, level, half] = [rim(p), levelOf(p), WIDTH_M / 2];
  const pit = p.kind === "pit";
  const walls: [string, number, number][] = [pit ? ["back", 3, 2] : ["front", 0, 1]];
  if (pit ? footX > -half : footX < -half) walls.push(["left", 0, 3]);
  if (pit ? footX < half : footX > half) walls.push(["right", 1, 2]);
  const seen: { face: string; solid: Solid[] }[] = walls.flatMap(([face, i, j]) =>
    Array.from({ length: BANDS }, (_, band) => {
      const [upper, lower] = [(level * band) / BANDS, (level * (band + 1)) / BANDS];
      const [a, b] = [corners[i], corners[j]];
      const solid: Solid[] = [
        [...a, upper],
        [...b, upper],
        [...b, lower],
        [...a, lower],
      ];
      return { face, solid };
    }),
  );
  return [...seen, { face: "level", solid: corners.map((corner): Solid => [...corner, level]) }];
}

/** What the solid covers of the pavement for one eye; a pit shows only through its opening. */
function patches(p: Painting, foot: Flat, eyeM: number): Patch[] {
  const half = WIDTH_M / 2;
  return faces(p, foot[0])
    .map(({ face, solid }) => {
      let corners = solid.map((point) => ontoFloor(point, foot, eyeM));
      if (p.kind === "pit") {
        corners = cut(corners, 0, -half, 1);
        corners = cut(corners, 0, half, -1);
        corners = cut(corners, 1, p.near_m, 1);
        corners = cut(corners, 1, p.near_m + LENGTH_M, -1);
      }
      return { face, corners };
    })
    .filter(({ corners }) => area(corners) > 1e-9);
}

/** What lies on the pavement, for the painter's eye. */
export function painting(p: Painting): Patch[] {
  return patches(checked(p), [0, 0], p.eye_m);
}

/** What the true pit or block covers of the pavement for the onlooker's eye. */
export function real(p: Painting): Patch[] {
  return patches(checked(p), [p.aside_m, -p.back_m], p.viewer_m);
}

const stretchOf = (p: Painting) => p.eye_m / (p.eye_m - levelOf(p));

/** The far level's corners of the box that gives the onlooker the painting's picture. */
export function readCorners(p: Painting): Solid[] {
  const k = stretchOf(checked(p));
  const level = p.viewer_m * (1 - 1 / k);
  const foot: Flat = [p.aside_m, -p.back_m];
  return rim(p).map((corner) => {
    const [x, y] = ontoFloor([...corner, levelOf(p)], [0, 0], p.eye_m);
    return [foot[0] + (x - foot[0]) / k, foot[1] + (y - foot[1]) / k, level];
  });
}

/** The painting's measures, and what the onlooker's place makes of it. */
export function figures(p: Painting): StreetpaintingFigures {
  const [k, far] = [stretchOf(checked(p)), p.near_m + LENGTH_M];
  const pit = p.kind === "pit";
  const limit = pit ? (p.eye_m * LENGTH_M) / p.near_m : null;
  const [corner, edge] = [readCorners(p)[0], rim(p)[0]];
  const shift = Math.hypot(corner[0] - edge[0], corner[1] - edge[1]);
  return {
    stretch: k,
    front_m: pit ? null : p.near_m * (k - 1),
    length_m: pit ? LENGTH_M : far * k - p.near_m,
    far_width_m: limit === null || p.size_m < limit ? WIDTH_M * k : null,
    floor_limit_m: limit,
    read_size_m: Math.abs(corner[2]),
    shift_m: shift,
    lean_deg: (Math.atan2(shift, Math.abs(corner[2])) * 180) / Math.PI,
  };
}
