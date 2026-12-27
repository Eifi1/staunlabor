/**
 * The drawings of the page of the power from the swell: `SceneView`, `TraceView`, `CaptureChart`.
 *
 * Apart from `wavepower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `wavepower-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/wavepower.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, heights, MOST_SWING_M, PERIOD_S, WIDE_M, type Buoy, type BuoyFigures } from "./simulate/wavepower";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wave wears the first hue, the buoy the second. */
const WAVE_HUE = 0;
const BUOY_HUE = 1;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The buoy hits its stops where the setting asks for more way than it has. */
const stopped = (metres: number) => Math.min(MOST_SWING_M, Math.max(-MOST_SWING_M, metres));

/** The scene in its own units, narrow so that its words are read on a phone: a metre is `metre` wide and deep, and what goes
 *  up and down is drawn `lift` a metre, twice as large; the still water at `water`, the buoy `free` out of it. The ground is 50 m
 *  down, too near for long waves: the caption says so. The sea goes on `beyond` both
 *  edges, for a frame wider than the scene. */
const SCENE = {
  width: 360,
  height: 296,
  middle: 180,
  water: 84,
  metre: 4,
  lift: 8,
  free: 20,
  generator: 264,
  beyond: 60,
};

/** The buoy in the wave from the side, its rope to the generator on the ground, and what each of them carries. */
export function SceneView({ buoy, shown, t: seconds }: { buoy: Buoy; shown: BuoyFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wavepower.scene.${key}`, o);
  const { width, height, middle, water, metre, lift, free, generator, beyond } = SCENE;
  const surface = Array.from({ length: (width + 2 * beyond) / 4 + 1 }, (_, n) => {
    const x = 4 * n - beyond;
    // A place further along the wave's way sees the crest later.
    const later = ((x - middle) / metre / shown.length_m) * buoy.period_s;
    return [x, water - lift * heights(buoy, seconds - later)[0]] as const;
  });
  const rise = -lift * stopped(heights(buoy, seconds)[1]);
  const half = (WIDE_M / 2) * metre;
  const deep = buoy.draft_m * metre;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.wavepower.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        data-testid="water"
        points={`${line(surface)} ${width + beyond},${height} ${-beyond},${height}`}
        fill={hue(WAVE_HUE)}
        fillOpacity={0.22}
      />
      <line x1={middle} y1={water + deep + rise} x2={middle} y2={generator} stroke="currentColor" strokeWidth={2} />
      <rect
        data-testid="buoy"
        x={middle - half}
        y={water - free + rise}
        width={2 * half}
        height={free + deep}
        rx={3}
        fill={hue(BUOY_HUE)}
        stroke="currentColor"
      />
      <polyline points={line(surface)} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.4} />
      <rect x={middle - 24} y={generator} width={48} height={22} rx={3} fill="currentColor" />
      <line x1={-beyond} y1={generator + 22} x2={width + beyond} y2={generator + 22} stroke="currentColor" />
      <g stroke="currentColor">
        <line x1={middle + 38} y1={water} x2={middle + 38} y2={water + deep} />
        <line x1={middle + 34} y1={water} x2={middle + 42} y2={water} />
        <line x1={middle + 34} y1={water + deep} x2={middle + 42} y2={water + deep} />
        <line x1={12} y1={48} x2={48} y2={48} />
        <path d="M42,44 L49,48 L42,52" fill="none" />
      </g>
      <g fontSize={12} className="fill-current">
        <text x={middle + 48} y={water + Math.max(deep / 2, 32) + 4}>
          {s("deep", { m: formatNumber(buoy.draft_m, 1, locale) })}
        </text>
        <text x={middle + 32} y={generator + 15}>
          {s("generator")}
        </text>
        <text x={10} y={18}>
          {s("crest")}
        </text>
        <text x={width - 10} y={18} textAnchor="end">
          {s("taken")}
        </text>
      </g>
      <g fontSize={14} fontWeight={600} className="fill-current">
        <text x={10} y={36}>
          {s("kw", { kw: formatNumber(shown.flux_kw, 1, locale) })}
        </text>
        <text x={width - 10} y={36} textAnchor="end">
          {shown.within ? s("kw", { kw: formatNumber(shown.power_kw, 1, locale) }) : "–"}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 40, right: 328, top: 30, base: 160 };

/** Words on a chart, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A line's sample and its name, above a chart. */
function Key({ x, stroke, children }: { x: number; stroke: string; children: ReactNode }) {
  return (
    <>
      <line x1={x} y1={11} x2={x + 14} y2={11} stroke={stroke} strokeWidth={2.6} />
      <Words x={x + 18} y={15}>
        {children}
      </Words>
    </>
  );
}

interface Axis {
  low: number;
  high: number;
  ticks: readonly number[];
}

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  across,
  up,
  name,
  draw,
}: {
  label: string;
  across: Axis;
  up: Axis;
  /** What stands along the axis below; the one at the side is in metres. */
  name: string;
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - across.low) / (across.high - across.low)) * (right - left);
  const y = (v: number) => base - ((v - up.low) / (up.high - up.low)) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {up.ticks.map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={8} y={15}>
        m
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {name}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** How many periods the trace shows, and in how many points. */
export const SHOWN = 2;
const POINTS = 200;

/** The water's height and the buoy's over two periods, and where the film is. */
export function TraceView({ buoy, t: seconds }: { buoy: Buoy; t: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const end = SHOWN * buoy.period_s;
  const ways = useMemo(() => {
    const rows = Array.from({ length: POINTS + 1 }, (_, n) => heights(buoy, (n / POINTS) * SHOWN * buoy.period_s));
    return [rows.map(([water]) => water), rows.map(([, float]) => stopped(float))];
  }, [buoy]);
  return (
    <Chart
      label={t("experiments.wavepower.view_trace")}
      across={{ low: 0, high: end, ticks: Array.from({ length: Math.floor(end / 4) + 1 }, (_, n) => 4 * n) }}
      up={{ low: -3.2, high: 3.2, ticks: [-3, -2, -1, 0, 1, 2, 3] }}
      name={t("experiments.wavepower.chart.axis_time")}
      draw={(x, y) => (
        <>
          <line
            x1={x(seconds)}
            y1={CHART.top}
            x2={x(seconds)}
            y2={CHART.base}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          {ways.map((way, k) => (
            <polyline
              key={k}
              data-testid={k === 0 ? "way-wave" : "way-buoy"}
              points={line(way.map((metres, n) => [x((n / POINTS) * end), y(metres)]))}
              fill="none"
              stroke={hue(k === 0 ? WAVE_HUE : BUOY_HUE)}
              strokeWidth={2.4}
            />
          ))}
          <Key x={40} stroke={hue(WAVE_HUE)}>
            {t("experiments.wavepower.chart.wave")}
          </Key>
          <Key x={190} stroke={hue(BUOY_HUE)}>
            {t("experiments.wavepower.chart.buoy")}
          </Key>
        </>
      )}
    />
  );
}

/** The trick's chart: a wave 1.5 m high, every tenth of a second of its period; the start's buoy and the one in step at 8 s. */
const PERIODS = Array.from({ length: 61 }, (_, n) => Math.min(PERIOD_S[1], PERIOD_S[0] + n / 10));
const DRAFTS = [13.8, 5];
const KEYS_X = [40, 146, 248];

/** The widest strip of crest each of two buoys can empty with its best brake, over the wave's period, under the limit. */
export const CaptureChart = memo(function CaptureChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => {
    const at = (period_s: number, draft_m: number) => {
      const buoy = { height_m: 1.5, period_s, draft_m, brake: 100 };
      return figures({ ...buoy, brake: figures(buoy).best_brake });
    };
    return [
      PERIODS.map((period) => at(period, DRAFTS[0]).most_m),
      ...DRAFTS.map((draft) => PERIODS.map((period) => at(period, draft).capture_m)),
    ];
  }, []);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.wavepower.chart.${key}`, o);
  const names = [
    c("limit"),
    ...DRAFTS.map((draft) => c("deep", { m: formatNumber(draft, draft % 1 ? 1 : 0, locale) })),
  ];
  const strokes = ["currentColor", hue(BUOY_HUE), hue(WAVE_HUE)];
  return (
    <Chart
      label={t("experiments.wavepower.view_capture")}
      across={{ low: PERIOD_S[0], high: PERIOD_S[1], ticks: [6, 7, 8, 9, 10, 11, 12] }}
      up={{ low: 0, high: 38, ticks: [0, 10, 20, 30] }}
      name={c("axis_period")}
      draw={(x, y) => (
        <>
          <line
            x1={CHART.left}
            y1={y(WIDE_M)}
            x2={CHART.right}
            y2={y(WIDE_M)}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          {curves.map((curve, k) => (
            <g key={names[k]}>
              <polyline
                points={line(curve.map((metres, n) => [x(PERIODS[n]), y(metres)]))}
                fill="none"
                stroke={strokes[k]}
                strokeWidth={2.4}
              />
              <Key x={KEYS_X[k]} stroke={strokes[k]}>
                {names[k]}
              </Key>
            </g>
          ))}
        </>
      )}
    />
  );
});
