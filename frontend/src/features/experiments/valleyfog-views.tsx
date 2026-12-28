/**
 * The drawings of the valley's page: `ValleyView`, `ProfileChart` and `DaysChart`.
 *
 * Apart from `valleyfog-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `valleyfog-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/valleyfog.ts`); heights
 * are to scale, the valley's width, the houses, the hut, the sun and the moon are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { dewC, HOURS, HUT_M, RIM_M, temperatureC, type Air, type Setup } from "./simulate/valleyfog";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const WARM_HUE = 1;
const FOG = "rgb(150,158,168)";
const LAMP = "rgb(240,180,40)";
const TEXT = "fill-current";

/** Day or night, and how much of it is over, 0 to 1. */
export interface Time {
  day: boolean;
  way: number;
}

/** The scene in its own units, a fifth of one to a metre of height. */
const VIEW = { width: 360, height: 300, axis: 180, half: 165, floor: 264, rim: 64 } as const;
const heightAt = (z: number) => VIEW.floor - ((VIEW.floor - VIEW.rim) * z) / RIM_M;
const halfAt = (setup: Setup, z: number) =>
  VIEW.half * (setup.floor_share + ((1 - setup.floor_share) * Math.min(z, RIM_M)) / RIM_M);

/** The part of the valley between two heights, as a polygon's points. */
function between(setup: Setup, from: number, to: number): string {
  const [a, b] = [halfAt(setup, from), halfAt(setup, to)];
  const [y, top] = [heightAt(from).toFixed(1), heightAt(to).toFixed(1)];
  const x = (offset: number) => (VIEW.axis + offset).toFixed(1);
  return `${x(-a)},${y} ${x(a)},${y} ${x(b)},${top} ${x(-b)},${top}`;
}

/** The cold pool in ten sheets, the bluer the colder than in the evening. */
function ColdAir({ setup, air }: { setup: Setup; air: Air }) {
  const hue = useChartHue();
  return (
    <g fill={hue(COLD_HUE)}>
      {Array.from({ length: 10 }, (_, i) => {
        const [low, high] = [(air.depth_m * i) / 10, (air.depth_m * (i + 1)) / 10];
        const missing = temperatureC(0, low) - temperatureC(air.depth_m, low);
        return (
          <polygon
            key={i}
            points={between(setup, low, high)}
            fillOpacity={Math.min(0.75, 0.05 + missing / 20).toFixed(3)}
          />
        );
      })}
    </g>
  );
}

/** The sun or the moon on its way over the valley. */
function Light({ time }: { time: Time }) {
  const x = 30 + 300 * time.way;
  const y = 54 - 14 * Math.sin(Math.PI * time.way);
  if (time.day) return <circle cx={x} cy={y} r={9} fill={LAMP} />;
  return <path d={`M${x},${y - 8} a8,8 0 1 0 8,8 a6.5,6.5 0 0 1 -8,-8 Z`} fill="currentColor" />;
}

/** A house with its lower left corner at `x`, `y`. */
function House({ x, y }: { x: number; y: number }) {
  return <path d={`M${x},${y} v-8 l6,-5 l6,5 v8 Z`} fill="currentColor" />;
}

/** A temperature on a ground of its own, so that it can be read over fog and cold air. */
function Reading({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g>
      <rect x={x - 29} y={y - 13} width={58} height={17} rx={4} fill="var(--bg-surface-2)" fillOpacity={0.9} />
      <text x={x} y={y} textAnchor="middle" fontSize={13} fontWeight={600} className={TEXT}>
        {text}
      </text>
    </g>
  );
}

/** The valley from side to side: cold air and fog at the bottom, the village in them, the hut on the slope. */
export function ValleyView({ setup, air, time, when }: { setup: Setup; air: Air; time: Time; when: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const degrees = (value: number) => `${formatNumber(value, 1, locale)}\u00a0°C`;
  const { width, height, axis, half, floor, rim } = VIEW;
  const base = halfAt(setup, 0);
  const hut = axis + halfAt(setup, HUT_M);
  const lid = heightAt(air.depth_m);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.valleyfog.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {!time.day && <rect width={width} height={height} fill="currentColor" fillOpacity={0.12} />}
      <Light time={time} />
      <ColdAir setup={setup} air={air} />
      {[-24, -7, 11].map((x) => (
        <House key={x} x={axis + x} y={floor} />
      ))}
      <House x={hut - 3} y={heightAt(HUT_M)} />
      {air.fog_m > 0 && <polygon points={between(setup, 0, air.fog_m)} fill={FOG} fillOpacity={0.72} />}
      <path
        d={`M0,${height} V${rim} H${axis - half} L${axis - base},${floor} H${axis + base} L${axis + half},${rim} H${width} V${height} Z`}
        fill="currentColor"
        fillOpacity={0.22}
      />
      {air.depth_m >= 100 && (
        <g>
          <line
            x1={axis - halfAt(setup, air.depth_m)}
            x2={axis + halfAt(setup, air.depth_m)}
            y1={lid}
            y2={lid}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
          <Reading x={axis} y={lid - 6} text={degrees(air.lid_c)} />
        </g>
      )}
      <Reading x={hut - 48} y={heightAt(HUT_M)} text={degrees(air.hut_c)} />
      <Reading x={axis} y={floor + 20} text={degrees(air.floor_c)} />
      <text x={12} y={20} fontSize={13} fontWeight={600} className={TEXT}>
        {when}
      </text>
    </svg>
  );
}

/** One line of a legend above a chart. */
function Key({ y, text, colour, dash }: { y: number; text: string; colour: string; dash?: string }) {
  return (
    <g>
      <line x1={12} y1={y - 4} x2={36} y2={y - 4} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={43} y={y} fontSize={13} className={TEXT}>
        {text}
      </text>
    </g>
  );
}

const CHART = { width: 360, height: 300, left: 50, right: 344, top: 82, foot: 246 } as const;
const up = (z: number) => CHART.foot - ((CHART.foot - CHART.top) * z) / RIM_M;

/** The heights, which both charts have on the left. */
function Heights() {
  const locale = useLocale();
  return (
    <g fontSize={13} className={TEXT}>
      {[0, 200, 400, 600, 800, 1000].map((z) => (
        <g key={z}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={up(z)}
            y2={up(z)}
            stroke="currentColor"
            strokeOpacity={z === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={up(z) + 4} textAnchor="end">
            {formatNumber(z, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The marks along a chart's foot, and what they count. */
function Foot({ marks, at, title }: { marks: readonly number[]; at: (value: number) => number; title: string }) {
  const locale = useLocale();
  return (
    <g fontSize={13} className={TEXT} textAnchor="middle">
      {marks.map((mark) => (
        <g key={mark}>
          <line x1={at(mark)} x2={at(mark)} y1={CHART.foot} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={at(mark)} y={CHART.foot + 19}>
            {formatNumber(mark, 0, locale)}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 12}>
        {title}
      </text>
    </g>
  );
}

const WARMTH = [-10, 12] as const;
const across = (celsius: number) =>
  CHART.left + ((CHART.right - CHART.left) * (celsius - WARMTH[0])) / (WARMTH[1] - WARMTH[0]);

/** The air's temperature against height, now and in the evening, and its dew point: fog where it is colder than that. */
export function ProfileChart({ setup, air }: { setup: Setup; air: Air }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.valleyfog.chart.${key}`);
  const line = (at: (z: number) => number, heights: readonly number[]) =>
    heights.map((z) => `${across(at(z)).toFixed(1)},${up(z).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.valleyfog.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key y={20} text={w("now")} colour={hue(WARM_HUE)} />
      <Key y={39} text={w("evening")} colour="currentColor" dash="6 4" />
      <Key y={58} text={w("dew")} colour={hue(COLD_HUE)} dash="2 3" />
      {air.fog_m > 0 && (
        <rect
          x={CHART.left}
          width={CHART.right - CHART.left}
          y={up(air.fog_m)}
          height={CHART.foot - up(air.fog_m)}
          fill={FOG}
          fillOpacity={0.4}
        />
      )}
      <Heights />
      <Foot marks={[-10, -5, 0, 5, 10]} at={across} title={w("celsius")} />
      <g fill="none" strokeWidth={2.5}>
        <polyline points={line((z) => temperatureC(0, z), [0, RIM_M])} stroke="currentColor" strokeDasharray="6 4" />
        <polyline points={line((z) => dewC(setup, z), [0, RIM_M])} stroke={hue(COLD_HUE)} strokeDasharray="2 3" />
        <polyline points={line((z) => temperatureC(air.depth_m, z), [0, air.depth_m, RIM_M])} stroke={hue(WARM_HUE)} />
      </g>
      <circle cx={across(air.floor_c)} cy={up(0)} r={5} fill={hue(WARM_HUE)} />
      <circle cx={across(air.hut_c)} cy={up(HUT_M)} r={5} fill={hue(WARM_HUE)} />
    </svg>
  );
}

const along = (hours: number) => CHART.left + ((CHART.right - CHART.left) * hours) / HOURS[1];

/** The tops of the cold air and of the fog through three nights and days, the nights shaded, and where the clock is. */
export function DaysChart({ airs, nightH, hours }: { airs: readonly Air[]; nightH: number; hours: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.valleyfog.chart.${key}`);
  const course = (at: (air: Air) => number) =>
    airs.map((air, i) => `${along((HOURS[1] * i) / (airs.length - 1)).toFixed(1)},${up(at(air)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.valleyfog.view_days")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key y={20} text={w("lid")} colour={hue(COLD_HUE)} />
      <rect x={12} y={27} width={24} height={13} fill={FOG} />
      <text x={43} y={39} fontSize={13} className={TEXT}>
        {w("fog")}
      </text>
      <rect x={12} y={46} width={24} height={13} fill="currentColor" fillOpacity={0.15} />
      <text x={43} y={58} fontSize={13} className={TEXT}>
        {w("night")}
      </text>
      {[0, 24, 48].map((from) => (
        <rect
          key={from}
          x={along(from)}
          width={along(nightH) - along(0)}
          y={CHART.top}
          height={CHART.foot - CHART.top}
          fill="currentColor"
          fillOpacity={0.15}
        />
      ))}
      <polygon
        points={`${along(0)},${CHART.foot} ${course((air) => air.fog_m)} ${along(HOURS[1])},${CHART.foot}`}
        fill={FOG}
      />
      <Heights />
      <Foot marks={[0, 12, 24, 36, 48, 60, 72]} at={along} title={w("hours")} />
      <polyline points={course((air) => air.depth_m)} fill="none" stroke={hue(COLD_HUE)} strokeWidth={2.5} />
      <line
        x1={along(hours)}
        x2={along(hours)}
        y1={CHART.top}
        y2={CHART.foot}
        stroke={hue(WARM_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
