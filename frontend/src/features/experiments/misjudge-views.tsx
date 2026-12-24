/**
 * The drawings of the page "Equal by eye": `FigureView` (the four figures the visitor sets equal),
 * `RulerView` (the two lengths side by side on a ruler), `TriesView` (every setting's error and the
 * figures' means), `ArrowsView` (the arrowheads by the model, with the ends as it has them),
 * `WingChart` and `AngleChart`.
 *
 * Apart from `misjudge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The
 * figures are in the engine's units, a length to match 150 to 185 long, and in one ink: a colour of
 * its own on one length would be one more thing to misjudge it by.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { byAngle, byWing, summary, type Setup } from "./simulate/misjudge";
import { STAGE, VIEW_FRAME } from "./stage";

export const KINDS = ["arrows", "plain", "rails", "circles"] as const;
export type Kind = (typeof KINDS)[number];

const END_HUE = 4;
const MINE_HUE = 2;
const SHORT_HUE = 1;
const LONG_HUE = 3;

const VIEW = { width: 560, height: 260 } as const;
/** The line of the arrowheads: where its middle head stands, its height, its ink. */
const LINE = { x: 270, y: 130, stroke: 3 } as const;
/** The plain figure's ticks, half their height. */
const TICK = 12;
/** The rails: their half distance at the foot and at the top, and where the two lines lie. */
const RAILS = { foot: 250, top: 10, wide: 240, narrow: 80, upper: 80, lower: 200 } as const;
/** The circles: drawn at this share of the lengths; the small ring's circles and the large one's. */
const CIRCLES = {
  scale: 0.3,
  left: 130,
  right: 400,
  y: 130,
  gap: 5,
  small: 8,
  smalls: 8,
  large: 32,
  ring: 77,
  larges: 6,
};

/** A share in per cent with its sign, one decimal, naught without a sign. */
export function signed(share: number, locale: string): string {
  const pct = Math.round(share * 1000) / 10;
  const size = formatNumber(Math.abs(pct), 1, locale);
  return pct === 0 ? size : `${pct > 0 ? "+" : "−"}${size}`;
}

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** Two wings from a tip, to the right for `side` 1, to the left for −1. */
function Wings({ x, wing, angle, side }: { x: number; wing: number; angle: number; side: 1 | -1 }) {
  const half = (angle * Math.PI) / 360;
  const dx = side * wing * Math.cos(half);
  const dy = wing * Math.sin(half);
  return <path d={`M${x + dx},${LINE.y - dy} L${x},${LINE.y} L${x + dx},${LINE.y + dy}`} fill="none" />;
}

/** One line with three arrowheads: the length to match on the left, the other one on the right. */
function Arrows({ match, other, wing, angle }: { match: number; other: number; wing: number; angle: number }) {
  const { x, y, stroke } = LINE;
  return (
    <g stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <line x1={x - match} x2={x + other} y1={y} y2={y} />
      <Wings x={x - match} wing={wing} angle={angle} side={-1} />
      <Wings x={x} wing={wing} angle={angle} side={1} />
      <Wings x={x + other} wing={wing} angle={angle} side={-1} />
    </g>
  );
}

/** Two rails that run together upwards, a line high up between them and one low down. */
function Rails({ match, other }: { match: number; other: number }) {
  const middle = VIEW.width / 2;
  const { foot, top, wide, narrow, upper, lower } = RAILS;
  return (
    <g stroke="currentColor" strokeWidth={LINE.stroke} strokeLinecap="round">
      <line x1={middle - wide} y1={foot} x2={middle - narrow} y2={top} />
      <line x1={middle + wide} y1={foot} x2={middle + narrow} y2={top} />
      <line x1={middle - match / 2} x2={middle + match / 2} y1={upper} y2={upper} />
      <line x1={middle - other / 2} x2={middle + other / 2} y1={lower} y2={lower} />
    </g>
  );
}

function Ring({ x, radius, circles, size }: { x: number; radius: number; circles: number; size: number }) {
  return (
    <>
      {Array.from({ length: circles }, (_, k) => {
        const at = (2 * Math.PI * k) / circles;
        return <circle key={k} cx={x + radius * Math.cos(at)} cy={CIRCLES.y + radius * Math.sin(at)} r={size} />;
      })}
    </>
  );
}

/** Two discs, the left one among small circles and the right one among large ones. */
function Circles({ match, other }: { match: number; other: number }) {
  const c = CIRCLES;
  const left = (match * c.scale) / 2;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={2}>
      <Ring x={c.left} radius={left + c.gap + c.small} circles={c.smalls} size={c.small} />
      <Ring x={c.right} radius={c.ring} circles={c.larges} size={c.large} />
      <circle cx={c.left} cy={c.y} r={left} fill="currentColor" stroke="none" />
      <circle cx={c.right} cy={c.y} r={(other * c.scale) / 2} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The figure the visitor works on: `match` is given, `other` is his; the wings are the page's start. */
export function FigureView({ kind, match, other, wings }: { kind: Kind; match: number; other: number; wings: Setup }) {
  const { t } = useTranslation();
  return (
    <Frame label={t(`experiments.misjudge.view.${kind}`)} height={VIEW.height}>
      {kind === "arrows" && <Arrows match={match} other={other} wing={wings.wing * match} angle={wings.angle_deg} />}
      {kind === "plain" && <Arrows match={match} other={other} wing={TICK} angle={180} />}
      {kind === "rails" && <Rails match={match} other={other} />}
      {kind === "circles" && <Circles match={match} other={other} />}
    </Frame>
  );
}

/** The ruler: its zero, its scale, the two bars' rows and the words beside the longest bar there can be. */
const RULER = { height: 96, x: 24, scale: 1.2, bar: 12, rows: [12, 34], line: 62, longest: 260, words: 348 } as const;

/** Both lengths from one zero, once the setting is told; before that the bare ruler. */
export function RulerView({ match, other, told }: { match: number; other: number; told: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, scale, bar, rows, line, longest, words } = RULER;
  const bars = [
    { key: "match", length: match, color: "currentColor" },
    { key: "other", length: other, color: hue(MINE_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${RULER.height}`}
      role="img"
      aria-label={t("experiments.misjudge.view.ruler")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {told &&
        bars.map(({ key, length, color }, k) => (
          <g key={key} data-testid={`bar-${key}`}>
            <rect x={x} y={rows[k]} width={length * scale} height={bar} fill={color} />
            <text x={words} y={rows[k] + bar - 1} fontSize={14} className="fill-current">
              {t(`experiments.misjudge.ruler.${key}`, { n: formatNumber(length, 0, locale) })}
            </text>
          </g>
        ))}
      <line x1={x} x2={x + longest * scale} y1={line} y2={line} stroke="currentColor" />
      {Array.from({ length: longest / 10 + 1 }, (_, k) => (
        <line
          key={k}
          x1={x + 10 * k * scale}
          x2={x + 10 * k * scale}
          y1={line}
          y2={line + (k % 5 === 0 ? 10 : 5)}
          stroke="currentColor"
        />
      ))}
      {[0, 50, 100, 150, 200, 250].map((n) => (
        <text key={n} x={x + n * scale} y={line + 25} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
    </svg>
  );
}

/** The settings: per cent from end to end, a row's height, where its words and its dots stand. */
const TRIES = { height: 196, x: 30, length: 500, low: -20, high: 30, row: 42, words: 16, dots: 33, axis: 188 } as const;

function triesX(share: number): number {
  const { x, length, low, high } = TRIES;
  return x + (length * (Math.min(high, Math.max(low, 100 * share)) - low)) / (high - low);
}

/** One figure's settings, dot by dot; from two on their mean and its band. */
function TriesRow({ kind, errors, top }: { kind: Kind; errors: readonly number[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const color = useChartHue()(MINE_HUE);
  const all = errors.length > 0 ? summary(errors) : null;
  const y = top + TRIES.dots;
  const zero = triesX(0);
  const told = all && `${signed(all.mean, locale)} %`;
  const range = all?.band == null ? "" : ` ± ${formatNumber(100 * all.band, 1, locale)} %`;
  return (
    <g data-testid={`tries-${kind}`}>
      <g className="fill-current" fontSize={14}>
        <text x={TRIES.x} y={top + TRIES.words}>
          {t(`experiments.misjudge.kind.${kind}`)}
        </text>
        <text x={TRIES.x + TRIES.length} y={top + TRIES.words} textAnchor="end">
          {told && `${told}${range}`}
        </text>
      </g>
      <line x1={TRIES.x} x2={TRIES.x + TRIES.length} y1={y} y2={y} stroke="currentColor" opacity={0.3} />
      <line x1={zero} x2={zero} y1={y - 8} y2={y + 8} stroke="currentColor" strokeWidth={2} />
      {all?.band != null && (
        <rect
          x={triesX(all.mean - all.band)}
          y={y - 6}
          width={triesX(all.mean + all.band) - triesX(all.mean - all.band)}
          height={12}
          rx={3}
          fill={color}
          opacity={0.3}
        />
      )}
      {errors.map((error, k) => (
        <circle key={k} data-testid="try" cx={triesX(error)} cy={y} r={4} fill={color} />
      ))}
    </g>
  );
}

/** Every setting so far: too short on the left of naught, too long on the right. */
export function TriesView({ tries }: { tries: Record<Kind, readonly number[]> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${TRIES.height}`}
      role="img"
      aria-label={t("experiments.misjudge.view.tries")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {KINDS.map((kind, k) => (
        <TriesRow key={kind} kind={kind} errors={tries[kind]} top={k * TRIES.row} />
      ))}
      {[-20, -10, 0, 10, 20, 30].map((pct) => (
        <text key={pct} x={triesX(pct / 100)} y={TRIES.axis} fontSize={13} textAnchor="middle" className="fill-current">
          {`${signed(pct / 100, locale).replace(/[.,]0$/, "")} %`}
        </text>
      ))}
    </svg>
  );
}

/** The length to match in the model's drawing, and the row of the two lengths in per cent under it. */
const MODEL = { match: 170, lengths: 236, words: 228 } as const;

/**
 * The arrowheads with the right length `error` longer than the left one, both told under them in per
 * cent. With `ends`, the ends as the model's eye has them: the dots lie `shift` from the tips, the
 * circle is the window it averages over.
 */
export function ArrowsView({ setup, error, ends }: { setup: Setup; error: number; ends?: { shift: number } }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const color = useChartHue()(END_HUE);
  const { match, lengths, words } = MODEL;
  const other = match * (1 + error);
  const tips = [LINE.x - match, LINE.x, LINE.x + other];
  const percent = (share: number) => `${formatNumber(100 * share, 1, locale)} %`;
  return (
    <Frame label={t("experiments.misjudge.view.model")} height={VIEW.height}>
      <Arrows match={match} other={other} wing={setup.wing * match} angle={setup.angle_deg} />
      {ends &&
        tips.map((x, k) => (
          <g key={k} fill={color} stroke={color}>
            <circle cx={x} cy={LINE.y} r={setup.sigma * match} fillOpacity={0.15} strokeOpacity={0.6} />
            <circle
              data-testid="end"
              cx={x + (k === 1 ? 1 : -1) * ends.shift * match}
              cy={LINE.y}
              r={3.5}
              stroke="var(--bg-surface-2)"
            />
          </g>
        ))}
      <g stroke="currentColor">
        <line x1={tips[0]} x2={tips[2]} y1={lengths} y2={lengths} />
        {tips.map((x, k) => (
          <line key={k} x1={x} x2={x} y1={lengths - 6} y2={lengths + 6} />
        ))}
      </g>
      <g className="fill-current" fontSize={14} textAnchor="middle">
        <text x={(tips[0] + tips[1]) / 2} y={words}>
          {percent(1)}
        </text>
        <text x={(tips[1] + tips[2]) / 2} y={words}>
          {percent(1 + error)}
        </text>
      </g>
    </Frame>
  );
}

/** The error over the wings' length, at the angle set; the wings set are marked. */
export function WingChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.misjudge.chart.${key}`);
  const rows = byWing(setup).map(([wing, error]) => ({ wing: 100 * wing, error: 100 * error }));
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "error", label: c("error"), color: hue(LONG_HUE) }]}
      axes={[{ id: "y", title: c("error"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
      x={{ key: "wing", title: c("wing"), format: (v) => formatNumber(v, 0, locale) }}
      references={[{ axis: "x", value: 100 * setup.wing }]}
      animationMs={0}
    />
  );
}

/** The two wings' lengths of the chart over the angle, in lines. */
const CHART_WINGS = { short: 0.05, long: 0.25 } as const;

/** The error over the wings' angle, for short wings and for longer ones. */
export function AngleChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.misjudge.chart.${key}`);
  const long = byAngle(setup, CHART_WINGS.long);
  const rows = byAngle(setup, CHART_WINGS.short).map(([angle, error], k) => ({
    angle,
    short: 100 * error,
    long: 100 * long[k][1],
  }));
  const series = [
    { key: "short", label: c("short"), color: hue(SHORT_HUE) },
    { key: "long", label: c("long"), color: hue(LONG_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("error"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
        x={{ key: "angle", title: c("angle"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "y", value: 0 }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
