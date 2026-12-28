/**
 * The drawings of the page about sharing land by nearness: `LandView`, `CoatView` and `WayChart`.
 *
 * Apart from `voronoi-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `voronoi-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/voronoi.ts`).
 */

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { cells, centres, MOST_ROUNDS, SIDE_M, type Household, type Point } from "./simulate/voronoi";
import { STAGE, VIEW_FRAME } from "./stage";

const HOUSE_HUE = 3;
const WAY_HUE = 0;
/** What a pointer holds that holds the house; a well is held by its place in the list. */
const HOUSE = -1;

/** The land's square in the drawing: a margin round it for the wells at its edge. */
const LAND = { size: 364, margin: 10, side: 344 } as const;
const onView = ([x, y]: Point): Point => [
  LAND.margin + (LAND.side * x) / SIDE_M,
  LAND.margin + LAND.side - (LAND.side * y) / SIDE_M,
];
const ring = (polygon: readonly Point[]) =>
  polygon
    .map((corner) =>
      onView(corner)
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");

/** The spot of the land under a pointer, on the land's edge if the pointer is past it. */
function spotUnder(svg: SVGSVGElement, clientX: number, clientY: number): Point | null {
  const p = svgPoint(svg, clientX, clientY);
  if (!p) return null;
  const inside = (m: number) => Math.min(SIDE_M, Math.max(0, m));
  return [
    inside(((p[0] - LAND.margin) * SIDE_M) / LAND.side),
    inside(((LAND.margin + LAND.side - p[1]) * SIDE_M) / LAND.side),
  ];
}

/** The reader's hand on the land: what it moves, and when it lets go. */
export interface Hand {
  onHouse: (at: Point) => void;
  onWell: (well: number, at: Point) => void;
  onLetGo: () => void;
}

/** Holds a well or the house from the press until the pointer lets go, and takes a click beside them for the house's new place. */
function useHand(hand?: Hand) {
  const held = useRef<number | null>(null);
  // The click that ends a drag is not a click on the land.
  const dragged = useRef(false);
  const [grabbing, setGrabbing] = useState(false);
  const place = (svg: SVGSVGElement, clientX: number, clientY: number, what: number) => {
    const at = spotUnder(svg, clientX, clientY);
    if (!at || !hand) return;
    if (what === HOUSE) hand.onHouse(at);
    else hand.onWell(what, at);
  };
  const grab = (e: PointerEvent<SVGGElement>, what: number) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!hand || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    held.current = what;
    dragged.current = true;
    setGrabbing(true);
  };
  const release = () => {
    if (held.current === null) return;
    held.current = null;
    setGrabbing(false);
    hand?.onLetGo();
  };
  const onLand = {
    onPointerDown: () => {
      if (held.current === null) dragged.current = false;
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      if (held.current !== null) place(e.currentTarget, e.clientX, e.clientY, held.current);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onClick: (e: MouseEvent<SVGSVGElement>) => {
      if (!dragged.current) place(e.currentTarget, e.clientX, e.clientY, HOUSE);
      dragged.current = false;
    },
  };
  return { grab, grabbing, onLand };
}

/** The wells, their cells with the house's filled, each cell's middle as a cross, and the house with its way to the nearest well. */
export function LandView({
  points,
  house,
  home,
  hand,
}: {
  points: readonly Point[];
  house: Point;
  home: Household;
  hand?: Hand;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { grab, grabbing, onLand } = useHand(hand);
  const land = cells(points, 0);
  const [hx, hy] = onView(house);
  const [wx, wy] = onView(points[home.well]);
  const held = hand ? "cursor-grab" : "";
  return (
    <svg
      viewBox={`0 0 ${LAND.size} ${LAND.size}`}
      role="img"
      aria-label={t("experiments.voronoi.view_land")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${grabbing ? "cursor-grabbing" : ""}`}
      {...onLand}
    >
      {land.map((polygon, i) => (
        <polygon
          key={i}
          points={ring(polygon)}
          fill={i === home.well ? hue(HOUSE_HUE) : "var(--bg-surface)"}
          fillOpacity={i === home.well ? 0.3 : 0.6}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
      {centres(points).map((middle, i) => {
        const [x, y] = onView(middle);
        return <path key={i} d={`M${x - 4},${y} h8 M${x},${y - 4} v8`} stroke="currentColor" strokeOpacity={0.7} />;
      })}
      <line x1={hx} y1={hy} x2={wx} y2={wy} stroke={hue(HOUSE_HUE)} strokeWidth={2.5} />
      {points.map((point, i) => {
        const [x, y] = onView(point);
        return (
          <g
            key={i}
            ref={hand ? holdTouch : undefined}
            className={held}
            onPointerDown={(e) => grab(e, i)}
            data-testid={`well-${i + 1}`}
          >
            <circle cx={x} cy={y} r={15} fill="transparent" />
            <circle cx={x} cy={y} r={9} fill="var(--bg-surface-2)" stroke={hue(WAY_HUE)} strokeWidth={2} />
            <text x={x} y={y + 4} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
      <g ref={hand ? holdTouch : undefined} className={held} onPointerDown={(e) => grab(e, HOUSE)} data-testid="house">
        <circle cx={hx} cy={hy} r={16} fill="transparent" />
        <path
          d={`M${hx - 9},${hy - 1} L${hx},${hy - 10} L${hx + 9},${hy - 1} H${hx + 6.5} V${hy + 8} H${hx - 6.5} V${hy - 1} Z`}
          fill={hue(HOUSE_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** The coat's own colours, the same in the light and in the dark, its seam, m, and how round the patches' corners are. */
const COAT = { seam_m: 36, seam: "#efdcb5", patch: "#97592b", corner: 7 } as const;

/** The same cells without wells and house, a light seam between them: patches that look like a reticulated giraffe's. */
export function CoatView({ points }: { points: readonly Point[] }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${LAND.size} ${LAND.size}`}
      role="img"
      aria-label={t("experiments.voronoi.view_coat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={LAND.margin - COAT.corner / 2}
        y={LAND.margin - COAT.corner / 2}
        width={LAND.side + COAT.corner}
        height={LAND.side + COAT.corner}
        fill={COAT.seam}
      />
      {/* The seam is wider than drawn at last: the patches' round outline takes `corner` of it back. */}
      {cells(points, COAT.seam_m + (COAT.corner * SIDE_M) / LAND.side).map((polygon, i) => (
        <polygon
          key={i}
          points={ring(polygon)}
          fill={COAT.patch}
          stroke={COAT.patch}
          strokeWidth={COAT.corner}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

const CHART = { width: 364, height: 236, left: 44, right: 350, top: 36, foot: 190 } as const;
/** The chart's steps, m, the first that leaves it at most five lines. */
const TICKS = [10, 20, 50, 100, 200, 500] as const;
const ROUND_TICKS = [0, 15, 30, 45, 60] as const;

/** The typical way to the nearest well after every round, the least that hexagons would allow, and where the land stands now. */
export function WayChart({
  ways,
  hexagon,
  rounds,
  now,
}: {
  ways: readonly number[];
  hexagon: number;
  rounds: number;
  now: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.voronoi.chart.${key}`);
  const most = Math.max(...ways, now, 1.3 * hexagon);
  // Room under the hexagons' line for its name.
  const floor = hexagon - 0.35 * (most - hexagon);
  const x = (k: number) => CHART.left + ((CHART.right - CHART.left) * k) / MOST_ROUNDS;
  const y = (m: number) => CHART.foot - ((CHART.foot - CHART.top) * (m - floor)) / (most - floor);
  const tick = TICKS.find((step) => (most - floor) / step <= 5) ?? TICKS[TICKS.length - 1];
  const lines = Array.from({ length: 6 }, (_, i) => (Math.ceil(floor / tick) + i) * tick).filter((m) => m <= most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.voronoi.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {lines.map((m) => (
        <g key={m}>
          <line x1={CHART.left} y1={y(m)} x2={CHART.right} y2={y(m)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={y(m) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path
        d={`M${CHART.left},${y(hexagon)} H${CHART.right}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <text
        x={CHART.right}
        y={y(hexagon) + 17}
        fontSize={13}
        textAnchor="end"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {w("hexagon")}
      </text>
      <polyline
        points={ways.map((m, k) => `${x(k).toFixed(1)},${y(m).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={3}
      />
      <circle
        cx={x(rounds)}
        cy={y(now)}
        r={7}
        fill={hue(HOUSE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        data-testid="now"
      />
      {ROUND_TICKS.map((k) => (
        <text key={k} x={x(k)} y={CHART.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {k}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.foot + 37}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}
