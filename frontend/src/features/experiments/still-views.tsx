/**
 * The drawings of two liquids boiled apart: `SceneView` (the pot with a plate over
 * it for every boiling, beside it McCabe and Thiele's staircase between the vapour's
 * curve and the diagonal) and `TrickView` (how many times as easily the one liquid
 * leaves as the other, for both pairs).
 *
 * Apart from `still-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `still-sections.tsx` the text
 * below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/still.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MEASURED, ease, vapourPct, type Pair, type Still, type StillFigures } from "./simulate/still";
import { STAGE, VIEW_FRAME } from "./stage";

const CURVE_HUE = 0;
const FIRST_HUE = 1;
const SECOND_HUE = 2;
const FLAME_HUE = 3;

/** The scene in its own units: the pot and its plates on the left, the chart on the right. */
const SCENE = { width: 400, height: 292 };
const COLUMN = { left: 24, right: 112, top: 40, foot: 232, label: 120 };
const POT = { left: 14, right: 122, top: 236, foot: 264 };
const CHART = { left: 206, right: 388, top: 40, foot: 222 };
/** The plates keep this many units each, fewer of them no more; a label needs so many. */
const PLATE = { most: 24, share: 0.6, label: 12 };
/** The chart's two windows, per cent: all of it, and its upper end. */
const WINDOWS = { whole: [0, 100, 20], end: [88, 100, 2] } as const;
export type Window = keyof typeof WINDOWS;

/** One liquid's two parts side by side, as long as their shares: the pot's, or a plate's. */
function Parts({ pct, x, width, y, height }: { pct: number; x: number; width: number; y: number; height: number }) {
  const hue = useChartHue();
  const first = (width * pct) / 100;
  return (
    <>
      <rect x={x} y={y} width={first} height={height} fill={hue(FIRST_HUE)} />
      <rect x={x + first} y={y} width={width - first} height={height} fill={hue(SECOND_HUE)} />
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="currentColor" strokeWidth={0.8} />
    </>
  );
}

/** The flames under the pot. */
function Flames() {
  const hue = useChartHue();
  return (
    <path
      d={[34, 52, 70, 88].map((x) => `M${x - 5},282 Q${x - 5},274 ${x},268 Q${x + 5},274 ${x + 5},282 Z`).join(" ")}
      fill={hue(FLAME_HUE)}
    />
  );
}

/** The pot, a plate for every boiling, the shares beside them, and the vapour on its way to the next. */
function Column({ still, shown, part }: { still: Still; shown: StillFigures; part: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, label } = COLUMN;
  const levels = still.times + (part > 0 ? 1 : 0);
  const spacing = Math.min(PLATE.most, (foot - top) / Math.max(1, levels));
  const every = Math.ceil(PLATE.label / spacing);
  const yOf = (level: number) => foot - level * spacing + spacing * (1 - PLATE.share);
  const p = (key: string) => t(`experiments.still.scene.${key}`);
  // Rounded to 100.0 the toluene would seem to be gone, which it never is.
  const share = (pct: number) =>
    pct < 99.95 ? `${formatNumber(pct, 1, locale)} %` : `> ${formatNumber(99.9, 1, locale)} %`;
  const vapourTop = foot - still.times * spacing;
  return (
    <g>
      <text x={left - 10} y={16} fontSize={11} fontWeight={600} fill={hue(FIRST_HUE)}>
        {p(`${still.pair}_first`)}
      </text>
      <text x={left - 10} y={29} fontSize={11} fontWeight={600} fill={hue(SECOND_HUE)}>
        {p(`${still.pair}_second`)}
      </text>
      <path
        d={`M${left - 4},${top - 4} V${POT.top} M${right + 4},${top - 4} V${POT.top}`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <Parts pct={still.start_pct} x={POT.left} width={POT.right - POT.left} y={POT.top} height={POT.foot - POT.top} />
      <Flames />
      <text x={POT.right + 5} y={POT.foot - 9} fontSize={11} className="fill-current">
        {share(still.start_pct)}
      </text>
      {shown.steps_pct.slice(1).map((pct, k) => {
        const level = k + 1;
        const y = yOf(level);
        return (
          <g key={level} data-testid="plate">
            <Parts pct={pct} x={left} width={right - left} y={y} height={spacing * PLATE.share} />
            {(still.times - level) % every === 0 && (
              <text
                x={label}
                y={y + spacing * PLATE.share * 0.5 + 4}
                fontSize={level === still.times ? 12 : 10.5}
                fontWeight={level === still.times ? 600 : 400}
                className="fill-current"
              >
                {share(pct)}
              </text>
            )}
          </g>
        );
      })}
      {part > 0 &&
        [0.2, 0.4, 0.6, 0.8].map((at, k) => (
          <circle
            key={at}
            cx={left + at * (right - left)}
            cy={vapourTop - part * spacing * (0.5 + 0.12 * (k % 2))}
            r={2.4}
            fill="none"
            stroke="currentColor"
          />
        ))}
    </g>
  );
}

/** The staircase: up to the curve, across to the diagonal, a step a boiling, the last one on its way. */
function staircase(shown: StillFigures, part: number): [number, number][] {
  const corners: [number, number][] = [[shown.steps_pct[0], shown.steps_pct[0]]];
  for (let k = 1; k < shown.steps_pct.length; k++) {
    const [from, to] = [shown.steps_pct[k - 1], shown.steps_pct[k]];
    corners.push([from, to], [to, to]);
  }
  const { liquid_pct: from, gain } = shown;
  if (part > 0) corners.push([from, from + gain * Math.min(1, 2 * part)]);
  if (part > 0.5) corners.push([from + gain * (2 * part - 1), from + gain]);
  return corners;
}

/** The vapour's strength over the liquid's, the measured pairs, the diagonal and the staircase. */
function Chart({ still, shown, part, view }: { still: Still; shown: StillFigures; part: number; view: Window }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { left, right, top, foot } = CHART;
  const [low, high, step] = WINDOWS[view];
  const xOf = (pct: number) => left + ((pct - low) / (high - low)) * (right - left);
  const yOf = (pct: number) => foot - ((pct - low) / (high - low)) * (foot - top);
  const at = ([x, y]: readonly [number, number]) => `${xOf(x).toFixed(1)},${yOf(y).toFixed(1)}`;
  const { pair } = still;
  const curve = useMemo(
    () =>
      Array.from({ length: 101 }, (_, i) => low + ((high - low) * i) / 100).map(
        (w) => [w, vapourPct(pair, w)] as const,
      ),
    [pair, low, high],
  );
  const c = (key: string, o?: Record<string, string>) => t(`experiments.still.chart.${key}`, o);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);
  return (
    <g>
      <clipPath id={clip}>
        <rect x={left} y={top - 4} width={right - left + 4} height={foot - top + 4} />
      </clipPath>
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {ticks.map((pct) => (
        <g key={pct}>
          <line x1={left} y1={yOf(pct)} x2={right} y2={yOf(pct)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={left - 5} y={yOf(pct) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {pct}
          </text>
          <text x={xOf(pct)} y={foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {pct}
          </text>
        </g>
      ))}
      <text x={left - 22} y={top - 11} fontSize={10.5} className="fill-current">
        {c("vapour")}
      </text>
      <text x={right} y={foot + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {c("liquid")}
      </text>
      <g clipPath={`url(#${clip})`}>
        <line x1={xOf(0)} y1={yOf(0)} x2={xOf(100)} y2={yOf(100)} stroke="currentColor" strokeDasharray="4 3" />
        <polyline points={curve.map(at).join(" ")} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.2} />
        {pair === "spirit" &&
          MEASURED.map(([x, y]) => (
            <circle
              key={x}
              cx={xOf(x)}
              cy={yOf(y)}
              r={view === "end" ? 3 : 1.8}
              fill="none"
              stroke="currentColor"
              data-testid="measured"
            />
          ))}
        <polyline
          points={staircase(shown, part).map(at).join(" ")}
          fill="none"
          stroke={hue(FIRST_HUE)}
          strokeWidth={1.8}
          data-testid="stairs"
        />
      </g>
      {shown.stop_pct !== null && (
        <>
          <line
            x1={xOf(shown.stop_pct)}
            y1={yOf(shown.stop_pct)}
            x2={xOf(shown.stop_pct)}
            y2={foot}
            stroke="currentColor"
            strokeDasharray="2 3"
          />
          <text x={xOf(shown.stop_pct) - 5} y={foot - 7} fontSize={10.5} textAnchor="end" className="fill-current">
            {c("stop", { w: formatNumber(shown.stop_pct, 1, locale) })}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * The pot over its flames and a plate for every boiling, each split into its two
 * liquids; beside it the vapour's strength over the liquid's with the staircase,
 * its last step `part` of the way.
 */
export function SceneView({
  still,
  shown,
  part = 0,
  view = "whole",
}: {
  still: Still;
  shown: StillFigures;
  part?: number;
  view?: Window;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.still.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column still={still} shown={shown} part={part} />
      <Chart still={still} shown={shown} part={part} view={view} />
    </svg>
  );
}

/** The trick's frame, and its ends: how many times as easily, each doubling as high as the last. */
const PANEL = { width: 380, height: 262, left: 34, right: 366, top: 30, foot: 222 };
const EASE = { low: 0.7, high: 14 };

/**
 * The trick: how many times as easily alcohol leaves the boiling liquid as water,
 * over the liquid's strength, and the same for benzene and toluene. The one curve
 * falls through 1 near its end, the other stays above 2.
 */
export function TrickView({ stop }: { stop: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const xOf = (pct: number) => left + (pct / 100) * (right - left);
  const yOf = (times: number) => foot - (Math.log(times / EASE.low) / Math.log(EASE.high / EASE.low)) * (foot - top);
  const line = (pair: Pair) =>
    Array.from({ length: 101 }, (_, w) => `${xOf(w).toFixed(1)},${yOf(ease(pair, w)).toFixed(1)}`).join(" ");
  const tr = (key: string, o?: Record<string, string>) => t(`experiments.still.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.still.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[1, 2, 4, 8].map((times) => (
        <g key={times}>
          <line
            x1={left}
            y1={yOf(times)}
            x2={right}
            y2={yOf(times)}
            stroke="currentColor"
            strokeOpacity={times === 1 ? 0.9 : 0.15}
          />
          <text x={left - 6} y={yOf(times) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {times}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60, 80, 100].map((pct) => (
        <text key={pct} x={xOf(pct)} y={foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {pct}
        </text>
      ))}
      <text x={left - 24} y={top - 14} fontSize={10.5} className="fill-current">
        {tr("times")}
      </text>
      <text x={right} y={foot + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {tr("axis")}
      </text>
      <polyline points={line("alike")} fill="none" stroke={hue(SECOND_HUE)} strokeWidth={2} strokeDasharray="6 3" />
      <polyline points={line("spirit")} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.4} />
      <text x={xOf(24)} y={yOf(7.6)} fontSize={11} fontWeight={600} fill={hue(CURVE_HUE)}>
        {tr("spirit")}
      </text>
      <text x={right} y={yOf(2.6) - 8} fontSize={11} fontWeight={600} textAnchor="end" fill={hue(SECOND_HUE)}>
        {tr("alike")}
      </text>
      <text x={left + 6} y={yOf(1) + 15} fontSize={10.5} className="fill-current">
        {tr("below")}
      </text>
      <text x={left + 6} y={yOf(1) - 6} fontSize={10.5} className="fill-current">
        {tr("above")}
      </text>
      <circle cx={xOf(stop)} cy={yOf(1)} r={5} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <text x={xOf(stop)} y={yOf(1) + 18} fontSize={10.5} textAnchor="middle" className="fill-current">
        {`${formatNumber(stop, 1, locale)} %`}
      </text>
    </svg>
  );
}
