/**
 * The drawings of the green copper roof's page: `RoofView`, `LayerChart` and `SlowerView`.
 *
 * Apart from `patina-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `patina-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/patina.ts`); the shades are
 * drawn freely, and between bare copper, brown and green the roof's colour goes evenly with the layers' thickness.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COVER_UM, DARK_UM, layers, micrometreYears, YEARS, type Layers, type Setup } from "./simulate/patina";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;

type Shade = readonly [number, number, number];
const COPPER: Shade = [212, 128, 82];
const BROWN: Shade = [150, 98, 68];
const GREEN: Shade = [80, 150, 126];
const css = (shade: Shade) => `rgb(${shade.join(",")})`;
const mix = (from: Shade, to: Shade, share: number): Shade => {
  const at = Math.min(1, Math.max(0, share));
  const part = (i: 0 | 1 | 2) => Math.round(from[i] + (to[i] - from[i]) * at);
  return [part(0), part(1), part(2)];
};
/** Bare copper, then brown as the brown layer thickens, then green as the green one covers it. */
const roofShade = (now: Layers) => mix(mix(COPPER, BROWN, now.brown_um / DARK_UM), GREEN, now.green_um / COVER_UM);

const VIEW = { width: 360, height: 344 } as const;
/** The cut through the roof: from `left` to `right`, the metal's surface at `metal`, the layers above it, at most up to `top`. */
const CUT = { left: 176, right: 304, top: 28, metal: 226, foot: 258 } as const;
/** How many µm the cut shows from the metal up; the bar beside it is a fifth of that. */
const SPANS = [5, 10, 25, 50, 100, 250, 500] as const;
const ROOF = "14,146 46,78 104,78 136,146";
/** The seams between the roof's sheets. */
const SEAMS = [
  [56, 34],
  [66, 55],
  [75, 75],
  [84, 95],
  [94, 116],
] as const;
const RAIN = [
  [28, 40],
  [52, 24],
  [78, 46],
  [104, 28],
  [128, 48],
] as const;

/** The house under its roof, in the colour of the day, in the rain. */
function House({ now, rain }: { now: Layers; rain: boolean }) {
  const hue = useChartHue();
  return (
    <g>
      {rain && (
        <path
          d={RAIN.map(([x, y]) => `M${x},${y} l-4,16`).join(" ")}
          stroke={hue(WATER_HUE)}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}
      <rect x={28} y={146} width={94} height={112} fill="currentColor" fillOpacity={0.14} stroke="currentColor" />
      <path d="M44,170 h18 v26 h-18 z M88,170 h18 v26 h-18 z M64,258 v-38 h22 v38" fill="none" stroke="currentColor" />
      <polygon points={ROOF} fill={css(roofShade(now))} stroke="currentColor" strokeWidth={1.5} data-testid="roof" />
      <path
        d={SEAMS.map(([top, foot]) => `M${top},78 L${foot},146`).join(" ")}
        stroke="currentColor"
        strokeOpacity={0.45}
      />
      <line x1={8} y1={258} x2={150} y2={258} stroke="currentColor" />
      <circle cx={112} cy={118} r={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <path
        d={`M115,113 L${CUT.left},${CUT.top} M115,123 L${CUT.left},${CUT.foot}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
    </g>
  );
}

/** The cut: the metal, the brown and the green layer on it, and where the metal's surface once was. */
function Cut({ now, span }: { now: Layers; span: number }) {
  const locale = useLocale();
  const y = (um: number) => CUT.metal - ((CUT.metal - CUT.top) * um) / span;
  const width = CUT.right - CUT.left;
  const brownTop = y(now.brown_um);
  const greenTop = y(now.brown_um + now.green_um);
  const bar = span / 5;
  return (
    <g>
      <rect x={CUT.left} y={CUT.metal} width={width} height={CUT.foot - CUT.metal} fill={css(COPPER)} />
      <rect x={CUT.left} y={brownTop} width={width} height={CUT.metal - brownTop} fill={css(BROWN)} />
      <rect x={CUT.left} y={greenTop} width={width} height={brownTop - greenTop} fill={css(GREEN)} />
      <rect x={CUT.left} y={CUT.top} width={width} height={CUT.foot - CUT.top} fill="none" stroke="currentColor" />
      {now.loss_um > 0 && (
        <line
          x1={CUT.left - 8}
          y1={y(now.loss_um)}
          x2={CUT.right + 8}
          y2={y(now.loss_um)}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
      <path
        d={`M${CUT.right + 8},${CUT.metal} h8 M${CUT.right + 12},${CUT.metal} V${y(bar)} M${CUT.right + 8},${y(bar)} h8`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={CUT.right + 8} y={CUT.metal + 17} fontSize={13} className="fill-current">
        {`${formatNumber(bar, 0, locale)}\u00a0µm`}
      </text>
    </g>
  );
}

/** A copper roof as it looks now and, magnified, the cut through its layers, with what each of them is. */
export function RoofView({ setup, now }: { setup: Setup; now: Layers }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.patina.scene.${key}`, values);
  const n = (value: number) => formatNumber(value, 1, locale);
  const tallest = Math.max(now.brown_um + now.green_um, now.loss_um);
  const span = SPANS.find((most) => tallest <= 0.96 * most) ?? SPANS[SPANS.length - 1];
  const rows = [
    { key: "green", shade: GREEN, text: s("green", { um: n(now.green_um) }) },
    { key: "brown", shade: BROWN, text: s("brown", { um: n(now.brown_um) }) },
    { key: "copper", shade: COPPER, text: s("copper") },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.patina.view_roof")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <House now={now} rain={setup.runoff > 0} />
      <Cut now={now} span={span} />
      {rows.map(({ key, shade, text }, i) => (
        <g key={key}>
          <rect x={12} y={271 + 18 * i} width={18} height={12} fill={css(shade)} stroke="currentColor" />
          <text x={38} y={282 + 18 * i} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <line x1={10} y1={331} x2={32} y2={331} stroke="currentColor" strokeWidth={2} strokeDasharray="6 4" />
      <text x={38} y={336} fontSize={13} className="fill-current">
        {s("once", { um: n(now.loss_um) })}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 278, left: 40, right: 344, top: 72, foot: 228 } as const;
const HEIGHTS = [20, 50, 100, 200, 500] as const;
const CURVES = [
  { key: "loss", of: (now: Layers) => now.loss_um, dash: "6 4", row: [12, 18] },
  { key: "green", of: (now: Layers) => now.green_um, dash: undefined, row: [12, 38] },
  { key: "brown", of: (now: Layers) => now.brown_um, dash: undefined, row: [190, 38] },
] as const;
const CURVE_STEPS = 90;
const chartX = (years: number) => CHART.left + ((CHART.right - CHART.left) * years) / YEARS[1];

/** The two layers and the copper gone over three hundred years, the thickness that hides the brown, and the roof's age now. */
export function LayerChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.patina.chart.${key}`);
  // Closer together at the start, where the curves bend most.
  const ages = Array.from({ length: CURVE_STEPS + 1 }, (_, i) => YEARS[1] * (i / CURVE_STEPS) ** 2);
  const course = ages.map((years) => ({ years, now: layers(setup, years) }));
  const highest = Math.max(...course.map(({ now }) => Math.max(now.loss_um, now.green_um)));
  const most = HEIGHTS.find((height) => highest <= height) ?? HEIGHTS[HEIGHTS.length - 1];
  const y = (um: number) => CHART.foot - ((CHART.foot - CHART.top) * um) / most;
  const here = layers(setup, setup.years);
  const colour = { loss: "currentColor", green: css(GREEN), brown: css(BROWN) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.patina.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CURVES.map(({ key, dash, row: [x, at] }) => (
        <g key={key}>
          <line
            x1={x}
            y1={at - 4}
            x2={x + 22}
            y2={at - 4}
            stroke={colour[key]}
            strokeWidth={key === "loss" ? 2 : 4}
            strokeDasharray={dash}
          />
          <text x={x + 28} y={at} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      <text x={8} y={56} fontSize={13} className="fill-current">
        µm
      </text>
      {[0, most / 2, most].map((um) => (
        <g key={um}>
          <line
            x1={CHART.left}
            y1={y(um)}
            x2={CHART.right}
            y2={y(um)}
            stroke="currentColor"
            strokeOpacity={um === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(um) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(um, 0, locale)}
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
      <line
        x1={CHART.left}
        y1={y(COVER_UM)}
        x2={CHART.right}
        y2={y(COVER_UM)}
        stroke={css(GREEN)}
        strokeWidth={1.5}
        strokeDasharray="2 4"
      />
      {CURVES.map(({ key, of, dash }) => (
        <polyline
          key={key}
          points={course.map(({ years, now }) => `${chartX(years).toFixed(1)},${y(of(now)).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={colour[key]}
          strokeWidth={key === "loss" ? 2 : 3}
          strokeDasharray={dash}
        />
      ))}
      {CURVES.map(({ key, of }) => (
        <circle key={key} cx={chartX(setup.years)} cy={y(of(here))} r={4} fill={colour[key]} />
      ))}
      {[0, 100, 200, 300].map((years) => (
        <text
          key={years}
          x={chartX(years)}
          y={CHART.foot + 17}
          fontSize={13}
          textAnchor={years === YEARS[1] ? "end" : "middle"}
          className="fill-current"
        >
          {years}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const SLOWER = { width: 360, height: 226, foot: 176, tall: 118, first: 50, step: 65, wide: 40 } as const;
/** Which micrometres of copper the trick's bars time. */
const NTH = [1, 5, 10, 20, 30] as const;

/** How long the town's air needs for the first micrometre of copper, the fifth, the tenth, the twentieth and the thirtieth. */
export function SlowerView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.patina.slower.${key}`);
  const bars = NTH.map((nth) => ({ nth, years: micrometreYears("town", nth) }));
  const longest = Math.max(...bars.map(({ years }) => years));
  return (
    <svg
      viewBox={`0 0 ${SLOWER.width} ${SLOWER.height}`}
      role="img"
      aria-label={t("experiments.patina.view_slower")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {bars.map(({ nth, years }, i) => {
        const middle = SLOWER.first + SLOWER.step * i;
        const height = (SLOWER.tall * years) / longest;
        return (
          <g key={nth}>
            <rect
              x={middle - SLOWER.wide / 2}
              y={SLOWER.foot - height}
              width={SLOWER.wide}
              height={height}
              fill={css(COPPER)}
            />
            <text
              x={middle}
              y={SLOWER.foot - height - 7}
              fontSize={14}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {formatNumber(years, 1, locale)}
            </text>
            <text x={middle} y={SLOWER.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
              {nth}
            </text>
          </g>
        );
      })}
      <line x1={16} y1={SLOWER.foot} x2={344} y2={SLOWER.foot} stroke="currentColor" />
      <text x={180} y={SLOWER.height - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis_x")}
      </text>
    </svg>
  );
}
