/**
 * The drawing of the rattleback's page: `StoneView`, the stone on the floor
 * seen at a slant.
 *
 * Apart from `rattleback-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `rattleback-charts.tsx` the charts, `rattleback-sections.tsx` the text below.
 *
 * The stone is drawn as the lower half of an ellipsoid, two time units of
 * height deep, whose bottom has the model's two curvatures, turned by the skew
 * against the axes of inertia, along which its two weights lie. The model
 * knows only the bottom near its lowest point (a paraboloid); the rest of the
 * hull is the drawing's. It rocks about its contact point, as the engine's
 * upward vertical says, and turns about the vertical by the angle the spin
 * has turned it. Where it wanders on the floor is not modelled, so the
 * drawing keeps the contact point in the middle.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { contactM, type Stone, type Vector } from "./simulate/rattleback";
import { STAGE, VIEW_FRAME } from "./stage";

/** The view, in its own units: one height `a` is `scale` units; seen from `el` above the floor. */
const VIEW = { width: 360, height: 200, cx: 180, floorY: 128, scale: 18, el: (24 * Math.PI) / 180 };
const AROUND = 32;
const RINGS = 7;
/** The drawn hull's depth below its deck, and the deck above the centre of mass, in heights a. */
const DEPTH = 2;
const DECK = 1;
/** The two weights on the deck, this far out along the long axis of inertia, in heights a. */
const WEIGHT_AT = 4.2;
/** From where the light falls: up, to the left and towards the reader. */
const LIGHT = (() => {
  const v = [-0.45, -0.5, 0.74];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();
const TO_CAMERA = [0, -Math.cos(VIEW.el), Math.sin(VIEW.el)];
const STONE_HUE = 1;
const END_HUE = 4;

type Matrix = number[][];

/** The hull's points in the stone's axes (z down, in heights a), ring by ring from the deck's rim to the bottom. */
function hullOf(stone: Stone): Vector[][] {
  const lx = Math.sqrt(DEPTH / stone.across);
  const ly = Math.sqrt(DEPTH / stone.along);
  const xi = stone.skew_deg * (Math.PI / 180);
  const [c, s] = [Math.cos(xi), Math.sin(xi)];
  return Array.from({ length: RINGS + 1 }, (_, i) => {
    const v = (i / RINGS) * (Math.PI / 2);
    return Array.from({ length: AROUND }, (_, j): Vector => {
      const t = (2 * Math.PI * j) / AROUND;
      const [x, y] = [lx * Math.cos(v) * Math.cos(t), ly * Math.cos(v) * Math.sin(t)];
      return [x * c - y * s, x * s + y * c, -DECK + DEPTH * Math.sin(v)];
    });
  });
}

/** From the stone's axes to the floor's (z up): flipped so z points up, tilted
 *  so the stone's upward vertical `u` stands up, turned by `turned` about the vertical. */
function placing(u: readonly number[], turned: number): Matrix {
  const [dx, dy, dz] = [u[0], -u[1], -u[2]];
  const sin = Math.hypot(dx, dy);
  const cos = Math.min(1, Math.max(-1, dz));
  const [kx, ky] = sin > 1e-12 ? [dy / sin, -dx / sin] : [1, 0];
  const tilt: Matrix = [
    [cos + kx * kx * (1 - cos), kx * ky * (1 - cos), ky * sin],
    [kx * ky * (1 - cos), cos + ky * ky * (1 - cos), -kx * sin],
    [-ky * sin, kx * sin, cos],
  ];
  const [c, s] = [Math.cos(turned), Math.sin(turned)];
  const turn: Matrix = [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
  const flip = [1, -1, -1];
  return turn.map((row) => [0, 1, 2].map((j) => [0, 1, 2].reduce((sum, k) => sum + row[k] * tilt[k][j], 0) * flip[j]));
}

const apply = (m: Matrix, p: readonly number[]): Vector => [
  m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2],
  m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2],
  m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2],
];

const onScreen = ([x, y, z]: Vector): [number, number] => [
  VIEW.cx + VIEW.scale * x,
  VIEW.floorY - VIEW.scale * (z * Math.cos(VIEW.el) + y * Math.sin(VIEW.el)),
];

const pathOf = (points: Vector[]) =>
  `M${points
    .map(onScreen)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join("L")}Z`;

const minus = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

interface Face {
  d: string;
  light: number;
}

/** The faces turned to the reader, each with its share of the light: the hull
 *  is convex, so the faces turned away are all that is hidden. */
function facesOf(hull: Vector[][], m: Matrix, contact: Vector): { faces: Face[]; deck: Face | null } {
  const placed = hull.map((ring) => ring.map((p) => apply(m, minus(p, contact))));
  const middle = apply(m, minus([0, 0, -DECK], contact));
  const faces: Face[] = [];
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < AROUND; j++) {
      const k = (j + 1) % AROUND;
      const quad = [placed[i][j], placed[i][k], placed[i + 1][k], placed[i + 1][j]];
      let normal = cross(minus(quad[2], quad[0]), minus(quad[3], quad[1]));
      if (dot(normal, minus(quad[0], middle)) < 0) normal = [-normal[0], -normal[1], -normal[2]];
      if (dot(normal, TO_CAMERA) <= 0) continue;
      const size = Math.hypot(...normal) || 1;
      faces.push({ d: pathOf(quad), light: Math.max(0, dot(normal, LIGHT) / size) });
    }
  }
  const up = apply(m, [0, 0, -1]);
  const deck = dot(up, TO_CAMERA) > 0 ? { d: pathOf(placed[0]), light: Math.max(0, dot(up, LIGHT)) } : null;
  return { faces, deck };
}

/** The stone at a slant on its floor: lit faces, the deck with its two weights
 *  (the end along the inertia's +y marked), its shadow straight below. */
export function StoneView({ stone, u, turned }: { stone: Stone; u: readonly number[]; turned: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const hull = useMemo(() => hullOf(stone), [stone]);
  const m = placing(u, turned);
  const contact = contactM(stone, u).map((v) => v / stone.height_m) as Vector;
  const { faces, deck } = facesOf(hull, m, contact);
  const shadow = hull[0].map((p): Vector => {
    const [x, y] = apply(m, minus(p, contact));
    return [x, y, 0];
  });
  const weights = [WEIGHT_AT, -WEIGHT_AT].map((y) => onScreen(apply(m, minus([0, y, -DECK], contact))));
  const floor = { rx: VIEW.scale * 9.5, ry: VIEW.scale * 9.5 * Math.sin(VIEW.el) };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.rattleback.view_stone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse cx={VIEW.cx} cy={VIEW.floorY} rx={floor.rx} ry={floor.ry} className="fill-current" fillOpacity={0.07} />
      <path d={pathOf(shadow)} className="fill-current" fillOpacity={0.16} />
      {faces.map((f, i) => (
        <path
          key={i}
          d={f.d}
          fill={hue(STONE_HUE)}
          fillOpacity={0.35 + 0.65 * f.light}
          stroke={hue(STONE_HUE)}
          strokeWidth={0.4}
        />
      ))}
      {deck && (
        <>
          <path d={deck.d} fill={hue(STONE_HUE)} fillOpacity={0.45 + 0.55 * deck.light} stroke="currentColor" />
          <circle cx={weights[0][0]} cy={weights[0][1]} r={4} fill={hue(END_HUE)} stroke="currentColor" />
          <circle cx={weights[1][0]} cy={weights[1][1]} r={4} className="fill-current" />
        </>
      )}
    </svg>
  );
}
