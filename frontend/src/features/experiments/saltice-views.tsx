/**
 * The drawings of why salt melts ice: `SceneView` (the glass, the thermometer and
 * the freezing curve on one scale), `LineView` (the curve beside the textbook's
 * straight line) and `RoadView` (the ice a gram of salt melts, by the cold).
 *
 * Apart from `saltice-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `saltice-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/saltice.ts`); where a cube or a grain lies is this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EUTECTIC_C,
  EUTECTIC_PERCENT,
  FREEZING,
  ICE_G,
  SATURATED,
  SERVICE_CHART,
  SERVICE_LEAST_F,
  freezingC,
  icePerSalt,
  lineC,
  type Mix,
  type SaltIceFigures,
} from "./simulate/saltice";
import { STAGE, VIEW_FRAME } from "./stage";

const BRINE_HUE = 0;
const COLD_HUE = 1;
const LINE_HUE = 2;

/** The scene in its own units; the thermometer and the diagram share their heights. */
const SCENE = { width: 400, height: 290, top: 26, foot: 246 };
const GLASS = { left: 16, right: 132, top: 62, base: 226 };
/** The cubes: so many in a row and rows of them, whole at 100 g; the brine that fills the glass, g. */
const CUBES = { across: 4, rows: 3, side: 27 };
const FULL_G = 160;
const GRAINS_ACROSS = 15;
const BULB_X = 164;
const CHART = { left: 212, right: 388, most: 30, coldest: -25 };
const TICKS = [0, -5, -10, -15, -20, -25] as const;

const yOf = (celsius: number) => SCENE.top + (celsius / CHART.coldest) * (SCENE.foot - SCENE.top);
const xOf = (percent: number) => CHART.left + (percent / CHART.most) * (CHART.right - CHART.left);
const pathOf = (rows: readonly (readonly [number, number])[]) =>
  rows.map(([percent, celsius]) => `${xOf(percent).toFixed(1)},${yOf(celsius).toFixed(1)}`).join(" L");

/** The ice's cubes, smaller as it melts, on the ground until the brine lifts them. */
function Ice({ ice, level }: { ice: number; level: number }) {
  const side = CUBES.side * Math.sqrt(ice / ICE_G);
  if (side < 1) return null;
  const step = (GLASS.right - GLASS.left) / CUBES.across;
  const stack = CUBES.rows * side;
  // Nine tenths of floating ice are under water.
  const ground = GLASS.base - Math.max(0, level - 0.9 * stack);
  return (
    <g fill="currentColor" fillOpacity={0.1} stroke="currentColor" strokeOpacity={0.7}>
      {Array.from({ length: CUBES.across * CUBES.rows }, (_, i) => {
        const row = Math.floor(i / CUBES.across);
        const x = GLASS.left + ((i % CUBES.across) + 0.5) * step - side / 2;
        return (
          <rect
            key={i}
            x={x}
            y={ground - (row + 1) * side + 0.5}
            width={side - 1}
            height={Math.max(0, side - 1)}
            rx={side / 7}
          />
        );
      })}
    </g>
  );
}

/** The salt that lies there: a grain a gram, on the ice, or on the ground once the brine covers the ice. */
function Salt({ grams, ice, level }: { grams: number; ice: number; level: number }) {
  const stack = CUBES.rows * CUBES.side * Math.sqrt(ice / ICE_G);
  const ground = level > stack ? GLASS.base : GLASS.base - stack;
  const step = (GLASS.right - GLASS.left - 10) / GRAINS_ACROSS;
  return (
    <g className="fill-current" data-testid="salt">
      {Array.from({ length: Math.round(grams) }, (_, i) => {
        const row = Math.floor(i / GRAINS_ACROSS);
        const x = GLASS.left + 5 + ((i % GRAINS_ACROSS) + (row % 2) * 0.5) * step;
        return <rect key={i} x={x} y={ground - 4.5 * (row + 1)} width={4} height={4} rx={0.8} />;
      })}
    </g>
  );
}

function Glass({ mix, shown }: { mix: Mix; shown: SaltIceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = GLASS;
  const level = ((shown.melted_g + shown.dissolved_g) / FULL_G) * (base - top);
  const ice = ICE_G - shown.melted_g;
  return (
    <g>
      <rect
        x={left}
        y={base - level}
        width={right - left}
        height={level}
        fill={hue(BRINE_HUE)}
        fillOpacity={0.4}
        data-testid="brine"
      />
      <Ice ice={ice} level={level} />
      <Salt grams={mix.salt_g - shown.dissolved_g} ice={ice} level={level} />
      <path d={`M${left},${top} V${base} H${right} V${top}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text
        x={(left + right) / 2}
        y={base + 26}
        fontSize={17}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${formatNumber(shown.celsius, 1, locale)} °C`}
      </text>
      <text x={(left + right) / 2} y={base + 44} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.saltice.scene.ice", { n: formatNumber(ice, 0, locale) })}
      </text>
    </g>
  );
}

/** The thermometer, on the diagram's own scale: the numbers between them belong to both. */
function Thermometer({ celsius }: { celsius: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = BULB_X;
  const bulb = SCENE.foot + 12;
  return (
    <g>
      <path
        d={`M${x - 5},${bulb} V${SCENE.top - 8} a5,5 0 0 1 10,0 V${bulb}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <line x1={x} y1={bulb} x2={x} y2={yOf(celsius)} stroke={hue(COLD_HUE)} strokeWidth={5} />
      <circle cx={x} cy={bulb + 4} r={9} fill={hue(COLD_HUE)} stroke="currentColor" />
      {TICKS.map((tick) => (
        <g key={tick}>
          <line x1={x + 7} y1={yOf(tick)} x2={x + 12} y2={yOf(tick)} stroke="currentColor" />
          <text x={CHART.left - 7} y={yOf(tick) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 7} y={SCENE.top - 12} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
    </g>
  );
}

/** Which of ice, salt and brine lie side by side at rest, by the salt in the brine and the cold. */
function Fields() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.saltice.chart.${key}`);
  const { left, right, coldest } = CHART;
  const { top, foot } = SCENE;
  const deepest = yOf(EUTECTIC_C);
  return (
    <g>
      <path
        d={`M${pathOf(FREEZING)} H${left} Z`}
        fill={hue(BRINE_HUE)}
        fillOpacity={0.16}
        data-testid="ice-and-brine"
      />
      <rect
        x={left}
        y={deepest}
        width={right - left}
        height={yOf(coldest) - deepest}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} y1={deepest} x2={right} y2={deepest} stroke="currentColor" strokeOpacity={0.6} />
      <path d={`M${pathOf(SATURATED)}`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={`M${pathOf(FREEZING)}`} fill="none" stroke={hue(BRINE_HUE)} strokeWidth={2.4} />
      <text x={xOf(16.5)} y={yOf(-1.6)} fontSize={10} textAnchor="middle" className="fill-current">
        {c("brine")}
      </text>
      <text x={left + 6} y={yOf(-14.4)} fontSize={10} className="fill-current">
        {c("ice")}
      </text>
      <text x={left + 6} y={yOf(-16.2)} fontSize={10} className="fill-current">
        {c("ice_two")}
      </text>
      <text x={(left + right) / 2} y={yOf(-23.6)} fontSize={10} textAnchor="middle" className="fill-current">
        {c("solid")}
      </text>
      {[0, 10, 20, 30].map((percent) => (
        <text
          key={percent}
          x={xOf(percent)}
          y={foot + 14}
          fontSize={10}
          textAnchor={percent === 30 ? "end" : "middle"}
          className="fill-current"
        >
          {percent === 30 ? "30 %" : percent}
        </text>
      ))}
      <text x={right} y={foot + 30} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </g>
  );
}

/**
 * The glass with its ice, its brine and the salt that lies there; the thermometer;
 * and the diagram on the thermometer's scale, the brine in the glass a dot on the
 * freezing curve. Dashed, how strong the brine would be with everything melted and
 * dissolved: where the dot meets it, the ice is gone. It ends there, and begins below
 * the word at the top, or it would run through the fields' names.
 */
export function SceneView({ mix, shown }: { mix: Mix; shown: SaltIceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const all = (100 * mix.salt_g) / (ICE_G + mix.salt_g);
  const level = yOf(shown.celsius);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.saltice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glass mix={mix} shown={shown} />
      <Thermometer celsius={shown.celsius} />
      <Fields />
      {all > 0 && (
        <line
          x1={xOf(all)}
          y1={yOf(all > 9 ? -2.4 : 0)}
          x2={xOf(all)}
          y2={yOf(freezingC(Math.min(all, EUTECTIC_PERCENT)))}
          stroke="currentColor"
          strokeDasharray="3 4"
          data-testid="all"
        />
      )}
      {shown.percent !== null && (
        <circle
          cx={xOf(shown.percent)}
          cy={level}
          r={5.5}
          fill={hue(COLD_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
          data-testid="dot"
        />
      )}
    </svg>
  );
}

/** The two charts below the play. */
const PANEL = { width: 360, height: 230, left: 40, right: 346, top: 24, foot: 190 };

/** The measured curve and the straight line of the thin solutions, to the curve's end. */
export function LineView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const x = (percent: number) => left + (percent / 25) * (right - left);
  const y = (celsius: number) => top + (celsius / -25) * (foot - top);
  const line = Array.from({ length: 48 }, (_, i) => (EUTECTIC_PERCENT * i) / 47);
  const points = (rows: readonly (readonly [number, number])[]) =>
    rows.map(([percent, celsius]) => `${x(percent).toFixed(1)},${y(celsius).toFixed(1)}`).join(" ");
  const c = (key: string) => t(`experiments.saltice.line_view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.saltice.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {TICKS.map((tick) => (
        <text key={tick} x={left - 6} y={y(tick) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      {[0, 5, 10, 15, 20, 25].map((percent) => (
        <text key={percent} x={x(percent)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {percent}
        </text>
      ))}
      <text x={left - 6} y={top - 11} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
      <text x={right} y={foot + 32} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
      <polyline
        points={points(line.map((percent) => [percent, lineC(percent)] as const))}
        fill="none"
        stroke={hue(LINE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline points={points(FREEZING)} fill="none" stroke={hue(BRINE_HUE)} strokeWidth={2.4} />
      <line x1={left + 14} y1={foot - 34} x2={left + 38} y2={foot - 34} stroke={hue(BRINE_HUE)} strokeWidth={2.4} />
      <text x={left + 44} y={foot - 30.5} fontSize={10} className="fill-current">
        {c("measured")}
      </text>
      <line
        x1={left + 14}
        y1={foot - 16}
        x2={left + 38}
        y2={foot - 16}
        stroke={hue(LINE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={left + 44} y={foot - 12.5} fontSize={10} className="fill-current">
        {c("straight")}
      </text>
    </svg>
  );
}

const MOST_ICE = 60;
const celsiusOf = (fahrenheit: number) => (fahrenheit - 32) / 1.8;

/**
 * The trick's chart: what a gram of salt melts where the ground holds the
 * temperature, from the freezing curve, and a winter service's chart as dots;
 * grey, where the same source no longer calls salt effective.
 */
export function RoadView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const coldest = -22;
  const x = (celsius: number) => left + ((celsius - coldest) / -coldest) * (right - left);
  const y = (grams: number) => foot - (grams / MOST_ICE) * (foot - top);
  const warm = -1;
  const curve = Array.from({ length: 90 }, (_, i) => EUTECTIC_C + ((warm - EUTECTIC_C) * i) / 89);
  const c = (key: string) => t(`experiments.saltice.road_view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.saltice.view_road")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={top}
        width={x(celsiusOf(SERVICE_LEAST_F)) - left}
        height={foot - top}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 20, 40, 60].map((grams) => (
        <text key={grams} x={left - 6} y={y(grams) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {grams}
        </text>
      ))}
      <text x={left - 30} y={top - 11} fontSize={10} className="fill-current">
        {c("ice")}
      </text>
      {[-20, -15, -10, -5, 0].map((tick) => (
        <text key={tick} x={x(tick)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      <text x={right} y={foot + 32} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
      <text
        x={(left + x(celsiusOf(SERVICE_LEAST_F))) / 2}
        y={top + 18}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("slow")}
      </text>
      <polyline
        points={curve.map((celsius) => `${x(celsius).toFixed(1)},${y(icePerSalt(celsius)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BRINE_HUE)}
        strokeWidth={2.4}
      />
      {SERVICE_CHART.map(([fahrenheit, grams]) => (
        <circle
          key={fahrenheit}
          cx={x(celsiusOf(fahrenheit))}
          cy={y(grams)}
          r={4}
          fill={hue(LINE_HUE)}
          stroke="currentColor"
        />
      ))}
    </svg>
  );
}
