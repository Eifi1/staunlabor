/**
 * The drawings of the page of the bag that rusts to keep warm: `SceneView` (the bag with its grains of iron and the air
 * coming in), `TempChart` (its temperature over two days) and `PowerChart` (what it gives with little and with much air).
 *
 * Apart from `handwarmer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `handwarmer-sections.tsx` the text below it. Every number drawn is the port's (`simulate/handwarmer.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { course, moment, RUN_H, WARM_C, watts, type Bag, type Course } from "./simulate/handwarmer";
import { STAGE, VIEW_FRAME } from "./stage";

const HEAT_HUE = 3;
const AIR_HUE = 0;
const IRON = "#6f7a83";
const RUST = "#b4501e";

/** The scene in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 288 };
/** The bag, 13.5 by 10, and its grains, drawn far too big and far too few. */
const BAG = { x: 72, y: 56, width: 216, height: 160 };
const COLUMNS = 14;
const ROWS = 10;
const GRAINS = COLUMNS * ROWS;
/** How far the air's pairs of dots come, from the drawing's edge to the bag. */
const WAY = 50;
const PAIRS = 5;
/** How much iron rusts while a pair comes in, g: with it the pairs keep pace with the rusting. */
const G_PER_WAY = 2;

const share = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** The grains, each a little off its place in the grid, and how early it is drawn as rusted, 0 to 1. */
const GRAIN_LIST = Array.from({ length: GRAINS }, (_, i) => {
  const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
  return {
    x: BAG.x + 14 + (column * (BAG.width - 28)) / (COLUMNS - 1) + 3 * Math.sin(12.9 * i),
    y: BAG.y + 14 + (row * (BAG.height - 28)) / (ROWS - 1) + 3 * Math.cos(7.3 * i),
    // 51 shares no factor with 140: every place in the order comes once.
    rank: ((i * 51) % GRAINS) / GRAINS,
  };
});

/** Oxygen on its way to the bag, two dots a molecule, from both sides. */
function Air({ rustedG }: { rustedG: number }) {
  const hue = useChartHue();
  return (
    <g data-testid="air" fill={hue(AIR_HUE)}>
      {Array.from({ length: 2 * PAIRS }, (_, i) => {
        const left = i < PAIRS;
        const part = (rustedG / G_PER_WAY + i * 0.37) % 1;
        const x = left ? 12 + part * WAY : SCENE.width - 12 - part * WAY;
        const y = BAG.y + 20 + (i % PAIRS) * 30;
        return (
          <g key={i} fillOpacity={0.35 + 0.65 * part}>
            <circle cx={x - 2.6} cy={y} r={3.4} />
            <circle cx={x + 2.6} cy={y} r={3.4} />
          </g>
        );
      })}
    </g>
  );
}

/** The bag with its iron, grey or already brown; the warmer, the stronger the glow behind it. */
export function SceneView({
  bag,
  run,
  hours,
  shut,
}: {
  bag: Bag;
  run: Course;
  hours: number;
  /** Whether it is in the airtight bag now. */
  shut: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [celsius, ironG] = moment(run, hours);
  const rusted = 1 - ironG / bag.iron_g;
  const power = shut ? 0 : watts(bag, celsius, ironG);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const words: [number, number, "start" | "end", string][] = [
    [16, 26, "start", `${n(celsius, 1)}\u00a0°C`],
    [344, 26, "end", `${n(power, 1)}\u00a0W`],
    [16, 274, "start", t("experiments.handwarmer.scene.rusted", { n: n(100 * rusted, 0) })],
    [344, 274, "end", clockText(hours)],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.handwarmer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={BAG.x - 8}
        y={BAG.y - 8}
        width={BAG.width + 16}
        height={BAG.height + 16}
        rx={20}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.65 * share(celsius, 20, 80)}
      />
      {!shut && <Air rustedG={bag.iron_g - ironG} />}
      <rect {...BAG} rx={12} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} strokeDasharray="7 3" />
      {GRAIN_LIST.map((grain) => (
        <circle key={grain.rank} cx={grain.x} cy={grain.y} r={5} fill={grain.rank < rusted ? RUST : IRON} />
      ))}
      {shut && (
        <rect
          data-testid="airtight"
          x={BAG.x - 18}
          y={BAG.y - 16}
          width={BAG.width + 36}
          height={BAG.height + 32}
          rx={6}
          fill={hue(AIR_HUE)}
          fillOpacity={0.15}
          stroke={hue(AIR_HUE)}
          strokeWidth={3.5}
        />
      )}
      <g className="fill-current" fontSize={14}>
        {words.map(([x, y, anchor, text], i) => (
          <text key={`${x} ${y}`} x={x} y={y} textAnchor={anchor} fontWeight={i === 0 ? 600 : 400}>
            {text}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The clock in hours and minutes. */
function clockText(hours: number): string {
  const minutes = Math.round(60 * hours);
  return `${Math.floor(minutes / 60)}\u00a0h ${minutes % 60}\u00a0min`;
}

const CHART = { width: 340, height: 250, left: 34, right: 322, base: 204 };
/** Every tenth minute is drawn. */
const EACH = 20;

const across = (hours: number) => CHART.left + (hours / RUN_H) * (CHART.right - CHART.left);
const line = (values: readonly number[], up: (v: number) => number) =>
  values
    .flatMap((v, i) =>
      i % EACH === 0 ? [`${across((RUN_H * i) / (values.length - 1)).toFixed(1)},${up(v).toFixed(1)}`] : [],
    )
    .join(" ");

/** The frame of both charts: 48 hours across, a quantity up. */
function Frame({
  label,
  axis,
  top,
  ticks,
  up,
  children,
}: {
  label: string;
  axis: string;
  top: number;
  ticks: readonly number[];
  up: (v: number) => number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={left} y1={up(tick)} x2={right} y2={up(tick)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 6} y={up(tick) + 4} textAnchor="end">
              {formatNumber(tick, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 12, 24, 36, 48].map((hours) => (
          <g key={hours}>
            <line x1={across(hours)} y1={base} x2={across(hours)} y2={base + 4} stroke="currentColor" />
            <text x={across(hours)} y={base + 16} textAnchor="middle">
              {formatNumber(hours, 0, locale)}
            </text>
          </g>
        ))}
        <text x={8} y={16}>
          {axis}
        </text>
        <text x={right} y={CHART.height - 9} textAnchor="end">
          {t("experiments.handwarmer.chart.axis_hours")}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {children}
    </svg>
  );
}

const TEMP_TOP = 28;
const upC = (c: number, highest: number) => CHART.base - (c / highest) * (CHART.base - TEMP_TOP);

/** The bag's temperature over 48 h: what has been drawn in full, what comes faint, the hours in the airtight bag shaded. */
export function TempChart({ run, hours, seals }: { run: Course; hours: number; seals: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const highest = useMemo(() => 20 * Math.ceil(run.temps_c.reduce((most, c) => Math.max(most, c), 60) / 20), [run]);
  const points = useMemo(() => line(run.temps_c, (c) => upC(c, highest)), [run, highest]);
  const up = (c: number) => upC(c, highest);
  const shutTimes = seals.flatMap((from, i) => (i % 2 === 0 ? [[from, seals[i + 1] ?? hours]] : []));
  const [now] = moment(run, hours);
  const id = "handwarmer-past";
  return (
    <Frame
      label={t("experiments.handwarmer.view_temp")}
      axis={t("experiments.handwarmer.chart.axis_temp")}
      top={TEMP_TOP}
      ticks={Array.from({ length: highest / 20 + 1 }, (_, i) => 20 * i)}
      up={up}
    >
      <clipPath id={id}>
        <rect x={0} y={0} width={across(hours)} height={CHART.height} />
      </clipPath>
      {shutTimes.map(([from, to], i) => (
        <rect
          key={`${from} ${i}`}
          data-testid="shut-hours"
          x={across(from)}
          y={TEMP_TOP}
          width={Math.max(0, across(to) - across(from))}
          height={CHART.base - TEMP_TOP}
          fill={hue(AIR_HUE)}
          fillOpacity={0.2}
        />
      ))}
      <line
        x1={CHART.left}
        y1={up(WARM_C)}
        x2={CHART.right}
        y2={up(WARM_C)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline points={points} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={2} strokeOpacity={0.35} />
      <polyline points={points} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={2.8} clipPath={`url(#${id})`} />
      <circle cx={across(hours)} cy={up(now)} r={5} fill={hue(HEAT_HUE)} stroke="currentColor" />
    </Frame>
  );
}

/** Above the plot stand the curves' names, so that no curve runs through them. */
const POWER_TOP = 62;
const MOST_W = 4;
const upW = (w: number) => CHART.base - (w / MOST_W) * (CHART.base - POWER_TOP);
const DASHES = [undefined, "7 4", "2 3"] as const;

/** What the bag gives over 48 h with each of these airs, L/h: high and short, or low and long. */
export function PowerChart({ bag, airs }: { bag: Bag; airs: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () =>
      airs.map((air_l_h) => {
        const one = { ...bag, air_l_h };
        const run = course(one);
        return line(
          run.temps_c.map((c, i) => watts(one, c, run.irons_g[i])),
          upW,
        );
      }),
    [bag, airs],
  );
  return (
    <Frame
      label={t("experiments.handwarmer.view_trick")}
      axis={t("experiments.handwarmer.chart.axis_power")}
      top={POWER_TOP}
      ticks={[0, 1, 2, 3, 4]}
      up={upW}
    >
      {curves.map((points, i) => (
        <g key={airs[i]}>
          <polyline points={points} fill="none" stroke={hue(i)} strokeWidth={2.6} strokeDasharray={DASHES[i]} />
          <line
            x1={186}
            y1={12 + 15 * i}
            x2={212}
            y2={12 + 15 * i}
            stroke={hue(i)}
            strokeWidth={2.6}
            strokeDasharray={DASHES[i]}
          />
          <text x={218} y={16 + 15 * i} fontSize={11} className="fill-current">
            {t("experiments.handwarmer.chart.air", { l: formatNumber(airs[i], 1, locale) })}
          </text>
        </g>
      ))}
    </Frame>
  );
}
