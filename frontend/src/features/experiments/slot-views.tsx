/**
 * The drawings of the slot exhibit's page: `SlantView`, `FrontView`.
 *
 * Apart from `slot-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `slot-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { TO_RAD } from "./simulate/python";
import {
  PANE_HALF_HEIGHT_M,
  PANE_INNER_M,
  PANE_OUTER_M,
  SECTION_POINTS,
  axisPoint,
  edges,
  halfWidthM,
  inPane,
  offMiddleM,
  onPane,
  outline,
  radiusM,
  section,
  semiAxisM,
  throughRad,
  type Rod,
  type Slot,
} from "./simulate/slot";
import { VIEW_FRAME } from "./stage";

/** The rod's ends, above and below the waist, m: past the pane's edges, where its arms hold it. */
const ROD_END_M = 0.32;

/** The pane front-on: 72 cm square of its plane, from 10 cm behind the axle. */
const FRONT = { size: 360, left_m: -0.1, top_m: 0.36, px_per_m: 500 } as const;
/** The view from above at a slant: the camera turned 50° round the axle from
 *  straight in front of the pane, and 20° up; 330 px a metre, the axle in the middle. */
const SLANT = { size: 360, px_per_m: 330, turn: 50 * TO_RAD, up: 20 * TO_RAD } as const;
/** Lines of the hyperboloid drawn behind the rod: its positions every 15°. */
const RULINGS = 24;
const EDGE_POINTS = 121;
/** Dragging the rod sideways in the slanted view turns it as if by a hand 15 cm from the axle. */
const DRAG_RADIUS_M = 0.15;
const ROD_HUE = 0;
const PANE_HUE = 6;
export const GUIDE_HUE = 2;
export const ARC_HUE = 4;

type Point = readonly [number, number];
type Point3 = readonly [number, number, number];

const fx = (x: number) => (x - FRONT.left_m) * FRONT.px_per_m;
const fz = (z: number) => (FRONT.top_m - z) * FRONT.px_per_m;
const fp = ([x, z]: Point) => `${fx(x)},${fz(z)}`;

/** A point of the room as the slanted view shows it: across the screen, and up it. */
function slanted([x, y, z]: Point3): Point {
  const across = x * Math.cos(SLANT.turn) + y * Math.sin(SLANT.turn);
  const up = (-x * Math.sin(SLANT.turn) + y * Math.cos(SLANT.turn)) * Math.sin(SLANT.up) + z * Math.cos(SLANT.up);
  return [SLANT.size / 2 + across * SLANT.px_per_m, SLANT.size / 2 - up * SLANT.px_per_m];
}
const sp = (p: Point3) => slanted(p).join(",");
/** A point of the pane's plane (`y = 0`) in the slanted view. */
const paneAt = ([x, z]: Point) => sp([x, 0, z]);

/** How far along the rod's axis from its waist its ends are. */
const endAlong = (rod: Rod) => ROD_END_M / Math.cos(rod.slant_deg * TO_RAD);

/** The rod's axis split where it passes the pane's plane: the part behind it
 *  (away from the reader facing the pane) and the part in front. */
function rodParts(rod: Rod, turn: number): { behind: Point3[]; front: Point3[] } {
  const end = endAlong(rod);
  const a = axisPoint(rod, turn, -end);
  const b = axisPoint(rod, turn, end);
  // y along the axis is linear: where it is naught, if between the ends.
  const at = a[1] === b[1] ? -1 : a[1] / (a[1] - b[1]);
  if (at <= 0 || at >= 1) return a[1] > 0 ? { behind: [a, b], front: [] } : { behind: [], front: [a, b] };
  const mid = axisPoint(rod, turn, -end + 2 * end * at);
  return a[1] > 0 ? { behind: [a, mid], front: [mid, b] } : { behind: [mid, b], front: [a, mid] };
}

/** The slot as one closed outline: the edge nearer the axle up, the other down. */
function slotOutline(rod: Rod, slot: Slot): Point[] {
  const [inner, outer] = edges(rod, slot, EDGE_POINTS);
  return [...inner, ...[...outer].reverse()];
}

/** The pane's rectangle, the slot cut out of it (drawn even-odd, clipped to the rectangle). */
function panePath(rod: Rod, slot: Slot, at: (p: Point) => string): string {
  const corners: Point[] = [
    [PANE_INNER_M, -PANE_HALF_HEIGHT_M],
    [PANE_OUTER_M, -PANE_HALF_HEIGHT_M],
    [PANE_OUTER_M, PANE_HALF_HEIGHT_M],
    [PANE_INNER_M, PANE_HALF_HEIGHT_M],
  ];
  return `M${corners.map(at).join(" L")} Z M${slotOutline(rod, slot).map(at).join(" L")} Z`;
}

const PANE_CORNERS: Point[] = [
  [PANE_INNER_M, -PANE_HALF_HEIGHT_M],
  [PANE_OUTER_M, -PANE_HALF_HEIGHT_M],
  [PANE_OUTER_M, PANE_HALF_HEIGHT_M],
  [PANE_INNER_M, PANE_HALF_HEIGHT_M],
];

/** The turn at which the rod meets the pane at the height `z`, on its way down the slot. */
export const turnAtHeight = (rod: Rod, z: number) => -Math.atan(z / semiAxisM(rod));

/** The rod's thickness on a view, px. */
const rodWidth = (rod: Rod, pxPerM: number) => Math.max(2, rod.thickness_m * pxPerM);

/**
 * The axle, the rod, the pane and the rod's other positions (the hyperboloid's
 * lines), from above at a slant. Given `onTurn`, the rod is taken by mouse or
 * finger and dragged sideways to turn the axle; a swipe elsewhere scrolls.
 */
export function SlantView({
  rod,
  slot,
  turn,
  onGrab,
  onTurn,
}: {
  rod: Rod;
  slot: Slot;
  turn: number;
  onGrab?: () => void;
  onTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const [holding, setHolding] = useState(false);
  const grab = useRef<{ x: number; turn: number } | null>(null);
  const end = endAlong(rod);
  const lines = useMemo(
    () =>
      Array.from({ length: RULINGS }, (_, k) => {
        const at = (2 * Math.PI * k) / RULINGS;
        return [axisPoint(rod, at, -end), axisPoint(rod, at, end)] as const;
      }),
    [rod, end],
  );
  const rims = useMemo(
    () =>
      [-ROD_END_M, 0, ROD_END_M].map((z) => {
        const r = radiusM(rod, z);
        return Array.from({ length: 73 }, (_, k): Point3 => {
          const at = (2 * Math.PI * k) / 72;
          return [r * Math.cos(at), r * Math.sin(at), z];
        });
      }),
    [rod],
  );
  const pane = useMemo(() => panePath(rod, slot, paneAt), [rod, slot]);
  const { behind, front } = rodParts(rod, turn);
  const lower = axisPoint(rod, turn, -end);
  const upper = axisPoint(rod, turn, end);
  const width = rodWidth(rod, SLANT.px_per_m);
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const across = (svg: SVGSVGElement, clientX: number, clientY: number) => svgPoint(svg, clientX, clientY)?.[0] ?? null;
  const segment = (points: Point3[], key: string) =>
    points.length === 2 ? (
      <line
        key={key}
        x1={slanted(points[0])[0]}
        y1={slanted(points[0])[1]}
        x2={slanted(points[1])[0]}
        y2={slanted(points[1])[1]}
        stroke={hue(ROD_HUE)}
        strokeWidth={width}
        strokeLinecap="round"
      />
    ) : null;
  return (
    <svg
      viewBox={`0 0 ${SLANT.size} ${SLANT.size}`}
      role="img"
      aria-label={t("experiments.slot.view")}
      className={`${VIEW_FRAME} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onTurn) return;
        const x = across(e.currentTarget, e.clientX, e.clientY);
        if (x !== null) onTurn(grab.current.turn + (x - grab.current.x) / (DRAG_RADIUS_M * SLANT.px_per_m));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={PANE_CORNERS.map(paneAt).join(" ")} />
        </clipPath>
      </defs>
      {rims.map((rim, i) => (
        <polyline
          key={i}
          points={rim.map(sp).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray={i === 1 ? "3 4" : undefined}
        />
      ))}
      {lines.map(([p, q], k) => (
        <line
          key={k}
          x1={slanted(p)[0]}
          y1={slanted(p)[1]}
          x2={slanted(q)[0]}
          y2={slanted(q)[1]}
          stroke={hue(ROD_HUE)}
          strokeOpacity={0.22}
        />
      ))}
      {/* The axle, from the floor to past the upper arm, and the arms out to the rod's ends. */}
      <line
        x1={slanted([0, 0, -ROD_END_M - 0.06])[0]}
        y1={slanted([0, 0, -ROD_END_M - 0.06])[1]}
        x2={slanted([0, 0, ROD_END_M + 0.03])[0]}
        y2={slanted([0, 0, ROD_END_M + 0.03])[1]}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {segment(behind, "behind")}
      <path
        d={pane}
        fillRule="evenodd"
        clipPath={`url(#${clip})`}
        fill={hue(PANE_HUE)}
        fillOpacity={0.4}
        stroke={hue(PANE_HUE)}
        strokeWidth={1.5}
      />
      {segment(front, "front")}
      {[lower, upper].map((p, i) => (
        <line
          key={i}
          x1={slanted([0, 0, p[2]])[0]}
          y1={slanted([0, 0, p[2]])[1]}
          x2={slanted(p)[0]}
          y2={slanted(p)[1]}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      {onTurn && (
        <line
          ref={holdTouch}
          x1={slanted(lower)[0]}
          y1={slanted(lower)[1]}
          x2={slanted(upper)[0]}
          y2={slanted(upper)[1]}
          stroke="transparent"
          strokeWidth={28}
          strokeLinecap="round"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGLineElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            const x = across(svg, e.clientX, e.clientY);
            if (x === null) return;
            svg.setPointerCapture?.(e.pointerId);
            grab.current = { x, turn };
            setHolding(true);
            onGrab?.();
          }}
        />
      )}
    </svg>
  );
}

/** Where the rod's section reaches past the slot's edges, on the pane: the points of its outline that would cut in. */
function cutPoints(rod: Rod, slot: Slot, turn: number): Point[] {
  const s = section(rod, turn);
  if (!s || !inPane(rod, turn)) return [];
  const half = halfWidthM(rod);
  return outline(s, SECTION_POINTS).filter(([x, z]) => onPane(x, z) && offMiddleM(rod, slot, x, z) > half);
}

/**
 * The pane front-on: the slot, the rod seen through and in front of it, and
 * its section where it passes the pane. Given `onTurn`, the slot is taken by
 * mouse or finger and the rod slid along it.
 */
export function FrontView({
  rod,
  slot,
  turn,
  guides,
  tight,
  onGrab,
  onTurn,
}: {
  rod: Rod;
  slot: Slot;
  turn: number;
  guides: boolean;
  tight: number | null;
  onGrab?: () => void;
  onTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const [holding, setHolding] = useState(false);
  const grabbing = useRef(false);
  const pane = useMemo(() => panePath(rod, slot, fp), [rod, slot]);
  const band = useMemo(() => slotOutline(rod, slot), [rod, slot]);
  const middle = useMemo(() => {
    const [inner, outer] = edges(rod, slot, EDGE_POINTS);
    return inner.map(([x, z], i): Point => [(x + outer[i][0]) / 2, (z + outer[i][1]) / 2]);
  }, [rod, slot]);
  const { behind, front } = rodParts(rod, turn);
  const width = rodWidth(rod, FRONT.px_per_m);
  const s = inPane(rod, turn) ? section(rod, turn) : null;
  const cuts = cutPoints(rod, slot, turn);
  const ghosts = tight === null ? [] : [tight, -tight].map((at) => section(rod, at)).filter((g) => g !== null);
  const lean = Math.tan(rod.slant_deg * TO_RAD);
  const height = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? FRONT.top_m - p[1] / FRONT.px_per_m : null;
  };
  const slideTo = (z: number) => {
    const edge = throughRad(rod);
    onTurn?.(Math.min(edge, Math.max(-edge, turnAtHeight(rod, z))));
  };
  const release = () => {
    grabbing.current = false;
    setHolding(false);
  };
  const segment = (points: Point3[], key: string) =>
    points.length === 2 ? (
      <line
        key={key}
        x1={fx(points[0][0])}
        y1={fz(points[0][2])}
        x2={fx(points[1][0])}
        y2={fz(points[1][2])}
        stroke={hue(ROD_HUE)}
        strokeWidth={width}
        strokeLinecap="round"
      />
    ) : null;
  return (
    <svg
      viewBox={`0 0 ${FRONT.size} ${FRONT.size}`}
      role="img"
      aria-label={t("experiments.slot.front")}
      className={`${VIEW_FRAME} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grabbing.current) return;
        const z = height(e.currentTarget, e.clientX, e.clientY);
        if (z !== null) slideTo(z);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={PANE_CORNERS.map(fp).join(" ")} />
        </clipPath>
      </defs>
      <line
        x1={fx(0)}
        y1={fz(-ROD_END_M - 0.06)}
        x2={fx(0)}
        y2={fz(ROD_END_M + 0.03)}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {segment(behind, "behind")}
      <path
        d={pane}
        fillRule="evenodd"
        clipPath={`url(#${clip})`}
        fill={hue(PANE_HUE)}
        fillOpacity={0.4}
        stroke={hue(PANE_HUE)}
        strokeWidth={1.5}
      />
      {guides && (
        <g fill="none" strokeDasharray="5 5" strokeWidth={1.5}>
          <polyline points={middle.map(fp).join(" ")} stroke={hue(slot === "arc" ? ARC_HUE : GUIDE_HUE)} />
          {[1, -1].map((side) => (
            <line
              key={side}
              x1={fx(0)}
              y1={fz(0)}
              x2={fx(FRONT.top_m * lean)}
              y2={fz(side * FRONT.top_m)}
              stroke="currentColor"
              strokeOpacity={0.7}
            />
          ))}
        </g>
      )}
      {segment(front, "front")}
      {[axisPoint(rod, turn, -endAlong(rod)), axisPoint(rod, turn, endAlong(rod))].map((p, i) => (
        <line
          key={i}
          x1={fx(0)}
          y1={fz(p[2])}
          x2={fx(p[0])}
          y2={fz(p[2])}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
      {/* Where the rod would cut into the pane: the tightest places, its section and the points past the edge. */}
      <g className="text-danger">
        {ghosts.map((g, i) => (
          <polygon
            key={i}
            points={outline(g, 72).map(fp).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
        ))}
      </g>
      {s && (
        <polygon
          points={outline(s, 72).map(fp).join(" ")}
          fill={cuts.length > 0 ? "currentColor" : "var(--bg-surface)"}
          fillOpacity={cuts.length > 0 ? 0.45 : 1}
          stroke="currentColor"
          strokeWidth={1.5}
          className={cuts.length > 0 ? "text-danger" : undefined}
        />
      )}
      <g className="text-danger">
        {cuts.map((p, i) => (
          <circle key={i} cx={fx(p[0])} cy={fz(p[1])} r={1.8} fill="currentColor" />
        ))}
      </g>
      {onTurn && (
        <polygon
          ref={holdTouch}
          points={band.map(fp).join(" ")}
          fill="transparent"
          stroke="transparent"
          strokeWidth={24}
          strokeLinejoin="round"
          clipPath={`url(#${clip})`}
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGPolygonElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            const z = height(svg, e.clientX, e.clientY);
            if (z === null) return;
            svg.setPointerCapture?.(e.pointerId);
            grabbing.current = true;
            setHolding(true);
            onGrab?.();
            slideTo(z);
          }}
        />
      )}
    </svg>
  );
}
