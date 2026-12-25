/**
 * The drawings of the fogged glass: `SceneView` (the glasses or the mirror with the fog, and beside them how much water
 * air can hold), `CourseView` (the glass warming, the wet time drawn thick) and `LifeView` (how long the fog lasts over
 * the room's humidity).
 *
 * Apart from `fogmirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fogmirror-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/fogmirror.ts`); how dense the fog looks is this file's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, waterGKg, type FogmirrorFigures, type Setup, type Thing } from "./simulate/fogmirror";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const OUTSIDE_HUE = 2;

/** Words over a drawing's lines keep a rim of the ground's colour. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The scene in its own units: the glass on the left, the chart of the air's water on the right. */
const SCENE = { width: 450, height: 292 };
const GLASS = { cx: 100, cy: 108 };
const LENS = { r: 40, apart: 48 };
const MIRROR = { width: 118, height: 158 };
const CHART = { left: 232, right: 438, top: 26, foot: 236 };
const LOWEST_C = -15;
const HIGHEST_C = 30;
const MOST_G = 28;
const xOf = (celsius: number) =>
  CHART.left + ((celsius - LOWEST_C) / (HIGHEST_C - LOWEST_C)) * (CHART.right - CHART.left);
const yOf = (grams: number) => CHART.foot - (grams / MOST_G) * (CHART.foot - CHART.top);

/** The most the air can hold, from the coldest to the warmest. */
const CURVE = Array.from({ length: 46 }, (_, i) => {
  const celsius = LOWEST_C + i;
  return `${xOf(celsius).toFixed(1)},${yOf(waterGKg(celsius, 100)).toFixed(1)}`;
}).join(" L");

/** Where the droplets sit in a disc of radius 1, by the golden angle, and in which order they appear. */
const DROPS = Array.from({ length: 70 }, (_, i) => {
  const k = (i * 37) % 70;
  const r = 0.94 * Math.sqrt((k + 0.5) / 70);
  const a = k * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a), 1.2 + ((i * 13) % 5) * 0.35] as const;
});

/** How dense the fog looks for this film, 0 to 1: a thousandth of a millimetre hides nearly all. */
const density = (film: number) => 1 - Math.exp(-film / 0.4);

/** The fog on a face, an ellipse's or a frame's: a veil and droplets. */
function Droplets({ cx, cy, rx, ry, film }: { cx: number; cy: number; rx: number; ry: number; film: number }) {
  const hue = useChartHue();
  const shown = Math.round(density(film) * DROPS.length);
  return (
    <g fill={hue(WATER_HUE)} fillOpacity={0.55}>
      {DROPS.slice(0, shown).map(([x, y, r]) => (
        <circle key={`${x}`} cx={cx + x * rx} cy={cy + y * ry} r={r} />
      ))}
    </g>
  );
}

/** What one sees through the glasses: a letter for each eye, hidden as they fog. */
function Glasses({ film }: { film: number }) {
  return (
    <g>
      {(["A", "B"] as const).map((letter, i) => {
        const cx = GLASS.cx + (i === 0 ? -LENS.apart : LENS.apart);
        return (
          <g key={letter}>
            <text x={cx} y={GLASS.cy + 14} fontSize={40} fontWeight={600} textAnchor="middle" className="fill-current">
              {letter}
            </text>
            <circle cx={cx} cy={GLASS.cy} r={LENS.r} fill="var(--bg-surface-2)" fillOpacity={0.94 * density(film)} />
            <Droplets cx={cx} cy={GLASS.cy} rx={LENS.r} ry={LENS.r} film={film} />
            <circle cx={cx} cy={GLASS.cy} r={LENS.r} fill="none" stroke="currentColor" strokeWidth={3} />
          </g>
        );
      })}
      <path
        d={`M${GLASS.cx - 9},${GLASS.cy - 6} Q${GLASS.cx},${GLASS.cy - 15} ${GLASS.cx + 9},${GLASS.cy - 6}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
    </g>
  );
}

/** The mirror with a face in it. */
function Mirror({ film }: { film: number }) {
  const { cx, cy } = GLASS;
  const frame = {
    x: cx - MIRROR.width / 2,
    y: cy - MIRROR.height / 2,
    width: MIRROR.width,
    height: MIRROR.height,
    rx: 8,
  };
  return (
    <g>
      <g fill="none" stroke="currentColor" strokeWidth={2.5}>
        <circle cx={cx} cy={cy - 8} r={32} />
        <path d={`M${cx - 14},${cy + 4} Q${cx},${cy + 16} ${cx + 14},${cy + 4}`} />
        <path d={`M${cx - 44},${cy + 72} Q${cx - 40},${cy + 34} ${cx},${cy + 34} T${cx + 44},${cy + 72}`} />
      </g>
      <circle cx={cx - 11} cy={cy - 14} r={3} className="fill-current" />
      <circle cx={cx + 11} cy={cy - 14} r={3} className="fill-current" />
      <rect {...frame} fill="var(--bg-surface-2)" fillOpacity={0.94 * density(film)} />
      <Droplets cx={cx} cy={cy} rx={MIRROR.width / 2} ry={MIRROR.height / 2} film={film} />
      <rect {...frame} fill="none" stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** The chart's ground: what air can hold, and above it what is too much. */
function Ground() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  return (
    <g>
      <path d={`M${CURVE} L${right},${top} H${left} Z`} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      <path d={`M${CURVE}`} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.4} />
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 5, 10, 15, 20, 25].map((grams) => (
        <text key={grams} x={left - 5} y={yOf(grams) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {grams}
        </text>
      ))}
      <text x={left - 5} y={top - 12} fontSize={10} textAnchor="middle" className="fill-current">
        g/kg
      </text>
      {[-10, 0, 10, 20, 30].map((celsius) => (
        <text
          key={celsius}
          x={xOf(celsius)}
          y={foot + 14}
          fontSize={10}
          textAnchor={celsius === 30 ? "end" : "middle"}
          className="fill-current"
        >
          {celsius === 30 ? "30 °C" : `${celsius}`.replace("-", "−")}
        </text>
      ))}
      <text x={(left + right) / 2} y={foot + 29} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.fogmirror.scene.axis")}
      </text>
    </g>
  );
}

/** The marks' shapes: the room a dot, the glass a square, the air outside a triangle. */
function Mark({ kind, x, y }: { kind: "room" | "glass" | "outside"; x: number; y: number }) {
  const hue = useChartHue();
  if (kind === "room") return <circle cx={x} cy={y} r={5} className="fill-current" />;
  if (kind === "glass") return <rect x={x - 4.5} y={y - 4.5} width={9} height={9} className="fill-current" />;
  return <path d={`M${x},${y - 6} l5.5,10 h-11 Z`} fill={hue(OUTSIDE_HUE)} stroke="currentColor" />;
}

/** The room's air drawn left to its dew point, the glass, and the air from outside brought to the room's temperature. */
function Airs({ setup, shown }: { setup: Setup; shown: FogmirrorFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const room = { x: xOf(setup.room_c), y: yOf(shown.water_g_kg) };
  const glassX = xOf(shown.glass_c);
  const holds = waterGKg(shown.glass_c, 100);
  const over = holds < shown.water_g_kg;
  const outsideY = yOf(shown.outside_g_kg);
  const reach = Math.min(room.x, glassX, xOf(Math.max(shown.dew_c, LOWEST_C)));
  return (
    <g>
      <line
        x1={xOf(setup.outside_c)}
        y1={outsideY}
        x2={room.x}
        y2={outsideY}
        stroke={hue(OUTSIDE_HUE)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <line x1={reach} y1={room.y} x2={Math.max(room.x, glassX)} y2={room.y} stroke="currentColor" strokeWidth={1.6} />
      <line x1={glassX} y1={room.y} x2={glassX} y2={CHART.foot} stroke="currentColor" strokeDasharray="2 3" />
      {over && (
        <line
          x1={glassX}
          y1={room.y}
          x2={glassX}
          y2={yOf(holds)}
          stroke={hue(WATER_HUE)}
          strokeWidth={6}
          data-testid="excess"
        />
      )}
      {shown.dew_c >= LOWEST_C && (
        <circle
          cx={xOf(shown.dew_c)}
          cy={room.y}
          r={5}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
          data-testid="dew"
        />
      )}
      <Mark kind="outside" x={xOf(setup.outside_c)} y={outsideY} />
      <Mark kind="glass" x={glassX} y={yOf(Math.min(holds, shown.water_g_kg))} />
      <Mark kind="room" x={room.x} y={room.y} />
      {(["room", "glass", "outside"] as const).map((kind, i) => (
        <g key={kind}>
          <Mark kind={kind} x={CHART.left - 6 + i * 72} y={CHART.foot + 45} />
          <text x={CHART.left + 4 + i * 72} y={CHART.foot + 48.5} fontSize={11} className="fill-current">
            {t(`experiments.fogmirror.scene.${kind}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

const THINGS: Record<Thing, typeof Glasses> = { glasses: Glasses, mirror: Mirror };

/** The glass with its fog, its temperature and its water, and beside it the water the air can hold. */
export function SceneView({ setup, shown }: { setup: Setup; shown: FogmirrorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const Drawn = THINGS[setup.thing];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fogmirror.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g data-testid="glass" data-film={shown.film_g_m2.toFixed(3)}>
        <Drawn film={shown.film_g_m2} />
      </g>
      <text x={GLASS.cx} y={224} fontSize={20} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.glass_c, 1, locale)} °C`}
      </text>
      <text x={GLASS.cx} y={246} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.fogmirror.scene.film", { n: formatNumber(shown.film_g_m2, 2, locale) })}
      </text>
      <Ground />
      <Airs setup={setup} shown={shown} />
      <text x={CHART.left + 8} y={CHART.top + 16} fontSize={11} className="fill-current" style={HALO}>
        {t("experiments.fogmirror.scene.wet")}
      </text>
    </svg>
  );
}

/** The charts below: their frame. */
const PANEL = { width: 360, height: 226, left: 40, right: 346, top: 26, foot: 186 };
/** The minutes between two marks on the time's axis: the first that gives at most six. */
const TICKS_MIN = [1, 2, 5, 10, 20, 30, 60];

/** The glass warming, thick while it is wet; dashed the room's dew point; the dot is the moment shown. */
export function CourseView({ seconds, shown }: { seconds: number; shown: FogmirrorFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const last = shown.end_s / 60;
  const step = TICKS_MIN.find((s) => last / s <= 6) ?? 60;
  const x = (s: number) => left + (s / shown.end_s) * (right - left);
  const y = (celsius: number) => top + ((HIGHEST_C - celsius) / (HIGHEST_C - LOWEST_C)) * (foot - top);
  const path = (rows: FogmirrorFigures["course"]) =>
    rows.map(([s, celsius]) => `${x(s).toFixed(1)},${y(celsius).toFixed(1)}`).join(" ");
  const wetTill = shown.clear_s ?? (shown.stage === "clear" ? 0 : shown.end_s);
  const wet = shown.course.filter(([s]) => s <= wetTill);
  const dewY = y(shown.dew_c);
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.fogmirror.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[-10, 0, 10, 20, 30].map((celsius) => (
        <text key={celsius} x={left - 6} y={y(celsius) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {`${celsius}`.replace("-", "−")}
        </text>
      ))}
      <text x={left - 6} y={top - 12} fontSize={10} textAnchor="end" className="fill-current">
        °C
      </text>
      {Array.from({ length: Math.floor(last / step) + 1 }, (_, i) => i * step).map((minutes) => (
        <text
          key={minutes}
          x={x(minutes * 60)}
          y={foot + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {minutes}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.fogmirror.course.axis")}
      </text>
      {wetTill > 0 && (
        <polyline
          points={path(wet)}
          fill="none"
          stroke={hue(WATER_HUE)}
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
          data-testid="wet"
        />
      )}
      <polyline points={path(shown.course)} fill="none" stroke="currentColor" strokeWidth={2} />
      {shown.dew_c >= LOWEST_C && (
        <g>
          <line x1={left} y1={dewY} x2={right} y2={dewY} stroke="currentColor" strokeDasharray="4 4" />
          <text
            x={right}
            // Under its line, for the glass ends above it; over it where the axis would be in the way.
            y={shown.dew_c < -8 ? dewY - 6 : dewY + 13}
            fontSize={10}
            textAnchor="end"
            className="fill-current"
            style={HALO}
          >
            {t("experiments.fogmirror.course.dew")}
          </text>
        </g>
      )}
      <circle
        cx={x(Math.min(seconds, shown.end_s))}
        cy={y(shown.glass_c)}
        r={5}
        className="fill-current"
        data-testid="now"
      />
    </svg>
  );
}

/** The life's chart: glasses at 0 °C in a room at 21 °C, from 10 to 80 % humidity, up to 16 minutes. */
const LIFE = { from: 10, to: 80, most_min: 16, mark: 50 };
const COLD: Setup = {
  thing: "glasses",
  room_c: 21,
  humidity_pct: LIFE.mark,
  surface_c: 0,
  outside_c: 0,
  outside_pct: 80,
  seconds: 0,
};
const lifeMin = (humidity: number) => (figures({ ...COLD, humidity_pct: humidity }).clear_s ?? 0) / 60;

/** How long the fog lasts, over the room's humidity: none below a threshold, then longer and longer. */
export function LifeView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = PANEL;
  const rows = useMemo(
    () => Array.from({ length: LIFE.to - LIFE.from + 1 }, (_, i) => [LIFE.from + i, lifeMin(LIFE.from + i)] as const),
    [],
  );
  const x = (humidity: number) => left + ((humidity - LIFE.from) / (LIFE.to - LIFE.from)) * (right - left);
  const y = (minutes: number) => foot - (minutes / LIFE.most_min) * (foot - top);
  const marked = rows[LIFE.mark - LIFE.from];
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.fogmirror.view_life")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 4, 8, 12, 16].map((minutes) => (
        <text key={minutes} x={left - 6} y={y(minutes) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {minutes}
        </text>
      ))}
      <text x={left - 6} y={top - 12} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.fogmirror.life.minutes")}
      </text>
      {[10, 20, 30, 40, 50, 60, 70, 80].map((humidity) => (
        <text key={humidity} x={x(humidity)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {humidity}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.fogmirror.life.axis")}
      </text>
      <polyline
        points={rows.map(([humidity, minutes]) => `${x(humidity).toFixed(1)},${y(minutes).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={x(marked[0])} cy={y(marked[1])} r={5} className="fill-current" />
    </svg>
  );
}
