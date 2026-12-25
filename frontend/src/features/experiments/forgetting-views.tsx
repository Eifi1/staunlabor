/**
 * The drawings of the page of how fast one forgets: `CardsView`, `GapChart`, `SavedChart`, `CurvesChart`, `BestChart`.
 *
 * Apart from `forgetting-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `forgetting-sections.tsx` the text below it. Every share drawn is the port's (`simulate/forgetting.ts`); which of the
 * 32 cards goes first is only drawn so, in a fixed order, as the caption says. All are 360 wide, so their words stay readable
 * on a phone.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AFTER_H,
  bestGap,
  DELAY_D,
  FACTS,
  GAP_D,
  MEASURED_BEST_D,
  overtakes,
  recall,
  saved,
  SAVINGS,
  type Plan,
} from "./simulate/forgetting";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the gap gives, and what stays without one. */
const GAP_HUE = 2;
const NONE_HUE = 4;
const FONT = 11;

/** The cards: two rows of sixteen, each a cell wide, drawn in this order of going (13 has no factor in common with 32). */
const CARDS = { width: 360, height: 208, left: 16, cell: 20.5, w: 16, h: 17, row: 21, across: 16, stride: 13 };
/** The line of days: its two ends and its height. */
const LINE = { from: 20, to: 340, y: 18 };

/** How many of the 32 facts a share comes to. */
export const factsOf = (share: number) => Math.floor(FACTS * share + 0.5);

function Cards({ y, share, hue }: { y: number; share: number; hue: string }) {
  const known = factsOf(share);
  return Array.from({ length: FACTS }, (_, i) => {
    const stays = (i * CARDS.stride) % FACTS < known;
    return (
      <rect
        key={i}
        x={CARDS.left + (i % CARDS.across) * CARDS.cell}
        y={y + Math.floor(i / CARDS.across) * CARDS.row}
        width={CARDS.w}
        height={CARDS.h}
        rx={2}
        fill={stays ? hue : "none"}
        stroke="currentColor"
        strokeOpacity={stays ? 0.8 : 0.45}
        strokeDasharray={stays ? undefined : "2 2"}
      />
    );
  });
}

const Learned = ({ x }: { x: number }) => (
  <circle cx={x} cy={0} r={5} fill="none" stroke="currentColor" strokeWidth={2} />
);
const Repeated = ({ x, fill }: { x: number; fill: string }) => (
  <rect x={x - 4} y={-4} width={8} height={8} fill={fill} />
);
const Tested = ({ x }: { x: number }) => (
  <path
    d={`M${x},-6 L${x + 6},0 L${x},6 L${x - 6},0 Z`}
    fill="var(--bg-surface-2)"
    stroke="currentColor"
    strokeWidth={2}
  />
);

/** The facts still known `day` days after the repeat, with the gap and without, under the line of days they stand on. */
export function CardsView({ plan, day }: { plan: Plan; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.forgetting.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const x = (d: number) => LINE.from + (d / (plan.gap_d + plan.delay_d)) * (LINE.to - LINE.from);
  const rows = [
    {
      key: "gap",
      y: 66,
      share: recall(plan.gap_d, day),
      fill: hue(GAP_HUE),
      name:
        plan.gap_d === 0
          ? p("without")
          : p(plan.gap_d === 1 ? "with_a_day" : "with_gap", plan.gap_d === 1 ? undefined : { gap: n(plan.gap_d) }),
    },
    { key: "none", y: 138, share: recall(0, day), fill: hue(NONE_HUE), name: p("without") },
  ];
  return (
    <svg
      viewBox={`0 0 ${CARDS.width} ${CARDS.height}`}
      role="img"
      aria-label={t("experiments.forgetting.view_cards")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(0 ${LINE.y})`}>
        <line x1={x(0)} y1={0} x2={x(plan.gap_d)} y2={0} stroke="currentColor" strokeDasharray="3 3" />
        <line x1={x(plan.gap_d)} y1={0} x2={LINE.to} y2={0} stroke="currentColor" />
        <line x1={x(plan.gap_d)} y1={0} x2={x(plan.gap_d + day)} y2={0} stroke={hue(GAP_HUE)} strokeWidth={4} />
        <Tested x={LINE.to} />
        <Repeated x={x(plan.gap_d)} fill={hue(GAP_HUE)} />
        <Learned x={x(0)} />
      </g>
      <g transform="translate(0 40)" fontSize={FONT}>
        <Learned x={22} />
        <Repeated x={134} fill={hue(GAP_HUE)} />
        <Tested x={246} />
        <text x={32} y={4} className="fill-current">
          {p("learned")}
        </text>
        <text x={144} y={4} className="fill-current">
          {p("repeated")}
        </text>
        <text x={257} y={4} className="fill-current">
          {p("test")}
        </text>
      </g>
      {rows.map((row) => (
        <g key={row.key}>
          <text x={CARDS.left} y={row.y} fontSize={12} className="fill-current">
            {row.name}
          </text>
          <text x={344} y={row.y} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
            {p("known", { known: n(factsOf(row.share)), all: n(FACTS) })}
          </text>
          <Cards y={row.y + 8} share={row.share} hue={row.fill} />
        </g>
      ))}
    </svg>
  );
}

/** A chart's own units: its frame, and the room for the words around it. */
const PLOT = { width: 360, height: 222, left: 38, right: 340, top: 26, base: 178 };
/** A share from 0 to 1 as a height. */
const shareY = (share: number) => PLOT.base - share * (PLOT.base - PLOT.top);
const SHARES = [0, 0.5, 1] as const;
const inPlot = (part: number) => PLOT.left + part * (PLOT.right - PLOT.left);
const line = (from: number, to: number, x: (v: number) => number, y: (v: number) => number, steps = 120) =>
  Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps)
    .map((v) => `${x(v).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");

/** The two axes with their marks and names, and in them what is drawn. */
function Chart({
  label,
  xName,
  yName,
  xMarks,
  yMarks,
  children,
}: {
  label: string;
  xName: string;
  yName: string;
  xMarks: readonly { at: number; text: string }[];
  yMarks: readonly { at: number; text: string }[];
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={PLOT.left} y1={PLOT.base} x2={PLOT.right} y2={PLOT.base} stroke="currentColor" />
      <line x1={PLOT.left} y1={PLOT.top} x2={PLOT.left} y2={PLOT.base} stroke="currentColor" />
      {yMarks.map(({ at, text }) => (
        <g key={text}>
          <line x1={PLOT.left} y1={at} x2={PLOT.right} y2={at} stroke="currentColor" strokeOpacity={0.2} />
          <text x={PLOT.left - 6} y={at + 4} fontSize={FONT} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {xMarks.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} y1={PLOT.base} x2={at} y2={PLOT.base + 4} stroke="currentColor" />
          <text x={at} y={PLOT.base + 17} fontSize={FONT} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={6} y={15} fontSize={FONT} className="fill-current">
        {yName}
      </text>
      <text x={PLOT.right} y={PLOT.height - 9} fontSize={FONT} textAnchor="end" className="fill-current">
        {xName}
      </text>
      {children}
    </svg>
  );
}

function useChartWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  return {
    c: (key: string, o?: Record<string, string>) => t(`experiments.forgetting.chart.${key}`, o),
    view: (key: string) => t(`experiments.forgetting.view_${key}`),
    n,
    percents: SHARES.map((share) => ({ at: shareY(share), text: n(100 * share) })),
  };
}

/** What is still known on the test day, over the gap: the reader's gap (full) and the model's best (a ring). */
export function GapChart({ plan }: { plan: Plan }) {
  const { c, view, n, percents } = useChartWords();
  const hue = useChartHue();
  const x = (g: number) => inPlot(g / GAP_D[1]);
  const y = (g: number) => shareY(recall(g, plan.delay_d));
  const best = bestGap(plan.delay_d);
  return (
    <Chart
      label={view("gap")}
      xName={c("gap")}
      yName={c("known")}
      xMarks={[0, 20, 40, 60, 80, 100].map((g) => ({ at: x(g), text: n(g) }))}
      yMarks={percents}
    >
      {/* Steepest at the start: that stretch is drawn finely. */}
      <polyline
        points={`${line(0, 10, x, y)} ${line(10, GAP_D[1], x, y)}`}
        fill="none"
        stroke={hue(GAP_HUE)}
        strokeWidth={2.5}
      />
      <line x1={x(best)} y1={y(best)} x2={x(best)} y2={PLOT.base} stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={x(best)} cy={y(best)} r={8} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={x(plan.gap_d)} cy={y(plan.gap_d)} r={4.5} fill={hue(GAP_HUE)} stroke="currentColor" />
    </Chart>
  );
}

const hoursX = (h: number) => inPlot(Math.log(h / AFTER_H[0]) / Math.log(AFTER_H[1] / AFTER_H[0]));

/** The time saved when learning again, over the time since: Ebbinghaus's formula, his points, three others', the reader's. */
export function SavedChart({ afterH }: { afterH: number }) {
  const { c, view, n, percents } = useChartWords();
  const hue = useChartHue();
  const y = (h: number) => shareY(saved(h));
  const marks = [
    { h: 1 / 3, text: c("tick_min", { v: n(20) }) },
    { h: 1, text: c("tick_h", { v: n(1) }) },
    { h: 9, text: c("tick_h", { v: n(9) }) },
    { h: 24, text: c("tick_d", { v: n(1) }) },
    { h: 144, text: c("tick_d", { v: n(6) }) },
    { h: 744, text: c("tick_d", { v: n(31) }) },
  ];
  const [low, high] = [Math.log(AFTER_H[0]), Math.log(AFTER_H[1])];
  return (
    <Chart
      label={view("saved")}
      xName={c("after")}
      yName={c("saved")}
      xMarks={marks.map(({ h, text }) => ({ at: hoursX(h), text }))}
      yMarks={percents}
    >
      <polyline
        points={line(
          low,
          high,
          (v) => hoursX(Math.exp(v)),
          (v) => y(Math.min(AFTER_H[1], Math.exp(v))),
        )}
        fill="none"
        stroke={hue(GAP_HUE)}
        strokeWidth={2.5}
      />
      {SAVINGS.map(([h, own, ...others]) => (
        <g key={h}>
          {others.map((share, person) => (
            <circle key={person} cx={hoursX(h)} cy={shareY(share)} r={3} fill="none" stroke="currentColor" />
          ))}
          <circle cx={hoursX(h)} cy={shareY(own)} r={3.5} fill="currentColor" />
        </g>
      ))}
      <line
        x1={hoursX(afterH)}
        y1={y(afterH)}
        x2={hoursX(afterH)}
        y2={PLOT.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <circle cx={hoursX(afterH)} cy={y(afterH)} r={6} fill={hue(GAP_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </Chart>
  );
}

/** The two curves the trick is about: no gap and this many days, up to this day, with their halves marked. */
const CURVES = { gap: 24, days: 120 };

/** The share known day by day after the repeat: without a gap high and steep, with one a little lower and flat. */
export function CurvesChart() {
  const { c, view, n, percents } = useChartWords();
  const hue = useChartHue();
  const x = (d: number) => inPlot(d / CURVES.days);
  const cross = overtakes(CURVES.gap) ?? 0;
  const curves = [
    { gap: 0, stroke: hue(NONE_HUE), dash: "6 3", at: 0.05, text: c("none") },
    { gap: CURVES.gap, stroke: hue(GAP_HUE), dash: undefined, at: 0.57, text: c("with", { gap: n(CURVES.gap) }) },
  ];
  return (
    <Chart
      label={view("curves")}
      xName={c("day")}
      yName={c("known")}
      xMarks={[0, 30, 60, 90, 120].map((d) => ({ at: x(d), text: n(d) }))}
      yMarks={percents}
    >
      {curves.map(({ gap, stroke, dash, at, text }) => (
        <g key={gap}>
          <polyline
            points={line(0, CURVES.days, x, (d) => shareY(recall(gap, d)))}
            fill="none"
            stroke={stroke}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={PLOT.right - 2} y={shareY(at)} fontSize={FONT} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <circle
        cx={x(cross)}
        cy={shareY(recall(CURVES.gap, cross))}
        r={5}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </Chart>
  );
}

/** The longest gap the chart of the best gaps shows, days. */
const MOST_BEST = 30;

/** The best gap over the time to the test: the model's line, and the four read from the measured points. */
export function BestChart() {
  const { c, view, n } = useChartWords();
  const hue = useChartHue();
  const x = (d: number) => inPlot(Math.log(d / DELAY_D[0]) / Math.log(DELAY_D[1] / DELAY_D[0]));
  const y = (g: number) => shareY(g / MOST_BEST);
  return (
    <Chart
      label={view("best")}
      xName={c("delay")}
      yName={c("best")}
      xMarks={MEASURED_BEST_D.map(([d]) => ({ at: x(d), text: n(d) }))}
      yMarks={[0, 10, 20, 30].map((g) => ({ at: y(g), text: n(g) }))}
    >
      <polyline
        points={line(0, 1, inPlot, (part) => y(bestGap(DELAY_D[0] * (DELAY_D[1] / DELAY_D[0]) ** part)), 60)}
        fill="none"
        stroke={hue(GAP_HUE)}
        strokeWidth={2.5}
      />
      {MEASURED_BEST_D.map(([d, g]) => (
        <circle key={d} cx={x(d)} cy={y(g)} r={4} fill="currentColor" />
      ))}
    </Chart>
  );
}
