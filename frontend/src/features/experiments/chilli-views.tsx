/**
 * The drawings of the chilli page: `GatesView`, `OpenChart`, `LikeChart`. The page (`chilli-page.tsx`) holds the state and the
 * play, `chilli-sections.tsx` the text below it. Every number drawn is the port's (`simulate/chilli.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CAPSAICIN_NM,
  likeC,
  MOUTH_C,
  openShare,
  TEMPERATURE_C,
  type ChilliFigures,
  type Mouth,
} from "./simulate/chilli";
import { STAGE, VIEW_FRAME } from "./stage";

const HOT_HUE = 2;

/** The scene in its own units: the thermometer at the left, two strips of membrane at the right. */
const SCENE = { width: 560, height: 300, title: 22, result: 286 };
const TUBE = { x: 100, half: 8, top: 46, bottom: 246, low: 15, high: 65, bulb: 14 };
const STRIP = { left: 238, right: 546, thick: 34, first: 110, second: 216, start: 262, pitch: 29, per: 10 };
/** The channels drawn, and how much capsaicin a dot stands for, nmol/L. */
const DRAWN = 20;
const NM_A_DOT = 5;

/** Where a temperature stands on the thermometer. */
const tubeY = (celsius: number) =>
  TUBE.bottom - ((celsius - TUBE.low) / (TUBE.high - TUBE.low)) * (TUBE.bottom - TUBE.top);

/** The thermometer: filled to the mouth's temperature, a mark where the chilli puts it. */
function Thermometer({ mouth, now }: { mouth: Mouth; now: ChilliFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.chilli.scene.${key}`, o);
  const y = tubeY(mouth.temperature_c);
  const like = tubeY(now.like_c);
  const right = TUBE.x + TUBE.half;
  return (
    <g>
      {[20, 30, 40, 50, 60].map((celsius) => (
        <g key={celsius}>
          <line
            x1={TUBE.x - TUBE.half - 8}
            y1={tubeY(celsius)}
            x2={TUBE.x - TUBE.half}
            y2={tubeY(celsius)}
            stroke="currentColor"
          />
          <text
            x={TUBE.x - TUBE.half - 12}
            y={tubeY(celsius) + 4}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {celsius}
          </text>
        </g>
      ))}
      <rect
        x={TUBE.x - TUBE.half}
        y={TUBE.top - 8}
        width={2 * TUBE.half}
        height={TUBE.bottom - TUBE.top + 14}
        rx={TUBE.half}
        fill="none"
        stroke="currentColor"
      />
      <rect
        x={TUBE.x - TUBE.half + 3}
        y={y}
        width={2 * TUBE.half - 6}
        height={TUBE.bottom - y + 8}
        fill="currentColor"
        fillOpacity={0.6}
      />
      <circle cx={TUBE.x} cy={TUBE.bottom + 12} r={TUBE.bulb} fill="currentColor" fillOpacity={0.6} />
      <line x1={right} y1={y} x2={right + 10} y2={y} stroke="currentColor" strokeWidth={2} />
      <text x={right + 14} y={y + 5} fontSize={14} className="fill-current">
        {s("degrees", { t: formatNumber(mouth.temperature_c, 0, locale) })}
      </text>
      {mouth.capsaicin_nm > 0 && (
        <g>
          <path d={`M${right + 1},${like} l10,-5 v10 z`} fill={hue(HOT_HUE)} />
          {/* Close to the mouth's own mark the words move up, so that both can be read. */}
          <text x={right + 14} y={Math.min(like, y - 17) + 5} fontSize={14} fontWeight={600} className="fill-current">
            {s("like", { t: formatNumber(now.like_c, 0, locale) })}
          </text>
        </g>
      )}
    </g>
  );
}

/** One channel in the membrane, shut or with a gap through which an ion passes. */
function Gate({ x, y, open }: { x: number; y: number; open: boolean }) {
  const hue = useChartHue();
  const [top, height] = [y - STRIP.thick / 2 - 5, STRIP.thick + 10];
  if (!open) return <rect x={x - 8} y={top} width={16} height={height} rx={4} fill="currentColor" fillOpacity={0.75} />;
  return (
    <g fill={hue(HOT_HUE)}>
      <rect x={x - 6} y={top} width={12} height={height} fill="var(--bg-surface-2)" />
      <rect x={x - 12} y={top} width={7} height={height} rx={3} />
      <rect x={x + 5} y={top} width={7} height={height} rx={3} />
      <circle cx={x} cy={y} r={2.6} fill="currentColor" />
    </g>
  );
}

/** The mouth's thermometer and twenty of its heat channels, as many open as the model says. */
export function GatesView({ mouth, now }: { mouth: Mouth; now: ChilliFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.chilli.scene.${key}`, o);
  const open = Math.round(now.open * DRAWN);
  const dots = Math.round(mouth.capsaicin_nm / NM_A_DOT);
  const spot = (k: number) => ({
    x: STRIP.start + (k % STRIP.per) * STRIP.pitch,
    y: k < STRIP.per ? STRIP.first : STRIP.second,
  });
  // Seven has no factor in common with twenty: the open ones lie scattered, and one more never shuts another.
  const scattered = (k: number) => (k * 7) % DRAWN;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.chilli.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Thermometer mouth={mouth} now={now} />
      {[STRIP.first, STRIP.second].map((y) => (
        <rect
          key={y}
          x={STRIP.left}
          y={y - STRIP.thick / 2}
          width={STRIP.right - STRIP.left}
          height={STRIP.thick}
          fill="currentColor"
          fillOpacity={0.2}
        />
      ))}
      {Array.from({ length: DRAWN }, (_, k) => (
        <Gate key={k} {...spot(k)} open={scattered(k) < open} />
      ))}
      {Array.from({ length: dots }, (_, k) => {
        const { x, y } = spot(scattered(k));
        return <circle key={k} cx={x} cy={y - STRIP.thick / 2 - 15} r={4.5} fill={hue(HOT_HUE)} />;
      })}
      <g fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        <text x={TUBE.x + 10} y={SCENE.title}>
          {s("mouth")}
        </text>
        <text x={(STRIP.left + STRIP.right) / 2} y={SCENE.title}>
          {s("channels")}
        </text>
        <text x={(STRIP.left + STRIP.right) / 2} y={SCENE.result}>
          {s("open", { n: String(open), all: String(DRAWN) })}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 200, left: 40, right: 306, top: 24, base: 160 };
const AXIS_TITLE_Y = CHART.height - 7;

const chartX = (value: number, [low, high]: readonly [number, number]) =>
  CHART.left + ((value - low) / (high - low)) * (CHART.right - CHART.left);

const chartY = (value: number, [low, high]: readonly [number, number]) =>
  CHART.base - ((value - low) / (high - low)) * (CHART.base - CHART.top);

const line = (points: (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A chart's axes with their marks and titles. */
function Axes({
  across,
  up,
  marks,
  heights,
  titles,
}: {
  across: readonly [number, number];
  up: readonly [number, number];
  marks: number[];
  heights: number[];
  titles: [string, string];
}) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {heights.map((value) => (
        <text key={value} x={CHART.left - 5} y={chartY(value, up) + 3} textAnchor="end">
          {value}
        </text>
      ))}
      {marks.map((value) => (
        <g key={value}>
          <line
            x1={chartX(value, across)}
            y1={CHART.base}
            x2={chartX(value, across)}
            y2={CHART.base + 4}
            stroke="currentColor"
          />
          <text x={chartX(value, across)} y={CHART.base + 15} textAnchor="middle">
            {value}
          </text>
        </g>
      ))}
      <text x={4} y={13}>
        {titles[0]}
      </text>
      <text x={CHART.right} y={AXIS_TITLE_Y} textAnchor="end">
        {titles[1]}
      </text>
    </g>
  );
}

const PER_CENT = [0, 100] as const;
const DEGREES = Array.from(
  { length: 2 * (TEMPERATURE_C[1] - TEMPERATURE_C[0]) + 1 },
  (_, k) => TEMPERATURE_C[0] + k / 2,
);

/** How many channels stand open over the temperature, with and without chilli: the same curve, moved to the left. */
export function OpenChart({ mouth, now }: { mouth: Mouth; now: ChilliFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chilli.chart.${key}`);
  const x = (celsius: number) => chartX(celsius, TEMPERATURE_C);
  const y = (share: number) => chartY(100 * share, PER_CENT);
  const curve = (capsaicin: number) =>
    line(DEGREES.map((celsius) => [x(celsius), y(openShare(celsius, mouth.voltage_mv, capsaicin))] as const));
  const [here, height] = [x(mouth.temperature_c), y(now.open)];
  const seen = now.like_c <= TEMPERATURE_C[1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chilli.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={TEMPERATURE_C}
        up={PER_CENT}
        marks={[20, 25, 30, 35, 40, 45]}
        heights={[0, 50, 100]}
        titles={[c("open"), c("temperature")]}
      />
      <polyline points={curve(0)} fill="none" stroke="currentColor" strokeDasharray="4 3" strokeWidth={1.5} />
      <polyline points={curve(mouth.capsaicin_nm)} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2} />
      {mouth.capsaicin_nm > 0 && (
        <g stroke="currentColor">
          <line x1={here} y1={height} x2={seen ? x(now.like_c) : CHART.right} y2={height} strokeOpacity={0.5} />
          {seen && <circle cx={x(now.like_c)} cy={height} r={3.6} fill="var(--bg-surface-2)" strokeWidth={1.6} />}
        </g>
      )}
      <circle cx={here} cy={height} r={4.5} fill={hue(HOT_HUE)} />
      <g fontSize={9} className="fill-current">
        <line x1={50} y1={29} x2={66} y2={29} stroke={hue(HOT_HUE)} strokeWidth={2} />
        <text x={71} y={32}>
          {c("with")}
        </text>
        <line x1={50} y1={41} x2={66} y2={41} stroke="currentColor" strokeDasharray="4 3" />
        <text x={71} y={44}>
          {c("without")}
        </text>
      </g>
    </svg>
  );
}

const LIKE_C = [35, 60] as const;
/** The trick's chart stands at the page's start: its voltage, and the capsaicin its dot marks. */
const START = { voltage: -60, capsaicin: 10 };

/** What temperature the capsaicin stands for in a mouth of 37 °C: steep at first, then ever flatter. */
export function LikeChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (capsaicin: number) => chartX(capsaicin, CAPSAICIN_NM);
  const y = (celsius: number) => chartY(celsius, LIKE_C);
  const curve = useMemo(
    () => Array.from({ length: 101 }, (_, k) => [k, likeC(MOUTH_C, START.voltage, k)] as const),
    [],
  );
  const like = likeC(MOUTH_C, START.voltage, START.capsaicin);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chilli.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={CAPSAICIN_NM}
        up={LIKE_C}
        marks={[0, 25, 50, 75, 100]}
        heights={[40, 50, 60]}
        titles={[t("experiments.chilli.chart.like"), t("experiments.chilli.chart.capsaicin")]}
      />
      <g stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 4">
        <line x1={CHART.left} y1={y(like)} x2={x(START.capsaicin)} y2={y(like)} />
        <line x1={x(START.capsaicin)} y1={y(like)} x2={x(START.capsaicin)} y2={CHART.base} />
      </g>
      <polyline
        points={line(curve.map(([capsaicin, celsius]) => [x(capsaicin), y(celsius)] as const))}
        fill="none"
        stroke={hue(HOT_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(START.capsaicin)} cy={y(like)} r={4.5} fill={hue(HOT_HUE)} />
    </svg>
  );
}
