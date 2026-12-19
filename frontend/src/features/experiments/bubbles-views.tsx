/**
 * The drawings of the bubbles in thick oil: `SceneView` (the column beside the
 * heights over time) and `TrickView` (the speed over the size).
 *
 * Apart from `bubbles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bubbles-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/bubbles.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COLUMN_M, speedMS, type BubbleFigures, type Bubbles, type Moment, type Surface } from "./simulate/bubbles";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the column's walls, its surface and nozzle, the chart's left and right edge. */
const SCENE = { width: 400, height: 330, left: 34, right: 86, top: 26, foot: 300, chartLeft: 128, chartRight: 388 };
/** How much larger the bubbles are drawn than the column's scale, so a millimetre shows. */
export const ENLARGED = 10;
const FIRST_HUE = 1;
const SECOND_HUE = 2;
const MERGED_HUE = 3;
const HEIGHT_TICKS = [0, 0.25, 0.5, 0.75, 1];

/** The scene's y for a height above the nozzle. */
const yOf = (heightM: number) => SCENE.foot - (heightM / COLUMN_M) * (SCENE.foot - SCENE.top);
/** A bubble's drawn radius: its own, scaled as the column, times {@link ENLARGED}. */
const drawnR = (dM: number) => (dM / 2 / COLUMN_M) * (SCENE.foot - SCENE.top) * ENLARGED;

/** A time axis: its end and ticks in seconds, and the unit its labels are written in. */
interface TimeAxis {
  end: number;
  ticks: number[];
  unit: "s" | "min" | "h";
  per: number;
}

/** About five round ticks up to `endS`, labelled in seconds, minutes or hours. */
function timeAxis(endS: number): TimeAxis {
  const [unit, per] = endS > 7200 ? (["h", 3600] as const) : endS > 300 ? (["min", 60] as const) : (["s", 1] as const);
  const span = Math.max(endS / per, 1e-9);
  const raw = span / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const end = Math.ceil(span / step) * step;
  const ticks = Array.from({ length: Math.round(end / step) + 1 }, (_, i) => i * step * per);
  return { end: end * per, ticks, unit, per };
}

/** One bubble in the column: a ring of oil-light round a bright air, its number beside it. */
function Bubble({
  y,
  d,
  hue,
  label,
  waiting,
}: {
  y: number;
  d: number;
  hue: string;
  label: string;
  waiting?: boolean;
}) {
  const r = Math.max(1.6, drawnR(d));
  const cx = (SCENE.left + SCENE.right) / 2;
  return (
    <g>
      <circle
        cx={cx}
        cy={y - (waiting ? r : 0)}
        r={r}
        fill={hue}
        fillOpacity={waiting ? 0.12 : 0.35}
        stroke={hue}
        strokeWidth={1.4}
        strokeDasharray={waiting ? "2 2" : undefined}
      />
      {!waiting && <circle cx={cx - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="white" fillOpacity={0.8} />}
      <text x={SCENE.right + 4} y={y - (waiting ? r : 0) + 3.5} fontSize={10} fill={hue}>
        {label}
      </text>
    </g>
  );
}

/** The column: glass walls, the oil, the height scale in cm, the nozzle, the bubbles where they are now. */
function Column({
  bubbles,
  shown,
  now,
  clock,
}: {
  bubbles: Bubbles;
  shown: BubbleFigures;
  now: Moment;
  clock: number;
}) {
  const hue = useChartHue();
  const { left, right, top, foot } = SCENE;
  const waiting = clock < bubbles.delay_s && now.merged_m === null;
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={foot - top} className="fill-current" fillOpacity={0.07} />
      <path
        d={`M${left},${top - 12} V${foot} H${right} V${top - 12}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={left} y1={top} x2={right} y2={top} stroke="currentColor" strokeWidth={1.5} />
      {HEIGHT_TICKS.map((h) => (
        <g key={h}>
          <line x1={left - 4} y1={yOf(h)} x2={left} y2={yOf(h)} stroke="currentColor" />
          <text x={left - 6} y={yOf(h) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {100 * h}
          </text>
        </g>
      ))}
      <path d={`M${(left + right) / 2 - 5},${foot} l5,-6 l5,6 Z`} className="fill-current" />
      {now.first_m !== null && <Bubble y={yOf(now.first_m)} d={bubbles.first_m} hue={hue(FIRST_HUE)} label="1" />}
      {now.second_m !== null && <Bubble y={yOf(now.second_m)} d={bubbles.second_m} hue={hue(SECOND_HUE)} label="2" />}
      {waiting && <Bubble y={foot - 6} d={bubbles.second_m} hue={hue(SECOND_HUE)} label="2" waiting />}
      {now.merged_m !== null && <Bubble y={yOf(now.merged_m)} d={shown.merged_m} hue={hue(MERGED_HUE)} label="1+2" />}
    </g>
  );
}

/** The heights over time: each bubble's straight line, the merged one's from the catch, the moment now. */
function Paths({ bubbles, shown, clock }: { bubbles: Bubbles; shown: BubbleFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const axis = timeAxis(shown.end_s);
  const xOf = (s: number) => SCENE.chartLeft + (s / axis.end) * (SCENE.chartRight - SCENE.chartLeft);
  const met = shown.catch_s;
  const firstEnd = met ?? shown.first_top_s;
  const secondEnd = met ?? shown.second_top_s;
  const line = (t0: number, t1: number, z0: number, speed: number) =>
    `M${xOf(t0).toFixed(1)},${yOf(z0).toFixed(1)} L${xOf(t1).toFixed(1)},${yOf(z0 + speed * (t1 - t0)).toFixed(1)}`;
  const x = xOf(Math.min(clock, axis.end));
  return (
    <g>
      {HEIGHT_TICKS.map((h) => (
        <line
          key={h}
          x1={SCENE.chartLeft}
          y1={yOf(h)}
          x2={SCENE.chartRight}
          y2={yOf(h)}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
      ))}
      <line x1={SCENE.chartLeft} y1={SCENE.foot} x2={SCENE.chartRight} y2={SCENE.foot} stroke="currentColor" />
      {axis.ticks.map((s) => (
        <g key={s}>
          <line x1={xOf(s)} y1={SCENE.foot} x2={xOf(s)} y2={SCENE.foot + 4} stroke="currentColor" />
          <text x={xOf(s)} y={SCENE.foot + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(s / axis.per, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SCENE.chartRight} y={SCENE.height - 2} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bubbles.chart.axis_t", { unit: axis.unit })}
      </text>
      <text x={SCENE.chartLeft} y={SCENE.top - 12} fontSize={9} className="fill-current">
        {t("experiments.bubbles.chart.axis_h")}
      </text>
      <path d={line(0, firstEnd, 0, shown.first_m_s)} stroke={hue(FIRST_HUE)} strokeWidth={2} fill="none" />
      <path
        d={line(bubbles.delay_s, secondEnd, 0, shown.second_m_s)}
        stroke={hue(SECOND_HUE)}
        strokeWidth={2}
        fill="none"
      />
      {met !== null && shown.catch_m !== null && (
        <g>
          <path
            d={line(met, shown.end_s, shown.catch_m, shown.merged_m_s)}
            stroke={hue(MERGED_HUE)}
            strokeWidth={2.5}
            fill="none"
          />
          <circle cx={xOf(met)} cy={yOf(shown.catch_m)} r={4} fill={hue(MERGED_HUE)} />
          <text x={xOf(met) + 6} y={yOf(shown.catch_m) + 12} fontSize={9} fill={hue(MERGED_HUE)}>
            {t("experiments.bubbles.chart.caught")}
          </text>
        </g>
      )}
      <line x1={x} y1={SCENE.top} x2={x} y2={SCENE.foot} stroke="currentColor" strokeDasharray="3 3" />
    </g>
  );
}

/**
 * The column of oil from the side, 1 m from the nozzle to the surface, its
 * height in cm, with the bubbles where they are now, drawn {@link ENLARGED}
 * times larger than the column (the second waiting at the nozzle, dashed, until
 * it leaves; the two as one once they touch); beside it, on the same heights,
 * each bubble's height over time, the merged one's from the catch, and the
 * moment now as a dashed line.
 */
export function SceneView({
  bubbles,
  shown,
  now,
  clock,
}: {
  bubbles: Bubbles;
  shown: BubbleFigures;
  now: Moment;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bubbles.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column bubbles={bubbles} shown={shown} now={now} clock={clock} />
      <Paths bubbles={bubbles} shown={shown} clock={clock} />
      <text x={SCENE.chartRight} y={14} fontSize={11} textAnchor="end" className="fill-current">
        {`t = ${formatNumber(clock, 1, locale)} s`}
      </text>
    </svg>
  );
}

/** The trick's frame in its own units, and the diameters it spans, mm. */
const CHART = { width: 320, height: 200, left: 40, right: 304, top: 20, base: 168 };
const SIZES_MM = 6;
const DIAMETERS = Array.from({ length: 61 }, (_, i) => (SIZES_MM * i) / 60);

/**
 * The trick: how fast a bubble rises in the page's oil, over its size, from
 * naught to 6 mm: a clean bubble (Hadamard and Rybczynski) and, dashed, one
 * with a rigid surface (Stokes), both parabolas; the page's two bubbles as dots
 * on the curve of their surface, and the diameters' ratio and the speeds' beside.
 */
export function TrickView({ bubbles }: { bubbles: Bubbles }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const nu = bubbles.viscosity_mm2_s;
  const speed = (dMm: number, surface: Surface) => (dMm === 0 ? 0 : 1000 * speedMS(nu, dMm / 1000, surface));
  const top = 1.15 * speed(SIZES_MM, "mobile");
  const xOf = (dMm: number) => CHART.left + (dMm / SIZES_MM) * (CHART.right - CHART.left);
  const yOf = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const curve = (surface: Surface) =>
    DIAMETERS.map((d) => `${xOf(d).toFixed(1)},${yOf(speed(d, surface)).toFixed(1)}`).join(" ");
  const dots = [
    { d: 1000 * bubbles.first_m, hue: hue(FIRST_HUE), label: "1" },
    { d: 1000 * bubbles.second_m, hue: hue(SECOND_HUE), label: "2" },
  ].filter((dot) => dot.d <= SIZES_MM);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bubbles.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 1, 2, 3, 4, 5, 6].map((d) => (
        <text key={d} x={xOf(d)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {d}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bubbles.trick.axis_d")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.bubbles.trick.axis_v")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, top < 1 ? 2 : 0, locale)}
      </text>
      <polyline points={curve("rigid")} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={curve("mobile")} fill="none" stroke={hue(MERGED_HUE)} strokeWidth={2} />
      <text x={xOf(5)} y={yOf(speed(5, "rigid")) + 14} fontSize={9} className="fill-current">
        {t("experiments.bubbles.trick.rigid")}
      </text>
      <text x={xOf(3.2)} y={yOf(speed(5.6, "mobile"))} fontSize={9} fill={hue(MERGED_HUE)}>
        {t("experiments.bubbles.trick.clean")}
      </text>
      {dots.map((dot) => {
        const v = speed(dot.d, bubbles.surface);
        return (
          <g key={dot.label}>
            <line x1={xOf(dot.d)} y1={CHART.base} x2={xOf(dot.d)} y2={yOf(v)} stroke={dot.hue} strokeDasharray="1 2" />
            <circle cx={xOf(dot.d)} cy={yOf(v)} r={4} fill={dot.hue} />
            <text x={xOf(dot.d) - 6} y={yOf(v) - 6} fontSize={10} textAnchor="end" fill={dot.hue}>
              {t("experiments.bubbles.trick.dot", { n: dot.label, v: formatNumber(v, v < 1 ? 3 : 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
