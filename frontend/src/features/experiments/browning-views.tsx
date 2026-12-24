/**
 * The drawings of the lemon on the apple: `BowlsView`, `ShadeChart`, `HelpersChart`, `ActivityChart`.
 *
 * Apart from `browning-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `browning-sections.tsx` the text below it, and this file the
 * drawings. Every pH, pace and change of colour is the port's (`simulate/browning.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ACTIVITY, MINUTES, activity, shadeOf, type BrowningFigures, type Setup } from "./simulate/browning";
import { STAGE, VIEW_FRAME } from "./stage";

/** The curves' colours: the mixture, the acid alone, the vitamin alone. */
const MIXED_HUE = 1;
const ACID_HUE = 2;
const VITAMIN_HUE = 4;

/** Grated Fuji as measured (Uno et al. 2000, Fig. 1: Hunter L, a, b), fresh and after an hour, as sRGB; what
 *  lies between is mixed by the change of colour, 34 at most. */
const FRESH = [192, 182, 128] as const;
const BROWN = [132, 87, 40] as const;
const MOST_SHADE = 34;

/** The pulp's colour at a change of colour, `light` times as bright. */
function pulp(shade: number, light = 1): string {
  const part = Math.min(1, shade / MOST_SHADE);
  const mixed = FRESH.map((from, i) => Math.round(Math.min(255, light * (from + part * (BROWN[i] - from)))));
  return `rgb(${mixed.join(" ")})`;
}

const SCENE = { width: 480, height: 246, rim: 112, left: 125, right: 355, bar: 180 } as const;
/** The grated strands, the same in both bowls: place, turn and brightness, spread by the golden ratio. */
const STRANDS = Array.from({ length: 70 }, (_, i) => {
  const across = 2 * ((i * 0.618034) % 1) - 1;
  const up = (i * 0.754878) % 1;
  return {
    x: 72 * across,
    y: -4 - 44 * up * Math.sqrt(1 - across * across),
    turn: ((i * 137.5) % 120) - 60,
    light: 0.88 + 0.24 * ((i * 0.56984) % 1),
  };
});

/** A bowl of grated apple, heaped over its rim. */
function Bowl({ x, shade }: { x: number; shade: number }) {
  const { rim } = SCENE;
  return (
    <g>
      <path
        d={`M${x - 82} ${rim} C${x - 66} ${rim - 66} ${x + 66} ${rim - 66} ${x + 82} ${rim} Z`}
        fill={pulp(shade)}
      />
      {STRANDS.map((s, i) => (
        <rect
          key={i}
          x={-9}
          y={-2}
          width={18}
          height={4}
          rx={2}
          transform={`translate(${(x + s.x).toFixed(1)} ${(rim + s.y).toFixed(1)}) rotate(${s.turn.toFixed(0)})`}
          fill={pulp(shade, s.light)}
        />
      ))}
      <path
        d={`M${x - 92} ${rim} C${x - 80} ${rim + 74} ${x + 80} ${rim + 74} ${x + 92} ${rim} Z`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** Two bowls of the same grated apple: on the left bare, on the right with what the reader added, the vitamin left as a bar. */
export function BowlsView({ setup, shown }: { setup: Setup; shown: BrowningFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.browning.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const added = shown.vitamin_mmol > 0;
  const words = [
    { key: "bare", x: SCENE.left, y: 24, text: w("bare"), bold: true },
    { key: "mixed", x: SCENE.right, y: 24, text: w(added ? "mixed" : "bare"), bold: true },
    { key: "clock", x: SCENE.width / 2, y: 44, text: w("clock", { minutes: n(setup.minutes, 0) }) },
    { key: "shade_bare", x: SCENE.left, y: 194, text: w("shade", { shade: n(shown.shade_bare, 1) }) },
    { key: "shade", x: SCENE.right, y: 194, text: w("shade", { shade: n(shown.shade, 1) }) },
    { key: "left", x: SCENE.right, y: 214, text: added ? w("left", { left: n(100 * shown.vitamin_left, 0) }) : "" },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.browning.view_bowls")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bowl x={SCENE.left} shade={shown.shade_bare} />
      <Bowl x={SCENE.right} shade={shown.shade} />
      {added && (
        <g>
          <rect
            x={SCENE.right - SCENE.bar / 2}
            y={223}
            width={SCENE.bar * shown.vitamin_left}
            height={10}
            fill={hue(VITAMIN_HUE)}
          />
          <rect
            x={SCENE.right - SCENE.bar / 2}
            y={223}
            width={SCENE.bar}
            height={10}
            fill="none"
            stroke="currentColor"
          />
        </g>
      )}
      {words.map((word) => (
        <text
          key={word.key}
          x={word.x}
          y={word.y}
          fontSize={13}
          fontWeight={word.bold ? 600 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {word.text}
        </text>
      ))}
    </svg>
  );
}

/** The two time charts' frame, in their own units. */
const CHART = { width: 320, left: 30, right: 306, top: 26, base: 150 } as const;
const STEPS = 120;

/** A course of the colour as a polyline: the enzyme's pace and the vitamin's pause. */
interface Course {
  key: string;
  speed: number;
  hold: number;
  color: string;
  dash?: string;
}

/** The change of colour over `minutes`: axes, ticks and the courses. */
function Courses({
  setup,
  courses,
  minutes,
  most,
}: {
  setup: Setup;
  courses: readonly Course[];
  minutes: number;
  most: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const x = (time: number) => CHART.left + (time / minutes) * (CHART.right - CHART.left);
  const y = (shade: number) => CHART.base - (shade / most) * (CHART.base - CHART.top);
  const line = ({ speed, hold }: Course) =>
    Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * minutes)
      .map((time) => `${x(time).toFixed(1)},${y(shadeOf(setup.apple, speed, hold, time)).toFixed(1)}`)
      .join(" ");
  return (
    <g>
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {courses.map((course) => (
        <polyline
          key={course.key}
          points={line(course)}
          fill="none"
          stroke={course.color}
          strokeWidth={2}
          strokeDasharray={course.dash}
        />
      ))}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {t("experiments.browning.chart.axis")}
        </text>
        {[0, most / 2, most].map((shade) => (
          <text key={shade} x={CHART.left - 5} y={y(shade) + 3} textAnchor="end">
            {formatNumber(shade, 0, locale)}
          </text>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((part) => (
          <text key={part} x={x(part * minutes)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(part * minutes, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 27} textAnchor="end">
          {t("experiments.browning.chart.minutes")}
        </text>
      </g>
    </g>
  );
}

/** Words beside a stroke in a curve's colour and dash. */
function Key({ x, y, course, text }: { x: number; y: number; course: Course; text: string }) {
  return (
    <g>
      <line
        x1={x}
        y1={y - 3}
        x2={x + 18}
        y2={y - 3}
        stroke={course.color}
        strokeWidth={2}
        strokeDasharray={course.dash}
      />
      <text x={x + 23} y={y} fontSize={10} className="fill-current">
        {text}
      </text>
    </g>
  );
}

const SHADES = { height: 204, keys: 197, most: 40 } as const;

/** Both bowls' colour over two hours, the vitamin's pause shaded and the clock as a line. */
export function ShadeChart({ setup, shown }: { setup: Setup; shown: BrowningFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.browning.scene.${key}`);
  const bare: Course = { key: "bare", speed: 1, hold: 0, color: "currentColor", dash: "5 3" };
  const mixed: Course = { key: "mixed", speed: shown.speed, hold: shown.hold_min, color: hue(MIXED_HUE) };
  const x = (time: number) => CHART.left + (time / MINUTES[1]) * (CHART.right - CHART.left);
  const now = x(setup.minutes);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${SHADES.height}`}
      role="img"
      aria-label={t("experiments.browning.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={x(Math.min(MINUTES[1], shown.hold_min)) - CHART.left}
        height={CHART.base - CHART.top}
        fill={hue(VITAMIN_HUE)}
        fillOpacity={0.18}
      />
      <Courses setup={setup} courses={[mixed, bare]} minutes={MINUTES[1]} most={SHADES.most} />
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
      <Key x={CHART.left} y={SHADES.keys} course={bare} text={w("bare")} />
      <Key x={175} y={SHADES.keys} course={mixed} text={w("mixed")} />
    </svg>
  );
}

const HELPERS = { height: 222, minutes: 60, most: 20, rows: [196, 214] } as const;

/** What the lemon's acid and its vitamin C do each alone and both together, in the page's own bowl over an hour. */
export function HelpersChart({ setup, shown }: { setup: Setup; shown: BrowningFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const courses: readonly Course[] = [
    { key: "nothing", speed: 1, hold: 0, color: "currentColor", dash: "5 3" },
    { key: "acid", speed: shown.speed, hold: 0, color: hue(ACID_HUE) },
    // Alone, the vitamin faces the enzyme at its full pace and is gone the sooner.
    { key: "vitamin", speed: 1, hold: shown.hold_min * shown.speed, color: hue(VITAMIN_HUE) },
    { key: "both", speed: shown.speed, hold: shown.hold_min, color: hue(MIXED_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${HELPERS.height}`}
      role="img"
      aria-label={t("experiments.browning.view_helpers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Courses setup={setup} courses={courses} minutes={HELPERS.minutes} most={HELPERS.most} />
      {courses.map((course, i) => (
        <Key
          key={course.key}
          x={i < 2 ? CHART.left : 170}
          y={HELPERS.rows[i % 2]}
          course={course}
          text={t(`experiments.browning.helpers.${course.key}`)}
        />
      ))}
    </svg>
  );
}

const CURVE = { width: 320, height: 226, left: 38, right: 306, top: 66, base: 186, low: 2, high: 6 } as const;

/** The enzyme's activity over the pH as measured, with the juice, the mixture and the apple on it. */
export function ActivityChart({ shown }: { shown: BrowningFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (ph: number) => CURVE.left + ((ph - CURVE.low) / (CURVE.high - CURVE.low)) * (CURVE.right - CURVE.left);
  const y = (part: number) => CURVE.base - part * (CURVE.base - CURVE.top);
  // The sourer, the higher its words: each stands right of its line and over the lines of the others.
  const marks = [
    { key: "juice", ph: shown.ph_juice, row: 28, color: hue(VITAMIN_HUE) },
    { key: "mixture", ph: shown.ph, row: 41, color: hue(MIXED_HUE) },
    { key: "apple", ph: shown.ph_apple, row: 54, color: "currentColor" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CURVE.width} ${CURVE.height}`}
      role="img"
      aria-label={t("experiments.browning.view_activity")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CURVE.left} ${CURVE.top}V${CURVE.base}H${CURVE.right}`} fill="none" stroke="currentColor" />
      <polyline
        points={ACTIVITY.map(([ph, part]) => `${x(ph).toFixed(1)},${y(part).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(ACID_HUE)}
        strokeWidth={2}
      />
      {ACTIVITY.map(([ph, part]) => (
        <circle key={ph} cx={x(ph)} cy={y(part)} r={2.5} fill={hue(ACID_HUE)} />
      ))}
      {marks.map((mark) => (
        <g key={mark.key}>
          <line
            x1={x(mark.ph)}
            y1={mark.row - 8}
            x2={x(mark.ph)}
            y2={CURVE.base}
            stroke={mark.color}
            strokeDasharray="4 3"
          />
          <circle cx={x(mark.ph)} cy={y(activity(mark.ph))} r={4.5} fill={mark.color} />
          <text x={x(mark.ph) + 5} y={mark.row} fontSize={10} className="fill-current">
            {t(`experiments.browning.activity.${mark.key}`, { ph: formatNumber(mark.ph, 1, locale) })}
          </text>
        </g>
      ))}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {t("experiments.browning.activity.axis")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CURVE.left - 5} y={y(part) + 3} textAnchor="end">
            {formatNumber(100 * part, 0, locale)}
          </text>
        ))}
        {[2, 3, 4, 5, 6].map((ph) => (
          <text key={ph} x={x(ph)} y={CURVE.base + 13} textAnchor="middle">
            {formatNumber(ph, 0, locale)}
          </text>
        ))}
        <text x={CURVE.right} y={CURVE.base + 28} textAnchor="end">
          {t("experiments.browning.activity.axis_ph")}
        </text>
      </g>
    </svg>
  );
}
