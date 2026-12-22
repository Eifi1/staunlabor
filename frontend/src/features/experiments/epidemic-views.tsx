/**
 * The drawings of the flu in the boarding school: `SchoolView` (the 763 boys as
 * a board of dots), `CourseView` (the susceptible, the ill and the immune over
 * the days, with the boys in bed of 1978) and `TrickView` (the share ever ill
 * over R₀ beside the herd immunity threshold).
 *
 * Apart from `epidemic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `epidemic-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/epidemic.ts`); which dot is which boy is the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOYS,
  IN_BED,
  finalShare,
  type EpidemicFigures,
  type EpidemicRun,
  type Moment,
  type Outbreak,
} from "./simulate/epidemic";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the susceptible blue, the ill red, the vaccinated green. */
export const SUSCEPTIBLE_HUE = 2;
export const ILL_HUE = 4;
export const VACCINATED_HUE = 0;

/** The board: 28 dots a row, the first ill boy in its middle. */
const BOARD = { width: 300, height: 330, columns: 28, top: 30, cell: 300 / 28 };
const MIDDLE = 13 * BOARD.columns + 13;

/**
 * The order the boys fall ill in on the board: the first in the middle, the
 * others shuffled once by a fixed generator, so the flu shows up anywhere in
 * the school, as the model's well-mixed boys meet anyone. The vaccinated are
 * taken from the end of the same order.
 */
const ORDER: readonly number[] = (() => {
  const rest = Array.from({ length: BOYS }, (_, i) => i).filter((i) => i !== MIDDLE);
  let seed = 1978;
  for (let i = rest.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [MIDDLE, ...rest];
})();

/** The calendar day `day` days after 21 January 1978, in the reader's language. */
export function dateOf(day: number, locale: string): string {
  const at = new Date(Date.UTC(1978, 0, 21 + Math.floor(day)));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(at);
}

/** Whole boys: the vaccinated, those ever ill and of them the recovered, which the
 *  board colours. The ill are `I` rounded and the recovered the rest of those
 *  caught: rounded apart, the two left a red dot standing after the wave was over. */
function counts(now: Moment, vaccinated: number) {
  const vacc = Math.round(vaccinated);
  const caught = Math.min(BOYS - vacc, Math.max(0, Math.round(BOYS - now.susceptible - vaccinated)));
  const ill = Math.min(caught, Math.max(0, Math.round(now.ill)));
  return { vacc, caught, recovered: caught - ill };
}

/**
 * The school as a board of 763 dots, one a boy: blue who can still catch it,
 * red who is ill, grey who has had it, green rings the vaccinated; the day and
 * its date over it.
 */
export function SchoolView({ now, day, vaccinated }: { now: Moment; day: number; vaccinated: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { vacc, caught, recovered } = counts(now, vaccinated);
  const fillOf = (k: number) => {
    if (k >= BOYS - vacc) return "none";
    if (k < recovered) return "currentColor";
    return k < caught ? hue(ILL_HUE) : hue(SUSCEPTIBLE_HUE);
  };
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role="img"
      aria-label={t("experiments.epidemic.view_school")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={13} className="fill-current">
        {t("experiments.epidemic.school.day", { day: formatNumber(day, 1, locale) })}
      </text>
      <text x={BOARD.width - 10} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {dateOf(day, locale)}
      </text>
      {ORDER.map((slot, k) => {
        const cx = (slot % BOARD.columns) * BOARD.cell + BOARD.cell / 2;
        const cy = BOARD.top + Math.floor(slot / BOARD.columns) * BOARD.cell + BOARD.cell / 2;
        const fill = fillOf(k);
        return fill === "none" ? (
          <circle key={slot} cx={cx} cy={cy} r={3.2} fill="none" stroke={hue(VACCINATED_HUE)} strokeWidth={1.4} />
        ) : (
          <circle key={slot} cx={cx} cy={cy} r={3.9} fill={fill} fillOpacity={k < recovered ? 0.35 : 1} />
        );
      })}
    </svg>
  );
}

/** The course's frame in its own units. */
const COURSE = { width: 400, height: 240, left: 44, right: 388, top: 18, foot: 206 };

/** About five round ticks up to `end` days. */
function dayTicks(end: number): number[] {
  const raw = end / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);
}

/** A run's values as a polyline over the frame, every so many samples up to `end`. */
function track(r: EpidemicRun, values: number[], end: number, xOf: (d: number) => number, yOf: (n: number) => number) {
  const shown = r.day.findIndex((d) => d > end);
  const last = shown < 0 ? r.day.length : shown + 1;
  const every = Math.max(1, Math.ceil(last / 400));
  const points: string[] = [];
  for (let k = 0; k < last; k += every) points.push(`${xOf(r.day[k]).toFixed(1)},${yOf(values[k]).toFixed(1)}`);
  points.push(`${xOf(r.day[last - 1]).toFixed(1)},${yOf(values[last - 1]).toFixed(1)}`);
  return points.join(" ");
}

/**
 * Over the days: blue who can still catch it, red the ill, grey the immune
 * (recovered and vaccinated); the boys in bed of 1978 as dots; dashed `N/R₀`,
 * where the wave turns; the day now.
 */
export function CourseView({
  r,
  shown,
  day,
  end,
}: {
  r: EpidemicRun;
  shown: EpidemicFigures;
  day: number;
  end: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (d: number) => COURSE.left + (Math.min(d, end) / end) * (COURSE.right - COURSE.left);
  const yOf = (n: number) => COURSE.foot - (n / BOYS) * (COURSE.foot - COURSE.top);
  const turn = shown.threshold < BOYS ? yOf(shown.threshold) : null;
  const x = xOf(day);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.epidemic.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={COURSE.left} y1={COURSE.foot} x2={COURSE.right} y2={COURSE.foot} stroke="currentColor" />
      <line x1={COURSE.left} y1={COURSE.top} x2={COURSE.left} y2={COURSE.foot} stroke="currentColor" />
      {[0, 200, 400, 600, BOYS].map((n) => (
        <text key={n} x={COURSE.left - 4} y={yOf(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      {dayTicks(end).map((d) => (
        <text key={d} x={xOf(d)} y={COURSE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      <text x={COURSE.right} y={COURSE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.epidemic.course.axis_days")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.epidemic.course.axis_boys")}
      </text>
      {turn !== null && (
        <g>
          <line
            x1={COURSE.left}
            y1={turn}
            x2={COURSE.right}
            y2={turn}
            stroke={hue(SUSCEPTIBLE_HUE)}
            strokeOpacity={0.6}
            strokeDasharray="4 3"
          />
          <text x={COURSE.right - 2} y={turn - 4} fontSize={9} textAnchor="end" fill={hue(SUSCEPTIBLE_HUE)}>
            {t("experiments.epidemic.course.turn", { n: formatNumber(shown.threshold, 0, locale) })}
          </text>
        </g>
      )}
      <polyline points={track(r, r.immune, end, xOf, yOf)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline
        points={track(r, r.susceptible, end, xOf, yOf)}
        fill="none"
        stroke={hue(SUSCEPTIBLE_HUE)}
        strokeWidth={2}
      />
      <polyline points={track(r, r.ill, end, xOf, yOf)} fill="none" stroke={hue(ILL_HUE)} strokeWidth={2.2} />
      {IN_BED.map((bed, k) =>
        k + 1 <= end ? <circle key={k} cx={xOf(k + 1)} cy={yOf(bed)} r={2.6} className="fill-current" /> : null,
      )}
      <line x1={x} y1={COURSE.top} x2={x} y2={COURSE.foot} stroke="currentColor" strokeDasharray="2 3" />
    </svg>
  );
}

/** The trick's frame in its own units, and its R₀ from 0.5 to 10. */
const TRICK = { width: 320, height: 220, left: 40, right: 304, top: 16, foot: 186, low: 0.5, high: 10 };

/** `R₀` and the share ever ill for the outbreak's vaccinated share, along the axis. */
function caughtCurve(o: Outbreak): [number, number][] {
  const s0 = ((BOYS - 1) * (1 - o.vaccinated)) / BOYS;
  const r0 = ((BOYS - 1) * o.vaccinated) / BOYS;
  return Array.from({ length: 96 }, (_, k) => {
    const r = TRICK.low + ((TRICK.high - TRICK.low) * k) / 95;
    return [r, 1 - r0 - finalShare(r, s0, r0)];
  });
}

/**
 * The trick: the share of the school ever ill over `R₀` (the final-size
 * relation, for the vaccinated share set), and dashed the herd immunity
 * threshold `1 − 1/R₀`, the immune share at which the wave turns. The wave
 * shoots past it; the reader's `R₀` marked on both.
 */
export function TrickView({ outbreak, shown }: { outbreak: Outbreak; shown: EpidemicFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (r: number) => TRICK.left + ((r - TRICK.low) / (TRICK.high - TRICK.low)) * (TRICK.right - TRICK.left);
  const yOf = (share: number) => TRICK.foot - share * (TRICK.foot - TRICK.top);
  const curve = caughtCurve(outbreak)
    .map(([r, share]) => `${xOf(r).toFixed(1)},${yOf(share).toFixed(1)}`)
    .join(" ");
  const herd = Array.from({ length: 96 }, (_, k) => TRICK.low + ((TRICK.high - TRICK.low) * k) / 95)
    .filter((r) => r >= 1)
    .map((r) => `${xOf(r).toFixed(1)},${yOf(1 - 1 / r).toFixed(1)}`)
    .join(" ");
  const caught = 1 - shown.vaccinated / BOYS - shown.relation_never_share;
  const x = xOf(Math.min(TRICK.high, Math.max(TRICK.low, outbreak.r0)));
  const pct = (share: number) => formatNumber(100 * share, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.epidemic.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={TRICK.left - 4} y={yOf(share) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${pct(share)} %`}
        </text>
      ))}
      {[1, 2, 4, 6, 8, 10].map((r) => (
        <text key={r} x={xOf(r)} y={TRICK.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(r, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.epidemic.trick.axis_r0")}
      </text>
      <polyline points={herd} fill="none" stroke={hue(VACCINATED_HUE)} strokeWidth={1.8} strokeDasharray="5 4" />
      <polyline points={curve} fill="none" stroke={hue(ILL_HUE)} strokeWidth={2.2} />
      <text x={xOf(6.2)} y={yOf(1) + 12} fontSize={9} fill={hue(ILL_HUE)}>
        {t("experiments.epidemic.trick.caught")}
      </text>
      <text x={xOf(4.2)} y={yOf(1 - 1 / 4.2) + 16} fontSize={9} fill={hue(VACCINATED_HUE)}>
        {t("experiments.epidemic.trick.herd")}
      </text>
      <line x1={x} y1={TRICK.top} x2={x} y2={TRICK.foot} stroke="currentColor" strokeDasharray="2 3" />
      <circle cx={x} cy={yOf(caught)} r={4} fill={hue(ILL_HUE)} />
      {shown.herd_share > 0 && <circle cx={x} cy={yOf(shown.herd_share)} r={4} fill={hue(VACCINATED_HUE)} />}
      {/* Left of the line near the axis' end, where the words would leave the frame. */}
      <text
        x={x > TRICK.right - 90 ? x - 6 : x + 6}
        y={yOf(caught) + 14}
        fontSize={10}
        textAnchor={x > TRICK.right - 90 ? "end" : "start"}
        fill={hue(ILL_HUE)}
      >
        {t("experiments.epidemic.trick.marked", { n: pct(caught) })}
      </text>
    </svg>
  );
}
