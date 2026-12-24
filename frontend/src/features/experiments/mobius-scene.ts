/**
 * The strip as the eye sees it: `scene` lays the surface of `simulate/mobius.ts`
 * into the picture, facet by facet, the furthest first, and says of every facet
 * which face shows, what the ant has painted and where the scissors have been.
 *
 * Apart from `mobius-views.tsx` because it is arithmetic: it knows no colour
 * and no element, only places in pixels. It decides nothing the page states.
 */

import { at, cutLines, laneCm, type Strip, type StripFigures, type Vec3 } from "./simulate/mobius";

export type Vec2 = readonly [number, number];

export const BOX = { width: 480, height: 350 } as const;
/** The middle of the ring in the box, pixels a centimetre, and how high the eye stands. */
const CAMERA = { x: 240, y: 175, scale: 19.5, up: (34 * Math.PI) / 180 } as const;
/** Facets a round; a round and a half of twist still looks round. */
const FACETS = 60;
/** How far before its facet the ant is painted, cm, so the paper it stands on never covers it. */
const NEARER_CM = 0.7;
/** The scissors, longer and on both sides of the paper: so far, or a slope covers a handle. */
const HANDLES_CM = 1.8;
/** How far behind it on the far side: more, or a leg shows through where the paper slopes away from the eye. */
const FURTHER_CM = 1.8;

/** One facet of the paper. */
export interface Facet {
  outline: Vec2[];
  /** The strip's own edges along it, and what the scissors have cut across it. */
  edges: Vec2[][];
  cuts: Vec2[][];
  /** The join, where the walk begins, as long as the strip is whole. */
  join: Vec2[] | null;
  depth: number;
  /** Which piece it belongs to. */
  piece: number;
  /** Whether the face the eye sees is the one the ant starts on, and how squarely it faces the eye, 0 to 1. */
  front: boolean;
  square: number;
  painted: boolean;
}

/** Who goes round: the ant or the scissors, their lines in the picture. */
export interface Traveller {
  lines: Vec2[][];
  spot: Vec2;
  depth: number;
  /** Whether the paper lies between it and the eye. */
  behind: boolean;
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
const across = (a: Vec3, b: Vec3): Vec3 =>
  unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
/** `base` and so many centimetres along each of three directions. */
const from = (base: Vec3, ways: readonly (readonly [Vec3, number])[]): Vec3 =>
  ways.reduce<Vec3>((p, [way, cm]) => [p[0] + way[0] * cm, p[1] + way[1] * cm, p[2] + way[2] * cm], base);

/** The picture from a place `turn` degrees round the ring: a point's place in it, and the way to the eye. */
function camera(turn: number) {
  const [s, c] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  const [su, cu] = [Math.sin(CAMERA.up), Math.cos(CAMERA.up)];
  const eye: Vec3 = [-s * cu, -c * cu, su];
  const seen = ([x, y, z]: Vec3): Vec2 => [
    CAMERA.x + CAMERA.scale * (c * x - s * y),
    CAMERA.y - CAMERA.scale * (z * cu + (s * x + c * y) * su),
  ];
  return { eye, seen };
}

/** The lines where the scissors have been, on the facet `k` of the round, as places across the strip. */
function cutHere(strip: Strip, closed: boolean, k: number): number[] {
  if (closed || strip.cut === "none") return [];
  const lines = cutLines(strip.twists, strip.cut);
  const gone = strip.way * FACETS;
  const begun = lines.at(-1)!;
  const met = strip.twists % 2 ? -begun : begun;
  return [...(gone > k ? [begun] : []), ...(gone > FACETS + k && met !== begun ? [met] : [])];
}

/** The ant or the scissors, at `v` on the face the walk began on. */
function travellerOf(strip: Strip, closed: boolean, turn: number): Traveller | null {
  if (strip.cut !== "none" && closed) return null;
  const { eye, seen } = camera(turn);
  const v = strip.cut === "none" ? 0 : cutLines(strip.twists, strip.cut).at(-1)!;
  const base = at(strip.twists, strip.way, v);
  const ahead = unit(minus(at(strip.twists, strip.way + 0.001, v), base));
  const side = unit(minus(at(strip.twists, strip.way, v + 1), base));
  // The face that is turned to the eye where the page opens.
  const up = across(side, ahead);
  const place = (along: number, beside: number, above: number) =>
    seen(
      from(base, [
        [ahead, along],
        [side, beside],
        [up, above],
      ]),
    );
  const legs = [-0.3, 0.1, 0.5].map((x) => [
    place(x * 1.7, -0.75, 0),
    place(x, -0.3, 0.45),
    place(x, 0.3, 0.45),
    place(x * 1.7, 0.75, 0),
  ]);
  const body = [place(-0.75, 0, 0.35), place(0.1, 0, 0.45), place(0.85, 0, 0.4)];
  const blades = [-1, 1].map((k) => [place(-1.5, 0.55 * k, 0), place(0, 0, 0), place(1.3, -0.3 * k, 0)]);
  // Scissors hold the paper from both sides; an ant stands on one.
  const behind = strip.cut === "none" && dot(up, eye) < 0;
  return {
    lines: strip.cut === "none" ? [body, ...legs] : blades,
    spot: seen(base),
    depth: dot(base, eye) + (behind ? -FURTHER_CM : strip.cut === "none" ? NEARER_CM : HANDLES_CM),
    behind,
  };
}

/** Every facet, the furthest first, and who goes round on them. */
export function scene(strip: Strip, shown: StripFigures, turn: number) {
  const { eye, seen } = camera(turn);
  const facets: Facet[] = [];
  const cut = shown.closed && strip.cut !== "none";
  shown.pieces.forEach((piece, index) => {
    const lane = laneCm(piece.lane_cm, cut ? strip.apart : 0);
    const [low, high] = [lane - piece.width_cm / 2, lane + piece.width_cm / 2];
    const spot = (k: number, v: number) => at(strip.twists, k / FACETS, v);
    for (let k = 0; k < piece.rounds * FACETS; k++) {
      const corners = [spot(k, low), spot(k + 1, low), spot(k + 1, high), spot(k, high)] as const;
      const middle = from(
        [0, 0, 0],
        corners.map((c) => [c, 0.25] as const),
      );
      const up = across(minus(corners[3], corners[0]), minus(spot(k + 1, lane), spot(k, lane)));
      const facing = dot(up, eye);
      const front = facing >= 0;
      const gone = strip.way * FACETS - (front ? 0 : FACETS);
      const flat = corners.map(seen);
      facets.push({
        outline: flat,
        edges: [
          [flat[0], flat[1]],
          [flat[2], flat[3]],
        ],
        cuts: cutHere(strip, shown.closed, k).map((v) => [seen(spot(k, v)), seen(spot(k + 1, v))]),
        join: k === 0 && !cut ? [flat[0], flat[3]] : null,
        depth: dot(middle, eye),
        piece: index,
        front,
        square: Math.abs(facing),
        painted: strip.cut === "none" && (front || strip.twists % 2 === 1) && gone > k,
      });
    }
  });
  facets.sort((a, b) => a.depth - b.depth);
  return { facets, traveller: travellerOf(strip, shown.closed, turn) };
}
