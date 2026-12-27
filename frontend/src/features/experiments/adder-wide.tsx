/**
 * The wider rows on reckoning with switches: `WideCard`, the second card of the
 * play, with `RunsView` (two numbers drawn, and how far each carry runs) and
 * the chart of the longest carry over the places.
 *
 * Apart from `adder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Every digit and every average is the port's (`simulate/adder.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ON } from "./adder-views";
import { IconAction } from "./play-controls";
import { meanLongest, MOST_WIDTH, wide, type Wide } from "./simulate/adder";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";

const RUN_HUE = 0;
const WORST_HUE = 3;

/** The two numbers in their own units: a digit's largest cell and the rows' tops. */
const RUNS = { width: 480, height: 142, pad: 14, cell: 40, a: 30, b: 58, runs: 86, lamps: 104, size: 22 };

/**
 * Two numbers drawn, one over the other, the ones at the right: a filled cell
 * is a 1. Under them a bar for every carry, from the place where it begins to
 * the one where it ends, on its left; the longest is the thick one. At the
 * foot the lamps.
 */
function RunsView({ shown }: { shown: Wide }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const width = shown.a.length;
  const cell = Math.min(RUNS.cell, (RUNS.width - 2 * RUNS.pad) / width);
  const right = RUNS.width / 2 + (width * cell) / 2;
  const longest = shown.runs.find((r) => r.length === shown.longest);
  const rows = [
    { key: "a", bits: shown.a, y: RUNS.a, on: hue(RUN_HUE) },
    { key: "b", bits: shown.b, y: RUNS.b, on: hue(RUN_HUE) },
    { key: "lamps", bits: shown.lamps, y: RUNS.lamps, on: ON },
  ];
  return (
    <svg
      viewBox={`0 0 ${RUNS.width} ${RUNS.height}`}
      role="img"
      aria-label={t("experiments.adder.view_runs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={RUNS.width / 2} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.adder.wide.rows")}
      </text>
      {rows.map(({ key, bits, y, on }) =>
        bits.map((bit, j) => (
          <rect
            key={`${key}${j}`}
            x={right - (j + 1) * cell + cell * 0.08}
            y={y}
            width={cell * 0.84}
            height={RUNS.size}
            rx={Math.min(4, cell * 0.2)}
            fill={bit ? on : "none"}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeWidth={0.8}
          />
        )),
      )}
      {shown.runs.map((run) => (
        <line
          key={run.start}
          x1={right - run.start * cell - cell * 0.15}
          x2={right - (run.start + run.length) * cell + cell * 0.15}
          y1={RUNS.runs + 9}
          y2={RUNS.runs + 9}
          stroke={run === longest ? hue(WORST_HUE) : "currentColor"}
          strokeWidth={run === longest ? 7 : 3}
        />
      ))}
    </svg>
  );
}

/** The longest carry over the places: the worst, every place, and the average over all pairs. */
function MeanChart({ width }: { width: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.adder.chart.${key}`);
  const rows = useMemo(
    () => Array.from({ length: MOST_WIDTH }, (_, i) => ({ x: i + 1, worst: i + 1, mean: meanLongest(i + 1) })),
    [],
  );
  const series = [
    { key: "worst", label: c("worst"), color: hue(WORST_HUE), dashed: true },
    { key: "mean", label: c("mean"), color: hue(RUN_HUE) },
  ];
  const whole = (v: number) => formatNumber(v, 0, locale);
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("axis_run"), format: whole }]}
        x={{ key: "x", title: c("axis_places"), format: whole }}
        references={[{ axis: "x", value: width }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** Rows of 1 to 64 places: two numbers drawn, their carries, the chart, what the width costs. */
export function WideCard({
  width,
  seed,
  onWidth,
  onAgain,
}: {
  width: number;
  seed: number;
  onWidth: (width: number) => void;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.adder.wide.${key}`, values);
  const shown = wide(width, seed);
  return (
    <WidgetCard
      title={w("title")}
      hint={w("hint")}
      actions={<IconAction icon={Shuffle} label={w("again")} onClick={onAgain} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunsView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <MeanChart width={width} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.adder.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={w("width")}
            unit=""
            value={width}
            min={1}
            max={MOST_WIDTH}
            step={1}
            digits={0}
            marks={[8, 16, 32]}
            hint={w("width_hint")}
            onChange={(v) => onWidth(Math.min(MOST_WIDTH, Math.max(1, Math.round(v))))}
          />
          <StatusLine>
            {w(shown.longest === 0 ? "status_none" : "status", {
              longest: String(shown.longest),
              largest: BigInt(shown.largest).toLocaleString(locale),
            })}
          </StatusLine>
          <Figures
            tiles={[
              { key: "longest", label: w("longest"), value: shown.longest, digits: 0, note: w("longest_note") },
              { key: "mean", label: w("mean"), value: shown.mean, digits: 1, note: w("mean_note") },
              { key: "gates", label: w("gates"), value: shown.gates, digits: 0 },
              { key: "steps", label: w("steps"), value: shown.steps, digits: 0, note: w("steps_note") },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
