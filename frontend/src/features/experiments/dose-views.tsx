/**
 * The drawings of how long the coffee lasts: `BodyView` (the cup, the stomach
 * and the body at the hour now), `DayView` (the level over the day with its cups
 * and bedtime) and `TrickView` (what is left of one cup, halving with every
 * half-life).
 *
 * Apart from `dose-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dose-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/dose.ts`); the glasses and the arrow are the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  WAKEFUL_MG,
  bloodMgPerL,
  bodyMg,
  breakDownPerH,
  cupHours,
  settledMgPerL,
  waterL,
  type Day,
  type DoseFigures,
} from "./simulate/dose";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the caffeine, the same day repeated, bedtime and the cups. */
const DRINK_HUE = 3;
const AGAIN_HUE = 2;
const BED_HUE = 4;

/** The clock as hours after midnight, as a page's figures write it: 20.82 → 20:49. */
export function clockOf(hour: number): string {
  const whole = Math.floor(hour) % 24;
  const minutes = Math.round((hour - Math.floor(hour)) * 60);
  const over = minutes === 60;
  return `${String((whole + (over ? 1 : 0)) % 24).padStart(2, "0")}:${String(over ? 0 : minutes).padStart(2, "0")}`;
}

/** The body's own drawing in its units: the cup, the stomach, the body. */
const BODY = { width: 320, height: 256, cup: 48, stomach: 134, body: 194, left: 28, right: 292 };

/** A bar as full as `share` of it, drawn from the left, its words above it (on the
 *  filled part they would hardly be read), from `from` on. */
function Bar({ y, share, hue, label, from }: { y: number; share: number; hue: string; label: string; from: number }) {
  const full = BODY.right - BODY.left;
  return (
    <g>
      <rect x={BODY.left} y={y} width={full} height={26} rx={6} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <rect x={BODY.left} y={y} width={Math.max(0, Math.min(1, share)) * full} height={26} rx={6} fill={hue} />
      <text x={from} y={y - 7} fontSize={12} className="fill-current">
        {label}
      </text>
    </g>
  );
}

/**
 * The cup, what still waits in the stomach and what is in the body, at the hour
 * now: the bars are shares of the biggest the day gets, so they can be compared
 * through the day. Under them, what the blood holds.
 */
export function BodyView({ d, shown, hour }: { d: Day; shown: DoseFigures; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.dose.body.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const inside = bodyMg(d, hour);
  const level = bloodMgPerL(d, hour);
  const waiting = Math.max(0, inside - level * waterL(d));
  const most = Math.max(1, shown.peak_mg_per_l * waterL(d) + 0.99 * d.mg);
  const drunk = cupHours(d).filter((h) => h <= hour).length;
  return (
    <svg
      viewBox={`0 0 ${BODY.width} ${BODY.height}`}
      role="img"
      aria-label={t("experiments.dose.view_body")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={BODY.left} y={22} fontSize={14} className="fill-current">
        {v("clock", { clock: clockOf(hour) })}
      </text>
      <text x={BODY.right} y={22} fontSize={12} textAnchor="end" fill={hue(DRINK_HUE)}>
        {v("cups", { drunk: String(drunk), cups: String(d.cups) })}
      </text>
      <g aria-hidden>
        <path
          d={`M${BODY.left + 10},${BODY.cup} h34 l-4,26 h-26 Z`}
          fill={drunk > 0 ? hue(DRINK_HUE) : "none"}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <path
          d={`M${BODY.left + 48},${BODY.cup + 10} q12,0 12,12 v${BODY.stomach - BODY.cup - 22}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
      </g>
      <text x={BODY.left + 62} y={BODY.cup + 20} fontSize={12} className="fill-current">
        {v("cup", { mg: n(0.99 * d.mg, 0) })}
      </text>
      <Bar
        y={BODY.stomach}
        share={waiting / most}
        hue={hue(AGAIN_HUE)}
        label={v("stomach", { mg: n(waiting, 0) })}
        from={BODY.left + 70}
      />
      <Bar
        y={BODY.body}
        share={inside / most}
        hue={hue(DRINK_HUE)}
        label={v("body", { mg: n(inside, 0) })}
        from={BODY.left}
      />
      <text x={BODY.left} y={BODY.body + 43} fontSize={12} fontWeight={600} fill={hue(DRINK_HUE)}>
        {v("level", { level: n(level, 2) })}
      </text>
      <text x={BODY.right} y={BODY.body + 43} fontSize={11} textAnchor="end" className="fill-current">
        {inside >= WAKEFUL_MG ? v("over") : v("under")}
      </text>
    </svg>
  );
}

/** The course's frame in its own units. */
const COURSE = { width: 400, height: 240, left: 44, right: 388, top: 20, foot: 204 };

/** About five round ticks from `from` up to `to`. */
function ticksBetween(from: number, to: number, count = 5): number[] {
  const raw = (to - from) / count;
  const power = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  const first = Math.ceil(from / step - 1e-9) * step;
  return Array.from({ length: Math.floor((to - first) / step + 1e-9) + 1 }, (_, i) => first + i * step);
}

/** The frame of a chart: its two axes, their ticks and words. */
function Axes({
  xs,
  ys,
  xOf,
  yOf,
  digits,
  xWord,
  yWord,
  asClock = false,
}: {
  xs: number[];
  ys: number[];
  xOf: (v: number) => number;
  yOf: (v: number) => number;
  digits: number;
  xWord: string;
  yWord: string;
  asClock?: boolean;
}) {
  const locale = useLocale();
  return (
    <g>
      <line x1={COURSE.left} y1={COURSE.foot} x2={COURSE.right} y2={COURSE.foot} stroke="currentColor" />
      <line x1={COURSE.left} y1={COURSE.top} x2={COURSE.left} y2={COURSE.foot} stroke="currentColor" />
      {ys.map((y) => (
        <text key={y} x={COURSE.left - 4} y={yOf(y) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(y, digits, locale)}
        </text>
      ))}
      {xs.map((x) => (
        <text key={x} x={xOf(x)} y={COURSE.foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {asClock ? clockOf(x) : formatNumber(x, 0, locale)}
        </text>
      ))}
      <text x={COURSE.right} y={COURSE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {xWord}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {yWord}
      </text>
    </g>
  );
}

/** A cup's mark on the foot of the course, and bedtime's line. */
function DayMarks({
  d,
  shown,
  xOf,
  yOf,
}: {
  d: Day;
  shown: DoseFigures;
  xOf: (h: number) => number;
  yOf: (v: number) => number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const bed = xOf(d.bed_h);
  return (
    <g>
      {cupHours(d).map((h) => (
        <g key={h} aria-hidden>
          <line x1={xOf(h)} y1={COURSE.foot} x2={xOf(h)} y2={COURSE.foot - 7} stroke={hue(DRINK_HUE)} strokeWidth={2} />
          <circle cx={xOf(h)} cy={COURSE.foot - 11} r={3} fill={hue(DRINK_HUE)} />
        </g>
      ))}
      <line x1={bed} y1={COURSE.top} x2={bed} y2={COURSE.foot} stroke={hue(BED_HUE)} strokeDasharray="4 3" />
      {/* Under the hour now, which ends at the right edge: at bedtime the two would cross. */}
      <text x={bed - 4} y={COURSE.top + 22} fontSize={9} textAnchor="end" fill={hue(BED_HUE)}>
        {t("experiments.dose.course.bed")}
      </text>
      {shown.quiet_h !== null && shown.quiet_h < d.bed_h && (
        <g>
          <line
            x1={xOf(shown.quiet_h)}
            y1={yOf(0)}
            x2={xOf(shown.quiet_h)}
            y2={COURSE.top}
            stroke={hue(BED_HUE)}
            strokeOpacity={0.45}
          />
          <text x={xOf(shown.quiet_h) + 3} y={COURSE.top + 34} fontSize={9} fill={hue(BED_HUE)}>
            {t("experiments.dose.course.quiet", { clock: clockOf(shown.quiet_h) })}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * The level in the blood over the day: the curve, the cups on its foot, bedtime
 * dashed, the hour now as a dot, and dashed the same day drunk over and over.
 */
export function DayView({
  d,
  shown,
  hour,
  from,
  to,
}: {
  d: Day;
  shown: DoseFigures;
  hour: number;
  from: number;
  to: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(0.2, 1.15 * shown.settled_bed_mg_per_l, 1.15 * shown.peak_mg_per_l);
  const xOf = (h: number) => COURSE.left + ((h - from) / (to - from)) * (COURSE.right - COURSE.left);
  const yOf = (v: number) => COURSE.foot - (v / most) * (COURSE.foot - COURSE.top);
  const at = (h: number, v: number) => `${xOf(h).toFixed(1)},${yOf(v).toFixed(1)}`;
  const steps = Array.from({ length: 241 }, (_, i) => from + ((to - from) * i) / 240);
  const hours = [...steps, ...cupHours(d).filter((h) => h > from && h < to)].sort((a, b) => a - b);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.dose.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={ticksBetween(from, to, 6)}
        ys={ticksBetween(0, most)}
        xOf={xOf}
        yOf={yOf}
        digits={most < 3 ? 1 : 0}
        xWord={t("experiments.dose.course.axis_clock")}
        yWord={t("experiments.dose.course.axis_level")}
        asClock
      />
      <DayMarks d={d} shown={shown} xOf={xOf} yOf={yOf} />
      <polyline
        points={hours.map((h) => at(h, settledMgPerL(d, h))).join(" ")}
        fill="none"
        stroke={hue(AGAIN_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline
        points={hours.map((h) => at(h, bloodMgPerL(d, h))).join(" ")}
        fill="none"
        stroke={hue(DRINK_HUE)}
        strokeWidth={2}
      />
      <circle cx={xOf(hour)} cy={yOf(bloodMgPerL(d, hour))} r={4} fill={hue(DRINK_HUE)} />
      <text x={COURSE.right} y={COURSE.top + 10} fontSize={10} textAnchor="end" fill={hue(DRINK_HUE)}>
        {t("experiments.dose.course.now", {
          level: formatNumber(bloodMgPerL(d, hour), 2, locale),
          clock: clockOf(hour),
        })}
      </text>
    </svg>
  );
}

/** The hours after a cup the trick is drawn over, and the half-lives it marks. */
const AFTER_H = 24;
const MARKS = [1, 2, 3, 4, 5];

/**
 * What is left of one cup over the hours after it: the reader's half-life, with
 * a smoker's 3.5 hours and the 11.5 of the end of a pregnancy for company, and
 * the marks where a half, a quarter and an eighth are left.
 */
export function TrickView({ d }: { d: Day }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (h: number) => COURSE.left + (h / AFTER_H) * (COURSE.right - COURSE.left);
  const yOf = (share: number) => COURSE.foot - share * (COURSE.foot - COURSE.top);
  const curve = (half: number) =>
    Array.from({ length: 97 }, (_, i) => {
      const h = (AFTER_H * i) / 96;
      return `${xOf(h).toFixed(1)},${yOf(2 ** (-h / half)).toFixed(1)}`;
    }).join(" ");
  const others: [number, number][] = [
    [3.5, AGAIN_HUE],
    [11.5, BED_HUE],
  ];
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.dose.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={ticksBetween(0, AFTER_H, 6)}
        ys={[0, 0.25, 0.5, 0.75, 1]}
        xOf={xOf}
        yOf={yOf}
        digits={2}
        xWord={t("experiments.dose.trick.axis_after")}
        yWord={t("experiments.dose.trick.axis_share")}
      />
      {others.map(([half, tone]) => (
        <polyline
          key={half}
          points={curve(half)}
          fill="none"
          stroke={hue(tone)}
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      ))}
      <polyline points={curve(d.half_life_h)} fill="none" stroke={hue(DRINK_HUE)} strokeWidth={2} />
      {MARKS.filter((k) => k * d.half_life_h <= AFTER_H).map((k) => (
        <g key={k}>
          <circle cx={xOf(k * d.half_life_h)} cy={yOf(2 ** -k)} r={3} fill={hue(DRINK_HUE)} />
          <text x={xOf(k * d.half_life_h) + 5} y={yOf(2 ** -k) - 4} fontSize={9} fill={hue(DRINK_HUE)}>
            {formatNumber(100 * 2 ** -k, 1, locale)}
          </text>
        </g>
      ))}
      <text x={COURSE.right} y={COURSE.top + 10} fontSize={10} textAnchor="end" fill={hue(DRINK_HUE)}>
        {t("experiments.dose.trick.yours", {
          half: formatNumber(d.half_life_h, 1, locale),
          rate: formatNumber(breakDownPerH(d), 3, locale),
        })}
      </text>
    </svg>
  );
}
