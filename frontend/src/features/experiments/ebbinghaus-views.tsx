/**
 * The drawings of the page "Among giants": `MatchView` (a disc with circles round it and a bare disc beside it, for
 * the visitor's own setting and for what the curves say), `PairView` (one disc among small and among large circles),
 * `TriesView` (every setting's error and the figures' means) and `GapChart` (the two curves over the distance with
 * what the twelve people saw).
 *
 * Apart from `ebbinghaus-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The discs are drawn in
 * one ink: a colour of its own on one would be one more thing to misjudge it by. Words are 15 units high in views 560
 * wide, 9 px on a phone.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CIRCLES, DISC_DEG, RING_DEG, byGap, figures, measured, type Ring, type Setup } from "./simulate/ebbinghaus";
import { summary } from "./simulate/misjudge";
import { STAGE, VIEW_FRAME } from "./stage";

/** The four figures the visitor sets, and how far the circles stand in the near and the far ones, in widths. */
export const KINDS = ["small_near", "small_far", "large_near", "large_far"] as const;
export type Kind = (typeof KINDS)[number];
export const PLACES = { near: 0.25, far: 4 } as const;
export type Place = keyof typeof PLACES;
export const RINGS = ["small", "large"] as const;

export const kindOf = (ring: Ring, place: Place): Kind => `${ring}_${place}`;
const partsOf = (kind: Kind) => kind.split("_") as [Ring, Place];

const MINE_HUE = 2;
const HUES = { small: 1, large: 3 } as const;
const WORDS = 15;
const WIDTH = 560;
/** The matching: a unit of size, the two discs' middles, their height, and the line of words under them. A disc of 110
 *  with large circles four widths away reaches 172 to each side of its middle. */
const MATCH = { height: 384, scale: 0.26, ringed: 180, bare: 460, y: 178, words: 372 } as const;
const PAIR = { height: 284, disc: 42, small: 112, large: 398, y: 142 } as const;

/** A share in per cent with its sign, one decimal, naught without a sign. */
function signed(share: number, locale: string): string {
  const pct = Math.round(share * 1000) / 10;
  const size = formatNumber(Math.abs(pct), 1, locale);
  return pct === 0 ? size : `${pct > 0 ? "+" : "−"}${size}`;
}

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** A disc `width` across with its eight circles, `gap` of its widths from edge to edge. */
function Ringed({ x, y, width, ring, gap }: { x: number; y: number; width: number; ring: Ring; gap: number }) {
  const circle = (width * RING_DEG[ring]) / DISC_DEG / 2;
  const away = width / 2 + gap * width + circle;
  return (
    <g>
      <g fill="none" stroke="currentColor" strokeWidth={2} data-testid={`circles-${ring}`}>
        {Array.from({ length: CIRCLES }, (_, k) => {
          const at = (2 * Math.PI * k) / CIRCLES;
          return <circle key={k} cx={x + away * Math.cos(at)} cy={y + away * Math.sin(at)} r={circle} />;
        })}
      </g>
      <circle data-testid="disc" cx={x} cy={y} r={width / 2} fill="currentColor" />
    </g>
  );
}

/**
 * The disc among its circles on the left, `given` wide, and the bare one on the right, `match` wide. With `told`, both
 * widths under them; without, only the picture, since a number would do the eye's work.
 */
export function MatchView({
  label,
  setup,
  given,
  match,
  told,
}: {
  label: string;
  setup: Setup;
  given: number;
  match: number;
  told?: [string, string];
}) {
  const { height, scale, ringed, bare, y, words } = MATCH;
  return (
    <Frame label={label} height={height}>
      <Ringed x={ringed} y={y} width={given * scale} ring={setup.ring} gap={setup.gap} />
      <circle data-testid="bare" cx={bare} cy={y} r={(match * scale) / 2} fill="currentColor" />
      {told && (
        <g className="fill-current" fontSize={WORDS} textAnchor="middle">
          <text x={ringed} y={words}>
            {told[0]}
          </text>
          <text x={bare} y={words}>
            {told[1]}
          </text>
        </g>
      )}
    </Frame>
  );
}

/** One disc twice, among small circles and among large ones, each `gaps` of its widths away. */
export function PairView({ gaps }: { gaps: Record<Ring, number> }) {
  const { t } = useTranslation();
  const { height, disc, y } = PAIR;
  return (
    <Frame label={t("experiments.ebbinghaus.view.pair")} height={height}>
      {RINGS.map((ring) => (
        <Ringed key={ring} x={PAIR[ring]} y={y} width={disc} ring={ring} gap={gaps[ring]} />
      ))}
    </Frame>
  );
}

/** The settings: per cent from end to end, a row's height, where its words and its dots stand. */
const TRIES = { height: 206, x: 30, length: 500, low: -30, high: 40, row: 43, words: 20, dots: 34, axis: 198 } as const;

function triesX(share: number): number {
  const { x, length, low, high } = TRIES;
  return x + (length * (Math.min(high, Math.max(low, 100 * share)) - low)) / (high - low);
}

/** What the twelve people saw on average in the figure the visitor sets: the distance measured nearest to it. */
export function twelve(kind: Kind): number {
  const [ring, place] = partsOf(kind);
  const off = (gap: number) => Math.abs(gap - PLACES[place]);
  return measured(ring).reduce((best, point) => (off(point.gap) < off(best.gap) ? point : best)).mean;
}

/** One figure's settings, dot by dot; from two on their mean and its band, and the twelve people's mean beside them. */
function TriesRow({ kind, errors, top }: { kind: Kind; errors: readonly number[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const color = useChartHue()(MINE_HUE);
  const all = errors.length > 0 ? summary(errors) : null;
  const y = top + TRIES.dots;
  const zero = triesX(0);
  const range = all?.band == null ? "" : ` ± ${formatNumber(100 * all.band, 1, locale)} %`;
  return (
    <g data-testid={`tries-${kind}`}>
      <g className="fill-current" fontSize={WORDS}>
        <text x={TRIES.x} y={top + TRIES.words}>
          {t(`experiments.ebbinghaus.kind.${kind}`)}
        </text>
        <text x={TRIES.x + TRIES.length} y={top + TRIES.words} textAnchor="end">
          {all && `${signed(all.mean, locale)} %${range}`}
        </text>
      </g>
      <line x1={TRIES.x} x2={TRIES.x + TRIES.length} y1={y} y2={y} stroke="currentColor" opacity={0.3} />
      <line x1={zero} x2={zero} y1={y - 7} y2={y + 7} stroke="currentColor" strokeWidth={2} />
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
      {all && (
        <path
          data-testid="twelve"
          d={`M${triesX(twelve(kind))},${y - 7} l7,7 l-7,7 l-7,-7 z`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      {errors.map((error, k) => (
        <circle key={k} data-testid="try" cx={triesX(error)} cy={y} r={4} fill={color} />
      ))}
    </g>
  );
}

/** Every setting so far: the disc seen smaller on the left of naught, larger on the right. */
export function TriesView({ tries }: { tries: Record<Kind, readonly number[]> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${TRIES.height}`}
      role="img"
      aria-label={t("experiments.ebbinghaus.view.tries")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {KINDS.map((kind, k) => (
        <TriesRow key={kind} kind={kind} errors={tries[kind]} top={k * TRIES.row} />
      ))}
      {[-30, -15, 0, 15, 30].map((pct) => (
        <text
          key={pct}
          x={triesX(pct / 100)}
          y={TRIES.axis}
          fontSize={WORDS}
          textAnchor="middle"
          className="fill-current"
        >
          {`${signed(pct / 100, locale).replace(/[.,]0$/, "")} %`}
        </text>
      ))}
    </svg>
  );
}

/** The chart: its plot's edges, the distances, in widths, and the per cent at them. */
const CHART = { height: 340, left: 52, right: 548, top: 34, bottom: 284, far: 4.2, low: -30, high: 35 } as const;
/** The two rings' whiskers and the visitor's own means stand this far beside the distance they belong to. */
const ASIDE = { small: 5, large: -5, mine: 9 } as const;

const chartX = (gap: number) => CHART.left + ((CHART.right - CHART.left) * gap) / CHART.far;
const chartY = (share: number) =>
  CHART.bottom - ((CHART.bottom - CHART.top) * (100 * share - CHART.low)) / (CHART.high - CHART.low);

function Axes() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, bottom, height } = CHART;
  return (
    <g className="fill-current" fontSize={WORDS}>
      <text x={8} y={20}>
        {t("experiments.ebbinghaus.chart.error")}
      </text>
      {[-30, -20, -10, 0, 10, 20, 30].map((pct) => (
        <g key={pct}>
          <line
            x1={left}
            x2={right}
            y1={chartY(pct / 100)}
            y2={chartY(pct / 100)}
            stroke="currentColor"
            opacity={pct === 0 ? 0.9 : 0.2}
          />
          <text x={left - 8} y={chartY(pct / 100) + 5} textAnchor="end">
            {signed(pct / 100, locale).replace(/[.,]0$/, "")}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((gap) => (
        <text key={gap} x={chartX(gap)} y={bottom + 20} textAnchor="middle">
          {formatNumber(gap, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={height - 12} textAnchor="middle">
        {t("experiments.ebbinghaus.chart.gap")}
      </text>
    </g>
  );
}

/** One ring's curve, the people's means as dots and their range as a thin line. */
function RingCurve({ ring, color }: { ring: Ring; color: string }) {
  const path = byGap(ring).map(([gap, error]) => `${chartX(gap).toFixed(1)},${chartY(error).toFixed(1)}`);
  return (
    <g stroke={color}>
      {measured(ring)
        .filter((point) => point.gap <= CHART.far)
        .map((point) => {
          const x = chartX(point.gap) + ASIDE[ring];
          return (
            <g key={point.gap} data-testid={`people-${ring}`}>
              <line
                x1={x}
                x2={x}
                y1={chartY(point.lowest)}
                y2={chartY(point.highest)}
                strokeWidth={1.5}
                opacity={0.6}
              />
              <circle cx={x} cy={chartY(point.mean)} r={4} fill={color} />
            </g>
          );
        })}
      <polyline points={path.join(" ")} fill="none" strokeWidth={2.5} />
    </g>
  );
}

/** By how much the disc looks larger over the distance of the circles; the setting is marked, the visitor's means stand
 *  as squares beside the near and the far distance. */
export function GapChart({ setup, tries }: { setup: Setup; tries: Record<Kind, readonly number[]> }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ebbinghaus.chart.${key}`);
  const mine = KINDS.filter((kind) => tries[kind].length > 0);
  const series = RINGS.map((ring) => ({ key: ring as string, label: c(ring), color: hue(HUES[ring]) }));
  const legend = mine.length > 0 ? [...series, { key: "mine", label: c("mine"), color: hue(MINE_HUE) }] : series;
  return (
    <>
      <Frame label={t("experiments.ebbinghaus.view.chart")} height={CHART.height}>
        <Axes />
        <line
          x1={chartX(setup.gap)}
          x2={chartX(setup.gap)}
          y1={CHART.top}
          y2={CHART.bottom}
          stroke="currentColor"
          strokeDasharray="4 4"
        />
        {RINGS.map((ring) => (
          <RingCurve key={ring} ring={ring} color={hue(HUES[ring])} />
        ))}
        {mine.map((kind) => {
          const [ring, place] = partsOf(kind);
          const x = chartX(PLACES[place]) + ASIDE[ring] + Math.sign(ASIDE[ring]) * ASIDE.mine;
          const share = Math.min(CHART.high / 100, Math.max(CHART.low / 100, summary(tries[kind]).mean));
          return (
            <rect
              key={kind}
              data-testid="mine"
              x={x - 4.5}
              y={chartY(share) - 4.5}
              width={9}
              height={9}
              fill={hue(MINE_HUE)}
            />
          );
        })}
        <circle
          data-testid="setting"
          cx={chartX(setup.gap)}
          cy={chartY(figures(setup).error)}
          r={7}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
        />
      </Frame>
      <StaticLegend entries={seriesLegendEntries(legend)} />
    </>
  );
}
