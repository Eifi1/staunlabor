/**
 * The drawings of the roast's page: `SceneView`, the ball of meat cut open; `CourseChart`, middle and surface over the time;
 * `TrickView`, the temperature from the middle to the rim at four moments.
 *
 * Apart from `roast-page.tsx`, as every page since the size limits (Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/roast.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SHELLS, type Figures, type Roast, type Run } from "./simulate/roast";
import { STAGE, VIEW_FRAME } from "./stage";

type Rgb = readonly [number, number, number];

/** The heat picture's scale, °C to colour, as the egg's: cold blue through a pale middle to a deep red. */
const HEAT_STOPS: readonly (readonly [number, Rgb])[] = [
  [0, [44, 79, 191]],
  [25, [88, 166, 224]],
  [50, [239, 230, 162]],
  [75, [240, 140, 58]],
  [100, [178, 24, 43]],
];

function heatColour(c: number): string {
  const t = Math.min(100, Math.max(0, c));
  const k = Math.min(HEAT_STOPS.length - 2, Math.floor(t / 25));
  const [low, from] = HEAT_STOPS[k];
  const [, to] = HEAT_STOPS[k + 1];
  return `rgb(${from.map((v, i) => Math.round(v + ((to[i] - v) * (t - low)) / 25)).join(", ")})`;
}

/** Where a frame's value stands, as a share of the radius: a shell's middle, and last the surface. */
const placeOf = (k: number) => (k === SHELLS ? 1 : (k + 0.5) / SHELLS);

/** The hottest place of a frame: its share of the radius and its temperature. */
export function hottestOf(frame: readonly number[]): { at: number; c: number } {
  const c = Math.max(...frame);
  const k = frame.indexOf(c);
  // The innermost shell is the middle: drawn there, not half a shell beside it.
  return { at: k === 0 ? 0 : placeOf(k), c };
}

const SCENE = {
  width: 400,
  height: 246,
  cx: 121,
  table: 214,
  pxPerCm: 8.6,
  column: 246,
  scaleY: 196,
  scaleWidth: 140,
} as const;

/** The colours' scale, 0 to 100 °C. */
function Scale() {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {HEAT_STOPS.map(([c]) => (
            <stop key={c} offset={c / 100} stopColor={heatColour(c)} />
          ))}
        </linearGradient>
      </defs>
      <rect x={SCENE.column} y={SCENE.scaleY} width={SCENE.scaleWidth} height={7} rx={2} fill={`url(#${id})`} />
      {[0, 50, 100].map((c) => (
        <text
          key={c}
          x={SCENE.column + (c / 100) * SCENE.scaleWidth}
          y={SCENE.scaleY + 21}
          fontSize={11}
          fill="currentColor"
          textAnchor={c === 0 ? "start" : c === 100 ? "end" : "middle"}
        >
          {`${c}\u00a0°C`}
        </text>
      ))}
    </g>
  );
}

/** One of the three readings beside the ball, with the sign it has in the ball: a dot, a dashed ring, a full one. */
function Reading({
  y,
  sign,
  words,
  value,
}: {
  y: number;
  sign: "dot" | "dashed" | "ring";
  words: string;
  value: string;
}) {
  const x = SCENE.column + 7;
  return (
    <g fill="currentColor">
      {sign === "dot" ? (
        <circle cx={x} cy={y - 4} r={3.5} />
      ) : (
        <circle
          cx={x}
          cy={y - 4}
          r={6}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeDasharray={sign === "dashed" ? "3 2" : undefined}
        />
      )}
      <text x={SCENE.column + 20} y={y} fontSize={12}>
        {words}
      </text>
      <text x={SCENE.column + 20} y={y + 20} fontSize={17} fontWeight={600}>
        {value}
      </text>
    </g>
  );
}

/**
 * The roast cut through its middle, to scale, coloured by its temperature: in the oven, whose room is tinted, or on the table. A dot
 * marks the middle, a dashed ring the hottest place, which wanders inwards after the oven.
 */
export function SceneView({ roast, course, shown, at }: { roast: Roast; course: Run; shown: Figures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const frame = course.frames[at];
  const inOven = at < course.out;
  const r = 50 * shown.diameter_m * SCENE.pxPerCm;
  const cy = SCENE.table - r;
  const hottest = hottestOf(frame);
  const degrees = (c: number) => `${formatNumber(c, 1, locale)}\u00a0°C`;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.roast.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.roast.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          {frame.map((c, k) => (
            <stop key={k} offset={placeOf(k)} stopColor={heatColour(c)} />
          ))}
        </radialGradient>
      </defs>
      {inOven && (
        <rect
          x={12}
          y={26}
          width={218}
          height={SCENE.table - 26}
          rx={6}
          fill={heatColour(80)}
          fillOpacity={0.22}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      )}
      <line x1={12} y1={SCENE.table} x2={230} y2={SCENE.table} stroke="currentColor" strokeWidth={3} />
      <text x={12} y={18} fontSize={12} fill="currentColor">
        {inOven ? s("oven", { temp: formatNumber(roast.oven_c, 0, locale) }) : s("table")}
      </text>
      <circle cx={SCENE.cx} cy={cy} r={r} fill={`url(#${id})`} stroke="currentColor" strokeWidth={1.6} />
      {hottest.at > 0 && hottest.at < 1 && (
        <>
          <circle cx={SCENE.cx} cy={cy} r={r * hottest.at} fill="none" stroke="#ffffff" strokeWidth={3} />
          <circle
            cx={SCENE.cx}
            cy={cy}
            r={r * hottest.at}
            fill="none"
            stroke="#1f2937"
            strokeWidth={1.6}
            strokeDasharray="5 4"
          />
        </>
      )}
      <circle cx={SCENE.cx} cy={cy} r={3.5} fill="#1f2937" stroke="#ffffff" strokeWidth={1.2} />
      <Reading y={40} sign="dot" words={s("middle")} value={degrees(frame[0])} />
      <Reading y={90} sign="dashed" words={s("hottest")} value={degrees(hottest.c)} />
      <Reading y={140} sign="ring" words={s("surface")} value={degrees(frame[SHELLS])} />
      <Scale />
    </svg>
  );
}

const CHART = { width: 400, height: 250, left: 40, right: 388, top: 30, base: 206 } as const;
const MIDDLE_HUE = 4;
const SURFACE_HUE = 1;
/** At most this many points a curve: the course has some 1500 steps. */
const POINTS = 240;
/** The time axis's steps, minutes, and at most how many marks it wears. */
const TIME_STEPS = [10, 20, 50, 100, 200];
const MOST_MARKS = 6;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The frame's lines across at the given temperatures, with their numbers. */
function Degrees({ marks, y, right }: { marks: readonly number[]; y: (c: number) => number; right: number }) {
  return (
    <>
      {marks.map((c) => (
        <g key={c}>
          <line x1={CHART.left} y1={y(c)} x2={right} y2={y(c)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={y(c) + 4} fontSize={11} fill="currentColor" textAnchor="end">
            {c}
          </text>
        </g>
      ))}
    </>
  );
}

/**
 * The middle's temperature and the surface's over the time since the oven's door closed, the moment it comes out marked by a line, the
 * middle's peak by a ring and now by a dot.
 */
export function CourseChart({ course, at }: { course: Run; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.roast.chart.${key}`);
  const last = course.frames.length - 1;
  const minutes = (last * course.step_s) / 60;
  const x = (k: number) => CHART.left + (k / last) * (CHART.right - CHART.left);
  const y = (degrees: number) => CHART.base - (degrees / 100) * (CHART.base - CHART.top);
  const every = Math.ceil(last / POINTS);
  // The door's and the peak's own steps too: there the curves turn.
  const steps = course.frames
    .map((_, k) => k)
    .filter((k) => k % every === 0 || [course.out - 1, course.out, course.peak, last].includes(k));
  const by = TIME_STEPS.find((d) => minutes / d <= MOST_MARKS) ?? TIME_STEPS[TIME_STEPS.length - 1];
  const marks = Array.from({ length: Math.floor(minutes / by) + 1 }, (_, k) => k * by);
  const curve = (shell: number, colour: string, width: number) => (
    <polyline
      points={line(steps.map((k) => [x(k), y(course.frames[k][shell])]))}
      fill="none"
      stroke={colour}
      strokeWidth={width}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.roast.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Degrees marks={[0, 25, 50, 75, 100]} y={y} right={CHART.right} />
      <text x={6} y={16} fontSize={11} fill="currentColor">
        °C
      </text>
      <circle cx={CHART.left + 5} cy={12} r={4} fill={hue(MIDDLE_HUE)} />
      <text x={CHART.left + 14} y={16} fontSize={12} fill="currentColor">
        {c("middle")}
      </text>
      <circle cx={CHART.left + 165} cy={12} r={4} fill={hue(SURFACE_HUE)} />
      <text x={CHART.left + 174} y={16} fontSize={12} fill="currentColor">
        {c("surface")}
      </text>
      <line
        x1={x(course.out)}
        y1={CHART.top}
        x2={x(course.out)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={x(course.out) - 5} y={CHART.base - 5} fontSize={11} fill="currentColor" textAnchor="end">
        {c("door")}
      </text>
      {curve(SHELLS, hue(SURFACE_HUE), 1.6)}
      {curve(0, hue(MIDDLE_HUE), 2.6)}
      <circle
        cx={x(course.peak)}
        cy={y(course.frames[course.peak][0])}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={x(at)} cy={y(course.frames[at][0])} r={4.5} fill={hue(MIDDLE_HUE)} stroke="currentColor" />
      {marks.map((m) => (
        <text
          key={m}
          x={x((60 * m) / course.step_s)}
          y={CHART.base + 15}
          fontSize={11}
          fill="currentColor"
          textAnchor="middle"
        >
          {m}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={12}
        fill="currentColor"
        textAnchor="middle"
      >
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's moments, minutes after the oven; the fourth is the middle's peak. */
const MOMENTS_MIN = [0, 10, 30];
const TRICK = { right: 338, low: 40, high: 80, top: 28 } as const;

/**
 * The temperature from the middle, left, to the rim, right, at the oven's door, ten and thirty minutes later and at the middle's peak,
 * for the page's own roast. A dot marks each curve's hottest place: it wanders from right to left.
 */
export function TrickView({ course, shown }: { course: Run; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (share: number) => CHART.left + share * (TRICK.right - CHART.left);
  const y = (c: number) => CHART.base - ((c - TRICK.low) / (TRICK.high - TRICK.low)) * (CHART.base - TRICK.top);
  const w = (key: string) => t(`experiments.roast.trick.${key}`);
  const moments = [...MOMENTS_MIN.map((m) => course.out + Math.round((60 * m) / course.step_s)), course.peak];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.roast.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Degrees marks={[40, 50, 60, 70, 80]} y={y} right={TRICK.right} />
      <text x={6} y={14} fontSize={11} fill="currentColor">
        °C
      </text>
      <text x={CHART.width - 6} y={14} fontSize={11} fill="currentColor" textAnchor="end">
        {w("after")}
      </text>
      {moments.map((k, i) => {
        const frame = course.frames[k];
        const hottest = hottestOf(frame);
        const colour = hue(i === moments.length - 1 ? MIDDLE_HUE : SURFACE_HUE);
        const points = frame.map((c, shell) => [x(shell === 0 ? 0 : placeOf(shell)), y(c)] as const);
        return (
          <g key={k}>
            <polyline
              points={line(points)}
              fill="none"
              stroke={colour}
              strokeWidth={i === moments.length - 1 ? 2.6 : 1.6}
            />
            <circle cx={x(hottest.at)} cy={y(hottest.c)} r={4.5} fill={colour} stroke="currentColor" />
            <text x={TRICK.right + 6} y={y(frame[SHELLS]) + 4} fontSize={11} fill="currentColor">
              {`${formatNumber(((k - course.out) * course.step_s) / 60, 0, locale)}\u00a0min`}
            </text>
          </g>
        );
      })}
      <text x={CHART.left} y={CHART.base + 17} fontSize={12} fill="currentColor">
        {w("middle")}
      </text>
      <text x={TRICK.right} y={CHART.base + 17} fontSize={12} fill="currentColor" textAnchor="end">
        {w("rim")}
      </text>
      <text
        x={(CHART.left + TRICK.right) / 2}
        y={CHART.height - 9}
        fontSize={12}
        fill="currentColor"
        textAnchor="middle"
      >
        {t("experiments.roast.trick.axis", { radius: formatNumber(50 * shown.diameter_m, 1, locale) })}
      </text>
    </svg>
  );
}
