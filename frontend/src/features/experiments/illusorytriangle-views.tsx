/**
 * The drawings of the page of the triangle nobody drew: `TriangleView`, `SideView`, `LeewayChart`.
 *
 * Apart from `illusorytriangle-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `illusorytriangle-sections.tsx` the text. Every number drawn is the port's
 * (`simulate/illusorytriangle.ts`).
 *
 * The discs are black on white in either appearance: the illusion is the drawing itself, so nothing else is drawn unless
 * the reader asks for the lines.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bridge, figures, type Discs, type DiscsFigures } from "./simulate/illusorytriangle";
import { radians } from "./simulate/python";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: its size, the triangle's side and its middle, in the drawing's units. */
const SCENE = { width: 480, height: 420, side: 220, x: 240, y: 241 } as const;
const PAPER = "#fff";
const INK = "#111";
/** The construction's colours, on the white paper in either appearance: the drawn edges carried on, and the curve. */
const LINE_INK = "#1d4ed8";
const CURVE_INK = "#c2410c";
/** How far a drawn edge is carried on, in sides. */
const CARRIED_ON = 0.42;

const DRAWN_HUE = 0;
const GAP_HUE = 1;

interface Point {
  x: number;
  y: number;
}

/** The corners: the top, then clockwise. */
const CORNERS: Point[] = [-90, 30, 150].map((angle) => ({
  x: SCENE.x + (SCENE.side / Math.sqrt(3)) * Math.cos(radians(angle)),
  y: SCENE.y + (SCENE.side / Math.sqrt(3)) * Math.sin(radians(angle)),
}));

/** A place on the paper from one on side `k`: along it from its first corner and outwards, in sides. */
function placeOn(k: number, along: number, out: number): Point {
  const from = CORNERS[k];
  const to = CORNERS[(k + 1) % 3];
  const [ex, ey] = [to.x - from.x, to.y - from.y];
  return { x: from.x + along * ex + out * ey, y: from.y + along * ey - out * ex };
}

const written = ({ x, y }: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** The drawn edges of one side, each reaching `far` sides from its disc's middle: leaving the first, meeting the second. */
function edgePoint(discs: Discs, k: number, second: boolean, far: number): Point {
  const half = radians(discs.notch_deg - 60) / 2;
  const turn = radians(discs.turn_deg);
  if (second) return placeOn(k, 1 - far * Math.cos(half - turn), far * Math.sin(half - turn));
  return placeOn(k, far * Math.cos(half + turn), far * Math.sin(half + turn));
}

/** A notched disc at corner `k`: from the edge of the side that leaves it, round the outside, to the edge of the other. */
function discPath(discs: Discs, k: number): string {
  const radius = discs.share / 2;
  const r = (radius * SCENE.side).toFixed(2);
  const start = edgePoint(discs, k, false, radius);
  const end = edgePoint(discs, (k + 2) % 3, true, radius);
  return `M ${written(CORNERS[k])} L ${written(start)} A ${r} ${r} 0 1 0 ${written(end)} Z`;
}

/** The three notched discs, and if asked the drawn edges carried on (dashed) and the curve that joins them, if any. */
export function TriangleView({ discs, lines = false }: { discs: Discs; lines?: boolean }) {
  const { t } = useTranslation();
  const joining = lines ? bridge(discs) : [];
  const radius = discs.share / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.illusorytriangle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={PAPER} />
      {[0, 1, 2].map((k) => (
        <path key={k} d={discPath(discs, k)} fill={INK} />
      ))}
      {lines &&
        [0, 1, 2].map((k) => (
          <g key={k} fill="none">
            {[false, true].map((second) => {
              const from = edgePoint(discs, k, second, radius);
              const to = edgePoint(discs, k, second, radius + CARRIED_ON);
              return (
                <line
                  key={String(second)}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={LINE_INK}
                  strokeWidth={1.5}
                  strokeDasharray="6 5"
                />
              );
            })}
            {joining.length > 0 && (
              <polyline
                points={joining.map(([along, out]) => written(placeOn(k, along, out))).join(" ")}
                stroke={CURVE_INK}
                strokeWidth={3}
              />
            )}
          </g>
        ))}
    </svg>
  );
}

/** One side pulled straight: what is drawn at either end, and between them what the eye would have to add. */
const STRIP = { width: 480, height: 84, left: 20, right: 460, top: 34, bar: 20 } as const;

/** One side laid out straight: its two drawn ends, and the piece between them, filled in where the edges are joined. */
export function SideView({ shown }: { shown: DiscsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { support } = shown;
  const long = STRIP.right - STRIP.left;
  const end = support === null ? 0 : (support * long) / 2;
  const percent = (value: number) => formatNumber(100 * value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
      role="img"
      aria-label={t("experiments.illusorytriangle.view_side")}
      data-no-dock
      className={VIEW_FRAME}
    >
      {support === null ? (
        <text x={STRIP.width / 2} y={STRIP.top + 16} fontSize={16} textAnchor="middle" className="fill-current">
          {t("experiments.illusorytriangle.strip.none")}
        </text>
      ) : (
        <>
          <rect x={STRIP.left} y={STRIP.top} width={end} height={STRIP.bar} fill={hue(DRAWN_HUE)} />
          <rect x={STRIP.right - end} y={STRIP.top} width={end} height={STRIP.bar} fill={hue(DRAWN_HUE)} />
          <rect
            x={STRIP.left + end}
            y={STRIP.top + STRIP.bar / 2 - 2}
            width={long - 2 * end}
            height={4}
            fill={hue(GAP_HUE)}
          />
          <g fontSize={15} className="fill-current">
            <text x={STRIP.left} y={24}>
              {t("experiments.illusorytriangle.strip.drawn", { share: percent(support) })}
            </text>
            <text x={STRIP.right} y={76} textAnchor="end">
              {t("experiments.illusorytriangle.strip.added", { share: percent(1 - support) })}
            </text>
          </g>
        </>
      )}
    </svg>
  );
}

/** The leeway's chart: the wedge from left to right, the turn upwards, both in degrees. */
const CHART = { width: 480, height: 270, left: 44, right: 464, top: 34, base: 222 } as const;
const WEDGES = { least: 10, most: 180, widest: 150 } as const;
const MOST_TURN = 40;
const WEDGE_TICKS = [30, 60, 90, 120, 150, 180];
const TURN_TICKS = [0, 10, 20, 30, 40];

const wedgeX = (wedge: number) =>
  CHART.left + ((wedge - WEDGES.least) / (WEDGES.most - WEDGES.least)) * (CHART.right - CHART.left);
const turnY = (turn: number) => CHART.base - (Math.min(turn, MOST_TURN) / MOST_TURN) * (CHART.base - CHART.top);

/** How far the discs may be turned over the wedge's width: strictly (filled) and with the eye's tolerance (pale). */
export function LeewayChart({ start }: { start: Discs }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: (WEDGES.widest - WEDGES.least) / 2 + 1 }, (_, k) => {
        const wedge = WEDGES.least + 2 * k;
        const { free_deg, limit_deg } = figures({ ...start, notch_deg: wedge, turn_deg: 0 });
        return { wedge, free: free_deg ?? 0, limit: limit_deg ?? 0 };
      }),
    [start],
  );
  const area = (of: "free" | "limit") =>
    [
      `${wedgeX(WEDGES.least)},${CHART.base}`,
      ...rows.map((row) => `${wedgeX(row.wedge).toFixed(1)},${turnY(row[of]).toFixed(1)}`),
      `${wedgeX(WEDGES.widest)},${CHART.base}`,
    ].join(" ");
  const c = (key: string) => t(`experiments.illusorytriangle.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.illusorytriangle.view_leeway")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={area("limit")} fill={hue(DRAWN_HUE)} fillOpacity={0.25} />
      <polygon points={area("free")} fill={hue(DRAWN_HUE)} fillOpacity={0.55} />
      <g stroke="currentColor" strokeWidth={1}>
        <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} />
        <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} />
        <line x1={wedgeX(60)} y1={CHART.base} x2={wedgeX(60)} y2={turnY(24)} strokeDasharray="4 4" />
        <line x1={wedgeX(150)} y1={CHART.base} x2={wedgeX(150)} y2={CHART.top} strokeDasharray="4 4" />
      </g>
      <g fontSize={13} className="fill-current">
        {WEDGE_TICKS.map((wedge) => (
          <text key={wedge} x={wedgeX(wedge)} y={CHART.base + 17} textAnchor="middle">{`${wedge}°`}</text>
        ))}
        {TURN_TICKS.map((turn) => (
          <text key={turn} x={CHART.left - 6} y={turnY(turn) + 4} textAnchor="end">{`${turn}°`}</text>
        ))}
        <text x={6} y={18}>
          {c("turn")}
        </text>
        <text x={CHART.right} y={CHART.height - 9} textAnchor="end">
          {c("wedge")}
        </text>
        <text x={wedgeX(60)} y={turnY(24) - 8} textAnchor="middle">
          {c("fits")}
        </text>
      </g>
    </svg>
  );
}
