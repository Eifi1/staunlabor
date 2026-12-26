/**
 * The drawings of the page "The sofa round the corner": `CornerView` (the corridor from above with the sofa on its way, or the
 * sofa at rest and the corridor turning round it) and `TrickView` (the seat's area over the size of the hole).
 *
 * Apart from `sofa-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every place and area drawn is the
 * port's (`simulate/sofa.ts`). The corridor is drawn one unit wide whatever its width in metres, so only the numbers change.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { corner, figures, outline, pose, type Point, type Setup } from "./simulate/sofa";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = 2;
/** The square picture: `k` units a corridor width, and where the corridor's inner corner lies in it. */
const PIC = { size: 400, k: 74, x: 304, y: 96 } as const;
/** The arms run out of the picture on every side, also while they turn. */
const FAR = 12;
const FLOOR = `M${-FAR} 1H1V${-FAR}H0V0H${-FAR}Z`;
const WALLS = `M${-FAR} 1H1V${-FAR}M0 ${-FAR}V0H${-FAR}`;
/** How low in the second arm its width is written, in corridor widths: below every sofa's last place. */
const LOW = -3.78;
/** A point of the corner's path every so many degrees. */
const TRACE_DEG = 2;

const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).join("L");

/** The way the corner has drawn over the sofa so far. */
function trace(setup: Setup, turn: number): string {
  const many = Math.floor(turn / TRACE_DEG);
  const points = Array.from({ length: many + 1 }, (_, i) => corner(setup, i * TRACE_DEG));
  return `M${line([...points, corner(setup, turn)])}`;
}

/** The corridor's width and the seat's area, written where no sofa comes. */
function Labels({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.sofa.scene.${key}`, o);
  const shown = figures(setup);
  const low = PIC.y - LOW * PIC.k;
  const middle = PIC.x - 2.1 * PIC.k;
  return (
    <>
      <path
        d={`M${PIC.x} ${low}h${PIC.k}M${PIC.x} ${low - 5}v10M${PIC.x + PIC.k} ${low - 5}v10`}
        stroke="currentColor"
        fill="none"
      />
      <text x={PIC.x - 8} y={low + 5} fontSize={15} textAnchor="end" className="fill-current">
        {s("width", { m: formatNumber(setup.width_m, 2, locale) })}
      </text>
      <text x={middle} y={222} fontSize={32} textAnchor="middle" fill="var(--text-primary)">
        {s("area", { area: formatNumber(shown.area_m2, 2, locale) })}
      </text>
      <text x={middle} y={248} fontSize={15} textAnchor="middle" className="fill-current">
        {s(shown.passes ? "passes" : "stuck")}
      </text>
    </>
  );
}

/** The sofa after a share `way` (0 to 1) of its way; `ride` keeps the sofa still and turns the corridor instead. */
export function CornerView({ setup, way, ride }: { setup: Setup; way: number; ride: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue()(HUE);
  const id = useId();
  const seat = useMemo(() => `M${line(outline(setup))}Z`, [setup]);
  const left = useMemo(() => Math.min(...outline(setup).map(([x]) => x)), [setup]);
  const cut = !figures(setup).passes;
  const at = pose(setup, way);
  const put = `translate(${at.slide_x} ${at.slide_y}) rotate(${-at.turn_deg}) translate(${-at.corner_x} ${-at.corner_y})`;
  const back = `translate(${at.corner_x} ${at.corner_y}) rotate(${at.turn_deg}) translate(${-at.slide_x} ${-at.slide_y})`;
  const half = PIC.size / 2;
  const origin = ride ? [half - ((1 + left) / 2) * PIC.k, half + PIC.k / 2] : [PIC.x, PIC.y];
  return (
    <svg
      viewBox={`0 0 ${PIC.size} ${PIC.size}`}
      role="img"
      aria-label={t(ride ? "experiments.sofa.view_ride" : "experiments.sofa.view_corner")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={id}>
        <path d={FLOOR} />
      </clipPath>
      {/* Three pictures wide: the frame may be wider than the view, and the walls stopped short of its sides. */}
      <rect x={-PIC.size} width={3 * PIC.size} height={PIC.size} fill="currentColor" opacity={0.12} />
      <g transform={`translate(${origin[0]} ${origin[1]}) scale(${PIC.k} ${-PIC.k})`}>
        <g data-testid="corridor" transform={ride ? back : undefined}>
          <path d={FLOOR} fill="var(--bg-surface)" />
          {cut && <path data-testid="in-wall" d={seat} transform={put} fill="var(--danger)" opacity={0.75} />}
          <g clipPath={`url(#${id})`}>
            <path data-testid="sofa" d={seat} transform={put} fill={hue} />
          </g>
          <path d={WALLS} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          {setup.shape !== "square" && (
            <path
              data-testid="trace"
              d={trace(setup, at.turn_deg)}
              transform={put}
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth={2}
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <circle r={0.06} fill="var(--text-primary)" />
        </g>
      </g>
      {!ride && <Labels setup={setup} />}
    </svg>
  );
}

/** The chart: its frame in the picture, the ends of its two axes and their ticks. */
const PLOT = { width: 400, height: 226, left: 40, right: 388, top: 24, foot: 184 } as const;
const HOLES = { most: 0.95, step: 0.01, ticks: [0, 0.2, 0.4, 0.6, 0.8] } as const;
const AREAS = { low: 1.5, high: 2.3, ticks: [1.6, 1.8, 2, 2.2] } as const;
const plotX = (hole: number) => PLOT.left + (hole / HOLES.most) * (PLOT.right - PLOT.left);
const plotY = (area: number) => PLOT.foot - ((area - AREAS.low) / (AREAS.high - AREAS.low)) * (PLOT.foot - PLOT.top);
/** The seat with a hole of this radius and the longest middle piece it lets pass, in corridor squares. */
const seatOf = (hole: number) => figures({ shape: "handset", width_m: 1, middle: 2 * hole, hole }).squares;

/** The seat's area over the hole's radius, with the half disc at its left end, its highest point, and Gerver's sofa above. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  const s = (key: string, o: Record<string, string> = {}) => t(`experiments.sofa.trick.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const curve = useMemo(() => {
    const many = Math.round(HOLES.most / HOLES.step);
    return Array.from({ length: many + 1 }, (_, i) => Math.min(HOLES.most, i * HOLES.step))
      .map((hole) => `${plotX(hole).toFixed(2)} ${plotY(seatOf(hole)).toFixed(2)}`)
      .join("L");
  }, []);
  const best = seatOf(2 / Math.PI);
  const gerver = figures({ shape: "gerver", width_m: 1, middle: 0, hole: 0 }).squares;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.sofa.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={6} y={14}>
          {s("area")}
        </text>
        {AREAS.ticks.map((area) => (
          <g key={area}>
            <line
              x1={PLOT.left}
              x2={PLOT.right}
              y1={plotY(area)}
              y2={plotY(area)}
              stroke="currentColor"
              opacity={0.2}
            />
            <text x={PLOT.left - 6} y={plotY(area) + 4} textAnchor="end">
              {n(area, 1)}
            </text>
          </g>
        ))}
        {HOLES.ticks.map((hole) => (
          <g key={hole}>
            <line x1={plotX(hole)} x2={plotX(hole)} y1={PLOT.foot} y2={PLOT.foot + 4} stroke="currentColor" />
            <text x={plotX(hole)} y={PLOT.foot + 17} textAnchor="middle">
              {n(hole, 1)}
            </text>
          </g>
        ))}
        <text x={PLOT.right} y={PLOT.foot + 35} textAnchor="end">
          {s("hole")}
        </text>
        <text x={PLOT.left + 14} y={plotY(seatOf(0)) + 8}>
          {s("half", { area: n(seatOf(0), 4) })}
        </text>
        <text x={plotX(2 / Math.PI)} y={plotY(best) + 30} textAnchor="middle">
          {s("best", { area: n(best, 4) })}
        </text>
      </g>
      <path d={`M${PLOT.left} ${PLOT.foot}H${PLOT.right}`} stroke="currentColor" />
      <path
        data-testid="gerver"
        d={`M${PLOT.left} ${plotY(gerver)}H${PLOT.right}`}
        stroke="var(--text-primary)"
        strokeDasharray="6 4"
      />
      <text x={PLOT.left + 8} y={plotY(gerver) - 5} fontSize={13} fill="var(--text-primary)">
        {s("gerver", { area: n(gerver, 4) })}
      </text>
      <path data-testid="seat" d={`M${curve}`} fill="none" stroke={hue} strokeWidth={2.5} />
      <circle cx={plotX(0)} cy={plotY(seatOf(0))} r={4} fill={hue} />
      <circle cx={plotX(2 / Math.PI)} cy={plotY(best)} r={4} fill={hue} />
    </svg>
  );
}
