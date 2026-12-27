/**
 * The drawings of the page on how a kidney cleans the blood: `FilterView` (the body's water with its urea, what the kidneys filter, take
 * back and let go, and the dialyser), `CourseView` (the urea over two weeks) and `TrickView` (where the urea settles, over the
 * filtering). Every number drawn is the port's (`simulate/kidney.ts`). The page (`kidney-page.tsx`) holds the state and the play,
 * `kidney-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAYS,
  GFR_ML_MIN,
  HEALTHY_ML_MIN,
  STEPS_A_DAY,
  dialysing,
  settledMmolL,
  ureaOutG,
  type KidneyFigures,
  type Setup,
} from "./simulate/kidney";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the urea, of the filtrate, and of the dialysis. */
const HUES = { urea: 0, water: 1, dialysis: 2 } as const;

/** The body in its own units: its water at the left, the kidney at the right, a pipe there and a pipe back. */
const BODY = { width: 360, height: 240 } as const;
const TANK = { left: 10, right: 130, top: 46, foot: 152, inner: 7 } as const;
const PIPE = { from: 130, to: 294, there: 71, back: 126 } as const;
const JUG = { left: 300, right: 336, top: 178, foot: 206 } as const;
const DIALYSER = { left: 10, top: 176, width: 120, height: 36 } as const;
/** How wide a pipe is for a litre a day, and the most dots drawn, one for each mmol/L. */
const WIDE = 0.1;
const MOST_DOTS = 150;
/** How far the dashes in the pipes move in a day of the clock. */
const DRIFT = 20;

const share = (v: number) => v - Math.floor(v);

/** The clock’s time as the drawings read it: the half-hour it stands in. */
const stepAt = (days: number) => Math.round(days * STEPS_A_DAY);

/** One dot for each mmol/L of urea, spread evenly over the body's water. */
function Dots({ level, colour }: { level: number; colour: string }) {
  const { left, right, top, foot, inner } = TANK;
  const count = Math.min(MOST_DOTS, Math.round(level));
  return Array.from({ length: count }, (_, k) => {
    const x = left + inner + share((k + 1) * 0.7549) * (right - left - 2 * inner);
    const y = top + inner + share((k + 1) * 0.5698) * (foot - top - 2 * inner);
    return <circle key={k} cx={x.toFixed(1)} cy={y.toFixed(1)} r={2.6} fill={colour} />;
  });
}

/** A pipe from `x0` to `x1` with its arrowhead, as wide as the flow, dashes drifting with the clock; none where nothing flows. */
function Pipe({
  x0,
  x1,
  y,
  litres,
  colour,
  clock,
}: {
  x0: number;
  x1: number;
  y: number;
  litres: number;
  colour: string;
  clock: number;
}) {
  if (litres <= 0) return null;
  const wide = Math.max(1.5, litres * WIDE);
  const ahead = Math.sign(x1 - x0);
  const neck = x1 - ahead * 10;
  const head = wide / 2 + 4;
  return (
    <g>
      <rect x={Math.min(x0, neck)} y={y - wide / 2} width={Math.abs(neck - x0)} height={wide} fill={colour} />
      <polygon points={`${neck},${y - head} ${neck},${y + head} ${x1},${y}`} fill={colour} />
      <line
        x1={x0}
        x2={neck}
        y1={y}
        y2={y}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
        strokeDasharray="6 10"
        strokeDashoffset={-share((clock * DRIFT) / 16) * 16}
      />
    </g>
  );
}

/** The dialyser under the body, its two tubes, and whether it runs. */
function Dialyser({ on, colour }: { on: boolean; colour: string }) {
  const { t } = useTranslation();
  const { left, top, width, height } = DIALYSER;
  const middle = left + width / 2;
  return (
    <g>
      <g stroke={on ? colour : "currentColor"} strokeWidth={on ? 3 : 1.5} fill="none">
        <path d={`M${left + 30},${TANK.foot} V${top} M${left + 90},${TANK.foot} V${top}`} />
        <rect x={left} y={top} width={width} height={height} rx={8} />
      </g>
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={middle} y={top + 22}>
          {t("experiments.kidney.flow.dialyser")}
        </text>
        <text x={middle} y={top + height + 16}>
          {t(`experiments.kidney.flow.${on ? "on" : "off"}`)}
        </text>
      </g>
    </g>
  );
}

/** The body's water and the kidneys `clock` days after the start. */
export function FilterView({
  setup,
  levels,
  shown,
  clock,
}: {
  setup: Setup;
  levels: readonly number[];
  shown: KidneyFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const step = stepAt(clock);
  const level = levels[step];
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string, amount: string) => t(`experiments.kidney.flow.${key}`, { amount });
  const { left, right, top, foot } = TANK;
  const middle = (PIPE.from + PIPE.to) / 2;
  return (
    <svg
      viewBox={`0 0 ${BODY.width} ${BODY.height}`}
      role="img"
      aria-label={t("experiments.kidney.view_filter")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={right - left} height={foot - top} rx={12} fill="currentColor" fillOpacity={0.07} />
      <rect x={left} y={top} width={right - left} height={foot - top} rx={12} fill="none" stroke="currentColor" />
      <Dots level={level} colour={hue(HUES.urea)} />
      <Pipe
        x0={PIPE.from}
        x1={PIPE.to}
        y={PIPE.there}
        litres={shown.filtered_l}
        colour={hue(HUES.water)}
        clock={clock}
      />
      <Pipe x0={PIPE.to} x1={PIPE.from} y={PIPE.back} litres={shown.back_l} colour={hue(HUES.water)} clock={clock} />
      <path
        d="M300,50 C346,40 354,90 342,114 C334,154 300,158 297,137 C295,118 312,112 312,98 C312,86 291,84 292,66 C293,56 296,52 300,50 z"
        fill="currentColor"
        fillOpacity={setup.gfr_ml_min > 0 ? 0.35 : 0.08}
        stroke="currentColor"
      />
      {shown.urine_l > 0 && <path d="M318,152 V172 M314,167 L318,173 L322,167" stroke="currentColor" fill="none" />}
      {shown.urine_l > 0 && (
        <rect x={JUG.left} y={190} width={JUG.right - JUG.left} height={JUG.foot - 190} fill={hue(HUES.water)} />
      )}
      <path d={`M${JUG.left},${JUG.top} V${JUG.foot} H${JUG.right} V${JUG.top}`} fill="none" stroke="currentColor" />
      {setup.sessions > 0 && <Dialyser on={dialysing(setup, step)} colour={hue(HUES.dialysis)} />}
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {say("water", n(setup.water_l, 0))}
        </text>
        <text x={10} y={36} fontWeight={600}>
          {say("level", n(level, 1))}
        </text>
        <text x={350} y={18} textAnchor="end">
          {`${Math.floor(step / STEPS_A_DAY)}${NBSP}d ${Math.floor((step % STEPS_A_DAY) / 2)}${NBSP}h`}
        </text>
        <text x={middle} y={52} textAnchor="middle">
          {say("filtered", n(shown.filtered_l, 0))}
        </text>
        <text x={middle} y={102} textAnchor="middle">
          {say("back", n(shown.back_l, 0))}
        </text>
        <text x={292} y={172} textAnchor="end">
          {say("urine", n(shown.urine_l, 1))}
        </text>
        <text x={292} y={188} textAnchor="end">
          {say("urea", n(ureaOutG(setup.gfr_ml_min, level), 0))}
        </text>
        <text x={350} y={228} textAnchor="end" fontWeight={600}>
          {say("total", n(shown.filtered_l * clock, 0))}
        </text>
      </g>
    </svg>
  );
}

/** The charts in their own units. */
const CHART = { width: 360, height: 222, left: 36, right: 346, top: 28, base: 180 } as const;
/** The reference range of urea in the blood, mmol/L. */
const USUAL = [2.5, 6.7] as const;
const STEPS = [2, 5, 10, 20, 50, 100] as const;

const chartY = (value: number, most: number) => CHART.base - (value / most) * (CHART.base - CHART.top);
const dayX = (days: number) => CHART.left + (days / DAYS) * (CHART.right - CHART.left);

function Axes({ step, most }: { step: number; most: number }) {
  const locale = useLocale();
  return (
    <>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {Array.from({ length: Math.round(most / step) + 1 }, (_, k) => (
        <text
          key={k}
          x={CHART.left - 6}
          y={chartY(k * step, most) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(k * step, 0, locale)}
        </text>
      ))}
    </>
  );
}

/** The half-hours of the two weeks at which a dialysis begins. */
const beginnings = (setup: Setup) =>
  Array.from({ length: DAYS * STEPS_A_DAY }, (_, step) => step).filter(
    (step) => step > 0 && dialysing(setup, step) && !dialysing(setup, step - 1),
  );

/** The urea over the two weeks, the dialyses under it, dashed the highest level of the week that repeats itself. */
export function CourseView({
  setup,
  levels,
  shown,
  clock,
}: {
  setup: Setup;
  levels: readonly number[];
  shown: KidneyFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { step, most, line } = useMemo(() => {
    const highest = Math.max(10, ...levels);
    const tick = STEPS.find((s) => highest / s <= 5) ?? 100;
    const top = tick * Math.ceil(highest / tick);
    return {
      step: tick,
      most: top,
      line: levels.map((v, k) => `${dayX(k / STEPS_A_DAY).toFixed(1)},${chartY(v, top).toFixed(1)}`).join(" "),
    };
  }, [levels]);
  const high = shown.high_mmol_l;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.kidney.view_course")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={chartY(USUAL[1], most)}
        width={CHART.right - CHART.left}
        height={chartY(USUAL[0], most) - chartY(USUAL[1], most)}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <Axes step={step} most={most} />
      {beginnings(setup).map((begin) => (
        <rect
          key={begin}
          x={dayX(begin / STEPS_A_DAY)}
          y={CHART.base - 6}
          width={dayX(setup.hours / 24) - CHART.left}
          height={6}
          fill={hue(HUES.dialysis)}
        />
      ))}
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.kidney.chart.level")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.kidney.chart.days")}
        </text>
        {[0, 2, 4, 6, 8, 10, 12, 14].map((day) => (
          <text key={day} x={dayX(day)} y={CHART.base + 16} textAnchor="middle">
            {day}
          </text>
        ))}
      </g>
      {high !== null && high <= most && (
        <line
          x1={CHART.left}
          x2={CHART.right}
          y1={chartY(high, most)}
          y2={chartY(high, most)}
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="5 4"
        />
      )}
      <polyline points={line} fill="none" stroke={hue(HUES.urea)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle
        cx={dayX(clock)}
        cy={chartY(levels[stepAt(clock)], most)}
        r={5}
        fill={hue(HUES.urea)}
        stroke="var(--bg-surface-2)"
      />
    </svg>
  );
}

/** The trick's chart: its axis, the filtering at which the curve leaves it, and the urea a day of the page's start. */
const TRICK = { most: 40, tick: 10, from: 15.5, made_g: 25 } as const;
const gfrX = (gfr: number) => CHART.left + (gfr / GFR_ML_MIN[1]) * (CHART.right - CHART.left);
/** Two kidneys, and the one that is left to a donor. */
const MARKS = [
  ["two", HEALTHY_ML_MIN],
  ["one", 0.7 * HEALTHY_ML_MIN],
] as const;

/** Where the urea settles without dialysis, over what the kidneys filter. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (gfr: number) => settledMmolL(gfr, TRICK.made_g);
  const line = Array.from({ length: 91 }, (_, k) => {
    const gfr = TRICK.from + (k / 90) * (GFR_ML_MIN[1] - TRICK.from);
    return `${gfrX(gfr).toFixed(1)},${chartY(at(gfr), TRICK.most).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.kidney.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes step={TRICK.tick} most={TRICK.most} />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.kidney.chart.settles")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.kidney.chart.filtering")}
        </text>
        {[0, 50, 100, 150].map((gfr) => (
          <text key={gfr} x={gfrX(gfr)} y={CHART.base + 16} textAnchor="middle">
            {gfr}
          </text>
        ))}
        {MARKS.map(([key, gfr]) => (
          <g key={key}>
            <line x1={gfrX(gfr)} x2={gfrX(gfr)} y1={118} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
            <text x={gfrX(gfr)} y={98} textAnchor="middle">
              {t(`experiments.kidney.chart.${key}`)}
            </text>
            <text x={gfrX(gfr)} y={112} textAnchor="middle" fontWeight={600}>
              {formatNumber(at(gfr), 1, locale)}
            </text>
          </g>
        ))}
      </g>
      <polyline points={line} fill="none" stroke={hue(HUES.urea)} strokeWidth={2.5} strokeLinejoin="round" />
      {MARKS.map(([key, gfr]) => (
        <circle key={key} cx={gfrX(gfr)} cy={chartY(at(gfr), TRICK.most)} r={5} fill={hue(HUES.urea)} />
      ))}
    </svg>
  );
}
