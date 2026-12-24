/**
 * The drawings of the page of the long waves that come first: `OceanView` (the storm, the beach, the swell on its way
 * with the long waves in front, and one minute at the beach), `ArrivalView` (the waves a minute at the beach over the
 * days, the two readings and the line through them back to the storm), `SetView` (a set close up, a crest running
 * through it) and `TrickView` (that line for three distances).
 *
 * Apart from `swell-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `swell-sections.tsx` the text below it. Every number drawn is the port's (`simulate/swell.ts`); only the
 * waves between storm and beach are drawn far too long, for there are thousands of them.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_LONGEST_S,
  SHORTEST_S,
  arrivalD,
  level,
  marked,
  type Reckoned,
  type Setup,
  type SwellFigures,
} from "./simulate/swell";
import { STAGE, VIEW_FRAME } from "./stage";

const SEA_HUE = 0;
const LONG_HUE = 2;
const SHORT_HUE = 4;

/** The ocean: the storm's x and the beach's, the still water, the sea's foot, the kilometres' line, the minute's box. */
const OCEAN = { width: 560, height: 312, storm: 56, beach: 488, sea: 108, foot: 150, axis: 184 };
const MINUTE = { left: 56, right: 488, middle: 268, top: 238, foot: 298 };
/** How long a wave of the longest period is drawn, and how high. */
const DRAWN = { length: 44, height: 8, fade: 14, step: 0.8 };

/**
 * The swell between storm and beach. At one moment the period grows evenly with the way from the storm, and so the
 * waves' length with its square; the phase is that length summed up, as the sea has it, only with far fewer waves.
 */
function swellPath(from: number, front: number, longest: number): string {
  const to = Math.min(front, OCEAN.beach - OCEAN.storm);
  /** Where the longest period of all would be by now. */
  const reach = (front * MOST_LONGEST_S) / longest;
  let path = `M${OCEAN.storm},${OCEAN.sea}`;
  for (let x = from; x <= to; x += DRAWN.step) {
    const phase = (2 * Math.PI * reach * reach) / (DRAWN.length * Math.max(x, 1));
    const swing = DRAWN.height * Math.min(1, (x - from) / DRAWN.fade, (front - x) / DRAWN.fade);
    path += ` L${(OCEAN.storm + x).toFixed(1)},${(OCEAN.sea - swing * Math.cos(phase)).toFixed(1)}`;
  }
  return `${path} L${OCEAN.beach},${OCEAN.sea}`;
}

function Storm() {
  const { t } = useTranslation();
  const { storm, sea } = OCEAN;
  return (
    <g>
      <g fill="currentColor" fillOpacity={0.55}>
        <circle cx={storm - 18} cy={56} r={13} />
        <circle cx={storm} cy={48} r={17} />
        <circle cx={storm + 19} cy={57} r={12} />
        <rect x={storm - 30} y={55} width={60} height={14} rx={7} />
      </g>
      <path
        d={`M${storm - 16},74 l-6,14 M${storm},74 l-6,14 M${storm + 16},74 l-6,14`}
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <text x={8} y={20} fontSize={13} fontWeight={600} className="fill-current">
        {t("experiments.swell.ocean.storm")}
      </text>
      <path d={`M${storm},${sea} V${OCEAN.axis}`} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" />
    </g>
  );
}

/** The beach with a surfer who looks out to sea. */
function Beach() {
  const { t } = useTranslation();
  const { beach, sea, foot, width } = OCEAN;
  return (
    <g>
      <path
        d={`M${beach},${foot} V${sea} Q${beach + 22},${sea - 12} ${width},${sea - 16} V${foot} Z`}
        fill="currentColor"
        fillOpacity={0.3}
      />
      <g stroke="currentColor" strokeWidth={2} fill="none">
        <circle cx={beach + 32} cy={sea - 45} r={4.5} fill="currentColor" />
        <path d={`M${beach + 32},${sea - 40} v14 l-5,13 m5,-13 l5,12 m-5,-23 l-7,8 m7,-8 l8,8`} />
        <ellipse cx={beach + 46} cy={sea - 34} rx={3.5} ry={21} fill="currentColor" fillOpacity={0.3} />
      </g>
      <text x={width - 8} y={20} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {t("experiments.swell.ocean.beach")}
      </text>
    </g>
  );
}

/** One minute at the beach: the water going up and down at the period that comes in just now, drawn from a crest on. */
function Minute({ now }: { now: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, middle, top, foot } = MINUTE;
  const points = Array.from({ length: 241 }, (_, i) => {
    const second = i / 4;
    const y = now === null ? 0 : 20 * Math.cos((2 * Math.PI * second) / now);
    return `${(left + (second / 60) * (right - left)).toFixed(1)},${(middle - y).toFixed(1)}`;
  });
  const words =
    now === null
      ? t("experiments.swell.ocean.minute_calm")
      : t("experiments.swell.ocean.minute", { s: formatNumber(now, 1, locale) });
  return (
    <g>
      <text x={left} y={top - 10} fontSize={13} className="fill-current">
        {words}
      </text>
      <rect x={left} y={top} width={right - left} height={foot - top} fill="none" stroke="currentColor" opacity={0.4} />
      <polyline points={points.join(" ")} fill="none" stroke={hue(SEA_HUE)} strokeWidth={2.2} />
    </g>
  );
}

/** The ocean from the side: the storm, how far its swell has come, the beach, and one minute there. */
export function OceanView({ setup, shown }: { setup: Setup; shown: SwellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const { storm, beach, sea, foot, axis, width, height } = OCEAN;
  const perKm = (beach - storm) / setup.distance_km;
  const front = shown.front_km * perKm;
  const rear = shown.rear_km * perKm;
  const away = beach - storm;
  const path = rear < away && front > 2 ? swellPath(rear, front, setup.longest_s) : `M${storm},${sea} H${beach}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.swell.view_ocean")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={(storm + beach) / 2} y={20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {t("experiments.swell.ocean.day", { d: n(setup.days, 1) })}
      </text>
      <path d={`${path} V${foot} H${storm} Z`} fill={hue(SEA_HUE)} fillOpacity={0.25} />
      <path d={path} fill="none" stroke={hue(SEA_HUE)} strokeWidth={2} />
      <Storm />
      <Beach />
      {front > 2 && front < away && (
        <g fill={hue(LONG_HUE)}>
          <path d={`M${storm + front},${sea - 14} l-5,-9 h10 Z`} />
          <text x={storm + Math.max(front, 70)} y={sea - 28} fontSize={13} fontWeight={600} textAnchor="middle">
            {n(setup.longest_s, 1)} s
          </text>
        </g>
      )}
      {rear > 2 && rear < away && (
        <g fill={hue(SHORT_HUE)}>
          <path d={`M${storm + rear},${sea + 14} l-5,9 h10 Z`} />
          <text x={storm + Math.max(rear, 20)} y={sea + 37} fontSize={13} fontWeight={600} textAnchor="middle">
            {n(SHORTEST_S)} s
          </text>
        </g>
      )}
      <path
        d={`M${storm},${axis - 14} H${beach} M${storm},${axis - 19} v10 M${beach},${axis - 19} v10`}
        stroke="currentColor"
      />
      <text x={(storm + beach) / 2} y={axis + 4} fontSize={13} textAnchor="middle" className="fill-current">
        {n(setup.distance_km)} km
      </text>
      <Minute now={shown.now_s} />
    </svg>
  );
}

/** A chart's frame in its own units: days across, waves a minute up. */
const CHART = { width: 400, height: 220, left: 34, right: 386, top: 30, foot: 176, most: 8 };

const across = (day: number, end: number) => CHART.left + (day / end) * (CHART.right - CHART.left);
const up = (aMinute: number) => CHART.foot - (aMinute / CHART.most) * (CHART.foot - CHART.top);

/** Steps for the days' axis: at most eight. */
function dayStep(end: number): number {
  return [0.2, 0.5, 1, 2, 5, 10].find((step) => end / step <= 8) ?? 10;
}

function Axes({ end }: { end: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const step = dayStep(end);
  const days = Array.from({ length: Math.floor(end / step + 1e-9) + 1 }, (_, i) => i * step);
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[2, 4, 6, 8].map((v) => (
        <text key={v} x={CHART.left - 6} y={up(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {v}
        </text>
      ))}
      {days.map((day) => (
        <g key={day}>
          <path d={`M${across(day, end)},${CHART.foot} v4`} stroke="currentColor" />
          <text x={across(day, end)} y={CHART.foot + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(day, step < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={14} fontSize={11} className="fill-current">
        {t("experiments.swell.chart.axis_waves")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.swell.chart.axis_days")}
      </text>
    </g>
  );
}

/** The straight line through the two readings, from the axis or the chart's left edge up to the later one. */
function BackLine({ setup, found, end }: { setup: Setup; found: Reckoned; end: number }) {
  const hue = useChartHue();
  const late = 60 / found.late_s;
  const early = 60 / found.early_s;
  const before = setup.days - setup.gap_h / 24;
  /** The day the line meets the axis; before the storm's own day it is cut at the chart's edge. */
  const zero = found.days === null ? null : setup.days - found.days;
  const start = zero === null ? null : Math.max(zero, 0);
  return (
    <g>
      {start !== null && zero !== null && found.days !== null && (
        <line
          x1={across(start, end)}
          y1={up((late * (start - zero)) / found.days)}
          x2={across(setup.days, end)}
          y2={up(late)}
          stroke={hue(SHORT_HUE)}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      )}
      <circle cx={across(before, end)} cy={up(early)} r={5} fill={hue(SHORT_HUE)} />
      <circle cx={across(setup.days, end)} cy={up(late)} r={5} fill={hue(SHORT_HUE)} />
    </g>
  );
}

/** The waves a minute at the beach, day by day, and what the reader has read of them. */
export function ArrivalView({ setup, shown, end }: { setup: Setup; shown: SwellFigures; end: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { first_d, last_d, a_minute, reckoned } = shown;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.swell.view_arrival")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes end={end} />
      <line
        x1={across(first_d, end)}
        y1={up(60 / setup.longest_s)}
        x2={across(last_d, end)}
        y2={up(60 / SHORTEST_S)}
        stroke={hue(SEA_HUE)}
        strokeWidth={6}
        strokeOpacity={0.4}
        strokeLinecap="round"
      />
      {reckoned ? (
        <BackLine setup={setup} found={reckoned} end={end} />
      ) : (
        a_minute !== null && <circle cx={across(setup.days, end)} cy={up(a_minute)} r={5} fill={hue(SHORT_HUE)} />
      )}
    </svg>
  );
}

const SET = { width: 560, height: 236, left: 10, right: 550, middle: 118, high: 44, scale: 212 };

/** The next round length at most `m`, for the scale. */
function roundDown(m: number): number {
  const ten = 10 ** Math.floor(Math.log10(m));
  return ten * ([5, 2, 1].find((step) => step * ten <= m) ?? 1);
}

/** Two sets from lull to lull after `seconds`: the water, the sets' outline, one crest and the middle of one set. */
export function SetView({ setup, shown, seconds }: { setup: Setup; shown: SwellFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kmh = (ms: number) => formatNumber(3.6 * ms, 0, locale);
  const { left, right, middle, high, width, height } = SET;
  /** What the picture shows, m. */
  const span = 2 * shown.set_m;
  const xOf = (m: number) => left + (m / span) * (right - left);
  const at = Array.from({ length: right - left + 1 }, (_, i) => ({
    x: left + i,
    is: level(setup, (i / (right - left)) * span, seconds),
  }));
  const line = (y: (is: [number, number]) => number) => at.map(({ x, is }) => `${x},${y(is).toFixed(1)}`).join(" ");
  const [crestRun, setRun] = marked(setup, seconds);
  /** From one crest of the drawing to the next, m; a marked crest that has left comes in again as another one. */
  const wave = shown.set_m / shown.waves_seen;
  const running = crestRun % (Math.ceil(span / wave) * wave);
  // Past the lull at the front its crest is gone, and what comes up there is a crest half a wave further on.
  const crest = level(setup, running, seconds)[0] < 0 ? running + wave / 2 : running;
  const group = setRun % span;
  const [crestLevel] = level(setup, crest, seconds);
  const bar = roundDown(span / 3);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.swell.view_set")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={20} fontSize={13} fontWeight={600} fill={hue(SHORT_HUE)}>
        ● {t("experiments.swell.set.crest", { v: kmh(shown.crest_ms) })}
      </text>
      <text x={12} y={39} fontSize={13} fontWeight={600} fill={hue(LONG_HUE)}>
        ▲ {t("experiments.swell.set.group", { v: kmh(shown.set_ms) })}
      </text>
      <polygon
        points={`${left},${height - 48} ${line(([y]) => middle - high * y)} ${right},${height - 48}`}
        fill={hue(SEA_HUE)}
        fillOpacity={0.25}
      />
      <polyline points={line(([y]) => middle - high * y)} fill="none" stroke={hue(SEA_HUE)} strokeWidth={2} />
      <polyline
        points={line(([, outline]) => middle - high * outline)}
        fill="none"
        stroke={hue(LONG_HUE)}
        strokeDasharray="4 4"
      />
      <path d={`M${xOf(group)},${middle + high + 8} l-7,13 h14 Z`} fill={hue(LONG_HUE)} />
      {crest <= span && (
        <circle cx={xOf(crest)} cy={middle - high * crestLevel} r={6} fill={hue(SHORT_HUE)} stroke="currentColor" />
      )}
      <path
        d={`M${left + 6},${SET.scale} h${xOf(bar) - left} m0,-4 v8 M${left + 6},${SET.scale - 4} v8`}
        stroke="currentColor"
      />
      <text x={xOf(bar) + 14} y={SET.scale + 5} fontSize={13} className="fill-current">
        {formatNumber(bar, 0, locale)} m
      </text>
    </svg>
  );
}

/** The storms of the trick's drawing, km, and its last day. */
const STORMS = [2000, 5000, 10_000] as const;
const TRICK_DAYS = 20;

/** The same line for a near, a middling and a far storm: the nearer, the steeper. */
export function TrickView({ longest }: { longest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.swell.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes end={TRICK_DAYS} />
      {STORMS.map((km, i) => {
        const [first, last] = [arrivalD(km, longest), arrivalD(km, SHORTEST_S)];
        const color = hue([SHORT_HUE, SEA_HUE, LONG_HUE][i]);
        const [x, y] = [across(first, TRICK_DAYS), up(60 / longest)];
        return (
          <g key={km}>
            <line x1={CHART.left} y1={CHART.foot} x2={x} y2={y} stroke={color} strokeDasharray="4 4" />
            <line
              x1={x}
              y1={y}
              x2={across(last, TRICK_DAYS)}
              y2={up(60 / SHORTEST_S)}
              stroke={color}
              strokeWidth={2.6}
            />
            <text
              x={across(last, TRICK_DAYS)}
              y={up(60 / SHORTEST_S) - 7}
              fontSize={11}
              fontWeight={600}
              textAnchor="middle"
              fill={color}
            >
              {formatNumber(km, 0, locale)} km
            </text>
          </g>
        );
      })}
    </svg>
  );
}
