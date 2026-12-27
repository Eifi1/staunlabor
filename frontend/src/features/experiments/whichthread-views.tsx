/**
 * The drawings of the two threads' page: `SceneView`, `ForcesChart`, `BorderChart`.
 *
 * Apart from `whichthread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `whichthread-sections.tsx` the text below it. In the scene the threads' stretch is true to their length, whatever that is; the ball's
 * size and the hand's ring are a sketch.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Pull, type ThreadFigures } from "./simulate/whichthread";
import { STAGE, VIEW_FRAME } from "./stage";

const UPPER_HUE = 1;
const LOWER_HUE = 4;

/** The scene in its own units: the threads' line, the ceiling, a thread's length unstretched, the gauges' corner. */
const SCENE = { width: 360, height: 320, x: 84, ceiling: 18, thread: 86, gauge: 176, bar: 160 } as const;

/** A thread from `top` to `bottom`; torn, its two ends hang and curl away from a gap in the middle. */
function ThreadLine({ top, bottom, torn, color }: { top: number; bottom: number; torn: boolean; color: string }) {
  const { x } = SCENE;
  const long = bottom - top;
  if (!torn) return <line x1={x} y1={top} x2={x} y2={bottom} stroke={color} strokeWidth={2.5} />;
  const middle = (top + bottom) / 2;
  const end = 0.36 * long;
  return (
    <g stroke={color} fill="none" strokeWidth={2.5} strokeLinecap="round">
      <path d={`M${x},${top} V${top + end - 12} q7,4 1,8 t4,7`} />
      <path d={`M${x},${bottom} V${bottom - end + 12} q-7,-4 -1,-8 t-4,-7`} />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={`M${x + side * 13},${middle} h${side * 12} M${x + side * 11},${middle - 7} l${side * 9},-7 M${x + side * 11},${middle + 7} l${side * 9},7`}
        />
      ))}
    </g>
  );
}

/** What one thread carries, as a bar up to what it holds; the ball's weight in it grey. */
function Gauge({
  y,
  name,
  force,
  weight,
  shown,
  color,
}: {
  y: number;
  name: string;
  force: number;
  weight: number;
  shown: ThreadFigures;
  color: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { gauge: x, bar } = SCENE;
  const wide = (newtons: number) => (bar * Math.min(newtons, shown.strength_n)) / shown.strength_n;
  return (
    <g>
      <text x={x} y={y - 8} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={x + bar} y={y - 8} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {`${formatNumber(force, 1, locale)}\u00a0N`}
      </text>
      <rect x={x} y={y} width={wide(weight)} height={14} fill="currentColor" fillOpacity={0.45} />
      <rect x={x + wide(weight)} y={y} width={wide(force) - wide(weight)} height={14} fill={color} />
      <rect x={x} y={y} width={bar} height={14} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <line x1={x + bar} y1={y - 3} x2={x + bar} y2={y + 20} stroke="currentColor" strokeWidth={2.5} />
      <text x={x + bar} y={y + 33} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.whichthread.scene.holds", { force: formatNumber(shown.strength_n, 0, locale) })}
      </text>
    </g>
  );
}

/** The ball between its two threads, the hand's pull below, and what each thread carries. */
export function SceneView({ pull, shown, snapped }: { pull: Pull; shown: ThreadFigures; snapped: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, ceiling, thread } = SCENE;
  // A thread's stretch as a share of its length: the force over spring constant times length.
  const long = (force: number) => thread * (1 + force / (shown.stiffness_n_m * pull.length_m));
  const radius = 17 * Math.cbrt(pull.mass_kg / 1.2);
  const top = ceiling + long(shown.upper_n);
  const under = top + 2 * radius;
  const hand = under + long(shown.lower_n);
  const [upper, lower] = [hue(UPPER_HUE), hue(LOWER_HUE)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.whichthread.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={x - 50} y={ceiling - 10} width={100} height={10} fill="currentColor" fillOpacity={0.35} />
      <line x1={x - 50} y1={ceiling} x2={x + 50} y2={ceiling} stroke="currentColor" strokeWidth={2} />
      <ThreadLine top={ceiling} bottom={top} torn={snapped && shown.breaks === "upper"} color={upper} />
      <ThreadLine top={under} bottom={hand} torn={snapped && shown.breaks === "lower"} color={lower} />
      <circle cx={x} cy={top + radius} r={radius} fill="currentColor" fillOpacity={0.75} />
      <circle cx={x} cy={hand + 6} r={6} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <path
        d={`M${x + 20},${hand - 4} v18 m-6,-7 l6,7 l6,-7`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeOpacity={shown.lower_n > 0 ? 1 : 0.3}
      />
      <Gauge
        y={72}
        name={t("experiments.whichthread.scene.upper")}
        force={shown.upper_n}
        weight={shown.weight_n}
        shown={shown}
        color={upper}
      />
      <Gauge
        y={212}
        name={t("experiments.whichthread.scene.lower")}
        force={shown.lower_n}
        weight={0}
        shown={shown}
        color={lower}
      />
    </svg>
  );
}

/** The charts in their own units. */
const CHART = { width: 340, height: 200, left: 38, right: 328, base: 160, top: 30 } as const;
const MOMENTS = Array.from({ length: 81 }, (_, k) => k / 80);

/** Words with the ground's colour behind them, so that a line or an area under them does not cut them. */
function Words({ x, y, anchor, text }: { x: number; y: number; anchor: "start" | "middle" | "end"; text: string }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={12}
      textAnchor={anchor}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={3.5}
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** The chart's two names, the upright one above its axis. */
function AxisNames({ up, along }: { up: string; along: string }) {
  return (
    <>
      <text x={6} y={14} fontSize={12} className="fill-current">
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {along}
      </text>
    </>
  );
}

/** What both threads carry from the pull's start to the snap, and the line at which either gives way. */
export function ForcesChart({ pull, shown }: { pull: Pull; shown: ThreadFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.whichthread.chart.${key}`);
  const course = useMemo(() => MOMENTS.map((share) => figures(pull, share)), [pull]);
  const x = (seconds: number) => CHART.left + (seconds / shown.break_s) * (CHART.right - CHART.left);
  const y = (newtons: number) => CHART.base - (newtons / (1.08 * shown.strength_n)) * (CHART.base - CHART.top);
  const digits = shown.break_s < 0.2 ? 3 : 2;
  const line = (force: "upper_n" | "lower_n") =>
    course.map((one) => `${x(one.time_s).toFixed(1)},${y(one[force]).toFixed(1)}`).join(" ");
  // Neither name on its line: the upper one over the curve, which never falls; the lower one under its line, or over it
  // where a slow pull at a heavy ball leaves no room beneath.
  const early = y(course[32].upper_n) - 7;
  const beneath = y(course[36].lower_n) < CHART.base - 20;
  const late = beneath ? CHART.base - 7 : y(course[62].lower_n) - 7;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.whichthread.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((part) => (
        <g key={part}>
          <line
            x1={CHART.left}
            y1={y(part * shown.strength_n)}
            x2={CHART.right}
            y2={y(part * shown.strength_n)}
            stroke="currentColor"
            strokeOpacity={part === 0 || part === 1 ? 1 : 0.2}
            strokeDasharray={part === 1 ? "6 4" : undefined}
          />
          <text
            x={CHART.left - 6}
            y={y(part * shown.strength_n) + 4}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {formatNumber(part * shown.strength_n, shown.strength_n === 12 ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      <polyline points={line("upper_n")} fill="none" stroke={hue(UPPER_HUE)} strokeWidth={2.5} />
      <polyline points={line("lower_n")} fill="none" stroke={hue(LOWER_HUE)} strokeWidth={2.5} />
      <line
        x1={x(shown.time_s)}
        y1={CHART.top}
        x2={x(shown.time_s)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <circle cx={x(shown.time_s)} cy={y(shown.upper_n)} r={4.5} fill={hue(UPPER_HUE)} />
      <circle cx={x(shown.time_s)} cy={y(shown.lower_n)} r={4.5} fill={hue(LOWER_HUE)} />
      <Words x={CHART.left + 8} y={early} anchor="start" text={p("upper")} />
      <Words x={x(0.42 * shown.break_s) + 8} y={late} anchor="start" text={p("lower")} />
      {[0, 0.5, 1].map((part) => (
        <text
          key={part}
          x={x(part * shown.break_s)}
          y={CHART.base + 15}
          fontSize={12}
          textAnchor={part === 1 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(part * shown.break_s, part === 0 ? 0 : digits, locale)}
        </text>
      ))}
      <AxisNames up={p("axis_force")} along={p("axis_time")} />
    </svg>
  );
}

/** The map's masses, kg, from the lightest ball to the heaviest, and its pulls' ends, s. */
const MASSES = Array.from({ length: 116 }, (_, k) => (5 + k) / 100);
const PULLS = [0.01, 3] as const;
const PULL_MARKS = [
  { seconds: 0.01, digits: 2 },
  { seconds: 0.03, digits: 2 },
  { seconds: 0.1, digits: 1 },
  { seconds: 0.3, digits: 1 },
  { seconds: 1, digits: 0 },
  { seconds: 3, digits: 0 },
] as const;

/** Which thread snaps, for every pull and every ball: the lower one inside the coloured areas. */
export function BorderChart({ pull }: { pull: Pull }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.whichthread.trick.${key}`);
  const rows = useMemo(() => MASSES.map((mass) => ({ mass, ranges: rangesAt({ ...pull, mass_kg: mass }) })), [pull]);
  const [from, to] = PULLS;
  const x = (seconds: number) =>
    CHART.left + (Math.log(Math.max(seconds, from) / from) / Math.log(to / from)) * (CHART.right - CHART.left);
  const y = (kg: number) => CHART.base - (kg / 1.2) * (CHART.base - CHART.top);
  const most = Math.max(...rows.map((row) => row.ranges.length));
  const areas = Array.from({ length: most }, (_, n) => {
    const held = rows.filter((row) => row.ranges.length > n);
    const side = (end: 0 | 1) => held.map((row) => `${x(row.ranges[n][end]).toFixed(1)},${y(row.mass).toFixed(1)}`);
    return `M${[...side(0), ...side(1).reverse()].join(" L")} Z`;
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.whichthread.view_border")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {areas.map((d, n) => (
        <path key={n} d={d} fill={hue(LOWER_HUE)} fillOpacity={0.4} stroke={hue(LOWER_HUE)} />
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.left} y2={CHART.top} stroke="currentColor" />
      {[0, 0.4, 0.8, 1.2].map((kg) => (
        <text key={kg} x={CHART.left - 6} y={y(kg) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(kg, kg === 0 ? 0 : 1, locale)}
        </text>
      ))}
      {PULL_MARKS.map(({ seconds, digits }) => (
        <g key={seconds}>
          <line x1={x(seconds)} y1={CHART.base} x2={x(seconds)} y2={CHART.base + 4} stroke="currentColor" />
          <text
            x={x(seconds)}
            y={CHART.base + 17}
            fontSize={12}
            textAnchor={seconds === to ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(seconds, digits, locale)}
          </text>
        </g>
      ))}
      <Words x={CHART.left + 10} y={y(0.75)} anchor="start" text={p("lower")} />
      <Words x={CHART.right - 6} y={y(0.75)} anchor="end" text={p("upper")} />
      <AxisNames up={p("axis_mass")} along={p("axis_pull")} />
    </svg>
  );
}

/** The pulls that snap the lower thread, from and to: the quick ones and the windows of slower ones. */
function rangesAt(pull: Pull): [number, number][] {
  const shown = figures(pull, 0);
  return [[0, shown.border_s], ...shown.windows_s];
}
