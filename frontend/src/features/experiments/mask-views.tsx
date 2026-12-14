/**
 * The drawings of the hollow face's page: `PlanView`, `FaceView`.
 *
 * Apart from `mask-page.tsx` from the first line, as every page since the size
 * limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `mask-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { radians } from "./simulate/python";
import {
  ARC_DEG,
  COLUMNS,
  HALF_HEIGHT_M,
  ROWS,
  brightness,
  corners,
  eyePoints,
  hollow,
  lightDirection,
  normals,
  perspectivePicture,
  picture,
  profile,
  shown,
  turned,
  type Mask,
} from "./simulate/mask";
import { VIEW_FRAME } from "./stage";

/** The views: squares of this many units. */
const VIEW = 320;
/** From above: the mask's middle, its scale (drawn 700 times a metre, far
 *  larger than the circle the visitor walks, which is not to scale) and the
 *  circle's radius, px. */
const PLAN = { cx: VIEW / 2, cy: 88, k: 700, r: 190 } as const;
/** The visitor's place snaps to whole degrees. */
const SNAP_DEG = 1;
/** The face's picture: its half height takes this share of the view. */
const FACE_SHARE = 0.42;
/** The cells' shade: the darkest a cell turned from the lamp gets, as a share
 *  of the brightest, and the lightness the two map to, %. */
const AMBIENT = 0.15;
const LIGHTNESS = { dark: 18, span: 72 } as const;
/** The face's own colour, a plaster's, the same in both appearances. */
const PLASTER = { hue: 28, saturation: 22 } as const;
export const BELIEVED_HUE = 2;
export const VISITOR_HUE = 0;

export const clampView = (deg: number) => Math.min(ARC_DEG, Math.max(-ARC_DEG, deg));
const snap = (deg: number) => Math.round(deg / SNAP_DEG) * SNAP_DEG;

/** A place from above, `(x, z)` m from the mask's middle, `z` towards the
 *  visitor, drawn at the mask's own scale. */
const planPx = (x: number, z: number): [number, number] => [PLAN.cx + PLAN.k * x, PLAN.cy + PLAN.k * z];

/** Where the visitor stands from above, `deg` right of the mask's axis. */
const visitorPx = (deg: number): [number, number] => [
  PLAN.cx + PLAN.r * Math.sin(radians(deg)),
  PLAN.cy + PLAN.r * Math.cos(radians(deg)),
];

const path = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("");

/** The face's cut from above: the raised one's, or the mask's (its relief
 *  turned inside out), turned by `turnDeg`. */
function cut(side: "hollow" | "raised", turnDeg: number): [number, number][] {
  return profile().map(([x, z]) => {
    const p = turned([x, 0, side === "hollow" ? -z : z], radians(turnDeg));
    return planPx(p[0], p[2]);
  });
}

/** The arc the visitor walks, with its ends. */
function Arc() {
  const [x0, y0] = visitorPx(-ARC_DEG);
  const [x1, y1] = visitorPx(ARC_DEG);
  return (
    <path
      d={`M${x0},${y0}A${PLAN.r},${PLAN.r} 0 0 0 ${x1},${y1}`}
      fill="none"
      stroke="currentColor"
      strokeOpacity={0.4}
      strokeDasharray="3 4"
    />
  );
}

/** The way the face seems to look: an arrow from the mask's middle. */
function Gaze({ turnDeg, color }: { turnDeg: number; color: string }) {
  const { t } = useTranslation();
  const a = radians(turnDeg);
  const length = 0.72 * PLAN.r;
  const tip: [number, number] = [PLAN.cx + length * Math.sin(a), PLAN.cy + length * Math.cos(a)];
  const back = (side: number): [number, number] => [
    tip[0] - 10 * Math.sin(a + side * 0.4),
    tip[1] - 10 * Math.cos(a + side * 0.4),
  ];
  return (
    <g stroke={color} strokeWidth={2} fill="none" strokeLinecap="round">
      <line x1={PLAN.cx} y1={PLAN.cy} x2={tip[0]} y2={tip[1]} />
      <path d={path([back(1), tip, back(-1)])} />
      <text
        x={tip[0] + 14 * Math.sin(a)}
        y={tip[1] + 14 * Math.cos(a) + 4}
        fontSize={10}
        textAnchor="middle"
        fill={color}
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {t("experiments.mask.plan.gaze")}
      </text>
    </g>
  );
}

/**
 * The mask from above: its face cut across through the nose's wings, hollow
 * (the nose pointing away) or raised, the raised face the eye takes it for,
 * turned by the turn it reads (dashed), its gaze, the arc the visitor walks
 * and the visitor on it, with the line of sight. The mask is drawn far larger
 * than the arc. Given `onView`, the visitor is taken by mouse or finger and
 * walked along the arc.
 */
export function PlanView({
  m,
  viewDeg,
  turnDeg,
  onView,
}: {
  m: Mask;
  viewDeg: number;
  turnDeg: number;
  onView?: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const grabbing = useRef(false);
  const [held, setHeld] = useState(false);
  const real = useMemo(() => cut(m.hollow ? "hollow" : "raised", 0), [m.hollow]);
  const believed = cut("raised", turnDeg);
  const [vx, vy] = visitorPx(viewDeg);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onView) return;
    onView(clampView(snap((Math.atan2(p[0] - PLAN.cx, p[1] - PLAN.cy) * 180) / Math.PI)));
  };
  const release = () => {
    grabbing.current = false;
    setHeld(false);
  };
  const start = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onView || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = true;
    setHeld(true);
    follow(svg, e.clientX, e.clientY);
  };
  const visitor = hue(VISITOR_HUE);
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.mask.view_plan")}
      className={`${VIEW_FRAME} aspect-square ${onView ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <Arc />
      <line x1={vx} y1={vy} x2={PLAN.cx} y2={PLAN.cy} stroke={visitor} strokeOpacity={0.6} strokeDasharray="4 3" />
      <path d={path(believed)} fill="none" stroke={hue(BELIEVED_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <path d={path(real)} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
      <Gaze turnDeg={turnDeg} color={hue(BELIEVED_HUE)} />
      <text x={PLAN.cx} y={16} fontSize={10} textAnchor="middle" fill="currentColor">
        {t(m.hollow ? "experiments.mask.plan.hollow" : "experiments.mask.plan.raised")}
      </text>
      <g
        ref={onView ? holdTouch : undefined}
        className={onView ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={start}
      >
        <circle cx={vx} cy={vy} r={20} fill="transparent" />
        <circle cx={vx} cy={vy} r={8} fill={visitor} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
        <text
          x={vx}
          y={vy + 22}
          fontSize={10}
          textAnchor="middle"
          fill="currentColor"
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {t("experiments.mask.plan.you")}
        </text>
      </g>
    </svg>
  );
}

/** A cell's fill: its brightness under the lamp, as the plaster's lightness. */
function shade(b: number): string {
  const l = LIGHTNESS.dark + LIGHTNESS.span * (AMBIENT + (1 - AMBIENT) * b);
  return `hsl(${PLASTER.hue} ${PLASTER.saturation}% ${l.toFixed(1)}%)`;
}

/** Each cell's fill for this side and lamp: the cells' fronts are the side's
 *  own, the mask's inside facing the mirror of the raised face's. */
function useShades(m: Mask): string[] {
  return useMemo(() => {
    const towards = lightDirection(m.light);
    return normals(shown(m.hollow)).map((n) => shade(brightness(n, towards)));
  }, [m.hollow, m.light]);
}

/**
 * What the visitor sees: the true picture of the mask (or of the raised face)
 * from where they stand, every cell shaded by the lamp, the pupils at the
 * eyes. No part of the face hides another within the arc, so the cells are
 * drawn in any order. Scaled to the face's height at this distance, so the
 * picture keeps its size as the reader steps back.
 */
export function FaceView({ m, viewDeg }: { m: Mask; viewDeg: number }) {
  const { t } = useTranslation();
  const shades = useShades(m);
  const view = radians(viewDeg);
  const k = (FACE_SHARE * VIEW * m.distance_m) / HALF_HEIGHT_M;
  const at = ([u, v]: [number, number]): [number, number] => [VIEW / 2 + k * u, VIEW / 2 - k * v];
  const seen = picture(m, view).map(at);
  const cells: { key: number; points: string; fill: string }[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const key = row * COLUMNS + column;
      const points = corners(row, column)
        .map((i) => `${seen[i][0].toFixed(2)},${seen[i][1].toFixed(2)}`)
        .join(" ");
      cells.push({ key, points, fill: shades[key] });
    }
  }
  const pupils = eyePoints().map((p) => at(perspectivePicture(m.hollow ? hollow(p) : p, view, m.distance_m)));
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.mask.view_face")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      {cells.map((c) => (
        <polygon key={c.key} points={c.points} fill={c.fill} stroke={c.fill} strokeWidth={0.6} />
      ))}
      {pupils.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4} fill="hsl(28 20% 14%)" />
      ))}
    </svg>
  );
}
