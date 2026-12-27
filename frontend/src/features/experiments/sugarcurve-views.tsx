/**
 * The drawings of the page on sugar after a meal: `BodyView` (the blood with its sugar and insulin, and what flows in and out of it),
 * `CourseView` (both over six hours, dashed the same meal with insulin held) and `TrickView` (the peak and the value after two hours
 * over the strength of the answer). Every number drawn is the port's (`simulate/sugarcurve.ts`). The page (`sugarcurve-page.tsx`) holds
 * the state and the play, `sugarcurve-sections.tsx` the text below it.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANSWER, END_MIN, course, figures, type Minute, type Setup } from "./simulate/sugarcurve";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the sugar, of the insulin, and of the sugar with insulin held. */
const HUES = { sugar: 0, insulin: 1, held: 2 } as const;

/** The body in its own units: the blood across the middle, what gives above it, what takes below. */
const BODY = { width: 360, height: 240 } as const;
const BLOOD = { left: 12, right: 348, top: 106, foot: 166, inner: 10 } as const;
const STOMACH = { x: 16, y: 32, width: 76, height: 44 } as const;
const PLACES = { stomach: 54, pancreas: 178, liver: 60, tissue: 180, kidney: 300 } as const;
/** What one mark stands for: a hexagon half a mmol/L, a triangle 4 mU/L. */
const PER = { sugar: 0.5, insulin: 4 } as const;
/** How wide an arrow is for a gram a minute, and from which flow on it is drawn, g a minute. */
const ARROW = { wide: 11, least: 0.005 } as const;
/** How much of the blood's length the marks drift in a minute. */
const DRIFT = 0.012;

const HEXAGON = Array.from({ length: 6 }, (_, k) => {
  const turn = (k * Math.PI) / 3;
  return `${(4.6 * Math.cos(turn)).toFixed(2)},${(4.6 * Math.sin(turn)).toFixed(2)}`;
}).join(" ");
const TRIANGLE = "0,-4.6 4.2,3 -4.2,3";

const share = (v: number) => v - Math.floor(v);

/** `count` marks spread evenly over the blood, drifting with the clock. */
function Marks({
  count,
  shape,
  colour,
  clock,
  shift,
}: {
  count: number;
  shape: string;
  colour: string;
  clock: number;
  shift: number;
}) {
  const { left, right, top, foot, inner } = BLOOD;
  return Array.from({ length: count }, (_, k) => {
    const x = left + inner + share(shift + (k + 1) * 0.7549 + clock * DRIFT) * (right - left - 2 * inner);
    const y = top + inner + share(shift + (k + 1) * 0.5698) * (foot - top - 2 * inner);
    return <polygon key={k} points={shape} fill={colour} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`} />;
  });
}

/** An arrow from `y0` to `y1`, as wide as the flow is strong; none where hardly anything flows. */
function Flow({ x, y0, y1, flow }: { x: number; y0: number; y1: number; flow: number }) {
  if (Math.abs(flow) < ARROW.least) return null;
  const wide = Math.max(1.5, Math.abs(flow) * ARROW.wide);
  const [from, to] = flow > 0 ? [y0, y1] : [y1, y0];
  const down = Math.sign(to - from);
  const head = wide / 2 + 4;
  return (
    <g fill="currentColor" fillOpacity={0.75}>
      <rect x={x - wide / 2} y={Math.min(from, to - down * 9)} width={wide} height={Math.abs(to - down * 9 - from)} />
      <polygon points={`${x - head},${to - down * 9} ${x + head},${to - down * 9} ${x},${to}`} />
    </g>
  );
}

/** The stomach with what is left in it, and the pancreas; its line to the blood is cut when it gives no answer. */
function Givers({ setup, now, insulin }: { setup: Setup; now: Minute; insulin: string }) {
  const { x, y, width, height } = STOMACH;
  const full = (now.stomach_g / setup.sugar_g) * height;
  const at = PLACES.pancreas;
  const round = useId();
  return (
    <g>
      <clipPath id={round}>
        <rect x={x} y={y} width={width} height={height} rx={6} />
      </clipPath>
      <rect
        x={x}
        y={y + height - full}
        width={width}
        height={full}
        clipPath={`url(#${round})`}
        fill="currentColor"
        fillOpacity={0.3}
      />
      <rect x={x} y={y} width={width} height={height} rx={6} fill="none" stroke="currentColor" />
      <Flow x={PLACES.stomach} y0={79} y1={104} flow={now.gut_g_min} />
      <path
        d={`M${at - 40},56 q0,-18 24,-16 q40,2 56,10 q-4,10 -34,10 q-20,0 -28,6 q-14,6 -18,-10 z`}
        fill={insulin}
        fillOpacity={0.35}
        stroke="currentColor"
      />
      <line x1={at} x2={at} y1={64} y2={BLOOD.top} stroke={insulin} strokeWidth={3} strokeDasharray="4 3" />
      {setup.answer === 0 && <path d={`M${at - 9},90 l18,-10`} stroke="currentColor" strokeWidth={3} />}
    </g>
  );
}

/** The clock, and how much sugar and insulin the blood holds; its marks are the drawing's legend. */
function Readings({ clock, now }: { clock: number; now: Minute }) {
  const locale = useLocale();
  const hue = useChartHue();
  const minute = Math.round(clock);
  return (
    <g fontSize={13} textAnchor="end" className="fill-current">
      <text x={348} y={22}>{`${Math.floor(minute / 60)}${NBSP}h ${minute % 60}${NBSP}min`}</text>
      <text x={348} y={48} fontWeight={600}>{`${formatNumber(now.glucose_mmol_l, 1, locale)}${NBSP}mmol/L`}</text>
      <text x={348} y={72}>{`${formatNumber(now.insulin_mu_l, 0, locale)}${NBSP}mU/L`}</text>
      <polygon points={HEXAGON} fill={hue(HUES.sugar)} transform="translate(252,44)" />
      <polygon points={TRIANGLE} fill={hue(HUES.insulin)} transform="translate(252,68)" />
    </g>
  );
}

/** The blood `clock` minutes after the meal. */
export function BodyView({ setup, minutes, clock }: { setup: Setup; minutes: Minute[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = minutes[Math.round(clock)];
  const { left, right, top, foot } = BLOOD;
  const name = (key: string) => t(`experiments.sugarcurve.body.${key}`);
  const takers = [
    ["liver", now.liver_g_min, foot + 30, foot + 3],
    ["tissue", now.tissue_g_min, foot + 3, foot + 30],
    ["kidney", now.kidney_g_min, foot + 3, foot + 30],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${BODY.width} ${BODY.height}`}
      role="img"
      aria-label={t("experiments.sugarcurve.view_body")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={right - left} height={foot - top} rx={14} fill="currentColor" fillOpacity={0.07} />
      <path d={`M${left},${top} H${right} M${left},${foot} H${right}`} stroke="currentColor" strokeWidth={1.5} />
      <Marks
        count={Math.round(now.glucose_mmol_l / PER.sugar)}
        shape={HEXAGON}
        colour={hue(HUES.sugar)}
        clock={clock}
        shift={0}
      />
      <Marks
        count={Math.round(now.insulin_mu_l / PER.insulin)}
        shape={TRIANGLE}
        colour={hue(HUES.insulin)}
        clock={clock}
        shift={0.37}
      />
      <Givers setup={setup} now={now} insulin={hue(HUES.insulin)} />
      <Readings clock={clock} now={now} />
      <g fontSize={12} className="fill-current">
        <text x={12} y={22}>
          {`${name("stomach")} ${formatNumber(now.stomach_g, 0, locale)}${NBSP}g`}
        </text>
        <text x={PLACES.pancreas} y={22} textAnchor="middle">
          {name("pancreas")}
        </text>
        {takers.map(([key, flow, y0, y1]) => (
          <g key={key} textAnchor="middle">
            <Flow x={PLACES[key]} y0={y0} y1={y1} flow={flow} />
            <text x={PLACES[key]} y={foot + 46}>
              {name(key)}
            </text>
            <text x={PLACES[key]} y={foot + 62}>
              {`${formatNumber(Math.abs(flow), 2, locale)}${NBSP}g/min`}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The course's two charts, one over the other, in their own units. */
const COURSE = { width: 360, height: 306, left: 36, right: 346 } as const;
const SUGAR = { top: 28, base: 158 } as const;
const INSULIN = { top: 194, base: 264 } as const;
type Panel = { readonly top: number; readonly base: number };

const minuteX = (minute: number) => COURSE.left + (minute / END_MIN) * (COURSE.right - COURSE.left);
const heightIn = (panel: Panel, value: number, most: number) => panel.base - (value / most) * (panel.base - panel.top);
const lineOf = (minutes: Minute[], of: (m: Minute) => number, panel: Panel, most: number) =>
  minutes.map((m, k) => `${minuteX(k).toFixed(1)},${heightIn(panel, of(m), most).toFixed(1)}`).join(" ");

const glucoseOf = (m: Minute) => m.glucose_mmol_l;
const insulinOf = (m: Minute) => m.insulin_mu_l;
/** The axis's end: the next multiple of `step` above every value. */
const topOf = (values: number[], step: number) => step * Math.ceil(Math.max(...values) / step);

function Axis({ panel, ticks, most }: { panel: Panel; ticks: number[]; most: number }) {
  const locale = useLocale();
  return (
    <>
      <path d={`M${COURSE.left},${panel.top} V${panel.base} H${COURSE.right}`} fill="none" stroke="currentColor" />
      {ticks.map((value) => (
        <text
          key={value}
          x={COURSE.left - 6}
          y={heightIn(panel, value, most) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(value, 0, locale)}
        </text>
      ))}
    </>
  );
}

/** Sugar and insulin over six hours, dashed the sugar with insulin held at its fasting value, and where the clock stands. */
export function CourseView({
  setup,
  minutes,
  held,
  clock,
}: {
  setup: Setup;
  minutes: Minute[];
  held: Minute[];
  clock: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const drawn = useMemo(() => {
    const most = topOf([...minutes, ...held].map(glucoseOf), 5);
    const mostInsulin = topOf(minutes.map(insulinOf), 20);
    return {
      most,
      mostInsulin,
      own: lineOf(minutes, glucoseOf, SUGAR, most),
      held: lineOf(held, glucoseOf, SUGAR, most),
      insulin: lineOf(minutes, insulinOf, INSULIN, mostInsulin),
    };
  }, [minutes, held]);
  const { most, mostInsulin } = drawn;
  const now = minutes[Math.round(clock)];
  const fastingY = heightIn(SUGAR, setup.fasting_mmol_l, most);
  const sugarTicks = Array.from(
    { length: Math.floor(most / (most > 15 ? 10 : 5)) + 1 },
    (_, k) => k * (most > 15 ? 10 : 5),
  );
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.sugarcurve.view_course")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axis panel={SUGAR} ticks={sugarTicks} most={most} />
      <Axis panel={INSULIN} ticks={[0, mostInsulin / 2, mostInsulin]} most={mostInsulin} />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.sugarcurve.chart.sugar")}
        </text>
        <text x={8} y={182}>
          {t("experiments.sugarcurve.chart.insulin")}
        </text>
        <text x={COURSE.right} y={COURSE.height - 7} textAnchor="end">
          {t("experiments.sugarcurve.chart.time")}
        </text>
        {[0, 1, 2, 3, 4, 5, 6].map((hour) => (
          <text key={hour} x={minuteX(60 * hour)} y={INSULIN.base + 16} textAnchor="middle">
            {hour}
          </text>
        ))}
      </g>
      <line
        x1={COURSE.left}
        x2={COURSE.right}
        y1={fastingY}
        y2={fastingY}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="2 3"
      />
      <g fill="none" strokeLinejoin="round">
        <polyline points={drawn.own} stroke={hue(HUES.sugar)} strokeWidth={2.5} />
        <polyline points={drawn.held} stroke={hue(HUES.held)} strokeWidth={2} strokeDasharray="6 4" />
        <polyline points={drawn.insulin} stroke={hue(HUES.insulin)} strokeWidth={2.5} />
      </g>
      <g stroke="var(--bg-surface-2)">
        <circle cx={minuteX(clock)} cy={heightIn(SUGAR, glucoseOf(now), most)} r={5} fill={hue(HUES.sugar)} />
        <circle
          cx={minuteX(clock)}
          cy={heightIn(INSULIN, insulinOf(now), mostInsulin)}
          r={5}
          fill={hue(HUES.insulin)}
        />
      </g>
    </svg>
  );
}

/** The trick's chart in its own units. */
const TRICK = { width: 360, height: 236, left: 36, right: 346, top: 28, base: 194, most: 22 } as const;
/** The meal the page starts with, which the texts beside the chart speak of. */
const START: Omit<Setup, "answer"> = { sugar_g: 75, half_min: 56, fasting_mmol_l: 5 };
const trickX = (answer: number) => TRICK.left + (answer / ANSWER[1]) * (TRICK.right - TRICK.left);

/** The highest value and the one after two hours, over the strength of the answer. */
function trickCurves() {
  const points = Array.from({ length: 41 }, (_, k) => {
    const setup = { ...START, answer: k / 20 };
    const shown = figures(setup, course(setup));
    return { x: trickX(setup.answer).toFixed(1), peak: shown.peak_mmol_l, later: shown.later_mmol_l };
  });
  const line = (key: "peak" | "later") =>
    points.map((p) => `${p.x},${heightIn(TRICK, p[key], TRICK.most).toFixed(1)}`).join(" ");
  return { peak: line("peak"), later: line("later") };
}

/** What a stronger or weaker answer does to the first meal. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(() => trickCurves(), []);
  const name = (key: string) => t(`experiments.sugarcurve.chart.${key}`);
  const legend = [
    ["peak", undefined, HUES.sugar, 44],
    ["later", "6 4", HUES.held, 62],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.sugarcurve.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axis panel={TRICK} ticks={[0, 5, 10, 15, 20]} most={TRICK.most} />
      <line
        x1={trickX(1)}
        x2={trickX(1)}
        y1={76}
        y2={TRICK.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {name("sugar")}
        </text>
        <text x={TRICK.right} y={TRICK.height - 7} textAnchor="end">
          {name("answer")}
        </text>
        {[0, 50, 100, 150, 200].map((percent) => (
          <text key={percent} x={trickX(percent / 100)} y={TRICK.base + 16} textAnchor="middle">
            {percent}
          </text>
        ))}
        {legend.map(([key, dash, which, y]) => (
          <g key={key}>
            <line
              x1={176}
              x2={200}
              y1={y - 4}
              y2={y - 4}
              stroke={hue(which)}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={206} y={y}>
              {name(key)}
            </text>
          </g>
        ))}
      </g>
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        <polyline points={curves.peak} stroke={hue(HUES.sugar)} />
        <polyline points={curves.later} stroke={hue(HUES.held)} strokeDasharray="6 4" />
      </g>
    </svg>
  );
}
