/**
 * The drawings of the page about columns nobody carved: `GroundView`, `ColumnView` and `CornerChart`.
 *
 * Apart from `basaltcolumns-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `basaltcolumns-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/basaltcolumns.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { corners, MOST_STRIAE, pieceAt, SIDE, type Course, type Piece, type Point } from "./simulate/basaltcolumns";
import { STAGE, VIEW_FRAME } from "./stage";

const SIX_HUE = 0;
const COLUMN_HUE = 3;

/** The square of ground in the drawing, seen from above. */
const GROUND = { size: 364, margin: 10, side: 344 } as const;
const SCALE = GROUND.side / SIDE;
/** A piece's number stands at least so far from the square's edge. */
const LABEL_ROOM = 11;

const line = (points: readonly Point[]) => points.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");

/** The middle of an outline's corners' box: where its number stands. */
function middleOf(outline: readonly Point[]): Point {
  const mid = (axis: 0 | 1) => {
    const all = outline.map((p) => p[axis]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  };
  return [mid(0), mid(1)];
}

/** A piece's outline in the drawing, as often as it shows: what leaves the square on one side comes in on the opposite one. */
function shownOutlines(outline: readonly Point[]): Point[][] {
  const [mx, my] = middleOf(outline);
  const home = [Math.floor(mx / SIDE), Math.floor(my / SIDE)];
  const copies: Point[][] = [];
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      const copy = outline.map(([x, y]): Point => [x + (i - home[0]) * SIDE, y + (j - home[1]) * SIDE]);
      const within = (axis: 0 | 1) => copy.some((p) => p[axis] > 0) && copy.some((p) => p[axis] < SIDE);
      if (within(0) && within(1)) {
        copies.push(copy.map(([x, y]) => [GROUND.margin + x * SCALE, GROUND.margin + GROUND.side - y * SCALE]));
      }
    }
  }
  return copies;
}

/** Where a piece's number stands: its middle, kept clear of the square's edge. */
function labelAt(outline: readonly Point[]): Point {
  const [mx, my] = middleOf(outline);
  const inside = (m: number) => {
    const at = (m - SIDE * Math.floor(m / SIDE)) * SCALE;
    return Math.min(GROUND.side - LABEL_ROOM, Math.max(LABEL_ROOM, at));
  };
  return [GROUND.margin + inside(mx), GROUND.margin + GROUND.side - inside(my)];
}

/** The cracks from above, every piece with its number of corners; the six-cornered ones filled, the chosen column's piece outlined. */
export function GroundView({
  pieces,
  chosen,
  onChoose,
}: {
  pieces: readonly Piece[];
  chosen: number;
  onChoose?: (piece: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const counted = pieces.map(corners);
  return (
    <svg
      viewBox={`0 0 ${GROUND.size} ${GROUND.size}`}
      role="img"
      aria-label={t("experiments.basaltcolumns.view_ground")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {/* A drawing in the drawing: it cuts off what leaves the square. */}
      <svg
        x={GROUND.margin}
        y={GROUND.margin}
        width={GROUND.side}
        height={GROUND.side}
        viewBox={`${GROUND.margin} ${GROUND.margin} ${GROUND.side} ${GROUND.side}`}
      >
        {pieces.map((piece, i) => (
          <g
            key={i}
            data-testid={`piece-${i}`}
            className={onChoose ? "cursor-pointer" : ""}
            onClick={onChoose && (() => onChoose(i))}
          >
            {shownOutlines(piece.outline).map((copy, k) => (
              <polygon
                key={k}
                points={line(copy)}
                fill={counted[i] === 6 ? hue(SIX_HUE) : "var(--bg-surface)"}
                fillOpacity={counted[i] === 6 ? 0.4 : 0.6}
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            ))}
          </g>
        ))}
        {shownOutlines(pieces[chosen].outline).map((copy, k) => (
          <polygon
            key={k}
            points={line(copy)}
            fill="none"
            stroke={hue(COLUMN_HUE)}
            strokeWidth={4}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        ))}
      </svg>
      {pieces.map((piece, i) => {
        const [x, y] = labelAt(piece.outline);
        return (
          <text
            key={i}
            x={x}
            y={y + 5}
            fontSize={14}
            fontWeight={600}
            textAnchor="middle"
            className="pointer-events-none fill-current"
          >
            {counted[i]}
          </text>
        );
      })}
      <rect
        x={GROUND.margin}
        y={GROUND.margin}
        width={GROUND.side}
        height={GROUND.side}
        fill="none"
        stroke="currentColor"
      />
    </svg>
  );
}

/** The pulled-out column: a unit of ground is `scale` wide, one advance `band` high (some fifth of its true height), `tilt` how flat a cut looks. */
const COLUMN = {
  width: 364,
  height: 300,
  x: 172,
  foot: 252,
  scale: 76,
  tilt: 0.4,
  band: 1.5,
  layer: 5,
  axis: 290,
} as const;

/** One side of the column between two cuts, and how light it is by the way it faces. */
interface Face {
  points: Point[];
  light: number;
}

/** The sides that face the viewer, layer by layer from the ground up, and the cut on top. */
function columnOf(way: Course, chosen: number, striae: number): { faces: Face[]; bands: Point[][]; top: Point[] } {
  const cuts: number[] = [];
  for (let at = 0; at < striae; at += COLUMN.layer) cuts.push(at);
  cuts.push(striae);
  const [mx, my] = middleOf(pieceAt(way, chosen, 0).outline);
  const outlines = cuts.map((at) => pieceAt(way, chosen, at).outline);
  const drawn = outlines.map((outline, i) =>
    outline.map(([x, y]): Point => [
      COLUMN.x + (x - mx) * COLUMN.scale,
      COLUMN.foot - cuts[i] * COLUMN.band - (y - my) * COLUMN.scale * COLUMN.tilt,
    ]),
  );
  const faces: Face[] = [];
  const bands: Point[][] = [];
  for (let i = 1; i < cuts.length; i += 1) {
    outlines[i].forEach((a, k) => {
      const m = (k + 1) % outlines[i].length;
      const b = outlines[i][m];
      // Counterclockwise from above: a side that runs to the right faces the viewer.
      if (b[0] <= a[0]) return;
      const slope = (b[1] - a[1]) / Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
      faces.push({ points: [drawn[i - 1][k], drawn[i - 1][m], drawn[i][m], drawn[i][k]], light: slope });
      bands.push([drawn[i][k], drawn[i][m]]);
    });
  }
  return { faces, bands, top: drawn[drawn.length - 1] };
}

/** One column from the ground to the cracks' tips: rectangular where it began, and the height beside it. */
export function ColumnView({
  way,
  chosen,
  striae,
  fullHeight,
  unit,
}: {
  way: Course;
  chosen: number;
  striae: number;
  /** How high the cracks stand after the last advance, in `unit`. */
  fullHeight: number;
  unit: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { faces, bands, top } = columnOf(way, chosen, striae);
  const now = COLUMN.foot - striae * COLUMN.band;
  const count = (at: number) => t("experiments.basaltcolumns.corners", { corners: corners(pieceAt(way, chosen, at)) });
  return (
    <svg
      viewBox={`0 0 ${COLUMN.width} ${COLUMN.height}`}
      role="img"
      aria-label={t("experiments.basaltcolumns.view_column")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {faces.map(({ points, light }, i) => {
        const fill = `color-mix(in srgb, currentColor ${Math.round(45 - 25 * light)}%, var(--bg-surface))`;
        return <polygon key={i} points={line(points)} fill={fill} stroke={fill} strokeWidth={0.6} />;
      })}
      {bands.map((band, i) => (
        <polyline
          key={i}
          points={line(band)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeWidth={0.7}
        />
      ))}
      <polygon points={line(top)} fill="var(--bg-surface-2)" />
      <polygon
        points={line(top)}
        fill={hue(COLUMN_HUE)}
        fillOpacity={0.35}
        stroke={hue(COLUMN_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <text x={10} y={COLUMN.foot + 4} fontSize={14} className="fill-current">
        {count(0)}
      </text>
      {striae > 12 && (
        <text x={10} y={now + 4} fontSize={14} fontWeight={600} className="fill-current">
          {count(striae)}
        </text>
      )}
      <line
        x1={COLUMN.axis}
        y1={COLUMN.foot}
        x2={COLUMN.axis}
        y2={COLUMN.foot - MOST_STRIAE * COLUMN.band}
        stroke="currentColor"
      />
      {[0, 0.5, 1].map((share) => {
        const y = COLUMN.foot - share * MOST_STRIAE * COLUMN.band;
        return (
          <g key={share}>
            <line x1={COLUMN.axis} y1={y} x2={COLUMN.axis + 6} y2={y} stroke="currentColor" />
            <text x={COLUMN.axis + 10} y={y + 5} fontSize={14} className="fill-current">
              {formatNumber(share * fullHeight, share === 0 ? 0 : 1, locale)}
            </text>
          </g>
        );
      })}
      <text
        x={COLUMN.axis + 10}
        y={COLUMN.foot - MOST_STRIAE * COLUMN.band - 18}
        fontSize={14}
        className="fill-current"
      >
        {unit}
      </text>
      <path
        d={`M${COLUMN.axis - 2},${now} l-10,-5 v10 z`}
        fill={hue(COLUMN_HUE)}
        stroke="var(--bg-surface-2)"
        data-testid="tips"
      />
    </svg>
  );
}

const CHART = { width: 364, height: 226, left: 36, right: 350, top: 38, foot: 178, low: 3.5, high: 6.5 } as const;
const COUNTS = [4, 5, 6] as const;
/** The whole climb in column widths: 130 advances of 0.14 of a side each. */
const WIDTHS = [0, 2, 4, 6, 8, 10] as const;
const chartX = (striae: number) => CHART.left + ((CHART.right - CHART.left) * striae) / MOST_STRIAE;
const chartY = (count: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (count - CHART.low)) / (CHART.high - CHART.low);

/** A piece's corners and neighbours on average, from the ground to the top, and where the cracks stand now. */
export function CornerChart({
  corners: counted,
  neighbours,
  striae,
  widths,
}: {
  corners: readonly number[];
  neighbours: number;
  striae: number;
  /** The whole climb, in column widths. */
  widths: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.basaltcolumns.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.basaltcolumns.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {COUNTS.map((count) => (
        <g key={count}>
          <line
            x1={CHART.left}
            y1={chartY(count)}
            x2={CHART.right}
            y2={chartY(count)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 8} y={chartY(count) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {count}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path
        d={`M${CHART.left},${chartY(neighbours)} H${CHART.right}`}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 5"
      />
      <polyline
        points={line(counted.map((count, k) => [chartX(k), chartY(count)]))}
        fill="none"
        stroke={hue(SIX_HUE)}
        strokeWidth={3}
      />
      <text x={CHART.left + 10} y={chartY(neighbours) - 8} fontSize={13} className="fill-current">
        {w("neighbours")}
      </text>
      <text x={CHART.right - 6} y={chartY(5) - 8} fontSize={13} textAnchor="end" className="fill-current">
        {w("corners")}
      </text>
      <circle
        cx={chartX(striae)}
        cy={chartY(counted[striae])}
        r={7}
        fill={hue(COLUMN_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        data-testid="now"
      />
      {WIDTHS.map((width) => (
        <text
          key={width}
          x={chartX((width / widths) * MOST_STRIAE)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {width}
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
