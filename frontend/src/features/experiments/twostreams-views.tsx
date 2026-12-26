/**
 * The drawings of the page on one tune becoming two: `StripView` (the tones as short bars over time, joined as they are heard) and
 * `ChartView` (van Noorden's chart: tempo across, interval up, and the reader's own reports). The page (`twostreams-page.tsx`)
 * holds the state and the play, `twostreams-sections.tsx` the text below it. Every boundary drawn is the port's
 * (`simulate/twostreams.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DRAWN_MS,
  FISSION_ST,
  FLAT_ST,
  GAP_MS,
  INTERVAL_ST,
  LOW_HZ,
  SLOTS,
  TONE_MS,
  figures,
  splitsMs,
  type Heard,
  type Tune,
} from "./simulate/twostreams";
import { STAGE, VIEW_FRAME } from "./stage";

/** What a reader said he heard, and at which tempo and interval. */
export interface Report {
  gap_ms: number;
  interval_st: number;
  heard: Heard;
}

/** The high voice's hue, the low one's, and that of both together. */
const HUES = { high: 0, low: 1, whole: 2 } as const;

/** The strip in its own units: `ms` of time from `left` to `right`; the low tone lies at `low`, a semitone is `perSt` high. */
const STRIP = {
  width: 360,
  height: 212,
  left: 18,
  right: 342,
  ms: 2400,
  low: 166,
  perSt: 8,
  bar: 7,
  top: 22,
  foot: 180,
};
const PER_MS = (STRIP.right - STRIP.left) / STRIP.ms;

interface Bar {
  x: number;
  y: number;
  /** Its place in the gallop: 0 high, 1 low, 2 high again. */
  place: number;
  /** Which gallop it belongs to. */
  group: number;
}

/** The tones that begin and end within the strip. */
function barsOf(tune: Tune): Bar[] {
  const count = Math.floor((STRIP.ms - TONE_MS) / tune.gap_ms) + 1;
  return Array.from({ length: count }, (_, k) => ({
    x: STRIP.left + k * tune.gap_ms * PER_MS,
    y: STRIP.low - (k % SLOTS === 1 ? 0 : tune.interval_st * STRIP.perSt),
    place: k % SLOTS,
    group: Math.floor(k / SLOTS),
  })).filter((bar) => bar.place !== SLOTS - 1);
}

const through = (bars: Bar[]) => bars.map((bar) => `${(bar.x + (TONE_MS * PER_MS) / 2).toFixed(1)},${bar.y}`).join(" ");

/** The lines that join the tones: up and down within each gallop, or one along each voice. */
function Joins({ bars, heard }: { bars: Bar[]; heard: Heard }) {
  const hue = useChartHue();
  if (heard === "gallop") {
    const groups = [...new Set(bars.map((bar) => bar.group))];
    return groups.map((group) => (
      <polyline
        key={group}
        points={through(bars.filter((bar) => bar.group === group))}
        fill="none"
        stroke={hue(HUES.whole)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    ));
  }
  return (
    <>
      <polyline
        points={through(bars.filter((bar) => bar.place !== 1))}
        fill="none"
        stroke={hue(HUES.high)}
        strokeWidth={2}
      />
      <polyline
        points={through(bars.filter((bar) => bar.place === 1))}
        fill="none"
        stroke={hue(HUES.low)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
    </>
  );
}

/** The tones over time. `slot` is the running count of places passed; the line runs through as many whole gallops as fit. */
export function StripView({ tune, slot }: { tune: Tune; slot: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(tune);
  const bars = barsOf(tune);
  const gallops = Math.max(1, Math.floor(STRIP.ms / (SLOTS * tune.gap_ms)));
  const now = STRIP.left + (slot % (gallops * SLOTS)) * tune.gap_ms * PER_MS;
  const colour = (bar: Bar) => hue(shown.heard === "gallop" ? HUES.whole : bar.place === 1 ? HUES.low : HUES.high);
  const half = 500 * PER_MS;
  const hz = (value: number) => ({ hz: formatNumber(value, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
      role="img"
      aria-label={t(`experiments.twostreams.view_strip.${shown.heard}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Joins bars={bars} heard={shown.heard} />
      {bars.map((bar) => (
        <rect
          key={SLOTS * bar.group + bar.place}
          x={bar.x}
          y={bar.y - STRIP.bar / 2}
          width={TONE_MS * PER_MS}
          height={STRIP.bar}
          rx={1.5}
          fill={colour(bar)}
        />
      ))}
      <line x1={now} y1={STRIP.top} x2={now} y2={STRIP.foot} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={11} className="fill-current" stroke="var(--bg-surface-2)" strokeWidth={3} paintOrder="stroke">
        <text x={STRIP.left} y={STRIP.low - tune.interval_st * STRIP.perSt - 10}>
          {t("experiments.twostreams.scene.high", hz(shown.high_hz))}
        </text>
        <text x={STRIP.left} y={STRIP.low + 20}>
          {t("experiments.twostreams.scene.low", hz(LOW_HZ))}
        </text>
        <text x={STRIP.right - half / 2} y={STRIP.foot + 13} textAnchor="middle">
          {`${formatNumber(0.5, 1, locale)}\u00a0s`}
        </text>
      </g>
      <path
        d={`M${STRIP.right - half},${STRIP.foot + 17} v6 M${STRIP.right - half},${STRIP.foot + 20} H${STRIP.right} m0,-3 v6`}
        stroke="currentColor"
        fill="none"
      />
    </svg>
  );
}

/** The chart in its own units: a semitone high enough for the word in the lowest band. */
const CHART = { width: 360, height: 295, left: 30, right: 348, top: 26, base: 251 };
const TICKS_MS = [100, 200, 300, 400];
const TICKS_ST = [0, 5, 10, 15];
const chartX = (gapMs: number) =>
  CHART.left + ((gapMs - GAP_MS[0]) / (GAP_MS[1] - GAP_MS[0])) * (CHART.right - CHART.left);
const chartY = (intervalSt: number) => CHART.base - (intervalSt / INTERVAL_ST[1]) * (CHART.base - CHART.top);
const at = (gapMs: number, intervalSt: number) => `${chartX(gapMs).toFixed(1)},${chartY(intervalSt).toFixed(1)}`;

/** Where the flat part ends and the climb begins, and where the climb leaves the chart, ms. */
const FOOT = splitsMs(FLAT_ST + 1e-6) ?? GAP_MS[0];
const HEAD = splitsMs(INTERVAL_ST[1]) ?? GAP_MS[1];
const UPPER = `${at(GAP_MS[0], FLAT_ST)} ${at(FOOT, FLAT_ST)} ${at(HEAD, INTERVAL_ST[1])}`;

/** The two boundaries, the three regions they leave, and their names. */
function Regions() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.twostreams.chart.${key}`);
  return (
    <>
      <polygon points={`${UPPER} ${at(GAP_MS[0], INTERVAL_ST[1])}`} fill={hue(HUES.high)} fillOpacity={0.22} />
      <rect
        x={CHART.left}
        y={chartY(FISSION_ST)}
        width={CHART.right - CHART.left}
        height={CHART.base - chartY(FISSION_ST)}
        fill={hue(HUES.whole)}
        fillOpacity={0.28}
      />
      <polyline points={UPPER} fill="none" stroke={hue(HUES.high)} strokeWidth={2.2} />
      <line
        x1={CHART.left}
        y1={chartY(FISSION_ST)}
        x2={CHART.right}
        y2={chartY(FISSION_ST)}
        stroke={hue(HUES.whole)}
        strokeWidth={2.2}
        strokeDasharray="7 3"
      />
      {/* To the right of this no upper boundary was measured. */}
      <line
        x1={chartX(DRAWN_MS)}
        y1={CHART.top}
        x2={chartX(DRAWN_MS)}
        y2={chartY(FISSION_ST)}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray="1.5 4"
      />
      <g fontSize={11.5} fontWeight={600} className="fill-current">
        <text x={CHART.left + 6} y={chartY(13)}>
          {name("voices")}
        </text>
        <text x={CHART.right - 8} y={chartY(8)} textAnchor="end">
          {name("either")}
        </text>
        <text x={CHART.right - 8} y={CHART.base - 3.5} fontSize={10.5} textAnchor="end">
          {name("gallop")}
        </text>
      </g>
    </>
  );
}

function Axes() {
  const { t } = useTranslation();
  return (
    <g fontSize={11} className="fill-current">
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {TICKS_MS.map((ms) => (
        <g key={ms}>
          <line x1={chartX(ms)} y1={CHART.base} x2={chartX(ms)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={chartX(ms)} y={CHART.base + 16} textAnchor="middle">
            {ms}
          </text>
        </g>
      ))}
      {TICKS_ST.map((st) => (
        <text key={st} x={CHART.left - 6} y={chartY(st) + 4} textAnchor="end">
          {st}
        </text>
      ))}
      <text x={6} y={14}>
        {t("experiments.twostreams.chart.interval")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} textAnchor="end">
        {t("experiments.twostreams.chart.gap")}
      </text>
    </g>
  );
}

/** One report: a ring for a gallop, a cross for two voices. */
function ReportMark({ report }: { report: Report }) {
  const [x, y] = [chartX(report.gap_ms), chartY(report.interval_st)];
  return report.heard === "gallop" ? (
    <circle cx={x} cy={y} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.8} />
  ) : (
    <path d={`M${x - 4},${y - 4} l8,8 m0,-8 l-8,8`} fill="none" stroke="currentColor" strokeWidth={1.8} />
  );
}

/** Van Noorden's chart, the present tempo and interval as a dot, and what the reader said he heard. */
export function ChartView({ tune, reports }: { tune: Tune; reports: Report[] }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twostreams.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Regions />
      <Axes />
      {reports.map((report, k) => (
        <ReportMark key={k} report={report} />
      ))}
      <circle
        cx={chartX(tune.gap_ms)}
        cy={chartY(tune.interval_st)}
        r={6}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}
