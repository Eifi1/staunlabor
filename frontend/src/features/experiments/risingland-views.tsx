/**
 * The drawings of the page on Sweden's rise: `CoastView`, `RiseChart` and `HalvingView`.
 *
 * Apart from `risingland-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `risingland-sections.tsx` the text below it, and this file the drawings. Every height drawn is the port's (`simulate/risingland.ts`); the
 * hill's outline is drawn freely, only its heights are to scale.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { leftM, seaM, shoreM, YEARS, type ReboundFigures, type Setup } from "./simulate/risingland";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const FOREST = "rgb(74,140,92)";
const SAND = "rgb(214,162,72)";
const LAND = "rgb(176,112,66)";

const VIEW = { width: 360, height: 296, top: 8, foot: 244 } as const;
/** The hill's outline: where, and how high as a share of its top; the left flank up to `TOP_AT` rises throughout. */
const HILL: readonly (readonly [number, number])[] = [
  [0, -0.6],
  [70, -0.12],
  [105, 0.03],
  [140, 0.2],
  [165, 0.45],
  [190, 0.7],
  [212, 0.93],
  [228, 1],
  [244, 0.96],
  [268, 0.78],
  [300, 0.5],
  [330, 0.36],
  [360, 0.28],
];
const TOP_AT = 7;
/** How high the hill is, m, and the length of the bar beside it. */
const SPANS = [
  { top: 80, bar: 20 },
  { top: 160, bar: 50 },
  { top: 320, bar: 100 },
  { top: 640, bar: 200 },
] as const;
/** The years whose shores are marked on the hill. */
const SHORES = [YEARS[0], -8000, -6000, -4000, -2000, 0] as const;

/** Where on the left flank (or, `right`, on the other) the hill is so high, as a share of its top. */
function flankX(share: number, right = false): number {
  const side = right ? HILL.slice(TOP_AT).reverse() : HILL.slice(0, TOP_AT + 1);
  if (share <= side[0][1]) return side[0][0];
  for (let i = 0; i + 1 < side.length; i += 1) {
    const [x0, low] = side[i];
    const [x1, high] = side[i + 1];
    if (share <= high) return x0 + ((x1 - x0) * (share - low)) / (high - low);
  }
  return HILL[TOP_AT][0];
}

/** The highest shore since the ice went, m over today's sea. */
const highestShore = (setup: Setup) =>
  Math.max(...Array.from({ length: 106 }, (_, i) => shoreM(setup, YEARS[0] + 100 * i)));

/** The hill with its never flooded cap and its old shores, its heights over today's sea turned into places by `y`. */
function Hill({ setup, top, y }: { setup: Setup; top: number; y: (m: number) => number }) {
  const highest = highestShore(setup) / top;
  const outline = HILL.map(([x, share]) => `${x},${y(share * top).toFixed(1)}`).join(" ");
  const cap = [
    [flankX(highest), highest] as const,
    ...HILL.filter(([, share]) => share > highest),
    [flankX(highest, true), Math.max(highest, HILL[HILL.length - 1][1])] as const,
  ];
  // Where the right flank ends above the highest shore, the cap goes on to the edge and down to that height.
  const edge = highest < HILL[HILL.length - 1][1] ? ` ${VIEW.width},${y(highest * top).toFixed(1)}` : "";
  const deep = y(-3 * top).toFixed(1);
  return (
    <g>
      <polygon points={`${outline} ${VIEW.width},${deep} 0,${deep}`} fill="var(--bg-surface-2)" />
      <polygon
        points={`${outline} ${VIEW.width},${deep} 0,${deep}`}
        fill="currentColor"
        fillOpacity={0.2}
        stroke="currentColor"
      />
      <polygon
        points={cap.map(([x, share]) => `${x.toFixed(1)},${y(share * top).toFixed(1)}`).join(" ") + edge}
        fill={FOREST}
        fillOpacity={0.75}
      />
      {SHORES.filter((years) => years <= setup.years).map((years) => {
        const height = shoreM(setup, years);
        return (
          <circle
            key={years}
            cx={flankX(height / top)}
            cy={y(height)}
            r={4}
            fill={SAND}
            stroke="currentColor"
            strokeWidth={1}
          />
        );
      })}
    </g>
  );
}

/** Which year it is, in words. */
function useWhen(years: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = Math.round(Math.abs(years) / 10) * 10;
  const key = shown === 0 ? "today" : years < 0 ? "past" : "future";
  const words: Record<string, string> = { years: formatNumber(shown, 0, locale) };
  return t(`experiments.risingland.scene.${key}`, words);
}

/** A hill on the coast as it comes up out of the sea, with the shores the sea has left on it and what it never covered. */
export function CoastView({ setup, now }: { setup: Setup; now: ReboundFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const when = useWhen(setup.years);
  const oldest = shoreM(setup, YEARS[0]);
  const { top, bar } = SPANS.find((span) => oldest <= 0.97 * span.top) ?? SPANS[SPANS.length - 1];
  const highest = top + 60;
  const scale = (VIEW.foot - VIEW.top) / (highest + 40 + 0.12 * top);
  /** Metres over today's sea to the drawing; the land's are moved by how far it has yet to come. */
  const y = (m: number) => VIEW.top + (highest - m) * scale;
  const sea = y(now.sea_m);
  const mark = { x: flankX(oldest / top), y: y(oldest + now.land_m) };
  const inside = mark.x < 70;
  const rows = [
    { key: "cap", colour: FOREST },
    { key: "shores", colour: SAND },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.risingland.view_coast")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={VIEW.width} height={VIEW.foot} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Hill setup={setup} top={top} y={(m) => y(m + now.land_m)} />
        <rect x={0} y={sea} width={VIEW.width} height={VIEW.foot - sea} fill={hue(WATER_HUE)} fillOpacity={0.45} />
        <line x1={0} y1={sea} x2={VIEW.width} y2={sea} stroke={hue(WATER_HUE)} strokeWidth={2} />
        <path
          d={`M14,${sea - 4} h30 l-5,8 h-20 z M29,${sea - 4} v-20 l11,15 h-11`}
          fill="currentColor"
          stroke="currentColor"
          strokeLinejoin="round"
        />
      </g>
      <line x1={0} y1={VIEW.foot} x2={VIEW.width} y2={VIEW.foot} stroke="currentColor" strokeOpacity={0.4} />
      {Math.abs(mark.y - sea) >= 16 && (
        <text
          x={inside ? mark.x + 9 : mark.x - 9}
          y={mark.y + 5}
          fontSize={14}
          fontWeight={600}
          textAnchor={inside ? "start" : "end"}
          className="fill-current"
        >
          {`${formatNumber(now.oldest_m, 0, locale)}\u00a0m`}
        </text>
      )}
      <text x={10} y={24} fontSize={14} fontWeight={600} className="fill-current">
        {when}
      </text>
      <path
        d={`M338,18 h12 M344,18 V${18 + bar * scale} M338,${18 + bar * scale} h12`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <text x={334} y={23 + (bar * scale) / 2} fontSize={13} textAnchor="end" className="fill-current">
        {`${formatNumber(bar, 0, locale)}\u00a0m`}
      </text>
      {rows.map(({ key, colour }, i) => (
        <g key={key}>
          <circle cx={18} cy={261 + 20 * i} r={5} fill={colour} stroke="currentColor" />
          <text x={32} y={266 + 20 * i} fontSize={13} className="fill-current">
            {t(`experiments.risingland.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 288, left: 48, right: 344, top: 56, foot: 228 } as const;
/** How deep the chart goes and how high, m. */
const DEPTHS = [
  { low: -50, high: 10 },
  { low: -100, high: 20 },
  { low: -200, high: 60 },
  { low: -400, high: 60 },
  { low: -600, high: 60 },
] as const;
const CHART_YEARS = Array.from({ length: 83 }, (_, i) => YEARS[0] + 250 * i);
const TICKS = [-10000, -5000, 0, 5000, 10000] as const;
/** The highest shore ever measured, on Skuleberget, m, and the rise there today, mm a year. */
const MEASURED = { shore: 286, rate: 8 } as const;
const chartX = (years: number) =>
  CHART.left + ((CHART.right - CHART.left) * (years - YEARS[0])) / (YEARS[1] - YEARS[0]);

/** The land and the sea over where they are today, from the ice's end to ten thousand years on, and the shore measured on the High Coast. */
export function RiseChart({ setup, now }: { setup: Setup; now: ReboundFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.risingland.chart.${key}`);
  const landM = (years: number) => leftM(setup, 0) - leftM(setup, years);
  const deepest = Math.min(landM(YEARS[0]), seaM(YEARS[0]));
  const { low, high } = DEPTHS.find((depth) => deepest >= depth.low) ?? DEPTHS[DEPTHS.length - 1];
  const y = (m: number) => CHART.top + ((CHART.foot - CHART.top) * (high - m)) / (high - low);
  const curves = [
    { key: "land", colour: LAND, of: landM, here: now.land_m, x: 12 },
    { key: "sea", colour: hue(WATER_HUE), of: seaM, here: now.sea_m, x: 190 },
  ];
  const measured = y(seaM(YEARS[0]) - MEASURED.shore);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.risingland.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, colour, x }) => (
        <g key={key}>
          <line x1={x} y1={14} x2={x + 22} y2={14} stroke={colour} strokeWidth={4} />
          <text x={x + 28} y={18} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      <text x={12} y={42} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[0, low / 2, low].map((m) => (
        <g key={m}>
          <line
            x1={CHART.left}
            y1={y(m)}
            x2={CHART.right}
            y2={y(m)}
            stroke="currentColor"
            strokeOpacity={m === 0 ? 0.8 : 0.25}
          />
          <text x={CHART.left - 6} y={y(m) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={chartX(setup.years)}
        y1={CHART.top}
        x2={chartX(setup.years)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {curves.map(({ key, colour, of }) => (
        <polyline
          key={key}
          points={CHART_YEARS.map((years) => `${chartX(years).toFixed(1)},${y(of(years)).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={colour}
          strokeWidth={3}
        />
      ))}
      {curves.map(({ key, colour, here }) => (
        <circle key={key} cx={chartX(setup.years)} cy={y(here)} r={4.5} fill={colour} stroke="currentColor" />
      ))}
      {setup.rate === MEASURED.rate && (
        <g>
          <path
            d={`M${CHART.left},${measured - 6} l6,6 l-6,6 l-6,-6 z`}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={2}
          />
          <text x={CHART.left + 20} y={measured + 5} fontSize={13} className="fill-current">
            {w("measured")}
          </text>
        </g>
      )}
      {TICKS.map((years) => (
        <text
          key={years}
          x={chartX(years)}
          y={CHART.foot + 18}
          fontSize={13}
          textAnchor={years === YEARS[1] ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(years, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 14}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const HALVES = { width: 360, height: 232, foot: 180, tall: 124, first: 40, step: 56, wide: 38 } as const;
/** So many halvings from today. */
const STEPS = [-3, -2, -1, 0, 1, 2] as const;

/** What the land of the High Coast still had to rise at each halving, before today and after. */
export function HalvingView({ setup, half }: { setup: Setup; half: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.risingland.halving.${key}`);
  const bars = STEPS.map((step) => ({ step, left: leftM(setup, step * half) }));
  const most = bars[0].left;
  return (
    <svg
      viewBox={`0 0 ${HALVES.width} ${HALVES.height}`}
      role="img"
      aria-label={t("experiments.risingland.view_halving")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {bars.map(({ step, left }) => {
        const middle = HALVES.first + HALVES.step * (step - STEPS[0]);
        const height = (HALVES.tall * left) / most;
        return (
          <g key={step}>
            <rect
              x={middle - HALVES.wide / 2}
              y={HALVES.foot - height}
              width={HALVES.wide}
              height={height}
              fill={LAND}
              fillOpacity={step > 0 ? 0.5 : 1}
            />
            <text
              x={middle}
              y={HALVES.foot - height - 7}
              fontSize={14}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {formatNumber(left, 0, locale)}
            </text>
            <text x={middle} y={HALVES.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
              {formatNumber(Math.round((step * half) / 100) * 100, 0, locale)}
            </text>
          </g>
        );
      })}
      <line x1={14} y1={HALVES.foot} x2={346} y2={HALVES.foot} stroke="currentColor" />
      <text x={180} y={HALVES.height - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis_x")}
      </text>
    </svg>
  );
}
