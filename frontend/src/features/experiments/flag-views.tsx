/**
 * The drawings of the page of the flag in the wind: `SceneView`, `ThresholdChart`, `PushChart`.
 *
 * Apart from `flag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `flag-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/flag.ts`), but
 * for the wave's growing from the pole to the free end, which is the drawing's own and said to be so.
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bulge, figures, LENGTH_CM, push, type Flag, type FlagFigures } from "./simulate/flag";
import { STAGE, VIEW_FRAME } from "./stage";

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, narrow so that its words are read on a phone: the pole at `pole`, the flag `long` whatever its real
 *  length, which stands below it, and the air's lines `lines` off it. */
const SCENE = { width: 360, height: 226, pole: 48, long: 264, middle: 118, points: 66, lines: [28, 54] };

/** The flag from above, the air that gives way to it, the wind and the flag's length. */
export function SceneView({ flag, shown, t: seconds }: { flag: Flag; shown: FlagFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { pole, long, middle, points } = SCENE;
  const height = bulge(shown, seconds) * long;
  const turned = shown.beat_hz * seconds;
  /** The wave at a share of the flag's length, small at the pole. */
  const wave = (share: number) => height * Math.min(1, Math.max(0, share)) * Math.cos(2 * Math.PI * (share - turned));

  // The sheet does not stretch: each step along it is as long as the last, and what goes sideways is lost forwards.
  const step = long / points;
  const sheet: [number, number][] = [[pole, middle]];
  for (let n = 1; n <= points; n += 1) {
    const side = wave(n / points) - wave((n - 1) / points);
    sheet.push([sheet[n - 1][0] + Math.sqrt(Math.max(0, step ** 2 - side ** 2)), middle - wave(n / points)]);
  }
  /** A line of the air `off` the flag gives way by the wave, less the further off it is. */
  const air = (off: number) =>
    Array.from({ length: 73 }, (_, n) => {
      const x = 5 * n;
      const share = (x - pole) / long;
      return [x, middle - off - wave(share) * Math.exp((-2 * Math.PI * Math.abs(off)) / long)] as const;
    });
  const arrow = 12 + 5 * flag.wind_ms;
  const under = SCENE.height - 26;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flag.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SCENE.lines
        .flatMap((off) => [off, -off])
        .map((off) => (
          <polyline key={off} points={line(air(off))} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        ))}
      {flag.wind_ms > 0 && (
        <path
          data-testid="wind"
          d={`M12,20 H${12 + arrow} m-7,-5 l7,5 l-7,5`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      <text x={flag.wind_ms > 0 ? arrow + 22 : 12} y={24} fontSize={13} className="fill-current">
        {t("experiments.flag.scene.wind", { wind: formatNumber(flag.wind_ms, 1, locale) })}
      </text>
      <polyline
        data-testid="flag"
        points={line(sheet)}
        fill="none"
        stroke={hue(0)}
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={pole} cy={middle} r={5} fill="currentColor" />
      <text x={pole - 9} y={middle + 4} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.flag.scene.pole")}
      </text>
      <path
        d={`M${pole},${under - 4} v8 M${pole + long},${under - 4} v8 M${pole},${under} H${pole + long}`}
        fill="none"
        stroke="currentColor"
      />
      <text x={pole + long / 2} y={under + 17} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(flag.length_cm, flag.length_cm % 1 === 0 ? 0 : 1, locale)}\u00a0cm`}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 34, right: 328, top: 30, base: 160 };

/** Words on a chart, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A line's sample and its name, above a chart. */
function Key({
  x,
  stroke,
  dashed = false,
  children,
}: {
  x: number;
  stroke: string;
  dashed?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <line
        x1={x}
        y1={11}
        x2={x + 14}
        y2={11}
        stroke={stroke}
        strokeWidth={dashed ? 1.4 : 2.6}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <Words x={x + 18} y={15}>
        {children}
      </Words>
    </>
  );
}

interface Axis {
  low: number;
  high: number;
  ticks: readonly number[];
}

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  across,
  up,
  names,
  draw,
}: {
  label: string;
  across: Axis;
  up: Axis;
  /** What stands along the axes: across below, up above. */
  names: { across: string; up: string };
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - across.low) / (across.high - across.low)) * (right - left);
  const y = (v: number) => base - ((v - up.low) / (up.high - up.low)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {up.ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={left - 8} y={y(v) + 4} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      {draw(x, y)}
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={15}>
        {names.up}
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {names.across}
      </Words>
    </svg>
  );
}

/** The slider's lengths, every half centimetre. */
const LENGTHS = Array.from({ length: 2 * (LENGTH_CM[1] - LENGTH_CM[0]) + 1 }, (_, n) => LENGTH_CM[0] + n / 2);

/** The threshold wind over the length for the sheet as set, and the flag as a dot. */
export function ThresholdChart({ flag }: { flag: Flag }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { mass_g, sheet, wind_ms } = flag;
  const limits = useMemo(
    () =>
      LENGTHS.map((length_cm) => [length_cm, figures({ wind_ms: 0, length_cm, mass_g, sheet }).threshold_ms] as const),
    [mass_g, sheet],
  );
  const high = Math.max(limits[0][1], wind_ms) > 10 ? 20 : 10;
  // A stiff short sheet's threshold lies above the slider's strongest wind: the curve begins at the chart's top.
  const seen = limits.map(([cm, ms]) => [cm, Math.min(ms, high)] as const);
  return (
    <Chart
      label={t("experiments.flag.view_threshold")}
      across={{ low: 10, high: 40, ticks: [10, 20, 30, 40] }}
      up={{ low: 0, high, ticks: high === 10 ? [0, 5, 10] : [0, 5, 10, 15, 20] }}
      names={{ across: t("experiments.flag.chart.axis_length"), up: "m/s" }}
      draw={(x, y) => (
        <>
          <polygon
            points={line([[x(10), y(high)], ...seen.map(([cm, ms]) => [x(cm), y(ms)] as const), [x(40), y(high)]])}
            fill={hue(1)}
            fillOpacity={0.16}
          />
          <polyline
            points={line(seen.map(([cm, ms]) => [x(cm), y(ms)]))}
            fill="none"
            stroke={hue(1)}
            strokeWidth={2.6}
          />
          <circle data-testid="set" cx={x(flag.length_cm)} cy={y(wind_ms)} r={5} fill={hue(0)} stroke="currentColor" />
          <Key x={44} stroke={hue(1)}>
            {t("experiments.flag.chart.limit")}
          </Key>
          <rect x={142} y={5} width={14} height={11} fill={hue(1)} fillOpacity={0.25} />
          <Words x={160} y={15}>
            {t("experiments.flag.chart.grows")}
          </Words>
        </>
      )}
    />
  );
}

/** The trick's flag and winds: 16 cm of paper below and above its threshold; the curves in steps of 2 % of the wind. */
const PAPER: Flag = { wind_ms: 0, length_cm: 16, mass_g: 80, sheet: "paper" };
const WINDS = [3, 5];
const SHARES = Array.from({ length: 51 }, (_, n) => n / 50);
const KEYS_X = [34, 138];

/** What pushes a bulge out over how fast it runs, in two winds, against the stiffness's pull. */
export const PushChart = memo(function PushChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () =>
      WINDS.map((wind_ms) => {
        const flag = { ...PAPER, wind_ms };
        const { wave_ms, least } = figures(flag);
        const pushes = SHARES.map((share) => {
          const [air, inertia] = push(flag, share);
          return [100 * share, air + inertia] as const;
        });
        return { wind_ms, pushes, best: (100 * wave_ms) / wind_ms, least };
      }),
    [],
  );
  return (
    <Chart
      label={t("experiments.flag.view_push")}
      across={{ low: 0, high: 100, ticks: [0, 25, 50, 75, 100] }}
      up={{ low: 0, high: 4, ticks: [0, 1, 2, 3, 4] }}
      names={{ across: t("experiments.flag.chart.axis_push"), up: "" }}
      draw={(x, y) => (
        <>
          <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" strokeDasharray="4 3" />
          {curves.map(({ wind_ms, pushes, best, least }, k) => (
            <g key={wind_ms}>
              <polyline
                points={line(pushes.map(([share, sum]) => [x(share), y(sum)]))}
                fill="none"
                stroke={hue(k)}
                strokeWidth={2.4}
              />
              <circle cx={x(best)} cy={y(least)} r={4} fill={hue(k)} />
              <Key x={KEYS_X[k]} stroke={hue(k)}>
                {t("experiments.flag.chart.wind", { wind: formatNumber(wind_ms, 0, locale) })}
              </Key>
            </g>
          ))}
          <Key x={242} stroke="currentColor" dashed>
            {t("experiments.flag.chart.stiffness")}
          </Key>
        </>
      )}
    />
  );
});
