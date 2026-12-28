/**
 * The drawings of the page "The line behind the bar": `RunView` (the two pieces the visitor joins, with
 * and without a bar), `TriesView` (the turn in every setting and the figures' means), `ModelView` (the
 * straight line and the one the eye expects) and `AngleChart`.
 *
 * Apart from `brokenline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). While a
 * setting is on, the two pieces stand in one ink and nothing marks the right height.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { summary } from "./simulate/misjudge";
import { byAngle, type BrokenlineFigures, type Setup } from "./simulate/brokenline";
import { STAGE, VIEW_FRAME } from "./stage";

export const KINDS = ["bar", "open"] as const;
export type Kind = (typeof KINDS)[number];

const EYE_HUE = 2;
const TRUE_HUE = 3;

const WIDTH = 400;
const MIDDLE = WIDTH / 2;
/** The visitor's drawing: its height, where the line goes in, and a visible piece's length. */
const RUN = { height: 300, enters: 215, piece: 80 } as const;
/** The model's, whose line crosses the bar's middle in the drawing's middle. */
const MODEL = { height: 360, piece: 58 } as const;
const STROKE = 3;
const DASH = "7 5";
/** How much of the bar's ground stays once it is lifted. */
export const LIFTED = 0.25;

/** A figure with its sign, one decimal, naught without a sign. */
export function signed(value: number, locale: string): string {
  const tenths = Math.round(value * 10) / 10;
  const size = formatNumber(Math.abs(tenths), 1, locale);
  return tenths === 0 ? size : `${tenths > 0 ? "+" : "−"}${size}`;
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

/** One visible piece of a line, from the bar's edge outwards: to the left for `side` −1. */
function Piece({ x, y, angle, length, side }: { x: number; y: number; angle: number; length: number; side: 1 | -1 }) {
  const at = (angle * Math.PI) / 180;
  return <line x1={x} y1={y} x2={x + side * length * Math.sin(at)} y2={y - side * length * Math.cos(at)} />;
}

/** The bar on its own ground, so that at full strength nothing shows through. */
function Bar({ width, height, veil }: { width: number; height: number; veil: number }) {
  const box = { x: MIDDLE - width / 2, y: 0, width, height };
  return (
    <g data-testid="bar" opacity={veil}>
      <rect {...box} fill="var(--bg-surface-2)" />
      <rect {...box} fill="currentColor" fillOpacity={0.45} />
    </g>
  );
}

export interface RunFigure {
  kind: Kind;
  angle: number;
  width: number;
  /** How much higher than the near piece the visitor's far piece begins. */
  height: number;
  /** How much higher the straight line comes out; drawn only once the setting is told. */
  straight: number;
  told: boolean;
}

/** The figure the visitor works on; once told, the bar is lifted and the straight line dashed in. */
export function RunView({ kind, angle, width, height, straight, told }: RunFigure) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const left = MIDDLE - width / 2;
  const right = MIDDLE + width / 2;
  const { enters, piece } = RUN;
  return (
    <Frame label={t(`experiments.brokenline.view.${kind}`)} height={RUN.height}>
      {told && (
        <g strokeWidth={STROKE} strokeLinecap="round">
          <line x1={left} y1={enters} x2={right} y2={enters - height} stroke={hue(EYE_HUE)} />
          <g data-testid="straight" stroke={hue(TRUE_HUE)} strokeDasharray={DASH}>
            <line x1={left} y1={enters} x2={right} y2={enters - straight} />
            <Piece x={right} y={enters - straight} angle={angle} length={piece} side={1} />
          </g>
        </g>
      )}
      {kind === "bar" && <Bar width={width} height={RUN.height} veil={told ? LIFTED : 1} />}
      <g stroke="currentColor" strokeWidth={STROKE} strokeLinecap="butt">
        <Piece x={left} y={enters} angle={angle} length={piece} side={-1} />
        <Piece x={right} y={enters - height} angle={angle} length={piece} side={1} />
      </g>
    </Frame>
  );
}

/** The settings: degrees from end to end, a row's height, where its words and its dots stand. */
const TRIES = { height: 126, x: 24, length: 352, low: -10, high: 20, row: 48, words: 20, dots: 38, axis: 118 } as const;

function triesX(turn: number): number {
  const { x, length, low, high } = TRIES;
  return x + (length * (Math.min(high, Math.max(low, turn)) - low)) / (high - low);
}

/** One figure's settings, dot by dot; from two on their mean and its band. */
function TriesRow({ kind, turns, top }: { kind: Kind; turns: readonly number[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const color = useChartHue()(EYE_HUE);
  const all = turns.length > 0 ? summary(turns) : null;
  const y = top + TRIES.dots;
  const zero = triesX(0);
  const range = all?.band == null ? "" : ` ± ${formatNumber(all.band, 1, locale)}°`;
  return (
    <g data-testid={`tries-${kind}`}>
      <g className="fill-current" fontSize={14}>
        <text x={TRIES.x} y={top + TRIES.words}>
          {t(`experiments.brokenline.run.pick_${kind}`)}
        </text>
        <text x={TRIES.x + TRIES.length} y={top + TRIES.words} textAnchor="end">
          {all && `${signed(all.mean, locale)}°${range}`}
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
      {turns.map((turn, k) =>
        turn < TRIES.low || turn > TRIES.high ? (
          // Beyond the axis: an arrow at its end, not a dot that would read as the end's own value.
          <path
            key={k}
            data-testid="try"
            d={`M${triesX(turn)},${y - 6} v12 l${turn < TRIES.low ? -9 : 9},-6 Z`}
            fill={color}
          />
        ) : (
          <circle key={k} data-testid="try" cx={triesX(turn)} cy={y} r={4} fill={color} />
        ),
      )}
    </g>
  );
}

/** Every setting so far, as the turn of the hidden piece: naught is the straight line. */
export function TriesView({ tries }: { tries: Record<Kind, readonly number[]> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${TRIES.height}`}
      role="img"
      aria-label={t("experiments.brokenline.view.tries")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {KINDS.map((kind, k) => (
        <TriesRow key={kind} kind={kind} turns={tries[kind]} top={k * TRIES.row} />
      ))}
      {[-10, 0, 10, 20].map((turn) => (
        <text key={turn} x={triesX(turn)} y={TRIES.axis} fontSize={13} textAnchor="middle" className="fill-current">
          {`${signed(turn, locale).replace(/[.,]0$/, "")}°`}
        </text>
      ))}
    </svg>
  );
}

/**
 * The straight line in ink, and in colour where the eye expects its far piece, with the gap between the
 * two on the bar's far edge. `veil` is how much of the bar covers it: 1 hides all but the two pieces.
 */
export function ModelView({ setup, shown, veil }: { setup: Setup; shown: BrokenlineFigures; veil: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { angle_deg: angle, width } = setup;
  const left = MIDDLE - width / 2;
  const right = MIDDLE + width / 2;
  const enters = (MODEL.height + shown.height) / 2;
  const straight = enters - shown.height;
  const seen = enters - shown.expected;
  return (
    <Frame label={t("experiments.brokenline.view.model")} height={MODEL.height}>
      <g strokeWidth={STROKE}>
        <line x1={left} y1={enters} x2={right} y2={straight} stroke="currentColor" />
        <line x1={left} y1={enters} x2={right} y2={seen} stroke={hue(EYE_HUE)} strokeDasharray={DASH} />
      </g>
      <Bar width={width} height={MODEL.height} veil={veil} />
      <g stroke="currentColor" strokeWidth={STROKE}>
        <Piece x={left} y={enters} angle={angle} length={MODEL.piece} side={-1} />
        <Piece x={right} y={straight} angle={angle} length={MODEL.piece} side={1} />
      </g>
      <g data-testid="expected" opacity={(1 - veil) / (1 - LIFTED)}>
        <g stroke={hue(EYE_HUE)} strokeWidth={STROKE}>
          <g strokeDasharray={DASH}>
            <Piece x={right} y={seen} angle={angle} length={MODEL.piece} side={1} />
          </g>
          <line x1={right} x2={right} y1={straight} y2={seen} strokeWidth={5} />
        </g>
        <text x={right + 10} y={Math.max(straight, seen) + 20} fontSize={16} className="fill-current">
          {formatNumber(Math.abs(shown.offset), 1, locale)}
        </text>
      </g>
    </Frame>
  );
}

/** The offset over the line's angle, for the turn set; the angle set is marked. */
export function AngleChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.brokenline.chart.${key}`);
  const rows = byAngle(setup.turn_deg).map(([angle, share]) => ({ angle, share: 100 * share }));
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "share", label: c("share"), color: hue(EYE_HUE) }]}
      axes={[{ id: "y", title: c("share"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
      x={{ key: "angle", title: c("angle"), format: (v) => formatNumber(v, 0, locale) }}
      references={[{ axis: "x", value: setup.angle_deg }]}
      animationMs={0}
    />
  );
}
