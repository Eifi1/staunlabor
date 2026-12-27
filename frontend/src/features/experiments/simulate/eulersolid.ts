/**
 * Corners minus edges plus faces, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/euler_polyhedron.py`,
 * the solids cut and built upon and what is counted on them, held to it by `simulate.test.ts`.
 *
 * Why here: the solid changes under the reader's hand. Closed forms, no time loop. A change to the model is made in Python first.
 */

import { SOLIDS, type Point } from "./spacefill";

export type SolidName = "tetrahedron" | "cube" | "octahedron" | "dodecahedron" | "icosahedron" | "ring";
type Made = "own" | "cut" | "roof";
type Kind = "ring" | "ball" | "dome" | "solid";

/** The solids to choose from, and how many corners and faces of each can be worked on. */
export const MOST: Record<SolidName, readonly [number, number]> = {
  tetrahedron: [4, 4],
  cube: [8, 6],
  octahedron: [6, 8],
  dodecahedron: [20, 12],
  icosahedron: [12, 20],
  ring: [8, 16],
};
/** How far along the shortest edge a cut goes. */
const CUT_AT = 1 / 3;
/** How steep a roof is at the face's nearest edge, degrees. */
const ROOF_DEG = 20;
/** The ring: half its width outside, half the hole's, half its height. */
const RING = [1.5, 0.6, 0.45] as const;

/** The engine's `Setup`: the solid, how many of its corners are cut off, on how many of its faces a roof stands. */
export interface Setup {
  solid: SolidName;
  cuts: number;
  roofs: number;
}

/** The engine's `Face`: its corners' numbers, counter-clockwise from outside, how it came about, and whether it lies in the hole. */
export interface Face {
  ring: readonly number[];
  made: Made;
  inside: boolean;
}

/** The engine's `Body`: the corners' places and the faces. */
interface Body {
  corners: readonly Point[];
  faces: readonly Face[];
}

/** The engine's `Figures`: what is counted on the body. */
export interface EulersolidFigures {
  corners: number;
  edges: number;
  faces: number;
  balance: number;
  pentagons: number;
  hexagons: number;
  fives: number;
  sixes: number;
  kind: Kind;
}

/** The engine's `Share`: a face's part in the balance, in sixths, and how many such faces make 2. */
interface Share {
  corners: number;
  sixths: number;
  needed: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!Object.hasOwn(MOST, s.solid)) throw new Error("there is no such solid");
  const [corners, faces] = MOST[s.solid];
  if (!Number.isInteger(s.cuts) || s.cuts < 0 || s.cuts > corners) {
    throw new Error(`of this solid 0 to ${corners} corners can be cut off`);
  }
  if (!Number.isInteger(s.roofs) || s.roofs < 0 || s.roofs > faces) {
    throw new Error(`on this solid there is room for 0 to ${faces} roofs`);
  }
}

const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The place that share of the way from a to b. */
const toward = (a: Point, b: Point, share: number): Point => [
  a[0] + share * (b[0] - a[0]),
  a[1] + share * (b[1] - a[1]),
  a[2] + share * (b[2] - a[2]),
];

/** The way out of a flat face, from all its corners in order, not yet of length 1: three in a row may lie on one line. */
export function outOf(points: readonly Point[]): Point {
  return points.reduce<Point>(
    ([x, y, z], a, n) => {
      const b = points[(n + 1) % points.length];
      return [x + a[1] * b[2] - a[2] * b[1], y + a[2] * b[0] - a[0] * b[2], z + a[0] * b[1] - a[1] * b[0]];
    },
    [0, 0, 0],
  );
}

function normal(points: readonly Point[]): Point {
  const out = outOf(points);
  const size = Math.sqrt(dot(out, out));
  return [out[0] / size, out[1] / size, out[2] / size];
}

const ROUND = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

/** The square ring: four corners round, each with an outer and an inner place at the top and at the bottom. */
function squareRing(): Body {
  const [outer, inner, high] = RING;
  const corners = ROUND.flatMap(([x, y]) =>
    [outer, inner].flatMap((half) => [high, -high].map((z): Point => [x * half, y * half, z])),
  );
  const sides = ROUND.map((_, n) => [4 * n, 4 * ((n + 1) % 4)] as const);
  const own = (ring: number[], inside = false): Face => ({ ring, made: "own", inside });
  return {
    corners,
    faces: [
      ...sides.map(([a, b]) => own([a, b, b + 2, a + 2])),
      ...sides.map(([a, b]) => own([a + 1, b + 1, b, a])),
      ...sides.map(([a, b]) => own([a + 2, b + 2, b + 3, a + 3], true)),
      ...sides.map(([a, b]) => own([a + 3, b + 3, b + 1, a + 1])),
    ],
  };
}

function start(name: SolidName): Body {
  if (name === "ring") return squareRing();
  const { corners, faces } = SOLIDS[name];
  return { corners, faces: faces.map((ring): Face => ({ ring, made: "own", inside: false })) };
}

/** Numbers in the order of their heights, the highest first; equal ones, but for rounding, as they stand. */
function fromTheTop(heights: readonly number[]): number[] {
  const steps = heights.map((height) => Math.round(height * 1e6));
  return heights.map((_, n) => n).sort((a, b) => steps[b] - steps[a]);
}

/** The number beside the one at `at` in the ring, one back or one on. */
const beside = (ring: readonly number[], at: number, step: number) => ring[(at + step + ring.length) % ring.length];

/** The cut at a corner of the whole solid: its direction, the way out from the middle (for the ring the corner's own diagonal), and
 *  how deep it goes, a third of the shortest way along the edges. */
function plane(whole: Body, corner: number, isRing: boolean): readonly [Point, number] {
  const place = whole.corners[corner];
  const out: Point = isRing ? [Math.sign(place[0]), Math.sign(place[1]), Math.sign(place[2])] : place;
  const drops = whole.faces.flatMap(({ ring }) => {
    const at = ring.indexOf(corner);
    return at < 0 ? [] : [dot(out, less(place, whole.corners[beside(ring, at, -1)]))];
  });
  return [out, CUT_AT * Math.min(...drops)];
}

/** The corner taken off by that plane. */
function cut(shape: Body, corner: number, [out, depth]: readonly [Point, number]): Body {
  const place = shape.corners[corner];
  const after = new Map<number, number>();
  for (const { ring } of shape.faces) {
    const at = ring.indexOf(corner);
    if (at >= 0) after.set(beside(ring, at, 1), beside(ring, at, -1));
  }
  const corners = [...shape.corners];
  const fresh = new Map<number, number>();
  for (const other of after.keys()) {
    const drop = dot(out, less(place, shape.corners[other]));
    fresh.set(other, corners.length);
    corners.push(toward(place, shape.corners[other], depth / drop));
  }
  const newBy = (other: number) => fresh.get(other) as number;
  const faces = shape.faces.map((face): Face => {
    const at = face.ring.indexOf(corner);
    if (at < 0) return face;
    const between = [newBy(beside(face.ring, at, -1)), newBy(beside(face.ring, at, 1))];
    return { ...face, ring: [...face.ring.slice(0, at), ...between, ...face.ring.slice(at + 1)] };
  });
  // Round the gap the other way than the faces beside it run.
  const [first] = after.keys();
  const gap = [newBy(first)];
  for (let other = after.get(first) as number; other !== first; other = after.get(other) as number) {
    gap.push(newBy(other));
  }
  return { corners, faces: [...faces, { ring: gap, made: "cut", inside: false }] };
}

/** How far the point is from the line through a and b. */
function reach(a: Point, b: Point, point: Point): number {
  const [along, there] = [less(b, a), less(point, a)];
  return Math.sqrt(Math.max(0, dot(there, there) - dot(along, there) ** 2 / dot(along, along)));
}

/** A flat pyramid on that face. */
function roof(shape: Body, number: number): Body {
  const face = shape.faces[number];
  const points = face.ring.map((n) => shape.corners[n]);
  const mean = (axis: 0 | 1 | 2) => points.reduce((sum, point) => sum + point[axis], 0) / points.length;
  const middle: Point = [mean(0), mean(1), mean(2)];
  const nearest = Math.min(...points.map((point, n) => reach(points.at(n - 1) as Point, point, middle)));
  const rise = Math.tan((ROOF_DEG * Math.PI) / 180) * nearest;
  const up = normal(points);
  const tip: Point = [middle[0] + rise * up[0], middle[1] + rise * up[1], middle[2] + rise * up[2]];
  const top = shape.corners.length;
  const sides = face.ring.map((corner, n): Face => ({
    ring: [face.ring.at(n - 1) as number, corner, top],
    made: "roof",
    inside: face.inside,
  }));
  return { corners: [...shape.corners, tip], faces: [...shape.faces.filter((_, n) => n !== number), ...sides] };
}

/** The solid with its corners cut off, from the top downwards, and then the roofs on its own faces, from the top too. */
export function body(s: Setup): Body {
  check(s);
  const whole = start(s.solid);
  let shape = whole;
  // The ring's outer corners stand first and second of each four.
  const outer = shape.corners.flatMap((_, n) => (s.solid !== "ring" || n % 4 < 2 ? [n] : []));
  const order = fromTheTop(outer.map((n) => shape.corners[n][2])).map((n) => outer[n]);
  const heights = shape.faces.map((face) => normal(face.ring.map((n) => shape.corners[n]))[2]);
  for (const corner of order.slice(0, s.cuts)) shape = cut(shape, corner, plane(whole, corner, s.solid === "ring"));
  // From the last number down, so that a roof does not move the numbers still to come.
  const roofed = fromTheTop(heights).slice(0, s.roofs);
  for (const number of roofed.sort((a, b) => b - a)) shape = roof(shape, number);
  return shape;
}

/** The body's corners, edges and faces, counted. */
export function figures(s: Setup): EulersolidFigures {
  const faces = body(s).faces.map((face) => face.ring);
  const edges = new Map<string, readonly [number, number]>();
  for (const ring of faces) {
    ring.forEach((a, n) => {
      const b = beside(ring, n, 1);
      const [low, high] = [Math.min(a, b), Math.max(a, b)];
      edges.set(`${low}-${high}`, [low, high]);
    });
  }
  const meeting = new Map<number, number>();
  for (const n of [...edges.values()].flat()) meeting.set(n, (meeting.get(n) ?? 0) + 1);
  const many = [...meeting.values()];
  const [pentagons, hexagons] = [5, 6].map((size) => faces.filter((ring) => ring.length === size).length);
  const [fives, sixes] = [5, 6].map((size) => many.filter((count) => count === size).length);
  let kind: Kind = "solid";
  if (s.solid === "ring") kind = "ring";
  else if (pentagons + hexagons === faces.length && many.every((count) => count === 3)) kind = "ball";
  else if (sixes > 0 && fives + sixes === many.length && faces.every((ring) => ring.length === 3)) kind = "dome";
  return {
    corners: many.length,
    edges: edges.size,
    faces: faces.length,
    balance: many.length - edges.size + faces.length,
    pentagons,
    hexagons,
    fives,
    sixes,
    kind,
  };
}

/** What a face adds to the balance where three faces meet at every corner, from the triangle to the heptagon. */
export function shares(): Share[] {
  return [3, 4, 5, 6, 7].map((n) => ({ corners: n, sixths: 6 - n, needed: n < 6 ? Math.floor(12 / (6 - n)) : null }));
}
