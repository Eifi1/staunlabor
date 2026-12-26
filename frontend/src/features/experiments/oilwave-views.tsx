/**
 * The drawings of the page of the oil on the waves: `WaterView`, `LayerView`, `TimesChart`.
 *
 * Apart from `oilwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `oilwave-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/oilwave.ts`); how high the waves stand at the start is drawn, not reckoned, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CHART_CM, drift, SWELL_M, timesFaster, type Moment, type Setup } from "./simulate/oilwave";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const OIL_HUE = 3;

/** How many times slower than in nature the crests are drawn; the waves' height falls in real time. */
const SLOWED = 10;

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Two strips of water, each a metre wide; `rest` is a strip's level, `foot` its lower edge, `head` its line of words. */
const WATER = { width: 360, height: 250, swell: 9, chop: 10, steep: 0.35 } as const;
const STRIPS = {
  clean: { head: 18, rest: 72, foot: 116 },
  oiled: { head: 144, rest: 198, foot: 242 },
} as const;

/** The surface over a metre: the short waves, `share` of their first height, on the swell. */
function surface(setup: Setup, turned: { chop: number; swell: number }, share: number, rest: number): string {
  const long = (setup.wave_cm / 100) * WATER.width;
  const high = share * Math.min(WATER.chop, WATER.steep * long);
  const points = [];
  for (let x = 0; x <= WATER.width; x += 1) {
    const chop = high * Math.cos((2 * Math.PI * x) / long - turned.chop);
    const swell = WATER.swell * Math.cos((2 * Math.PI * x) / (SWELL_M * WATER.width) - turned.swell);
    points.push(point(x, rest - chop - swell));
  }
  return points.join(" ");
}

/** Clean water above, oiled water below, both begun alike; at the right how high the short waves still are. */
export function WaterView({ setup, now, at, hz }: { setup: Setup; now: Moment; at: number; hz: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.oilwave.water.${key}`);
  // The swell's own beat, by gravity alone: at 3 m the surface tension does nothing to it.
  const swellBeat = Math.sqrt((2 * Math.PI * 9.81) / SWELL_M);
  const turned = { chop: (2 * Math.PI * hz * at) / SLOWED, swell: (swellBeat * at) / SLOWED };
  const oily = setup.film_mn_m > 0;
  const strips = [
    { key: "clean", ...STRIPS.clean, share: now.clean, name: w("clean"), oil: false },
    { key: "oiled", ...STRIPS.oiled, share: now.oiled, name: w(oily ? "oiled" : "bare"), oil: oily },
  ];
  return (
    <svg
      viewBox={`0 0 ${WATER.width} ${WATER.height}`}
      role="img"
      aria-label={t("experiments.oilwave.view_water")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {strips.map(({ key, head, rest, foot, share, name, oil }) => {
        const line = surface(setup, turned, share, rest);
        return (
          <g key={key} data-testid={key}>
            <polygon
              points={`0,${foot} ${line} ${WATER.width},${foot}`}
              fill={hue(WATER_HUE)}
              fillOpacity={0.25}
              stroke="none"
            />
            <polyline
              points={line}
              fill="none"
              stroke={hue(oil ? OIL_HUE : WATER_HUE)}
              strokeWidth={oil ? 3.5 : 2}
              strokeLinejoin="round"
            />
            <g fontSize={13} className="fill-current">
              <text x={10} y={head}>
                {name}
              </text>
              <text x={WATER.width - 10} y={head} textAnchor="end">
                {`${formatNumber(100 * share, 0, locale)}${NBSP}%`}
              </text>
            </g>
          </g>
        );
      })}
      <text x={10} y={STRIPS.clean.foot - 6} fontSize={13} className="fill-current">
        {`${formatNumber(at, 1, locale)}${NBSP}s`}
      </text>
    </svg>
  );
}

/** The top 1.5 mm of the water; `full` is how long an arrow is drawn for clean water's widest swing. */
const LAYER = {
  width: 360,
  height: 238,
  top: 42,
  mm: 110,
  deep: 1.5,
  full: 52,
  clean: 118,
  oiled: 274,
  half: 74,
} as const;
const DEPTHS_MM = Array.from({ length: 16 }, (_, k) => k / 10);

/** One column of arrows: how the water moves along at each depth, to the right or to the left. */
function Swings({ x, swings, hue }: { x: number; swings: readonly number[]; hue: string }) {
  const y = (k: number) => LAYER.top + DEPTHS_MM[k] * LAYER.mm;
  return (
    <>
      {swings.map((swing, k) => {
        const tip = x + swing * LAYER.full;
        const head = Math.sign(swing) * Math.min(5, Math.abs(tip - x));
        return (
          <g key={DEPTHS_MM[k]} stroke={hue} fill={hue}>
            <line x1={x} y1={y(k)} x2={tip - head} y2={y(k)} strokeWidth={2} />
            <path d={`M${point(tip - head, y(k) - 3.5)} v7 L${point(tip, y(k))} z`} stroke="none" />
          </g>
        );
      })}
    </>
  );
}

/** The water just under the surface, at one place, as the waves pass: on clean water and under the film. */
export function LayerView({ setup, at, hz, layer_mm }: { setup: Setup; at: number; hz: number; layer_mm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.oilwave.water.${key}`);
  const phase = (2 * Math.PI * hz * at) / SLOWED;
  const swings = DEPTHS_MM.map((depth) => drift(setup, depth, phase));
  const oily = setup.film_mn_m > 0;
  const foot = LAYER.top + LAYER.deep * LAYER.mm;
  const columns = [
    { key: "clean", x: LAYER.clean, name: w("clean"), swings: swings.map(([clean]) => clean), oil: false },
    {
      key: "oiled",
      x: LAYER.oiled,
      name: w(oily ? "oiled" : "bare"),
      swings: swings.map(([, oiled]) => oiled),
      oil: oily,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${LAYER.width} ${LAYER.height}`}
      role="img"
      aria-label={t("experiments.oilwave.view_layer")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {columns.map(({ key, x, name, swings: here, oil }) => (
        <g key={key}>
          <rect
            x={x - LAYER.half}
            y={LAYER.top}
            width={2 * LAYER.half}
            height={foot - LAYER.top}
            fill={hue(WATER_HUE)}
            fillOpacity={0.18}
          />
          {oil && (
            <rect
              x={x - LAYER.half}
              y={LAYER.top}
              width={2 * LAYER.half}
              height={layer_mm * LAYER.mm}
              fill={hue(OIL_HUE)}
              fillOpacity={0.3}
              data-testid="layer"
            />
          )}
          <line
            x1={x - LAYER.half}
            y1={LAYER.top}
            x2={x + LAYER.half}
            y2={LAYER.top}
            stroke={hue(oil ? OIL_HUE : WATER_HUE)}
            strokeWidth={oil ? 3.5 : 2}
          />
          <line x1={x} y1={LAYER.top} x2={x} y2={foot} stroke="currentColor" strokeWidth={1} strokeDasharray="3 4" />
          <Swings x={x} swings={here} hue="currentColor" />
          <text x={x} y={24} textAnchor="middle" fontSize={13} className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        {[0, 0.5, 1, 1.5].map((mm) => (
          <text key={mm} x={36} y={LAYER.top + mm * LAYER.mm + 4} textAnchor="end">
            {formatNumber(mm, 1, locale)}
          </text>
        ))}
        <text x={10} y={LAYER.height - 8}>
          {t("experiments.oilwave.layer.depth")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 214, left: 40, right: 340, top: 34, base: 172, most: 40 } as const;
const WAVE_TICKS = [
  { cm: 1, label: "1", unit: "cm" },
  { cm: 10, label: "10", unit: "cm" },
  { cm: 100, label: "1", unit: "m" },
  { cm: 300, label: "3", unit: "m" },
] as const;

/** How many times faster than on clean water a wave of each length dies under the film; the reader's waves and the swell as dots. */
export function TimesChart({ setup, times, swell }: { setup: Setup; times: number; swell: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.oilwave.chart.${key}`);
  const [short, long] = CHART_CM;
  const x = (cm: number) => CHART.left + (Math.log(cm / short) / Math.log(long / short)) * (CHART.right - CHART.left);
  const y = (faster: number) => CHART.base - (Math.log(faster) / Math.log(CHART.most)) * (CHART.base - CHART.top);
  const curve = useMemo(
    () =>
      Array.from({ length: 121 }, (_, k) => {
        const cm = short * (long / short) ** (k / 120);
        return { cm, faster: timesFaster(setup.film_mn_m, cm) };
      }),
    [setup.film_mn_m, short, long],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.oilwave.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g stroke="currentColor" strokeWidth={1} strokeOpacity={0.3}>
        {[3, 10, 30].map((faster) => (
          <line key={faster} x1={CHART.left} y1={y(faster)} x2={CHART.right} y2={y(faster)} />
        ))}
      </g>
      <polyline
        points={curve.map(({ cm, faster }) => point(x(cm), y(faster))).join(" ")}
        fill="none"
        stroke={hue(OIL_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <line
        x1={x(100 * SWELL_M)}
        y1={y(3) - 4}
        x2={x(100 * SWELL_M)}
        y2={y(swell) - 6}
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      <circle cx={x(100 * SWELL_M)} cy={y(swell)} r={5} fill={hue(WATER_HUE)} stroke="currentColor" strokeWidth={1} />
      <circle
        cx={x(setup.wave_cm)}
        cy={y(times)}
        r={5.5}
        fill={hue(OIL_HUE)}
        stroke="currentColor"
        strokeWidth={1}
        data-testid="waves"
      />
      <g fontSize={12} className="fill-current">
        <text x={10} y={16}>
          {c("times")}
        </text>
        {[1, 3, 10, 30].map((faster) => (
          <text key={faster} x={CHART.left - 6} y={y(faster) + 4} textAnchor="end">
            {faster}
          </text>
        ))}
        {WAVE_TICKS.map(({ cm, label, unit }) => (
          <text key={cm} x={x(cm)} y={CHART.base + 17} textAnchor="middle">
            {`${label}${NBSP}${unit}`}
          </text>
        ))}
        <text x={CHART.right} y={y(3) - 8} textAnchor="end">
          {c("swell")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("wave")}
        </text>
      </g>
    </svg>
  );
}
