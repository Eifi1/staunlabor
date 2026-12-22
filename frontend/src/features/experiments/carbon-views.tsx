/**
 * The drawings of the page "How old is Ötzi?": `ClockView`, `CalendarChart`,
 * `TreeChart`.
 *
 * `carbon-page.tsx` holds the state and the play, `carbon-sections.tsx` the text
 * below it, and this file the drawings. Each view's own comment says what it
 * shows. Every share, age and year is the port's (`simulate/carbon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { minutesOf, rounded, said, type Setup } from "./carbon-setup";
import { calibrate, PRESENT, shareAt, yearBc, type Calendar, type Dated } from "./simulate/carbon";
import { CURVE_AGES, CURVE_FROM, CURVE_STEP } from "./simulate/carbon-curve";
import { STAGE, VIEW_FRAME } from "./stage";

/** The clock's curve and the wood's in one colour, what was measured in another. */
const CURVE_HUE = 0;
const FOUND_HUE = 3;

type Xy = readonly [number, number];
const points = (at: readonly Xy[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const CLOCK = { width: 560, height: 340, left: 58, right: 546, top: 26, foot: 288 } as const;
/** How far back the clock's axis reaches: near ages apart from each other, or all it can tell. */
const REACH = { near: 12_000, far: 60_000, from: 10_000 } as const;
/** The hundred atoms: ten rows of ten, top right, where the curve has gone down. */
const ATOMS = { x: 330, y: 24, step: 10, r: 3.6 } as const;

const reachOf = (setup: Setup) =>
  setup.who === "coal" || (setup.who === "own" && setup.age > REACH.from) ? REACH.far : REACH.near;

/** The counter's time as it reads: hours for decays, minutes for atoms. */
function useTime(setup: Setup) {
  const locale = useLocale();
  const minutes = minutesOf(setup);
  if (setup.method === "atoms") return `${formatNumber(minutes, 0, locale)} min`;
  return `${formatNumber(minutes / 60, 0, locale)} h`;
}

/** Of a hundred atoms in a fresh sample, how many are left; beside them the counter. */
function Counter({ setup, counts, dated }: { setup: Setup; counts: number; dated: Dated | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const time = useTime(setup);
  const left = dated ? Math.min(100, Math.max(0, Math.round(100 * dated.share))) : 0;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.carbon.scene.${key}`, o);
  const x = ATOMS.x + 10 * ATOMS.step + 12;
  return (
    <g>
      {Array.from({ length: 100 }, (_, k) => (
        <circle
          key={k}
          cx={ATOMS.x + (k % 10) * ATOMS.step}
          cy={ATOMS.y + Math.floor(k / 10) * ATOMS.step}
          r={ATOMS.r}
          fill={k < left ? hue(CURVE_HUE) : "none"}
          stroke={k < left ? hue(CURVE_HUE) : "currentColor"}
          strokeOpacity={k < left ? 1 : 0.4}
        />
      ))}
      <g className="fill-current">
        {setup.lab ? (
          <text x={x} y={ATOMS.y + 22} fontSize={19} fontWeight={600}>
            {s("lab")}
          </text>
        ) : (
          <>
            <text x={x} y={ATOMS.y + 12} fontSize={14}>
              {s(setup.method)}
            </text>
            <text x={x} y={ATOMS.y + 38} fontSize={21} fontWeight={600}>
              {formatNumber(counts, 0, locale)}
            </text>
            <text x={x} y={ATOMS.y + 62} fontSize={14}>
              {s("in_time", { time })}
            </text>
          </>
        )}
        {dated && (
          <text x={ATOMS.x - 4} y={ATOMS.y + 10 * ATOMS.step + 14} fontSize={14}>
            {s("left", { left: formatNumber(left, 0, locale) })}
          </text>
        )}
      </g>
    </g>
  );
}

/** What the count says, on the curve: the share across to it, the age down from it;
 *  or, for a share too small to tell, everything from an age on. */
function Found({ dated, reach, lab }: { dated: Dated; reach: number; lab: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (age: number) => CLOCK.left + (Math.min(reach, Math.max(0, age)) / reach) * (CLOCK.right - CLOCK.left);
  const y = (share: number) => CLOCK.foot - Math.min(1, Math.max(0, share)) * (CLOCK.foot - CLOCK.top);
  const n = (v: number) => formatNumber(v, 0, locale);
  if (dated.kind === "nothing") return null;
  if (dated.kind === "older") {
    return (
      <g>
        <rect
          x={x(dated.age)}
          y={CLOCK.top + 130}
          width={CLOCK.right - x(dated.age)}
          height={CLOCK.foot - CLOCK.top - 130}
          fill={hue(FOUND_HUE)}
          fillOpacity={0.3}
        />
        <text
          x={x(dated.age) - 8}
          y={CLOCK.foot - 60}
          textAnchor="end"
          fontSize={18}
          fontWeight={600}
          fill={hue(FOUND_HUE)}
        >
          {t("experiments.carbon.scene.older", { age: n(rounded(dated.age, 1000)) })}
        </text>
      </g>
    );
  }
  const { age, age_error: error, share, share_error } = dated;
  const [young, old] = [x(age - error), x(age + error)];
  const [high, low] = [y(share + share_error), y(share - share_error)];
  const words = said(dated, lab);
  const text = dated.kind === "modern" ? t("experiments.carbon.scene.modern") : `${n(words.age)} ± ${n(words.error)}`;
  const late = old > CLOCK.right - 150;
  return (
    <g fill={hue(FOUND_HUE)}>
      <rect x={CLOCK.left} y={high} width={old - CLOCK.left} height={low - high} fillOpacity={0.3} />
      <rect x={young} y={high} width={old - young} height={CLOCK.foot - high} fillOpacity={0.3} />
      <path
        d={`M${CLOCK.left} ${y(share)} H${x(age)} V${CLOCK.foot}`}
        fill="none"
        stroke={hue(FOUND_HUE)}
        strokeWidth={2}
      />
      <text
        x={late ? young - 8 : old + 8}
        y={CLOCK.foot - (late ? 60 : 14)}
        textAnchor={late ? "end" : "start"}
        fontSize={19}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  );
}

/**
 * The clock: how much carbon-14 is left over the years since death, and on it what
 * has been counted so far. The band narrows as the counts come in. Top right a
 * hundred atoms of a fresh sample, those still there filled, and the counter.
 */
export function ClockView({ setup, counts, dated }: { setup: Setup; counts: number; dated: Dated | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = reachOf(setup);
  const x = (age: number) => CLOCK.left + (age / reach) * (CLOCK.right - CLOCK.left);
  const y = (share: number) => CLOCK.foot - share * (CLOCK.foot - CLOCK.top);
  const curve = Array.from({ length: 81 }, (_, k): Xy => [x((k * reach) / 80), y(shareAt((k * reach) / 80))]);
  return (
    <svg
      viewBox={`0 0 ${CLOCK.width} ${CLOCK.height}`}
      role="img"
      aria-label={t("experiments.carbon.view_clock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CLOCK.left} ${CLOCK.top} V${CLOCK.foot} H${CLOCK.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g className="fill-current" fontSize={14}>
        {[1, 0.5, 0].map((share) => (
          <text key={share} x={CLOCK.left - 7} y={y(share) + 5} textAnchor="end">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <text key={k} x={x((k * reach) / 3)} y={CLOCK.foot + 19} textAnchor={k === 3 ? "end" : "middle"}>
            {formatNumber((k * reach) / 3, 0, locale)}
          </text>
        ))}
        <text x={CLOCK.right} y={CLOCK.height - 11} textAnchor="end">
          {t("experiments.carbon.scene.axis")}
        </text>
      </g>
      <polyline points={points(curve)} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.8} />
      {dated && <Found dated={dated} reach={reach} lab={setup.lab} />}
      <Counter setup={setup} counts={counts} dated={dated} />
    </svg>
  );
}

const CHART = { width: 400, height: 270, left: 46, right: 390, top: 30, foot: 224 } as const;
const LAST = CURVE_FROM + CURVE_STEP * (CURVE_AGES.length - 1);
/** How many years the calendar's chart may show: the narrowest that holds the years found. */
const WIDTHS = [700, 1200, LAST - CURVE_FROM] as const;

/** The stretch of the curve to show, years before 1950. */
function stretch(calendar: Calendar | null): Xy {
  if (!calendar) return [CURVE_FROM, LAST];
  const [old, young] = [calendar.spans[0].earliest, calendar.spans[calendar.spans.length - 1].latest];
  const width = WIDTHS.find((w) => w >= old - young + 200) ?? WIDTHS[2];
  const middle = Math.round((old + young) / 200) * 100;
  const from = Math.min(LAST - width, Math.max(CURVE_FROM, middle - width / 2));
  return [from, from + width];
}

/** A chart's frame with years BC along its foot, the older to the left. */
function Frame({ from, to, low, high, up }: { from: number; to: number; low: number; high: number; up: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const every = to - from > 1000 ? 500 : 200;
  const first = Math.ceil(yearBc(from) / every) * every;
  const years = Array.from({ length: 12 }, (_, k) => first + k * every).filter((year) => year <= yearBc(to));
  const x = (year: number) => CHART.left + ((to - (year + PRESENT - 1)) / (to - from)) * (CHART.right - CHART.left);
  const marks = Array.from({ length: 12 }, (_, k) => Math.ceil(low / every + k) * every).filter((a) => a <= high);
  return (
    <g fontSize={12} className="fill-current">
      <path
        d={`M${CHART.left} ${CHART.top - 6} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {marks.map((age) => (
        <text
          key={age}
          x={CHART.left - 6}
          y={CHART.foot - ((age - low) / (high - low)) * (CHART.foot - CHART.top) + 4}
          textAnchor="end"
        >
          {formatNumber(age, 0, locale)}
        </text>
      ))}
      {years.map((year) => (
        <text key={year} x={x(year)} y={CHART.foot + 16} textAnchor="middle">
          {year}
        </text>
      ))}
      <text x={6} y={15}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 10} textAnchor="end">
        {t("experiments.carbon.chart.axis_bc")}
      </text>
    </g>
  );
}

/**
 * The calendar: the ages wood of known years shows, wiggling, and across them the
 * band of the age measured. Where the two meet are the years that fit; how well
 * each does stands along the foot, those that make up 95 % in full colour.
 */
export function CalendarChart({ dated }: { dated: Dated | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const calendar = dated?.kind === "age" ? calibrate(dated.age, dated.age_error) : null;
  const [from, to] = stretch(calendar);
  const shown = CURVE_AGES.map((age, k) => ({ age, k, bp: CURVE_FROM + CURVE_STEP * k })).filter(
    ({ bp }) => bp >= from && bp <= to,
  );
  const ages = shown.map((one) => one.age);
  const [low, high] = [Math.min(...ages) - 250, Math.max(...ages) + 60];
  const x = (bp: number) => CHART.left + ((to - bp) / (to - from)) * (CHART.right - CHART.left);
  const y = (age: number) =>
    CHART.foot - (Math.min(high, Math.max(low, age)) - low) * ((CHART.foot - CHART.top) / (high - low));
  const most = calendar ? Math.max(...calendar.weights) : 1;
  const wide = (CURVE_STEP / (to - from)) * (CHART.right - CHART.left);
  const inside = (bp: number) => calendar?.spans.some((s) => bp >= s.latest && bp <= s.earliest) ?? false;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.carbon.view_calendar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame from={from} to={to} low={low} high={high} up={t("experiments.carbon.chart.axis_age")} />
      {calendar && dated && (
        <g fill={hue(FOUND_HUE)}>
          <rect
            x={CHART.left}
            y={y(dated.age + dated.age_error)}
            width={CHART.right - CHART.left}
            height={y(dated.age - dated.age_error) - y(dated.age + dated.age_error)}
            fillOpacity={0.3}
          />
          {shown.map(({ k, bp }) => {
            const tall = (calendar.weights[k] / most) * 62;
            return (
              <rect
                key={k}
                x={x(bp) - wide / 2}
                y={CHART.foot - tall}
                width={wide}
                height={tall}
                fillOpacity={inside(bp) ? 0.9 : 0.35}
              />
            );
          })}
        </g>
      )}
      <polyline
        points={points(shown.map(({ age, bp }): Xy => [x(bp), y(age)]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The trick: were the clock right, wood would show its true age (dashed). The rings
 * show less; at Ötzi's reading one has to go on from the dashed line to the curve,
 * and that is how many years the clock is slow.
 */
export function TreeChart({ age, error }: { age: number; error: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [from, to] = [CURVE_FROM, 6000];
  const [low, high] = [3700, 6000];
  const x = (bp: number) => CHART.left + ((to - bp) / (to - from)) * (CHART.right - CHART.left);
  const y = (at: number) => CHART.foot - ((at - low) / (high - low)) * (CHART.foot - CHART.top);
  const wood = CURVE_AGES.map((at, k): Xy => [CURVE_FROM + CURVE_STEP * k, at]).filter(([bp]) => bp <= to);
  const found = calibrate(age, error);
  const years: Xy = found ? [found.spans[0].earliest, found.spans[found.spans.length - 1].latest] : [age, age];
  const c = (key: string) => t(`experiments.carbon.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.carbon.view_trees")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame from={from} to={to} low={low} high={high} up={c("axis_age")} />
      <rect
        x={x(years[0])}
        y={y(age)}
        width={x(years[1]) - x(years[0])}
        height={CHART.foot - y(age)}
        fill={hue(FOUND_HUE)}
        fillOpacity={0.3}
      />
      <line
        x1={x(to)}
        y1={y(to)}
        x2={x(from)}
        y2={y(from)}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <polyline
        points={points(wood.map(([bp, at]): Xy => [x(bp), y(at)]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path d={`M${CHART.left} ${y(age)} H${x(age)}`} stroke={hue(FOUND_HUE)} strokeWidth={2} fill="none" />
      <circle cx={x(age)} cy={y(age)} r={5} fill={hue(FOUND_HUE)} />
      <g fontSize={12} fontWeight={600}>
        <text x={x(age) + 9} y={y(age) - 6} fill={hue(FOUND_HUE)}>
          {formatNumber(age, 0, locale)}
        </text>
        <text x={x(5450)} y={y(5700)} className="fill-current">
          {c("if_right")}
        </text>
        <text x={x(5980)} y={y(4750)} fill={hue(CURVE_HUE)}>
          {c("wood")}
        </text>
      </g>
    </svg>
  );
}
