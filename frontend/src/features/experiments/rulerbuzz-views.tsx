/**
 * The drawings of the page of the ruler on the table's edge: `SceneView`, `TraceView`, `ToneChart`.
 *
 * Apart from `rulerbuzz-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rulerbuzz-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/rulerbuzz.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  LENGTH_CM,
  MATERIALS,
  shapeOf,
  swing,
  type Material,
  type Motion,
  type Ruler,
  type RulerFigures,
} from "./simulate/rulerbuzz";
import { STAGE, VIEW_FRAME } from "./stage";

/** The ruler as set wears the first hue, the one half as long the second. */
const WHOLE_HUE = 0;
const HALF_HUE = 1;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, narrow so that its words are read on a phone: two tables one above the other, their edges at
 *  `edge`; a centimetre is `cm` wide; the tip swings `most` far, or `steepest` of a short ruler's length. */
const SCENE = { width: 360, height: 226, edge: 132, cm: 8.4, most: 20, steepest: 0.28, points: 40 };
const ROWS = { whole: 68, half: 172 };
const TABLE = { height: 34, behind: 100 };

/** A ruler's shape at the drawing's points. */
const sampled = (shape: (along: number) => number) =>
  Array.from({ length: SCENE.points + 1 }, (_, n) => shape(n / SCENE.points));

/** As many decimals as a length needs, two at most: 15, 7.5, 7.25. */
const digitsOf = (v: number) => [0, 1].find((n) => Math.abs(v * 10 ** n - Math.round(v * 10 ** n)) < 1e-6) ?? 2;

/** One ruler on its table, the finger on it, and its tone. */
function Row({
  y,
  lengthCm,
  gapCm,
  motion,
  tip,
  hue,
  name,
}: {
  y: number;
  lengthCm: number;
  gapCm: number;
  motion: Motion;
  tip: number;
  hue: string;
  name: "whole" | "half";
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { edge, cm } = SCENE;
  const finger = edge - gapCm * cm;
  const reach = (lengthCm + gapCm) * cm;
  const high = Math.min(SCENE.most, SCENE.steepest * lengthCm * cm);
  const shapes = useMemo(
    () => [true, false].map((above) => sampled(shapeOf(lengthCm, gapCm, above))),
    [lengthCm, gapCm],
  );
  const shape = shapes[tip > 0 ? 0 : 1];
  const points = shape.map((w, n) => [finger + (reach * n) / SCENE.points, y - 2 - w * tip * high] as const);
  return (
    <>
      <rect x={0} y={y} width={edge} height={TABLE.height} fill="currentColor" fillOpacity={0.18} />
      <line x1={0} y1={y} x2={edge} y2={y} stroke="currentColor" />
      <line x1={edge} y1={y} x2={edge} y2={y + TABLE.height} stroke="currentColor" />
      <text x={10} y={y + 22} fontSize={12} className="fill-current">
        {t("experiments.rulerbuzz.scene.table")}
      </text>
      <line
        x1={edge + 4}
        y1={y - 2}
        x2={edge + lengthCm * cm}
        y2={y - 2}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="3 4"
      />
      <polyline
        data-testid={`ruler-${name}`}
        points={line([[edge - TABLE.behind, y - 2], ...points])}
        fill="none"
        stroke={hue}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        data-testid={`finger-${name}`}
        d={`M${finger - 7},${y - 26} V${y - 11} A7,7 0 0 0 ${finger + 7},${y - 11} V${y - 26}`}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      <text x={finger - 13} y={y - 14} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.rulerbuzz.scene.finger")}
      </text>
      <text x={SCENE.width - 8} y={y - 42} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.rulerbuzz.scene.tone", {
          long: formatNumber(lengthCm, digitsOf(lengthCm), locale),
          hz: formatNumber(motion.tone_hz, 1, locale),
        })}
      </text>
    </>
  );
}

/** Two rulers from the side, plucked together: the one as set, and below it one that hangs over half as far. */
export function SceneView({ ruler, shown, t: seconds }: { ruler: Ruler; shown: RulerFigures; t: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rulerbuzz.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Row
        y={ROWS.whole}
        lengthCm={ruler.length_cm}
        gapCm={ruler.gap_cm}
        motion={shown.whole}
        tip={swing(shown.whole, seconds)}
        hue={hue(WHOLE_HUE)}
        name="whole"
      />
      <Row
        y={ROWS.half}
        lengthCm={ruler.length_cm / 2}
        gapCm={ruler.gap_cm}
        motion={shown.half}
        tip={swing(shown.half, seconds)}
        hue={hue(HALF_HUE)}
        name="half"
      />
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 44, right: 328, top: 30, base: 160 };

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
  digits: number;
}

/** A chart's frame, its ticks and names, and what `draw` puts in. */
function Chart({
  label,
  across,
  up,
  names,
  draw,
}: {
  label: string;
  across: Axis;
  up: Axis;
  /** What stands along the axes: across below, up above. */
  names: { across: string; up: string };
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
            {formatNumber(v, up.digits, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, across.digits, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={15}>
        {names.up}
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {names.across}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** How many swings of the long ruler the trace shows, and in how many points. */
const SHOWN = 2;
const POINTS = 480;
/** The round steps of its time axis, ms. */
const STEPS_MS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];

/** The tips' ways over the first two swings of the long ruler. */
export function TraceView({ shown }: { shown: RulerFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rulerbuzz.chart.${key}`);
  const end = (1000 * SHOWN) / shown.whole.tone_hz;
  const step = STEPS_MS.find((each) => end / each <= 6) ?? 500;
  const ways = useMemo(
    () =>
      [shown.whole, shown.half].map((motion) =>
        Array.from({ length: POINTS + 1 }, (_, n) => swing(motion, (n / POINTS) * (end / 1000))),
      ),
    [shown, end],
  );
  const most = Math.max(1, ...ways.flat());
  return (
    <Chart
      label={t("experiments.rulerbuzz.view_trace")}
      across={{
        low: 0,
        high: end,
        ticks: Array.from({ length: Math.floor(end / step) + 1 }, (_, n) => n * step),
        digits: step < 1 ? 1 : 0,
      }}
      up={{ low: -1.05, high: 1.05 * most, ticks: [-1, 0, 1], digits: 0 }}
      names={{ across: c("axis_time"), up: "" }}
      draw={(x, y) => (
        <>
          <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeDasharray="4 4" />
          {ways.map((way, k) => (
            <polyline
              key={k}
              data-testid={k === 0 ? "way-whole" : "way-half"}
              points={line(way.map((tip, n) => [x((n / POINTS) * end), y(tip)]))}
              fill="none"
              stroke={hue(k === 0 ? WHOLE_HUE : HALF_HUE)}
              strokeWidth={k === 0 ? 2.6 : 1.8}
            />
          ))}
          <Key x={44} stroke={hue(WHOLE_HUE)}>
            {c("whole")}
          </Key>
          <Key x={190} stroke={hue(HALF_HUE)}>
            {c("half")}
          </Key>
        </>
      )}
    />
  );
}

/** The trick's chart: lengths from the slider's shortest on, every quarter of a centimetre; the lowest tone heard, Hz. */
const LENGTHS = Array.from({ length: 4 * (LENGTH_CM[1] - LENGTH_CM[0]) + 1 }, (_, n) => LENGTH_CM[0] + n / 4);
const HEARD_HZ = 20;
const KEYS_X = [44, 130, 212];

/** The tone over the length, for the three materials 1 mm thick, the finger at the edge. */
export const ToneChart = memo(function ToneChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(
    () =>
      (Object.keys(MATERIALS) as Material[]).map((material) => ({
        material,
        tones: LENGTHS.map((length_cm) => {
          const { whole } = figures({ length_cm, thickness_mm: 1, gap_cm: 0, material });
          return [length_cm, whole.tone_hz] as const;
        }),
      })),
    [],
  );
  return (
    <Chart
      label={t("experiments.rulerbuzz.view_tones")}
      across={{ low: 8, high: 25, ticks: [10, 15, 20, 25], digits: 0 }}
      up={{ low: 0, high: 130, ticks: [0, 40, 80, 120], digits: 0 }}
      names={{ across: t("experiments.rulerbuzz.chart.axis_length"), up: "Hz" }}
      draw={(x, y) => (
        <>
          <line
            x1={CHART.left}
            y1={y(HEARD_HZ)}
            x2={CHART.right}
            y2={y(HEARD_HZ)}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          {curves.map(({ material, tones }, k) => (
            <g key={material}>
              <polyline
                points={line(tones.map(([cm, hz]) => [x(cm), y(hz)]))}
                fill="none"
                stroke={hue(k)}
                strokeWidth={2.4}
              />
              <Key x={KEYS_X[k]} stroke={hue(k)}>
                {t(`experiments.rulerbuzz.play.${material}`)}
              </Key>
            </g>
          ))}
        </>
      )}
    />
  );
});
