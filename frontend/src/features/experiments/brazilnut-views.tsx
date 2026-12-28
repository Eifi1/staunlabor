/**
 * The drawings of the Brazil nut in the shaken jar: `JarView`, `RiseChart`, `SizeChart`, `HeldView`.
 *
 * The page (`brazilnut-page.tsx`) holds the state and the play, `brazilnut-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/brazilnut.ts`); lengths are in grain widths.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOX, held, LIFTS, mean, scatter, SHAKES_TO_TOP, SIZES, type Heap, type Setup } from "./simulate/brazilnut";
import { STAGE, VIEW_FRAME } from "./stage";

const NUT_HUE = 2;
const UNDER_HUE = 0;

/** The jar from the side: units a grain width, its left wall, its floor and the drawing's size. The widest nut, thrown up as high as it
 *  goes from the top, stays inside. */
const JAR = { scale: 16, left: 84, floor: 340, width: 320, height: 350, marks: [0, 5, 10, 15] };

/** The jar with every disc where it is: the nut, the grains, and in colour those that lie deeper than the nut. */
export function JarView({ heap, setup }: { heap: Heap; setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { scale, left, floor, width, height, marks } = JAR;
  const right = left + BOX * scale;
  const y = (h: number) => floor - h * scale;
  const lowest = heap.y[0] - setup.size / 2;
  const nut = y(heap.y[0]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.brazilnut.view_jar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {marks.map((h) => (
        <g key={h}>
          <line x1={left - 9} y1={y(h)} x2={left - 3} y2={y(h)} stroke="currentColor" />
          <text x={left - 13} y={y(h) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(h, 0, locale)}
          </text>
        </g>
      ))}
      {heap.x.slice(1).map((gx, k) => {
        const deeper = heap.y[k + 1] < lowest;
        return (
          <circle
            key={k}
            cx={(left + gx * scale).toFixed(1)}
            cy={y(heap.y[k + 1]).toFixed(1)}
            r={scale / 2 - 0.5}
            fill={deeper ? hue(UNDER_HUE) : "var(--bg-surface-2)"}
            stroke={deeper ? hue(UNDER_HUE) : "currentColor"}
            strokeWidth={1}
          />
        );
      })}
      <circle
        cx={(left + heap.x[0] * scale).toFixed(1)}
        cy={nut.toFixed(1)}
        r={(setup.size * scale) / 2 - 0.5}
        fill={hue(NUT_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        d={`M${left - 1.5},4 V${floor + 1.5} H${right + 1.5} V4`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <path d={`M${right + 6},${nut} l8,-5 v10 z`} fill={hue(NUT_HUE)} />
      <text x={right + 18} y={nut + 4} fontSize={13} className="fill-current">
        {t("experiments.brazilnut.jar.nut")}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 340, height: 200, left: 38, right: 328, top: 26, base: 160 };

const line = (from: number, to: number, start: number, end: number) => (v: number) =>
  start + ((v - from) / (to - from)) * (end - start);

/** A chart's frame, its marks on both axes and their names: the upright one's above it, the other's under it. */
function Chart({
  label,
  xs,
  ys,
  x,
  y,
  names,
  digits,
  children,
}: {
  label: string;
  xs: readonly number[];
  ys: readonly number[];
  x: (v: number) => number;
  y: (v: number) => number;
  names: { x: string; y: string };
  digits: number;
  children: ReactNode;
}) {
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {xs.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(v)} y={CHART.base + 16} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(v, digits, locale)}
          </text>
        </g>
      ))}
      {ys.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 4} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 6} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {names.y}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={10} textAnchor="end" className="fill-current">
        {names.x}
      </text>
      {children}
    </svg>
  );
}

/** The time axis has room for so many shakes at first; a longer run makes it longer by as many. */
const SPAN = 50;

const path = (heights: readonly number[], x: (n: number) => number, y: (h: number) => number) =>
  heights.map((h, k) => `${k ? "L" : "M"}${x(k).toFixed(1)},${y(h).toFixed(1)}`).join(" ");

/** How high the nut's lowest point lay after every shake, this run's surface dashed; faint behind it the last nut that got to the top. */
export function RiseChart({ heap, before }: { heap: Heap; before: Heap | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.brazilnut.rise.${key}`);
  const span = Math.max(SPAN, Math.ceil(Math.max(heap.shakes, before?.shakes ?? 0) / SPAN) * SPAN);
  const x = line(0, span, CHART.left, CHART.right);
  const y = line(0, 20, CHART.base, CHART.top);
  // At most six marks: their numbers stay clear of each other however long a run takes.
  const every = (span / SPAN > 1 ? SPAN : SPAN / 5) * Math.ceil(span / SPAN / 5);
  return (
    <Chart
      label={t("experiments.brazilnut.view_rise")}
      xs={Array.from({ length: Math.floor(span / every) + 1 }, (_, i) => i * every)}
      ys={[0, 5, 10, 15]}
      x={x}
      y={y}
      names={{ x: words("axis_shakes"), y: words("axis_height") }}
      digits={0}
    >
      {before && (
        <path d={path(before.under, x, y)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeOpacity={0.6} />
      )}
      <path d={path(heap.surface, x, y)} fill="none" stroke="currentColor" strokeDasharray="5 4" />
      <path d={path(heap.under, x, y)} fill="none" stroke={hue(NUT_HUE)} strokeWidth={2} />
      <text x={CHART.left + 6} y={y(16.8)} fontSize={10} className="fill-current">
        {words("surface")}
      </text>
    </Chart>
  );
}

/** How many shakes ten nuts of each width took to the top, gentle and strong: the mean a dot, the scatter a bar. */
export function SizeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = line(1.25, 4.25, CHART.left, CHART.right);
  const y = line(0, 200, CHART.base, CHART.top);
  return (
    <Chart
      label={t("experiments.brazilnut.view_sizes")}
      xs={SIZES}
      ys={[0, 50, 100, 150, 200]}
      x={x}
      y={y}
      names={{ x: t("experiments.brazilnut.sizes.axis_size"), y: t("experiments.brazilnut.sizes.axis_shakes") }}
      digits={1}
    >
      {LIFTS.map((lift, i) => {
        const colour = hue(i ? NUT_HUE : UNDER_HUE);
        const shift = i ? 3 : -3;
        return (
          <g key={lift}>
            {SIZES.map((size, j) => {
              const ten = SHAKES_TO_TOP[i][j];
              const [middle, spread] = [mean(ten), scatter(ten)];
              return (
                <g key={size} stroke={colour} fill={colour}>
                  <line x1={x(size) + shift} y1={y(middle - spread)} x2={x(size) + shift} y2={y(middle + spread)} />
                  <circle cx={x(size) + shift} cy={y(middle)} r={3.5} />
                </g>
              );
            })}
            <circle cx={CHART.right - 158} cy={CHART.top + 6 + 15 * i} r={3.5} fill={colour} />
            <text x={CHART.right - 150} y={CHART.top + 9.5 + 15 * i} fontSize={10} className="fill-current">
              {t("experiments.brazilnut.sizes.lift", { lift: formatNumber(lift, 1, locale) })}
            </text>
          </g>
        );
      })}
    </Chart>
  );
}

/** The two still pictures: units a grain width, the floor, the middles of the two discs. */
const HELD = { scale: 24, floor: 108, width: 320, height: 118, places: [70, 220], sizes: [1, 3] };

/** One grain on the floor, its middle one grain width beside the other disc's: an equal one lies on the floor, a nut is held up. */
export function HeldView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { scale, floor, width, height, places, sizes } = HELD;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.brazilnut.view_held")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={floor} x2={width - 10} y2={floor} stroke="currentColor" strokeWidth={2} />
      {sizes.map((size, k) => {
        const up = held(size, 1) * scale;
        const r = (size * scale) / 2;
        const at = places[k];
        return (
          <g key={size}>
            <circle cx={at + scale} cy={floor - scale / 2} r={scale / 2} fill={hue(UNDER_HUE)} stroke="currentColor" />
            <circle cx={at} cy={floor - up - r} r={r} fill={hue(NUT_HUE)} stroke="currentColor" />
            {up > 0 && (
              <path d={`M${at - r - 8},${floor - up} h10 m-5,0 V${floor}`} fill="none" stroke="currentColor" />
            )}
            <text
              x={at - r - 13}
              y={floor - up / 2 - (up > 0 ? -4 : 8)}
              fontSize={12}
              textAnchor="end"
              className="fill-current"
            >
              {formatNumber(held(size, 1), 2, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
