/**
 * Which solids fill space, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/space_filling.py`, the
 * solids, the pieces round one edge, the block, the angles and the walls, held to it by `simulate.test.ts`.
 *
 * Why here: the pieces are pulled apart under the reader's hand. Closed forms, no time loop. Lengths are in edges, angles in degrees.
 * A change to the model is made in Python first.
 */

export type Point = readonly [number, number, number];
type Range = readonly [number, number];
type SolidName = "tetrahedron" | "cube" | "octahedron" | "dodecahedron" | "icosahedron" | "rhombic" | "truncated";
export type KitName = SolidName | "mixed";
type Build = "ring" | "block";

const PHI = (1 + Math.sqrt(5)) / 2;
export const PULL: Range = [0, 0.6];
/** The surface of a cell of volume 1 in Kelvin's foam and, on average, in Weaire and Phelan's: the sources' values. */
const KELVIN_SURFACE = 5.306;
const WEAIRE_PHELAN_SURFACE = 5.288;
const CLOSED_DEG = 1e-9;

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: Point, b: Point, k = 1): Point => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;

function unit(a: Point): Point {
  const size = Math.sqrt(dot(a, a));
  return [a[0] / size, a[1] / size, a[2] / size];
}

function middleOf(points: readonly Point[]): Point {
  const sum = points.reduce<Point>((total, point) => plus(total, point), [0, 0, 0]);
  return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

/** Its corners, its centre at 0; its faces' outward unit normals; each face's corners, counter-clockwise as seen from outside. */
interface Solid {
  corners: readonly Point[];
  normals: readonly Point[];
  faces: readonly (readonly number[])[];
}

function faceOf(corners: readonly Point[], normal: Point): number[] {
  const reach = corners.map((corner) => dot(normal, corner));
  const furthest = Math.max(...reach);
  const on = reach.flatMap((r, n) => (r > furthest - 1e-9 ? [n] : []));
  const middle = middleOf(on.map((n) => corners[n]));
  const first = less(corners[on[0]], middle);
  const side = cross(normal, first);
  const round = (n: number) => {
    const away = less(corners[n], middle);
    const angle = Math.atan2(dot(away, side), dot(away, first));
    return angle < 0 ? angle + 2 * Math.PI : angle;
  };
  return [on[0], ...on.slice(1).sort((a, b) => round(a) - round(b))];
}

function solidOf(corners: readonly Point[], directions: readonly Point[], edge: number): Solid {
  const placed = corners.map(([x, y, z]): Point => [x / edge, y / edge, z / edge]);
  const normals = directions.map(unit);
  return { corners: placed, normals, faces: normals.map((normal) => faceOf(placed, normal)) };
}

/** The point with every choice of signs, each once. */
function signs(x: number, y: number, z: number): Point[] {
  const ways = (value: number) => (value ? [value, -value] : [0]);
  return ways(x).flatMap((a) => ways(y).flatMap((b) => ways(z).map((c): Point => [a, b, c])));
}

/** The same with the three places moved round. */
const turns = (x: number, y: number, z: number) => [...signs(x, y, z), ...signs(y, z, x), ...signs(z, x, y)];

const AXES = turns(1, 0, 0);
const CUBE = signs(1, 1, 1);
const TETRA = CUBE.filter(([x, y, z]) => x * y * z > 0);
const ICOSA = turns(0, 1, PHI);
const DODECA = [...CUBE, ...turns(0, PHI, 1 / PHI)];

export const SOLIDS: Record<SolidName, Solid> = {
  tetrahedron: solidOf(
    TETRA,
    TETRA.map(([x, y, z]): Point => [-x, -y, -z]),
    2 * Math.sqrt(2),
  ),
  cube: solidOf(CUBE, AXES, 2),
  octahedron: solidOf(AXES, CUBE, Math.sqrt(2)),
  dodecahedron: solidOf(DODECA, ICOSA, 2 / PHI),
  icosahedron: solidOf(ICOSA, DODECA, 2),
  rhombic: solidOf([...CUBE, ...turns(2, 0, 0)], turns(1, 1, 0), Math.sqrt(3)),
  truncated: solidOf([...turns(0, 1, 2), ...turns(0, 2, 1)], [...AXES, ...CUBE], Math.sqrt(2)),
};

/** One place in the ring: the solid, and how many corners its two faces at the edge have. */
type Place = readonly [SolidName, number, number];
/** What is set round the edge, piece after piece, and whether it fills space. */
interface Kit {
  ring: readonly Place[];
  fills: boolean;
}

const same = (name: SolidName, corners: number, count: number): Place[] =>
  Array.from({ length: count }, (): Place => [name, corners, corners]);

export const KITS: Record<KitName, Kit> = {
  tetrahedron: { ring: same("tetrahedron", 3, 5), fills: false },
  cube: { ring: same("cube", 4, 4), fills: true },
  octahedron: { ring: same("octahedron", 3, 3), fills: false },
  dodecahedron: { ring: same("dodecahedron", 5, 3), fills: false },
  icosahedron: { ring: same("icosahedron", 3, 2), fills: false },
  rhombic: { ring: same("rhombic", 4, 3), fills: true },
  truncated: {
    ring: [
      ["truncated", 6, 6],
      ["truncated", 6, 4],
      ["truncated", 4, 6],
    ],
    fills: true,
  },
  mixed: {
    ring: [
      ["tetrahedron", 3, 3],
      ["octahedron", 3, 3],
      ["tetrahedron", 3, 3],
      ["octahedron", 3, 3],
    ],
    fills: true,
  },
};

/** The engine's `Setup`: the kit, how many pieces stand round the edge, how far they are pulled apart, in edges, and what is built. */
export interface Setup {
  kit: KitName;
  count: number;
  pull: number;
  build: Build;
}

/** The engine's `Piece`: a solid in its place, the direction it was pulled in, and where round the edge it begins and ends. */
export interface Piece {
  solid: SolidName;
  corners: readonly Point[];
  away: Point;
  from_deg: number;
  to_deg: number;
}

/** The engine's `Figures`: the angles taken and left, the next piece's, how many fit, and a piece's surface at volume 1. */
export interface SpacefillFigures {
  filled_deg: number;
  left_deg: number;
  next_deg: number;
  fits: number;
  surface: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!Object.hasOwn(KITS, s.kit)) throw new Error("there is no such kit");
  const most = KITS[s.kit].ring.length;
  if (!Number.isInteger(s.count) || s.count < 1 || s.count > most) {
    throw new Error(`round this edge there is room for 1 to ${most} pieces`);
  }
  if (!(s.pull >= PULL[0] && s.pull <= PULL[1])) throw new Error("the pieces are 0 to 0.6 edges apart");
  if (s.build !== "ring" && s.build !== "block") throw new Error("a ring or a block is built");
  if (s.build === "block" && !KITS[s.kit].fills) throw new Error("only solids that fill space make a block");
}

/** The engine's `_edge`: two faces that meet, and the edge's lower and upper corner. */
function edgeOf(solid: Solid, first: number, second: number): readonly [number, number, number, number] {
  const meeting = (corner: number) => solid.faces.filter((face) => face.includes(corner)).length;
  for (const [one, ring] of solid.faces.entries()) {
    if (ring.length !== first) continue;
    for (const [at, high] of ring.entries()) {
      const low = ring[(at + 1) % ring.length];
      const other = solid.faces.findIndex(
        (across, n) => n !== one && across.length === second && across.includes(low) && across.includes(high),
      );
      if (other >= 0 && meeting(high) >= meeting(low)) return [one, other, low, high];
    }
  }
  throw new Error("the solid has no such edge");
}

function dihedralDeg([name, first, second]: Place): number {
  const solid = SOLIDS[name];
  const [one, other] = edgeOf(solid, first, second);
  return degrees(Math.acos(-dot(solid.normals[one], solid.normals[other])));
}

/** The solid with the edge upright through 0, its first face at `from` degrees round it, pulled outwards by `pull`. */
function upright(place: Place, from: number, pull: number): Piece {
  const [name, first, second] = place;
  const solid = SOLIDS[name];
  const [one, , low, high] = edgeOf(solid, first, second);
  const up = less(solid.corners[high], solid.corners[low]);
  const along = cross(up, solid.normals[one]);
  const inward = cross(up, along);
  const middle = middleOf([solid.corners[low], solid.corners[high]]);
  const angle = dihedralDeg(place);
  const [turn, half] = [radians(from), radians(from + angle / 2)];
  const away: Point = [Math.cos(half), Math.sin(half), 0];
  const corners = solid.corners.map((corner) => {
    const at = less(corner, middle);
    const [x, y] = [dot(at, along), dot(at, inward)];
    const turned: Point = [
      x * Math.cos(turn) - y * Math.sin(turn),
      x * Math.sin(turn) + y * Math.cos(turn),
      dot(at, up),
    ];
    return plus(turned, away, pull);
  });
  return { solid: name, corners, away, from_deg: from, to_deg: from + angle };
}

/** Positive or negative as the four corners are a right- or a left-handed system. */
function sense(points: readonly Point[]): number {
  const [a, b, c] = points.slice(0, 3).map((point) => less(point, points[3]));
  return dot(a, cross(b, c));
}

/** One piece, and a neighbour on each of its faces, pulled straight away from it. */
function block(kit: KitName, pull: number): Piece[] {
  const name = kit === "mixed" ? "octahedron" : kit;
  const solid = SOLIDS[name];
  const still = { from_deg: 0, to_deg: 0 };
  const neighbours = solid.faces.map((face, n): Piece => {
    const away = solid.normals[n];
    const middle = middleOf(face.map((corner) => solid.corners[corner]));
    if (kit !== "mixed") {
      const corners = solid.corners.map((corner) => plus(plus(corner, middle, 2), away, pull));
      return { solid: name, corners, away, ...still };
    }
    const [a, b, c] = face.map((corner) => solid.corners[corner]);
    const tip = plus(middle, away, Math.sqrt(2 / 3));
    // In an order in which the solid's own faces look outwards.
    const corners = sense([a, b, c, tip]) * sense(SOLIDS.tetrahedron.corners) < 0 ? [b, a, c, tip] : [a, b, c, tip];
    return { solid: "tetrahedron", corners: corners.map((corner) => plus(corner, away, pull)), away, ...still };
  });
  return [{ solid: name, corners: solid.corners, away: [0, 0, 0], ...still }, ...neighbours];
}

/** Every piece in its place. The ring's crack, if there is one, is centred on the direction of x. */
export function pieces(s: Setup): Piece[] {
  check(s);
  if (s.build === "block") return block(s.kit, s.pull);
  const { ring } = KITS[s.kit];
  let at = Math.max(0, 360 - ring.reduce((sum, place) => sum + dihedralDeg(place), 0)) / 2;
  return ring.slice(0, s.count).map((place) => {
    const piece = upright(place, at, s.pull);
    at = piece.to_deg;
    return piece;
  });
}

/** The surface of the solid brought to volume 1. */
function surface(name: SolidName): number {
  const solid = SOLIDS[name];
  let area = 0;
  let volume = 0;
  solid.faces.forEach((face, n) => {
    const normal = solid.normals[n];
    const first = solid.corners[face[0]];
    let size = 0;
    for (let i = 1; i + 1 < face.length; i++) {
      const [b, c] = [face[i], face[i + 1]].map((corner) => less(solid.corners[corner], first));
      size += dot(normal, cross(b, c)) / 2;
    }
    area += size;
    volume += (size * dot(normal, first)) / 3;
  });
  return area / volume ** (2 / 3);
}

type Wall = "cube" | "rhombic" | "truncated" | "kelvin" | "weaire" | "ball";

/** The surface of a cell of volume 1: three solids that fill space, the two foams, and a ball. */
export function walls(): (readonly [Wall, number])[] {
  return [
    ["cube", surface("cube")],
    ["rhombic", surface("rhombic")],
    ["truncated", surface("truncated")],
    ["kelvin", KELVIN_SURFACE],
    ["weaire", WEAIRE_PHELAN_SURFACE],
    ["ball", (36 * Math.PI) ** (1 / 3)],
  ];
}

/** The page's numbers. */
export function figures(s: Setup): SpacefillFigures {
  check(s);
  const angles = KITS[s.kit].ring.map(dihedralDeg);
  const filled = angles.slice(0, s.count).reduce((sum, angle) => sum + angle, 0);
  const left = 360 - filled;
  return {
    filled_deg: filled,
    left_deg: left > CLOSED_DEG ? left : 0,
    next_deg: angles[s.count % angles.length],
    fits: angles.length,
    surface: s.kit === "mixed" ? null : surface(s.kit),
  };
}
