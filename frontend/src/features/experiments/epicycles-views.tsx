/**
 * The drawings of the circles on circles: `SceneView`, `DrawingBoard`, `MissChart`, `CornerView`.
 *
 * Apart from `epicycles-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `epicycles-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/epicycles.ts`).
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  arm,
  CLOSE,
  corners,
  MOST_CIRCLES,
  MOST_POINTS,
  pen,
  SHORTEST,
  type Circle,
  type Drawing,
  type Point,
} from "./simulate/epicycles";
import { STAGE, VIEW_FRAME } from "./stage";

/** The board in its own units: its middle, and how long 1 of the engine is on it. */
const BOARD = { width: 400, height: 300, cx: 200, cy: 150, unit: 105 } as const;
/** The pen's line is drawn in so many steps a round; a circle smaller than this is left out of the drawing, px. */
const STEPS = 960;
const SMALLEST_PX = 0.6;
/** A new point of the reader's line as soon as the pointer is this far on. */
const SPACING = 0.015;
const PEN_HUE = 0;
const CIRCLE_HUE = 2;
const CORNER_HUES = [4, 1, 2] as const;

const onBoard = ([x, y]: Point): string =>
  `${(BOARD.cx + BOARD.unit * x).toFixed(2)},${(BOARD.cy - BOARD.unit * y).toFixed(2)}`;
const path = (points: readonly Point[]) => points.map(onBoard).join(" ");

/** The digits after the point with which a percentage says something. */
export const digitsOf = (percentage: number) =>
  percentage >= 10 ? 0 : percentage >= 1 ? 1 : percentage >= 0.1 ? 2 : 3;

/** A share as a percentage. */
export const percent = (share: number, locale: string) => formatNumber(100 * share, digitsOf(100 * share), locale);

/** Every circle's middle, the pen last. */
function chain(middle: Point, circles: readonly Circle[], share: number): Point[] {
  const joints: Point[] = [middle];
  for (const circle of circles) {
    const [x, y] = joints[joints.length - 1];
    const [ax, ay] = arm(circle, share);
    joints.push([x + ax, y + ay]);
  }
  return joints;
}

/**
 * The line as it should be, faint and wide; the circles in use, each on the rim of the one before, with their arms;
 * and what the pen at the end draws, the part of the round already gone in full colour.
 */
export function SceneView({
  line,
  drawing: d,
  count,
  rounds,
}: {
  line: readonly Point[];
  drawing: Drawing;
  count: number;
  rounds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const circles = useMemo(() => d.circles.slice(0, count), [d, count]);
  const drawn = useMemo(
    () => Array.from({ length: STEPS + 1 }, (_, k) => pen(d.middle, circles, k / STEPS)),
    [d, circles],
  );
  const share = rounds % 1;
  const joints = chain(d.middle, circles, share);
  const at = joints[joints.length - 1];
  const gone = rounds >= 1 ? drawn : [...drawn.slice(0, Math.floor(share * STEPS) + 1), at];
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role="img"
      aria-label={t("experiments.epicycles.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={path(line)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      {circles.map((circle, k) => {
        const r = circle.radius * BOARD.unit;
        if (r < SMALLEST_PX) return null;
        const [x, y] = joints[k];
        return (
          <circle
            key={circle.turns}
            cx={BOARD.cx + BOARD.unit * x}
            cy={BOARD.cy - BOARD.unit * y}
            r={r}
            fill="none"
            stroke={hue(CIRCLE_HUE)}
            strokeOpacity={0.6}
          />
        );
      })}
      <polyline points={path(drawn)} fill="none" stroke={hue(PEN_HUE)} strokeOpacity={0.35} strokeWidth={1.5} />
      <polyline points={path(gone)} fill="none" stroke={hue(PEN_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <polyline points={path(joints)} fill="none" stroke="currentColor" strokeWidth={1.4} />
      <circle cx={BOARD.cx + BOARD.unit * at[0]} cy={BOARD.cy - BOARD.unit * at[1]} r={4} fill={hue(PEN_HUE)} />
    </svg>
  );
}

/** The reader's line with one point more, if it is far enough on; full, every other point goes and the line stays. */
function extended(line: readonly Point[], next: Point): readonly Point[] {
  const last = line[line.length - 1];
  if (last && Math.hypot(next[0] - last[0], next[1] - last[1]) < SPACING) return line;
  const kept = line.length < MOST_POINTS ? line : line.filter((_, k) => k % 2 === 0);
  return [...kept, next];
}

/** An empty board that takes a line from the mouse or a finger and hands it over when it is let go; a mere dot is no
 *  line, and the board waits on. */
export function DrawingBoard({ onLine }: { onLine: (line: readonly Point[]) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const [line, setLine] = useState<readonly Point[] | null>(null);
  const place = (e: PointerEvent): Point | null => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p) return null;
    const x = Math.min(BOARD.width, Math.max(0, p[0]));
    const y = Math.min(BOARD.height, Math.max(0, p[1]));
    return [(x - BOARD.cx) / BOARD.unit, (BOARD.cy - y) / BOARD.unit];
  };
  const release = () => {
    if (!line) return;
    setLine(null);
    const [x0, y0] = line[0];
    // There and back at least: so far from its start, a closed line is long enough for the engine.
    if (line.some(([x, y]) => Math.hypot(x - x0, y - y0) >= SHORTEST / 2)) onLine(line);
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role="img"
      aria-label={t("experiments.epicycles.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-crosshair select-none`}
      onPointerMove={(e) => {
        const p = line && place(e);
        if (p) setLine((l) => l && extended(l, p));
      }}
      onPointerUp={release}
      onPointerCancel={() => setLine(null)}
    >
      <g
        ref={holdTouch}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const p = place(e);
          if (!p) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          setLine([p]);
        }}
      >
        <rect width={BOARD.width} height={BOARD.height} fill="transparent" />
      </g>
      {line ? (
        <polyline points={path(line)} fill="none" stroke={hue(PEN_HUE)} strokeWidth={2.5} pointerEvents="none" />
      ) : (
        <text x={BOARD.cx} y={BOARD.cy} fontSize={18} textAnchor="middle" className="fill-current" pointerEvents="none">
          {t("experiments.epicycles.play.draw_here")}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame in its own units, and what its upright axis spans, as shares: 0.01 to 100 %. */
const CHART = { width: 320, height: 190, left: 44, right: 306, top: 26, base: 148 } as const;
const DECADES = { lowest: 1e-4, count: 4 } as const;
const chartX = (circles: number) =>
  CHART.left + (Math.log(circles) / Math.log(MOST_CIRCLES)) * (CHART.right - CHART.left);
const chartY = (share: number) =>
  CHART.base -
  (Math.log10(Math.min(1, Math.max(DECADES.lowest, share)) / DECADES.lowest) / DECADES.count) *
    (CHART.base - CHART.top);
const curve = (d: Drawing) =>
  d.furthest.map((share, k) => `${chartX(k + 1).toFixed(1)},${chartY(share).toFixed(1)}`).join(" ");

/** The furthest the pen is off against the number of circles, both in powers of ten: this line's curve, the square's
 *  beside it (dashed), one per cent (dotted), and where the reader stands. */
export function MissChart({ drawing: d, square, count }: { drawing: Drawing; square: Drawing | null; count: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.epicycles.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.epicycles.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[1, 0.1, 0.01, 0.001, 0.0001].map((share) => (
        <g key={share}>
          <line x1={CHART.left - 4} y1={chartY(share)} x2={CHART.left} y2={chartY(share)} stroke="currentColor" />
          <text x={CHART.left - 6} y={chartY(share) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, Math.max(0, -Math.round(Math.log10(100 * share))), locale)} %`}
          </text>
        </g>
      ))}
      {[1, 10, 100].map((circles) => (
        <g key={circles}>
          <line x1={chartX(circles)} y1={CHART.base} x2={chartX(circles)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={chartX(circles)} y={CHART.base + 15} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(circles, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={chartY(CLOSE)}
        x2={CHART.right}
        y2={chartY(CLOSE)}
        stroke="currentColor"
        strokeDasharray="1 3"
      />
      {square && (
        <polyline points={curve(square)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3" />
      )}
      <polyline points={curve(d)} fill="none" stroke={hue(PEN_HUE)} strokeWidth={2} />
      <circle cx={chartX(count)} cy={chartY(d.furthest[count - 1])} r={4.5} fill={hue(PEN_HUE)} />
      <text x={6} y={13} fontSize={10} className="fill-current">
        {c("up")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("along")}
      </text>
    </svg>
  );
}

/** The corner's drawing: the corner's place in it, how long 1 is, the share of a round drawn on either side of the
 *  corner, and where the legend stands. */
const CORNER = { width: 320, height: 220, x: 284, y: 40, unit: 730, share: 0.09, legend: 128, row: 22 } as const;
const CORNER_COUNTS = [2, 5, 20] as const;

/** The square's upper right corner, magnified, with what 2, 5 and 20 circles make of it. */
export function CornerView({ square }: { square: Drawing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [cx, cy] = corners("square")[0];
  const place = ([x, y]: Point) =>
    `${(CORNER.x + CORNER.unit * (x - cx)).toFixed(1)},${(CORNER.y - CORNER.unit * (y - cy)).toFixed(1)}`;
  const curves = useMemo(
    () =>
      CORNER_COUNTS.map((count) =>
        Array.from({ length: 181 }, (_, k) =>
          pen(square.middle, square.circles.slice(0, count), (k / 90 - 1) * CORNER.share),
        ),
      ),
    [square],
  );
  return (
    <svg
      viewBox={`0 0 ${CORNER.width} ${CORNER.height}`}
      role="img"
      aria-label={t("experiments.epicycles.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline
        points={`0,${CORNER.y} ${CORNER.x},${CORNER.y} ${CORNER.x},${CORNER.height}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeWidth={8}
      />
      {CORNER_COUNTS.map((count, i) => {
        const y = CORNER.legend + CORNER.row * i;
        return (
          <g key={count}>
            <polyline
              points={curves[i].map(place).join(" ")}
              fill="none"
              stroke={hue(CORNER_HUES[i])}
              strokeWidth={2.2}
            />
            <line x1={16} y1={y - 4} x2={38} y2={y - 4} stroke={hue(CORNER_HUES[i])} strokeWidth={3} />
            <text x={45} y={y} fontSize={12} className="fill-current">
              {t("experiments.epicycles.trick.curve", {
                n: formatNumber(count, 0, locale),
                far: percent(square.furthest[count - 1], locale),
              })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
