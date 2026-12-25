/**
 * The drawings of the page "The coast that keeps growing": `WalkView` (the coast with the dividers' walk, and the length against
 * the stride) and `TrickView` (one side of Koch's snowflake under three strides).
 *
 * Apart from `coastline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every place and length drawn is
 * the port's (`simulate/coastline.ts`). All four coasts are drawn to one scale.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  RULER_KM,
  RULERS,
  SIDE_KM,
  STAGE as BREAKS,
  coast,
  kochSide,
  legsOf,
  type CoastlineFigures,
  type Point,
  type Setup,
  type Shape,
} from "./simulate/coastline";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = 2;
const FONT = 12;

/** The map on the left, its middle at `mid` and `scale` units a kilometre; the chart on the right, its box in the picture. */
const PIC = { width: 400, height: 300, mid: [100, 150], scale: 0.29 } as const;
const CHART = { left: 246, right: 390, top: 24, foot: 254 } as const;
/** The lengths the chart holds, km: every coast at every stride and start lies between them. */
const LENGTH_KM = [900, 6500] as const;
const STRIDE_TICKS = [10, 30, 100, 300] as const;
const LENGTH_TICKS = [1000, 2000, 4000] as const;
/** Above this stride, km, every place where a leg stood is a dot of its own. */
const DOTS_FROM = 25;

const share = (v: number, [low, high]: readonly [number, number]) => Math.log(v / low) / Math.log(high / low);
const chartX = (km: number) => CHART.left + (CHART.right - CHART.left) * share(km, RULER_KM);
const chartY = (km: number) => CHART.foot - (CHART.foot - CHART.top) * share(km, LENGTH_KM);

const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/** From kilometres to the picture, the shape's middle on the map's. */
function placer(shape: Shape): (p: Point) => Point {
  // The west coast stays where it lies on the island.
  const points = coast(shape === "west" ? "britain" : shape);
  const middle = (axis: 0 | 1) => {
    const values = points.map((p) => p[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  const [mx, my] = [middle(0), middle(1)];
  return ([x, y]) => [PIC.mid[0] + (x - mx) * PIC.scale, PIC.mid[1] - (y - my) * PIC.scale];
}

/** The coast, and the dividers' way round it as far as they have come. */
function Walk({ setup, progress }: { setup: Setup; progress: number }) {
  const hue = useChartHue()(HUE);
  const { shape } = setup;
  const place = useMemo(() => placer(shape), [shape]);
  const land = useMemo(() => {
    const whole = shape === "west" ? "britain" : shape;
    return `M${path(coast(whole).map(place))}Z`;
  }, [shape, place]);
  const line = useMemo(() => (shape === "west" ? `M${path(coast("west").map(place))}` : land), [shape, place, land]);
  const legs = useMemo(() => legsOf(setup).map(place), [setup, place]);
  const stood = legs.slice(0, Math.max(1, Math.round(progress * (legs.length - 1)) + 1));
  return (
    <>
      <path d={land} fill="currentColor" opacity={0.14} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={0.9} opacity={0.8} />
      <path
        data-testid="walk"
        d={`M${path(stood)}`}
        fill="none"
        stroke={hue}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {(setup.ruler_km >= DOTS_FROM ? stood : [stood[0], stood[stood.length - 1]]).map(([x, y], i) => (
        <circle key={i} data-testid="leg" cx={x} cy={y} r={2.4} fill={hue} />
      ))}
    </>
  );
}

/** The length against the stride, both logarithmic: the law's line, the eleven strides and the one chosen. */
function LengthChart({ setup, shown }: { setup: Setup; shown: CoastlineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  const law = (km: number) => shown.factor_km * km ** (1 - shown.dimension);
  const [low, high] = RULER_KM;
  return (
    <>
      <path
        d={`M${CHART.left} ${CHART.top}V${CHART.foot}H${CHART.right}`}
        stroke="currentColor"
        opacity={0.6}
        fill="none"
      />
      {LENGTH_TICKS.map((km) => (
        <g key={km}>
          <line x1={CHART.left} y1={chartY(km)} x2={CHART.right} y2={chartY(km)} stroke="currentColor" opacity={0.2} />
          <text x={CHART.left - 5} y={chartY(km) + 4} fontSize={FONT} textAnchor="end" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      {STRIDE_TICKS.map((km) => (
        <g key={km}>
          <line x1={chartX(km)} y1={CHART.foot} x2={chartX(km)} y2={CHART.foot + 4} stroke="currentColor" />
          <text x={chartX(km)} y={CHART.foot + 17} fontSize={FONT} textAnchor="middle" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={15} fontSize={FONT} textAnchor="end" className="fill-current">
        {t("experiments.coastline.scene.length")}
      </text>
      <text x={CHART.right} y={CHART.foot + 35} fontSize={FONT} textAnchor="end" className="fill-current">
        {t("experiments.coastline.scene.stride")}
      </text>
      <line
        data-testid="law"
        x1={chartX(low)}
        y1={chartY(law(low))}
        x2={chartX(high)}
        y2={chartY(law(high))}
        stroke={hue}
        strokeDasharray="4 3"
      />
      {RULERS.map((km, i) => (
        <circle key={km} cx={chartX(km)} cy={chartY(shown.lengths_km[i])} r={2.6} fill="currentColor" />
      ))}
      <circle
        data-testid="chosen"
        cx={chartX(setup.ruler_km)}
        cy={chartY(shown.length_km)}
        r={5.5}
        fill="none"
        stroke={hue}
        strokeWidth={2.4}
      />
    </>
  );
}

/** The coast walked round as far as `progress` (0 to 1), and beside it what the walks at every stride have found. */
export function WalkView({ setup, shown, progress }: { setup: Setup; shown: CoastlineFigures; progress: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${PIC.width} ${PIC.height}`}
      role="img"
      aria-label={t("experiments.coastline.view_walk")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Walk setup={setup} progress={progress} />
      <LengthChart setup={setup} shown={shown} />
    </svg>
  );
}

/** The trick's three panels: one side of the snowflake, its corners `wide` units apart, on the line `base`. */
const TRIO = { width: 400, height: 96, wide: 118, gap: 11, base: 62 } as const;

/** One side of the snowflake under a stride as long as itself, a third and a ninth of it. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(HUE);
  // The bumps lie on the left of the way, up in kilometres; the picture counts downwards.
  const side = (stage: number) => {
    const [from, to]: [Point, Point] = [
      [0, 0],
      [TRIO.wide, 0],
    ];
    return `M${path([...kochSide(from, to, stage), to].map(([x, y]): Point => [x, -y]))}`;
  };
  return (
    <svg
      viewBox={`0 0 ${TRIO.width} ${TRIO.height}`}
      role="img"
      aria-label={t("experiments.coastline.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2].map((stage) => {
        const [n, km] = [4 ** stage, SIDE_KM / 3 ** stage];
        const values = { n: String(n), km: formatNumber(km, 0, locale), total: formatNumber(n * km, 0, locale) };
        return (
          <g key={stage} transform={`translate(${TRIO.gap + stage * (TRIO.wide + TRIO.gap)} ${TRIO.base})`}>
            <path d={side(BREAKS)} fill="none" stroke="currentColor" strokeWidth={0.8} opacity={0.7} />
            <path data-testid="strides" d={side(stage)} fill="none" stroke={hue} strokeWidth={2} />
            <text x={TRIO.wide / 2} y={24} fontSize={FONT} textAnchor="middle" className="fill-current">
              {t("experiments.coastline.trick.sum", values)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
