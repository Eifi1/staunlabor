/**
 * The drawings of the page of two indicators in step: `SceneView`, `TimeChart`, `CaliperView`.
 *
 * Apart from `blinkers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `blinkers-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/blinkers.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CLOCK_S, LIT, moment, SLIDE_MM, type Moment, type Pair, type Reading } from "./simulate/blinkers";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** An indicator's amber, the same by day and by night. */
const AMBER = "#f59e0b";
const APART_HUE = 0;
const MEET_HUE = 2;

const SCENE = { width: 360, height: 204, cars: [95, 265], ground: 172 } as const;

/** A car from behind, about `x`, its left indicator lit or dark. */
function Car({ x, lit, label }: { x: number; lit: boolean; label: string }) {
  return (
    <g>
      <g fill="currentColor">
        {[-46, 30].map((dx) => (
          <rect key={dx} x={x + dx} y={146} width={16} height={SCENE.ground - 146} rx={3} />
        ))}
        <path
          d={`M${x - 58},150 V96 Q${x - 58},86 ${x - 46},84 L${x - 34},50 Q${x - 31},44 ${x - 24},44 H${x + 24} Q${x + 31},44 ${x + 34},50 L${x + 46},84 Q${x + 58},86 ${x + 58},96 V150 z`}
          fillOpacity={0.3}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <path d={`M${x - 36},82 L${x - 26},52 H${x + 26} L${x + 36},82 z`} fillOpacity={0.35} />
        <rect x={x - 20} y={118} width={40} height={12} rx={2} fillOpacity={0.35} />
      </g>
      {lit && <circle cx={x - 43} cy={103} r={19} fill={AMBER} fillOpacity={0.35} />}
      <rect
        x={x - 52}
        y={96}
        width={18}
        height={14}
        rx={3}
        fill={AMBER}
        fillOpacity={lit ? 1 : 0.15}
        stroke={AMBER}
        strokeWidth={1}
        data-testid={lit ? "lit" : "dark"}
      />
      <text x={x} y={193} fontSize={13} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** Two cars from behind, waiting to turn left, their indicators flashing; above them the clock and how far apart they flash. */
export function SceneView({ shown, at }: { shown: Moment; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.blinkers.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={13} className="fill-current">
        {`${formatNumber(at, 1, locale)}${NBSP}s`}
      </text>
      <text x={SCENE.width - 10} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.blinkers.scene.apart", { percent: formatNumber(100 * shown.apart, 0, locale) })}
      </text>
      <path d={`M10,${SCENE.ground} H${SCENE.width - 10}`} stroke="currentColor" strokeWidth={1.5} />
      <Car x={SCENE.cars[0]} lit={shown.first_lit} label={t("experiments.blinkers.scene.first")} />
      <Car x={SCENE.cars[1]} lit={shown.second_lit} label={t("experiments.blinkers.scene.second")} />
    </svg>
  );
}

/** Twenty seconds on the drawing's width; the two rows touch, as the rule and the slide of a caliper do. */
const CHART = {
  width: 360,
  height: 204,
  left: 10,
  right: 350,
  span: 20,
  rows: [24, 44],
  tall: 20,
  top: 114,
  base: 158,
} as const;
/** Points of the lower line: one in 50 ms. */
const POINTS = 400;

const chartX = (from: number, at: number) => CHART.left + ((at - from) / CHART.span) * (CHART.right - CHART.left);

/** The stretches of `from` to `from + span` in which a lamp of this period, begun at `late`, is lit. */
function litStretches(period: number, late: number, from: number): [number, number][] {
  const first = Math.floor((from - late) / period);
  const count = Math.ceil(CHART.span / period) + 2;
  return Array.from({ length: count }, (_, k) => late + (first + k) * period)
    .map((on): [number, number] => [Math.max(on, from), Math.min(on + LIT * period, from + CHART.span)])
    .filter(([on, off]) => off - on > 1e-6);
}

/**
 * The twenty seconds around now: over the time axis when each lamp is lit, one row against the other, and under them how far
 * apart the two are. Dashed where they are exactly in step; the upright line is now.
 */
export function TimeChart({ pair, meetings, at }: { pair: Pair; meetings: readonly number[]; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.blinkers.chart.${key}`);
  const from = Math.min(CLOCK_S[1] - CHART.span, CHART.span * Math.floor(at / CHART.span));
  const x = (time: number) => chartX(from, time);
  const drawn = useMemo(() => {
    const line = Array.from({ length: POINTS + 1 }, (_, k) => {
      const time = from + (CHART.span * k) / POINTS;
      const y = CHART.base - (moment(pair, time).apart / 0.5) * (CHART.base - CHART.top);
      return `${chartX(from, time).toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      line: line.join(" "),
      rows: [litStretches(pair.first_s, 0, from), litStretches(pair.second_s, pair.late_s, from)],
    };
  }, [pair, from]);
  const upright = (time: number) =>
    `M${x(time).toFixed(1)},${CHART.rows[0] - 2} V${CHART.rows[1] + CHART.tall + 2} M${x(time).toFixed(1)},${CHART.top - 2} V${CHART.base}`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.blinkers.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {drawn.rows.map((row, k) => (
        <g key={CHART.rows[k]}>
          <rect
            x={CHART.left}
            y={CHART.rows[k]}
            width={CHART.right - CHART.left}
            height={CHART.tall}
            fill="currentColor"
            fillOpacity={0.12}
          />
          {row.map(([on, off]) => (
            <rect
              key={on}
              x={x(on)}
              y={CHART.rows[k] + 1}
              width={x(off) - x(on)}
              height={CHART.tall - 2}
              fill={AMBER}
            />
          ))}
        </g>
      ))}
      <path
        d={`M${CHART.left},${CHART.top} H${CHART.right}`}
        stroke="currentColor"
        strokeWidth={1}
        strokeOpacity={0.35}
      />
      <path d={`M${CHART.left},${CHART.base} H${CHART.right}`} stroke="currentColor" strokeWidth={1.2} />
      <polyline points={drawn.line} fill="none" stroke={hue(APART_HUE)} strokeWidth={2} />
      {meetings
        .filter((time) => time >= from - 1e-6 && time <= from + CHART.span + 1e-6)
        .map((time) => (
          <path
            key={time}
            d={upright(time)}
            stroke={hue(MEET_HUE)}
            strokeWidth={1.8}
            strokeDasharray="4 3"
            data-testid="meeting"
          />
        ))}
      <path d={upright(at)} stroke="currentColor" strokeWidth={1.8} />
      <g fontSize={12} className="fill-current">
        <text x={CHART.left} y={16}>
          {c("first")}
        </text>
        <text x={CHART.left} y={80}>
          {c("second")}
        </text>
        <text x={CHART.left} y={106}>
          {c("apart")}
        </text>
        {[0, 5, 10, 15, 20].map((s) => (
          <text key={s} x={x(from + s)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(from + s, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 9} textAnchor="end">
          {c("time")}
        </text>
      </g>
    </svg>
  );
}

const CALIPER = { width: 360, height: 124, left: 16, perMm: 24, long: 14, edge: 62, tall: 32 } as const;

/**
 * A caliper's rule in millimetres and under it the slide, its nought at the length measured, its ten marks 0.9 mm apart. The
 * mark that meets one of the rule's best is drawn thick.
 */
export function CaliperView({ length, reading }: { length: number; reading: Reading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.blinkers.caliper.${key}`);
  const x = (mm: number) => CALIPER.left + mm * CALIPER.perMm;
  const marks = Array.from({ length: 11 }, (_, n) => ({ n, at: x(length + n * SLIDE_MM) }));
  const { edge, tall } = CALIPER;
  return (
    <svg
      viewBox={`0 0 ${CALIPER.width} ${CALIPER.height}`}
      role="img"
      aria-label={t("experiments.blinkers.view_caliper")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="currentColor">
        <rect x={6} y={edge - tall} width={CALIPER.width - 12} height={tall} fillOpacity={0.1} />
        <rect x={marks[0].at - 8} y={edge} width={9 * CALIPER.perMm + 17} height={tall} fillOpacity={0.22} />
      </g>
      <g stroke="currentColor" strokeWidth={1.2}>
        {Array.from({ length: CALIPER.long + 1 }, (_, mm) => (
          <line key={mm} x1={x(mm)} y1={edge} x2={x(mm)} y2={edge - (mm % 5 ? 11 : 16)} />
        ))}
        {marks.map(({ n, at }) => (
          <line key={n} x1={at} y1={edge} x2={at} y2={edge + 12} />
        ))}
      </g>
      <line
        x1={marks[reading.mark].at}
        y1={edge - 14}
        x2={marks[reading.mark].at}
        y2={edge + 15}
        stroke={hue(MEET_HUE)}
        strokeWidth={3.5}
        data-testid="meets"
      />
      <g fontSize={12} className="fill-current">
        {[0, 5, 10].map((mm) => (
          <text key={mm} x={x(mm)} y={edge - 19} textAnchor="middle">
            {mm}
          </text>
        ))}
        {marks.map(({ n, at }) => (
          <text key={n} x={at} y={edge + 28} textAnchor="middle" fontWeight={n === reading.mark ? 700 : 400}>
            {n}
          </text>
        ))}
        <text x={8} y={20}>
          {c("rule")}
        </text>
        <text x={CALIPER.width - 8} y={20} textAnchor="end" fontWeight={700}>
          {`${formatNumber(reading.read_mm, 1, locale)}${NBSP}mm`}
        </text>
        <text x={marks[0].at - 8} y={edge + tall + 18}>
          {c("slide")}
        </text>
      </g>
    </svg>
  );
}
