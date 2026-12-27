/**
 * The drawings of the page on the can on its edge: `EdgeView`, `CentreChart`, `TrickView`. The page holds the state and the
 * play, `canedge-sections.tsx` the text below it. Every number is the port's (`simulate/canedge.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  anchor,
  CANS,
  curve,
  figures,
  outline,
  pose,
  TILT_DEG,
  type CanSize,
  type EdgeFigures,
  type Setup,
} from "./simulate/canedge";
import { STAGE, VIEW_FRAME } from "./stage";

/** The water, the common centre of mass, and the edge the can stands on. */
const WATER_HUE = 0;
const CENTRE_HUE = 1;
const EDGE_HUE = 2;

type Point = [number, number];

const path = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The part of a closed line of points for which `over` is not above naught, cut where it crosses. */
function below(points: Point[], over: (p: Point) => number): Point[] {
  return points.flatMap((p, i) => {
    const next = points[(i + 1) % points.length];
    const [a, b] = [over(p), over(next)];
    const kept: Point[] = a <= 0 ? [p] : [];
    if (a <= 0 !== b <= 0) {
      const share = a / (a - b);
      kept.push([p[0] + share * (next[0] - p[0]), p[1] + share * (next[1] - p[1])]);
    }
    return kept;
  });
}

/** The can cut open, leaning by `leanDeg`, its water level, the common centre with its plumb line down to the table: the
 *  inner foot stands on the edge at `at`, `scale` units a millimetre. A fingertip holds it if `held`. */
function Can({
  setup,
  leanDeg,
  at,
  scale,
  held = false,
}: {
  setup: Setup;
  leanDeg: number;
  at: readonly [number, number];
  scale: number;
  held?: boolean;
}) {
  const hue = useChartHue();
  const shape = useMemo(() => outline(setup.can), [setup.can]);
  const now = pose(setup, leanDeg);
  const { cos, sin, right, up } = anchor(leanDeg);
  const place = ([x, z]: Point): Point => [
    at[0] + scale * (x * cos + z * sin + right),
    at[1] - scale * (z * cos - x * sin + up),
  ];
  const wet = below(shape, ([x, z]) => z * cos - x * sin - now.level_mm).map(place);
  const centre = place([now.aside_mm, now.along_mm]);
  // The fingertip touches the low side at two thirds of the height and comes from straight across.
  const side = 33.02;
  const tip = place([side + 6, 0.66 * CANS[setup.can][1]]);
  const hand = place([side + 30, 0.66 * CANS[setup.can][1]]);
  return (
    <g>
      <polygon points={path(shape.map(place))} fill="var(--bg-surface)" />
      {setup.water_ml > 0 && <polygon points={path(wet)} fill={hue(WATER_HUE)} fillOpacity={0.55} />}
      <polygon
        points={path(shape.map(place))}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {held && (
        <line
          x1={tip[0]}
          y1={tip[1]}
          x2={hand[0]}
          y2={hand[1]}
          stroke="currentColor"
          strokeWidth={11 * scale}
          strokeLinecap="round"
        />
      )}
      <line
        x1={centre[0]}
        y1={centre[1]}
        x2={centre[0]}
        y2={at[1]}
        stroke={hue(CENTRE_HUE)}
        strokeWidth={2.5}
        strokeDasharray="5 4"
      />
      <circle cx={centre[0]} cy={centre[1]} r={6} fill={hue(CENTRE_HUE)} stroke="var(--bg-surface)" strokeWidth={2} />
    </g>
  );
}

const EDGE = { width: 360, height: 334, at: [80, 234], scale: 1.4 } as const;
/** The strip under the table: the edge and the centre over it, enlarged; from naught to 35 mm. */
const STRIP = { left: 24, mm: 8.9, y: 288, half: 11, marks: [0, 10, 20, 30], most: 35 } as const;

/** The can on the table, and under it how far along the table its centre is, on the edge's tilt. */
export function EdgeView({
  setup,
  shown,
  leanDeg,
  held = false,
}: {
  setup: Setup;
  shown: EdgeFigures;
  leanDeg: number;
  held?: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, at, scale } = EDGE;
  const x = (mm: number) => STRIP.left + STRIP.mm * mm;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.canedge.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Can setup={setup} leanDeg={leanDeg} at={at} scale={scale} held={held} />
      <line x1={0} y1={at[1] + 1} x2={width} y2={at[1] + 1} stroke="currentColor" strokeWidth={2} />
      <g fontSize={13} className="fill-current">
        <text x={width / 2} y={at[1] + 28} textAnchor="middle">
          {t("experiments.canedge.strip")}
        </text>
        {STRIP.marks.map((mm) => (
          <g key={mm}>
            <line x1={x(mm)} y1={STRIP.y} x2={x(mm)} y2={STRIP.y + 16} stroke="currentColor" />
            <text x={x(mm)} y={STRIP.y + 32} textAnchor="middle">
              {mm}
            </text>
          </g>
        ))}
        <text x={width - 6} y={STRIP.y + 32} textAnchor="end">
          mm
        </text>
      </g>
      <rect
        x={x(0)}
        y={STRIP.y - STRIP.half}
        width={STRIP.mm * shown.contact_mm}
        height={2 * STRIP.half}
        fill={hue(EDGE_HUE)}
        fillOpacity={0.4}
        stroke={hue(EDGE_HUE)}
        strokeWidth={2}
      />
      <line x1={x(0)} y1={STRIP.y} x2={x(STRIP.most)} y2={STRIP.y} stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={x(shown.centre_mm)}
        cy={STRIP.y}
        r={7}
        fill={hue(CENTRE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 34, right: 346, top: 30, base: 182, most: 35 } as const;
const LEVELS = 80;

/** Where the centre is over how much water there is: it dips into the edge's band and leaves it again. */
export function CentreChart({ setup, shown }: { setup: Setup; shown: EdgeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, most } = CHART;
  const printed = CANS[setup.can][0];
  const line = useMemo(() => curve(setup.can, setup.shell_g, LEVELS), [setup.can, setup.shell_g]);
  const x = (ml: number) => left + ((right - left) * ml) / printed;
  const y = (mm: number) => base - ((base - top) * mm) / most;
  const inside = line.filter(([ml]) => ml <= printed).map(([ml, mm]): Point => [x(ml), y(mm)]);
  const ends = [
    { key: "lowest", ml: shown.lowest_ml, side: "end", off: 4 },
    { key: "highest", ml: shown.highest_ml, side: "start", off: -4 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.canedge.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={y(shown.contact_mm)}
        width={right - left}
        height={base - y(shown.contact_mm)}
        fill={hue(EDGE_HUE)}
        fillOpacity={0.35}
      />
      <g fontSize={12} className="fill-current">
        {[0, 10, 20, 30].map((mm) => (
          <g key={mm}>
            <line
              x1={left}
              y1={y(mm)}
              x2={right}
              y2={y(mm)}
              stroke="currentColor"
              strokeOpacity={mm === 0 ? 0.8 : 0.2}
            />
            <text x={left - 5} y={y(mm) + 4} textAnchor="end">
              {mm}
            </text>
          </g>
        ))}
        {Array.from({ length: Math.floor(printed / 100) + 1 }, (_, i) => 100 * i).map((ml) => (
          <text key={ml} x={x(ml)} y={base + 17} textAnchor="middle">
            {ml}
          </text>
        ))}
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {t("experiments.canedge.chart.axis")}
        </text>
        {ends.map(
          ({ key, ml, side, off }) =>
            ml !== null && (
              <g key={key}>
                <line x1={x(ml)} y1={22} x2={x(ml)} y2={base} stroke="currentColor" strokeDasharray="3 4" />
                <text x={x(ml) + off} y={17} textAnchor={side} fontWeight={600}>
                  {formatNumber(ml, 0, locale)}
                </text>
              </g>
            ),
        )}
      </g>
      <polyline points={path(inside)} fill="none" stroke={hue(CENTRE_HUE)} strokeWidth={2.5} />
      <circle
        cx={x(setup.water_ml)}
        cy={y(shown.centre_mm)}
        r={6}
        fill={hue(CENTRE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

const TRICK = { width: 360, height: 168, cell: 120, foot: 42, table: 112, scale: 0.78 } as const;

/** The same can empty, a third full and full, held at the same tilt: only in the middle one is the centre over the edge. */
export function TrickView({ can, shellG, waters }: { can: CanSize; shellG: number; waters: readonly number[] }) {
  const { t } = useTranslation();
  const { width, height, cell, foot, table, scale } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.canedge.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {waters.map((water_ml, i) => {
        const setup = { can, water_ml, shell_g: shellG };
        return (
          <g key={water_ml}>
            <Can setup={setup} leanDeg={TILT_DEG} at={[cell * i + foot, table]} scale={scale} />
            <g fontSize={13} textAnchor="middle" className="fill-current">
              <text x={cell * (i + 0.5)} y={table + 22} fontWeight={700}>
                {`${water_ml} ml`}
              </text>
              <text x={cell * (i + 0.5)} y={table + 40}>
                {t(`experiments.canedge.sweet.${figures(setup).stands ? "stands" : "falls"}`)}
              </text>
            </g>
          </g>
        );
      })}
      <line x1={0} y1={table + 1} x2={width} y2={table + 1} stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}
