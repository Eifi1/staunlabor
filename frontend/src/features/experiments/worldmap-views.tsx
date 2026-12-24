/**
 * The drawings of the world map's page: `MapView`, `TrickView`.
 *
 * Apart from `worldmap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `worldmap-sections.tsx` the text below it, and this file the drawings.
 * Every place, ellipse and way is the port's (`simulate/worldmap.ts`). All three maps are drawn for the
 * same globe, so that a piece's size compares from one to the next.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ellipse,
  flight,
  HOME,
  LOS_ANGELES,
  moved,
  NORTH_EDGE,
  project,
  SOUTH_EDGE,
  ZURICH,
  type MapName,
  type Piece,
  type Point,
} from "./simulate/worldmap";
import { STAGE, VIEW_FRAME } from "./stage";
import { LAND } from "./worldmap-land";

/** What is drawn over the map besides the piece. */
export type Show = "none" | "circles" | "flight";

/** The colours of the moved piece, the circles and the shortest way. */
const PIECE_HUE = 1;
const CIRCLE_HUE = 2;
const WAY_HUE = 4;

/** The sheet: units for a radius of the globe, and how high the equator stands, Mercator's map reaching
 *  further north than south. */
const SHEET = { width: 560, height: 384, unit: 88 };
const EQUATOR: Record<MapName, number> = { mercator: 264, equal_earth: 192, winkel: 192 };
/** No drawn stretch is longer, degrees: a map bends what is straight on another. */
const LONGEST_DEG = 6;
/** The furthest latitude drawn, on Mercator's map cut off by its frame. */
const POLE_DEG = 89.9;
const MERCATOR_DEG = 85;
/** The small circles' radius on the ball, in radii of the globe: 500 km. */
const CIRCLE = 500 / 6371;
const PIECES = Object.keys(HOME) as Piece[];
const WAYS = flight(60);

const every = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const CIRCLES = every(-60, 60, 30).flatMap((lat) => every(-150, 150, 30).map((lon): Point => [lon, lat]));

/** A place's point on the sheet. */
function at(name: MapName, [lon, lat]: Point): Point {
  const most = name === "mercator" ? MERCATOR_DEG : POLE_DEG;
  const [x, y] = project(name, lon, Math.max(-most, Math.min(most, lat)));
  return [SHEET.width / 2 + x * SHEET.unit, EQUATOR[name] - y * SHEET.unit];
}

const lineOf = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** Rings of places as one path, their long stretches bent as the map bends them. */
function pathOf(name: MapName, rings: readonly (readonly Point[])[]): string {
  return rings
    .map((ring) => {
      const points = ring.flatMap((p, i) => {
        const q = ring[(i + 1) % ring.length];
        const parts = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / LONGEST_DEG));
        return Array.from({ length: parts }, (_, k): Point => {
          const s = k / parts;
          return at(name, [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]);
        });
      });
      return `${lineOf(points)}Z`;
    })
    .join("");
}

const REST = LAND.map((flat) =>
  Array.from({ length: flat.length / 2 }, (_, i): Point => [flat[2 * i], flat[2 * i + 1]]),
);

/** What does not move on a map: its sheet, its lines every 30 degrees and the land. */
function printed(name: MapName) {
  const [south, north] = name === "mercator" ? [SOUTH_EDGE, NORTH_EDGE] : [-90, 90];
  const lines = [
    ...every(-150, 150, 30).map((lon) => every(south, north, 6).map((lat) => at(name, [lon, lat]))),
    ...every(-60, 60, 30).map((lat) => every(-180, 180, 10).map((lon) => at(name, [lon, lat]))),
  ];
  return {
    sheet: pathOf(name, [
      [
        [-180, south],
        [180, south],
        [180, north],
        [-180, north],
      ],
    ]),
    lines: lines.map(lineOf).join(""),
    rest: pathOf(name, REST),
    homes: Object.fromEntries(PIECES.map((p) => [p, pathOf(name, moved(p, ...HOME[p]))])) as Record<Piece, string>,
  };
}

/** Tissot's ellipses: what the map makes of circles of 500 km radius. */
function Circles({ name }: { name: MapName }) {
  const hue = useChartHue();
  return (
    <g fill={hue(CIRCLE_HUE)} fillOpacity={0.25} stroke={hue(CIRCLE_HUE)} strokeWidth={1.75}>
      {CIRCLES.map((place) => {
        const [x, y] = at(name, place);
        const e = ellipse(name, ...place);
        return (
          <ellipse
            key={place.join()}
            cx={x}
            cy={y}
            rx={e.long * CIRCLE * SHEET.unit}
            ry={e.short * CIRCLE * SHEET.unit}
            transform={`rotate(${(-e.tilt_deg).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})`}
          />
        );
      })}
    </g>
  );
}

/** The shortest way from Zurich to Los Angeles, and dashed the one of a constant course. */
function Ways({ name }: { name: MapName }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [from, to] = [at(name, ZURICH), at(name, LOS_ANGELES)];
  const halo = { stroke: "var(--bg-surface)", strokeWidth: 4, paintOrder: "stroke", fontSize: 16 };
  return (
    <g className="pointer-events-none">
      <path
        d={lineOf(WAYS.rhumb.map((p) => at(name, p)))}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeDasharray="7 5"
      />
      <path d={lineOf(WAYS.great.map((p) => at(name, p)))} fill="none" stroke={hue(WAY_HUE)} strokeWidth={3.5} />
      {[from, to].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={1.75} />
      ))}
      <text x={from[0] + 10} y={from[1] + 5} className="fill-current" {...halo}>
        {t("experiments.worldmap.scene.zurich")}
      </text>
      <text x={to[0]} y={to[1] + 22} textAnchor="middle" className="fill-current" {...halo}>
        {t("experiments.worldmap.scene.los_angeles")}
      </text>
    </g>
  );
}

/**
 * The map with the land where it belongs and the chosen piece where the reader laid it, its true place
 * dashed. Given `onPiece`, the piece is taken by mouse or finger.
 */
export function MapView({
  name,
  piece,
  place,
  show,
  onPiece,
}: {
  name: MapName;
  piece: Piece;
  /** Where the piece's centre lies, degrees east and north. */
  place: Point;
  show: Show;
  /** The point of the sheet, in radii of the globe, the piece's centre is pulled to. */
  onPiece?: (target: Point) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const map = useMemo(() => printed(name), [name]);
  const [holding, setHolding] = useState(false);
  /** From the hand to the piece's centre, in the sheet's units, while it is held. */
  const grip = useRef<Point | null>(null);
  const [x, y] = at(name, place);
  const release = () => {
    grip.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.worldmap.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPiece ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grip.current || !onPiece) return;
        const to = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (!to) return;
        const [u, v] = [to[0] + grip.current[0], to[1] + grip.current[1]];
        onPiece([(u - SHEET.width / 2) / SHEET.unit, (EQUATOR[name] - v) / SHEET.unit]);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <path d={map.sheet} />
      </clipPath>
      <path d={map.sheet} fill="var(--bg-surface)" />
      <g clipPath={`url(#${clip})`}>
        <path d={map.lines} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        <path d={map.rest} fill="currentColor" fillOpacity={0.4} fillRule="evenodd" />
        {PIECES.map((p) => (
          <path key={p} d={map.homes[p]} fill="currentColor" fillOpacity={0.4} />
        ))}
        {show === "circles" && <Circles name={name} />}
        <path d={map.homes[piece]} fill="none" stroke={hue(PIECE_HUE)} strokeWidth={1.75} strokeDasharray="4 3" />
        <g
          ref={onPiece ? holdTouch : undefined}
          className={onPiece ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            const from = svg && onPiece ? svgPoint(svg, e.clientX, e.clientY) : null;
            if (!svg || !from) return;
            svg.setPointerCapture?.(e.pointerId);
            grip.current = [x - from[0], y - from[1]];
            setHolding(true);
          }}
        >
          {/* A larger, unseen target round a small piece, for a finger. */}
          <circle cx={x} cy={y} r={30} fill="transparent" />
          <path
            d={pathOf(name, moved(piece, ...place))}
            fill={hue(PIECE_HUE)}
            fillOpacity={0.7}
            stroke={hue(PIECE_HUE)}
            strokeWidth={1.75}
          />
        </g>
        {show === "flight" && <Ways name={name} />}
      </g>
      <path d={map.sheet} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The trick's drawing: the ball's middle and radius, the flat triangle's left foot. */
const TRICK = { width: 340, height: 196, x: 84, y: 88, r: 74, foot: 210, base: 140 };
const FLAT_SIDE = (TRICK.r * Math.PI) / 2;
type Direction = readonly [number, number, number];
const CORNERS: readonly Direction[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 1, 0],
];

/** A point of the ball seen from the middle of the triangle, the pole on top. */
function seen([a, b, c]: Direction): Point {
  return [TRICK.x + (TRICK.r * (b - a)) / Math.sqrt(2), TRICK.y - (TRICK.r * (2 * c - a - b)) / Math.sqrt(6)];
}

/** A place an angle `w` from one corner towards another, a quarter turn away. */
const towards = (from: Direction, to: Direction, w: number): Direction => [
  from[0] * Math.cos(w) + to[0] * Math.sin(w),
  from[1] * Math.cos(w) + to[1] * Math.sin(w),
  from[2] * Math.cos(w) + to[2] * Math.sin(w),
];

const ARC = every(0, 1, 0.05).map((s) => (s * Math.PI) / 2);

/**
 * A triangle on the ball from the pole to the equator and along it, its three sides equally long and its
 * three corners right angles, and beside it the only flat triangle with sides as long, of 60 degrees.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const degrees = (v: number) => `${formatNumber(v, 0, locale)}°`;
  const sides = CORNERS.map((from, i) => ARC.map((w) => seen(towards(from, CORNERS[(i + 1) % 3], w))));
  const high = (FLAT_SIDE * Math.sqrt(3)) / 2;
  const flat: readonly Point[] = [
    [TRICK.foot, TRICK.base],
    [TRICK.foot + FLAT_SIDE, TRICK.base],
    [TRICK.foot + FLAT_SIDE / 2, TRICK.base - high],
  ];
  /** Where a corner's angle is written: from the corner towards the middle. */
  const inside = ([x, y]: Point, [u, v]: Point, share: number): Point => [x + share * (u - x), y + share * (v - y)];
  const middle: Point = [TRICK.foot + FLAT_SIDE / 2, TRICK.base - high / 3];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.worldmap.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <circle cx={TRICK.x} cy={TRICK.y} r={TRICK.r} fill="var(--bg-surface)" stroke="currentColor" />
      <path
        d={`${lineOf(sides.flat())}Z`}
        fill={hue(PIECE_HUE)}
        fillOpacity={0.2}
        stroke={hue(PIECE_HUE)}
        strokeWidth={2.5}
      />
      <path
        d={`${lineOf(flat)}Z`}
        fill={hue(CIRCLE_HUE)}
        fillOpacity={0.2}
        stroke={hue(CIRCLE_HUE)}
        strokeWidth={2.5}
      />
      <g fontSize={14} textAnchor="middle" className="fill-current">
        {CORNERS.map((corner) => {
          const [x, y] = inside(seen(corner), [TRICK.x, TRICK.y], 0.42);
          return (
            <text key={corner.join()} x={x} y={y + 5}>
              {degrees(90)}
            </text>
          );
        })}
        {flat.map((corner) => {
          const [x, y] = inside(corner, middle, 0.44);
          return (
            <text key={corner.join()} x={x} y={y + 5}>
              {degrees(60)}
            </text>
          );
        })}
        <text x={TRICK.x} y={TRICK.height - 12}>
          {t("experiments.worldmap.scene.ball", { sum: degrees(270) })}
        </text>
        <text x={middle[0]} y={TRICK.height - 12}>
          {t("experiments.worldmap.scene.flat", { sum: degrees(180) })}
        </text>
      </g>
    </svg>
  );
}
