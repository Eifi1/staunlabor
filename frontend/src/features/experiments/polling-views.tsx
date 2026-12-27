/**
 * The drawings of the page "A thousand for eight million": `PollsView`, the latest polls one under the other, each with its margin,
 * beside the country's true share; `SizeView`, the margin for countries of every size; `MoreView`, how far a poll errs the more it asks.
 *
 * Apart from `polling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `polling-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { PollingRequest } from "@/shared/types/experiments";
import { margin, outlook, type Poll } from "./simulate/polling";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of a poll that has the true share within its margin, and of one that has not. */
const HUE = { hit: 0, miss: 1 } as const;

const WIDTH = 400;
const HEIGHT = 330;
/** The polls' field: its middle is the true share, its half width so many points; the first row and the pitch to the next. */
const FIELD = { left: 14, right: 386, half: 35, top: 42, foot: 282, row: 15 } as const;
const MIDDLE = (FIELD.left + FIELD.right) / 2;
/** So many polls stand in the drawing. */
export const ROWS = 16;

/** The place of a share, in points from the true one; what lies beyond the field stops at its edge. */
const across = (points: number) =>
  MIDDLE + ((FIELD.right - MIDDLE) * Math.min(FIELD.half, Math.max(-FIELD.half, points))) / FIELD.half;

export function PollsView({ polls, truth }: { polls: readonly Poll[]; truth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const middle = 100 * truth;
  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].filter(
    (tick) => Math.abs(tick - middle) <= FIELD.half - 2,
  );
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.polling.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${FIELD.left} ${FIELD.foot}H${FIELD.right}`} stroke="currentColor" />
      {ticks.map((tick) => (
        <line
          key={tick}
          x1={across(tick - middle)}
          x2={across(tick - middle)}
          y1={FIELD.top - 8}
          y2={FIELD.foot + 4}
          stroke="currentColor"
          strokeOpacity={0.25}
        />
      ))}
      <line x1={MIDDLE} x2={MIDDLE} y1={24} y2={FIELD.foot} stroke="var(--text-primary)" strokeWidth={2} />
      {polls.map((poll, i) => (
        <Row key={i} poll={poll} middle={middle} y={FIELD.top + FIELD.row * i} />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={MIDDLE} y={17} fill="var(--text-primary)" fontWeight={600}>
          {t("experiments.polling.axes.truth", { share: formatNumber(middle, 1, locale) })}
        </text>
        {ticks.map((tick) => (
          <text key={tick} x={across(tick - middle)} y={FIELD.foot + 18}>
            {tick}
          </text>
        ))}
        <text x={MIDDLE} y={FIELD.foot + 38}>
          {t("experiments.polling.axes.yes")}
        </text>
      </g>
    </svg>
  );
}

/** One poll: its result and, either side, its margin; a dot if the true share lies within it, a diamond if not. */
function Row({ poll, middle, y }: { poll: Poll; middle: number; y: number }) {
  const hue = useChartHue();
  const colour = hue(poll.hit ? HUE.hit : HUE.miss);
  const result = 100 * poll.result - middle;
  const [low, x, high] = [result - 100 * poll.margin, result, result + 100 * poll.margin].map(across);
  return (
    <g stroke={colour} fill={colour}>
      <path d={`M${low} ${y}H${high}M${low} ${y - 4}v8M${high} ${y - 4}v8`} strokeWidth={2} fill="none" />
      {poll.hit ? (
        <circle cx={x} cy={y} r={3.5} stroke="none" />
      ) : (
        <path d={`M${x} ${y - 6}l6 6l-6 6l-6 -6Z`} stroke="var(--bg-surface-2)" strokeWidth={0.8} />
      )}
    </g>
  );
}

const CHART = { width: 360, height: 240, left: 34, right: 346, top: 30, foot: 188 } as const;

/** A line of a chart, its name, and where the name's middle stands. */
interface Line {
  name: string;
  hue: number;
  points: readonly (readonly [number, number])[];
  at: readonly [number, number];
}

/** Lines over a logarithmic axis, points of a margin or an error upwards; each line wears its name. */
function LogChart({
  label,
  axis,
  up,
  from,
  to,
  most,
  ticks,
  lines,
  marks = [],
}: {
  label: string;
  axis: string;
  up: string;
  from: number;
  to: number;
  most: number;
  ticks: readonly { at: number; name: string }[];
  lines: readonly Line[];
  /** Places on a line, each with its value written above it. */
  marks?: readonly (readonly [number, number])[];
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = (value: number) => CHART.left + ((CHART.right - CHART.left) * Math.log(value / from)) / Math.log(to / from);
  const y = (value: number) => CHART.foot - ((CHART.foot - CHART.top) * value) / most;
  const ups = Array.from({ length: Math.floor(most / 2) + 1 }, (_, i) => 2 * i);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ups.map((value) => (
        <line
          key={value}
          x1={CHART.left}
          x2={CHART.right}
          y1={y(value)}
          y2={y(value)}
          stroke="currentColor"
          strokeOpacity={value === 0 ? 1 : 0.25}
        />
      ))}
      {lines.map((line) => (
        <path
          key={line.name}
          d={`M${line.points.map(([across, high]) => `${x(across)} ${y(high)}`).join("L")}`}
          fill="none"
          stroke={hue(line.hue)}
          strokeWidth={2.5}
        />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={6} y={16} textAnchor="start">
          {up}
        </text>
        {ups.map((value) => (
          <text key={value} x={CHART.left - 8} y={y(value) + 4} textAnchor="end">
            {value}
          </text>
        ))}
        {ticks.map(({ at, name }) => (
          <text
            key={at}
            x={x(at)}
            y={CHART.foot + 17}
            textAnchor={at === to ? "end" : at === from ? "start" : "middle"}
          >
            {name}
          </text>
        ))}
        <text x={CHART.width / 2} y={CHART.foot + 38}>
          {axis}
        </text>
        {lines.map((line) => (
          <text key={line.name} x={x(line.at[0])} y={y(line.at[1])} fill="var(--text-primary)">
            {line.name}
          </text>
        ))}
        {marks.map(([across, high]) => (
          <g key={across} fill="var(--text-primary)">
            <circle cx={x(across)} cy={y(high)} r={4.5} />
            <text x={x(across)} y={y(high) - 10}>
              {formatNumber(high, 2, locale)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** So many steps from one end of a logarithmic axis to the other. */
const STEPS = 120;
const along = (from: number, to: number) =>
  Array.from({ length: STEPS + 1 }, (_, i) => from * (to / from) ** (i / STEPS));

/** The countries of the chart, the town and the country marked on it, and the samples asked in each. */
const SIZES = { from: 1000, to: 1e9, marked: [20_000, 8_000_000], asked: [1000, 4000] } as const;

/** The margin of a poll of a thousand and of one of four thousand, for countries from a thousand to a billion people. */
export function SizeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.polling.size.${key}`, values);
  const wide = (asked: number, people: number) => 100 * margin(0.5, asked, people);
  const lines = SIZES.asked.map((asked, i) => ({
    name: c("asked", { asked: formatNumber(asked, 0, locale) }),
    hue: i,
    points: along(asked, SIZES.to).map((people) => [people, wide(asked, people)] as const),
    at: [3e7, wide(asked, SIZES.to) - 0.45] as const,
  }));
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <LogChart
        label={c("view")}
        axis={c("axis")}
        up={c("up")}
        from={SIZES.from}
        to={SIZES.to}
        most={4}
        ticks={[
          { at: 1000, name: formatNumber(1000, 0, locale) },
          { at: 1e6, name: t("experiments.polling.axes.million") },
          { at: 1e9, name: t("experiments.polling.axes.billion") },
        ]}
        lines={lines}
        marks={SIZES.marked.map((people) => [people, wide(SIZES.asked[0], people)] as const)}
      />
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
}

/** The country, the vote and the lopsidedness of the second chart. */
const MORE = { from: 100, to: 100_000, share: 0.55, people: 8_000_000, eager: 1.2 } as const;

/** How far a poll errs, on average, the more people it asks: drawn by lot, and with one side answering more readily. */
export function MoreView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.polling.more.${key}`);
  const [fair, lopsided] = useMemo(() => {
    const error = (eager: number) =>
      along(MORE.from, MORE.to).map((value) => {
        const asked = Math.round(value);
        const setup: PollingRequest = { share: MORE.share, people: MORE.people, asked, eager, seed: 0 };
        const { lean, scatter } = outlook(setup);
        return [value, 100 * Math.hypot(lean, scatter)] as const;
      });
    return [error(1), error(MORE.eager)];
  }, []);
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <LogChart
        label={c("view")}
        axis={c("axis")}
        up={c("up")}
        from={MORE.from}
        to={MORE.to}
        most={8}
        ticks={[
          { at: 100, name: "100" },
          { at: 1000, name: formatNumber(1000, 0, locale) },
          { at: 10_000, name: formatNumber(10_000, 0, locale) },
          { at: 100_000, name: formatNumber(100_000, 0, locale) },
        ]}
        lines={[
          { name: c("fair"), hue: 0, points: fair, at: [20_000, 1.1] },
          { name: c("lopsided"), hue: 1, points: lopsided, at: [7000, 5.1] },
        ]}
      />
      <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
    </figure>
  );
}
