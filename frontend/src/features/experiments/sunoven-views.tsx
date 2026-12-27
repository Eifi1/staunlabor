/**
 * The drawings of the solar cooker's page: `SceneView`, `WarmingChart`, `BalanceChart`, and how watts and degrees are written.
 *
 * Apart from `sunoven-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `sunoven-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/sunoven.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOIL_C, TRUSTED_C, after, figures, type Cooker, type SunovenFigures } from "./simulate/sunoven";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

export const degrees = (celsius: number, digits: number, locale: string) =>
  `${formatNumber(celsius, digits, locale)}${NBSP}°C`;
const watts = (power: number, locale: string) => `${formatNumber(power, 0, locale)}${NBSP}W`;

/** The scene in its own units: the dish's middle and lowest point, how many units a metre is, where the light begins and where
 *  the cloth hangs. */
const SCENE = { width: 400, height: 300, x: 165, foot: 282, per: 165, sky: 60, cloth: 92 } as const;
/** The pot of the source, m, and how far the dish's focus is from its lowest point, as a share of its width (drawn only). */
const POT = { wide: 0.21, tall: 0.22 } as const;
const FOCUS = 0.35;
/** Where the rays fall, as shares of the dish's half width; those the pot would hide are left out. */
const RAYS = [-0.92, -0.72, -0.52, -0.32, 0.32, 0.52, 0.72, 0.92] as const;
/** The thermometer: its middle, and where 0 and 100 °C stand on it. */
const TUBE = { x: 366, zero: 252, boil: 92, wide: 12 } as const;

function Thermometer({ water }: { water: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const y = (celsius: number) => TUBE.zero - ((TUBE.zero - TUBE.boil) * celsius) / BOIL_C;
  return (
    <g>
      <rect
        x={TUBE.x - TUBE.wide / 2}
        y={TUBE.boil - 10}
        width={TUBE.wide}
        height={TUBE.zero - TUBE.boil + 20}
        rx={TUBE.wide / 2}
        fill="none"
        stroke="currentColor"
      />
      <path d={`M${TUBE.x},${TUBE.zero + 6} V${y(water).toFixed(2)}`} stroke={hue(0)} strokeWidth={6} />
      {[0, 50, 100].map((celsius) => (
        <text
          key={celsius}
          x={TUBE.x - TUBE.wide}
          y={y(celsius) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={394} y={70} fontSize={15} fontWeight={600} textAnchor="end" className="fill-current">
        {degrees(water, 0, locale)}
      </text>
    </g>
  );
}

/** The dish cut through its middle, the light on its way to the pot, and the water's thermometer. */
export function SceneView({
  cooker,
  water,
  shaded,
  shown,
}: {
  cooker: Cooker;
  water: number;
  shaded: boolean;
  shown: SunovenFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const half = (SCENE.per * cooker.dish_m) / 2;
  const focal = 2 * half * FOCUS;
  const depth = (x: number) => (x * x) / (4 * focal);
  const bottom = SCENE.foot - focal;
  const [wide, tall] = [SCENE.per * POT.wide, SCENE.per * POT.tall];
  // The dish as one quadratic curve: its handle lies as far under the vertex as the rim lies above it.
  const dish = `M${-half},${-depth(half)} Q0,${depth(half)} ${half},${-depth(half)}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sunoven.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={24} fontSize={14} className="fill-current">
        {t("experiments.sunoven.scene.in", { power: watts(shown.caught_w, locale) })}
      </text>
      <text x={14} y={44} fontSize={14} className="fill-current">
        {t("experiments.sunoven.scene.out", { power: watts(shown.lost_w, locale) })}
      </text>
      <g transform={`translate(${SCENE.x} 0)`}>
        <g
          data-testid="rays"
          fill="none"
          stroke={hue(1)}
          strokeWidth={2}
          strokeOpacity={0.3 + (0.7 * Math.min(1000, cooker.sun_w_m2)) / 1000}
        >
          {RAYS.filter((share) => Math.abs(share * half) > wide / 2 + 2).map((share) => {
            const x = share * half;
            const light = shaded
              ? `V${SCENE.cloth}`
              : `V${(SCENE.foot - depth(x)).toFixed(2)} L${((share * wide) / 3).toFixed(2)},${bottom.toFixed(2)}`;
            return <path key={share} d={`M${x.toFixed(2)},${SCENE.sky} ${light}`} />;
          })}
        </g>
        {shaded && (
          <path
            data-testid="cloth"
            d={`M${-half - 8},${SCENE.cloth} H${half + 8}`}
            stroke="currentColor"
            strokeWidth={6}
          />
        )}
        <path transform={`translate(0 ${SCENE.foot})`} d={dish} fill="none" stroke="currentColor" strokeWidth={4} />
        <g transform={`translate(0 ${bottom})`}>
          <rect x={-wide / 2} y={-tall} width={wide} height={tall} rx={3} fill="currentColor" />
          <path d={`M${-wide / 2 - 4},${-tall} H${wide / 2 + 4}`} stroke="currentColor" strokeWidth={4} />
          {shown.steam_g_min > 0 && (
            <path
              data-testid="steam"
              d={[-10, 0, 10].map((x) => `M${x},${-tall - 6} q5,-6 0,-12 q-5,-6 0,-12`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            />
          )}
        </g>
      </g>
      <Thermometer water={water} />
    </svg>
  );
}

/** A moment of the run: minutes since the start, and the water, °C. */
export type Moment = readonly [number, number];

/** The warming chart in its own units, up to 110 °C. */
const WARM = { width: 360, height: 232, left: 42, right: 344, top: 34, base: 186, most: 110, samples: 60 } as const;

const pathOf = (points: readonly Moment[], x: (v: number) => number, y: (v: number) => number) =>
  points.map(([a, b], k) => `${k ? "L" : "M"}${x(a).toFixed(2)},${y(b).toFixed(2)}`).join(" ");

/** The water over the minutes: in the sun all the time as a pale line, and what the reader made of it as a strong one. */
export function WarmingChart({
  cooker,
  trace,
  horizon,
}: {
  cooker: Cooker;
  trace: readonly Moment[];
  /** The minutes the chart reaches. */
  horizon: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (minutes: number) => WARM.left + Math.min(1, minutes / horizon) * (WARM.right - WARM.left);
  const y = (celsius: number) => WARM.base - (celsius / WARM.most) * (WARM.base - WARM.top);
  const inSun = Array.from({ length: WARM.samples + 1 }, (_, k): Moment => {
    const minutes = (horizon * k) / WARM.samples;
    return [minutes, after(cooker, cooker.air_c, 60 * minutes, false)];
  });
  const now = trace[trace.length - 1];
  return (
    <svg
      viewBox={`0 0 ${WARM.width} ${WARM.height}`}
      role="img"
      aria-label={t("experiments.sunoven.view_warming")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={17} fontSize={13} className="fill-current">
        {t("experiments.sunoven.chart.water")}
      </text>
      <path d={`M${WARM.left},${WARM.top} V${WARM.base} H${WARM.right}`} fill="none" stroke="currentColor" />
      <path d={`M${WARM.left},${y(BOIL_C)} H${WARM.right}`} stroke="currentColor" strokeDasharray="4 4" />
      <path d={pathOf(inSun, x, y)} fill="none" stroke={hue(0)} strokeOpacity={0.45} strokeWidth={2} />
      <path d={pathOf(trace, x, y)} fill="none" stroke={hue(0)} strokeWidth={3.5} />
      {now && <circle cx={x(now[0])} cy={y(now[1])} r={5} fill={hue(0)} stroke="currentColor" />}
      {[0, 50, 100].map((celsius) => (
        <text
          key={celsius}
          x={WARM.left - 6}
          y={y(celsius) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      {[0, 1, 2, 3, 4].map((k) => (
        <text
          key={k}
          x={x((horizon * k) / 4)}
          y={WARM.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {/* A quarter of 10 is 2.5: rounded, the ticks read 3, 5, 8. */}
          {formatNumber((horizon * k) / 4, Number.isInteger(horizon / 4) ? 0 : 1, locale)}
        </text>
      ))}
      <text x={WARM.right} y={WARM.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.sunoven.chart.minutes")}
      </text>
    </svg>
  );
}

/** The balance in its own units, up to the highest temperature the figures name. */
const BALANCE = { width: 360, height: 262, left: 50, right: 344, top: 62, base: 214 } as const;
/** The power axis goes in four of these steps, the smallest that hold both lines, W. */
const STEPS_W = [20, 50, 100, 200, 500, 1000] as const;

/** What comes in and what goes out over the pot's temperature: where the two meet it gets no hotter. */
export function BalanceChart({ cooker }: { cooker: Cooker }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Cold and in the sun: nothing of the reader's run stands in this chart.
  const { caught_w: caught, hottest_c: hottest } = figures(cooker, cooker.air_c, false);
  const loss = (celsius: number) => cooker.loss_w_k * (celsius - cooker.air_c);
  const most = Math.max(caught, loss(TRUSTED_C));
  const step = STEPS_W.find((s) => 4 * s >= 1.05 * most) ?? STEPS_W[STEPS_W.length - 1];
  const x = (celsius: number) => BALANCE.left + (celsius / TRUSTED_C) * (BALANCE.right - BALANCE.left);
  const y = (power: number) => BALANCE.base - (power / (4 * step)) * (BALANCE.base - BALANCE.top);
  const legend: [string, string, number][] = [
    ["in", t("experiments.sunoven.chart.in", { power: watts(caught, locale) }), 1],
    ["out", t("experiments.sunoven.chart.out", { loss: formatNumber(cooker.loss_w_k, 2, locale) }), 0],
  ];
  return (
    <svg
      viewBox={`0 0 ${BALANCE.width} ${BALANCE.height}`}
      role="img"
      aria-label={t("experiments.sunoven.view_balance")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(([key, words, colour], k) => (
        <g key={key}>
          <path d={`M10,${14 + 20 * k} h20`} stroke={hue(colour)} strokeWidth={3.5} />
          <text x={36} y={18 + 20 * k} fontSize={13} className="fill-current">
            {words}
          </text>
        </g>
      ))}
      <path
        d={`M${BALANCE.left},${BALANCE.top} V${BALANCE.base} H${BALANCE.right}`}
        fill="none"
        stroke="currentColor"
      />
      <path d={`M${x(BOIL_C)},${BALANCE.top} V${BALANCE.base}`} stroke="currentColor" strokeDasharray="4 4" />
      <path d={`M${x(0)},${y(caught)} H${x(TRUSTED_C)}`} stroke={hue(1)} strokeWidth={3} />
      <path d={`M${x(cooker.air_c)},${y(0)} L${x(TRUSTED_C)},${y(loss(TRUSTED_C))}`} stroke={hue(0)} strokeWidth={3} />
      <circle cx={x(BOIL_C)} cy={y(loss(BOIL_C))} r={6} fill="none" stroke="currentColor" strokeWidth={2} />
      {hottest !== null && <circle data-testid="meeting" cx={x(hottest)} cy={y(caught)} r={5} fill="currentColor" />}
      {[0, 1, 2, 3, 4].map((k) => (
        <text key={k} x={BALANCE.left - 6} y={y(k * step) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(k * step, 0, locale)}
        </text>
      ))}
      {[0, 50, 100, 150].map((celsius) => (
        <text
          key={celsius}
          x={x(celsius)}
          y={BALANCE.base + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(celsius, 0, locale)}
        </text>
      ))}
      <text x={BALANCE.right} y={BALANCE.base + 38} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.sunoven.chart.pot")}
      </text>
    </svg>
  );
}
