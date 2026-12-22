/**
 * The drawings of the growth that levels off: `FlaskView` (the flask with its
 * yeast as dots), `CourseView` (the amount over the hours beside Carlson's
 * measurements), `PaceView` (what grows back an hour over the amount, against
 * the harvest) and `TrickView` (how fast a unit of yeast grows, over the amount).
 *
 * Apart from `yeast-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `yeast-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/yeast.ts`); where a dot floats is the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CARLSON, amount, free, growth, perUnit, type Flask, type YeastFigures } from "./simulate/yeast";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the yeast, growth without a limit, the harvest. */
const YEAST_HUE = 3;
const FREE_HUE = 2;
const HARVEST_HUE = 4;

/** The flask in its own units: the neck, the shoulders, the foot, the liquid's top. */
const FLASK = {
  width: 320,
  height: 272,
  cx: 160,
  neck: 24,
  neckTop: 24,
  shoulder: 92,
  foot: 254,
  half: 124,
  level: 138,
};
/** Units of yeast to a dot, and the dots' spacing. */
const UNITS_A_DOT = 2;
const SPACING = 6.1;

/** Half the flask's width at height `y`, inside. */
const halfAt = (y: number) =>
  FLASK.neck + ((FLASK.half - FLASK.neck) * (y - FLASK.shoulder)) / (FLASK.foot - FLASK.shoulder);

/** Where the dots float: a triangular grid in the liquid, nudged and shuffled
 *  once by a fixed generator, so yeast turns up anywhere in the flask. */
const PLACES: readonly (readonly [number, number])[] = (() => {
  let seed = 1913;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const places: [number, number][] = [];
  const row = SPACING * 0.866;
  for (let j = 0; FLASK.level + 6 + j * row < FLASK.foot - 4; j++) {
    const y = FLASK.level + 6 + j * row;
    const half = halfAt(y) - 6;
    for (let x = -half + (j % 2) * (SPACING / 2); x <= half; x += SPACING) {
      places.push([FLASK.cx + x + (random() - 0.5) * 1.6, y + (random() - 0.5) * 1.6]);
    }
  }
  for (let i = places.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [places[i], places[j]] = [places[j], places[i]];
  }
  return places;
})();

/** The tube that takes the harvest out: up through the neck and over to a glass, dripping. */
function Siphon({ hue }: { hue: string }) {
  const { cx, level, neckTop } = FLASK;
  return (
    <g aria-hidden>
      <path
        d={`M${cx + 8},${level + 34} L${cx + 8},${neckTop - 10} L${cx + 112},${neckTop - 10} L${cx + 112},${neckTop + 22}`}
        fill="none"
        stroke={hue}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <circle cx={cx + 112} cy={neckTop + 32} r={2.6} fill={hue} />
      <circle cx={cx + 112} cy={neckTop + 43} r={2.6} fill={hue} />
      <path
        d={`M${cx + 96},${neckTop + 38} l3,30 h26 l3,-30`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * The flask from the side: a dot for every two units of yeast, the liquid the
 * cloudier the more there is; the hour, the amount and what is growing an hour
 * at its left, and the tube of the harvest while it is taken.
 */
export function FlaskView({ f, hour }: { f: Flask; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.yeast.flask.${key}`, o);
  const n = amount(f, hour);
  const dots = Math.min(PLACES.length, Math.ceil(n / UNITS_A_DOT));
  const { cx, neck, neckTop, shoulder, foot, half, level, width, height } = FLASK;
  const top = halfAt(level);
  const taking = f.harvest_per_h > 0 && hour >= f.harvest_from_h && n > 0;
  const grown = growth(f, n);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.yeast.view_flask")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${cx - top},${level} L${cx + top},${level} L${cx + half - 2},${foot} L${cx - half + 2},${foot} Z`}
        fill={hue(YEAST_HUE)}
        fillOpacity={0.06 + 0.24 * Math.min(1, n / 1000)}
      />
      {PLACES.slice(0, dots).map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={2.3} fill={hue(YEAST_HUE)} />
      ))}
      {taking && <Siphon hue={hue(HARVEST_HUE)} />}
      <path
        d={`M${cx - neck},${neckTop} L${cx - neck},${shoulder} L${cx - half},${foot - 6} Q${cx - half - 2},${foot + 4} ${cx - half + 10},${foot + 4} L${cx + half - 10},${foot + 4} Q${cx + half + 2},${foot + 4} ${cx + half},${foot - 6} L${cx + neck},${shoulder} L${cx + neck},${neckTop}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <line x1={cx - neck - 6} y1={neckTop} x2={cx + neck + 6} y2={neckTop} stroke="currentColor" strokeWidth={3} />
      <text x={10} y={26} fontSize={14} className="fill-current">
        {v("hour", { hour: formatNumber(hour, 1, locale) })}
      </text>
      <text x={10} y={48} fontSize={14} fontWeight={600} fill={hue(YEAST_HUE)}>
        {v("amount", { n: formatNumber(n, 0, locale) })}
      </text>
      <text x={10} y={68} fontSize={12} className="fill-current">
        {v("grows", { n: formatNumber(grown, 0, locale) })}
      </text>
      {taking && (
        <text x={width - 10} y={106} fontSize={12} textAnchor="end" fill={hue(HARVEST_HUE)}>
          {v("taken", { n: formatNumber(f.harvest_per_h, 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The course's frame in its own units. */
const COURSE = { width: 400, height: 240, left: 40, right: 388, top: 20, foot: 206 };

/** About five round ticks from naught up to `end`. */
function ticksTo(end: number): number[] {
  const raw = end / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  return Array.from({ length: Math.floor(end / step + 1e-9) + 1 }, (_, i) => i * step);
}

/** The hours the course is drawn at: evenly to `end`, and where the harvest begins and the flask is empty. */
function hoursTo(f: Flask, shown: YeastFigures, end: number): number[] {
  const even = Array.from({ length: 241 }, (_, i) => (i * end) / 240);
  const kinks = [f.harvest_from_h, shown.empty_h].filter((h): h is number => h !== null && h < end);
  return [...even, ...kinks].sort((a, b) => a - b);
}

/** The frame of a chart: its two axes, their ticks and words. */
function Axes({
  box,
  xs,
  ys,
  xOf,
  yOf,
  digits = 0,
  xWord,
  yWord,
}: {
  box: { width: number; height: number; left: number; right: number; top: number; foot: number };
  xs: number[];
  ys: number[];
  xOf: (v: number) => number;
  yOf: (v: number) => number;
  digits?: number;
  xWord: string;
  yWord: string;
}) {
  const locale = useLocale();
  return (
    <g>
      <line x1={box.left} y1={box.foot} x2={box.right} y2={box.foot} stroke="currentColor" />
      <line x1={box.left} y1={box.top} x2={box.left} y2={box.foot} stroke="currentColor" />
      {ys.map((n) => (
        <text key={n} x={box.left - 4} y={yOf(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(n, digits, locale)}
        </text>
      ))}
      {xs.map((x) => (
        <text key={x} x={xOf(x)} y={box.foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(x, 0, locale)}
        </text>
      ))}
      <text x={box.right} y={box.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {xWord}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {yWord}
      </text>
    </g>
  );
}

/** What the harvest adds to the course: the hour it begins and, dashed, the watershed. */
function HarvestMarks({
  f,
  shown,
  xOf,
  yOf,
}: {
  f: Flask;
  shown: YeastFigures;
  xOf: (h: number) => number;
  yOf: (n: number) => number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = xOf(f.harvest_from_h);
  return (
    <g>
      <line x1={x} y1={COURSE.top} x2={x} y2={COURSE.foot} stroke={hue(HARVEST_HUE)} strokeOpacity={0.6} />
      <text x={x + 4} y={COURSE.foot - 6} fontSize={9} fill={hue(HARVEST_HUE)}>
        {t("experiments.yeast.course.harvest", { n: formatNumber(f.harvest_per_h, 0, locale) })}
      </text>
      {shown.watershed !== null && (
        <g>
          <line
            x1={x}
            y1={yOf(shown.watershed)}
            x2={COURSE.right}
            y2={yOf(shown.watershed)}
            stroke={hue(HARVEST_HUE)}
            strokeDasharray="4 3"
          />
          <text x={COURSE.right} y={yOf(shown.watershed) - 4} fontSize={9} textAnchor="end" fill={hue(HARVEST_HUE)}>
            {t("experiments.yeast.course.watershed", { n: formatNumber(shown.watershed, 0, locale) })}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * The amount over the hours: the model's curve, Carlson's nineteen amounts as
 * dots, dashed the same yeast without a limit and the most the flask holds; the
 * harvest's beginning and its watershed; and the hour now.
 */
export function CourseView({ f, shown, hour, end }: { f: Flask; shown: YeastFigures; hour: number; end: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = 1.1 * Math.max(f.capacity, f.start, CARLSON[CARLSON.length - 1]);
  const xOf = (h: number) => COURSE.left + (h / end) * (COURSE.right - COURSE.left);
  const yOf = (n: number) => COURSE.foot - (n / most) * (COURSE.foot - COURSE.top);
  const at = (h: number, n: number) => `${xOf(h).toFixed(1)},${yOf(n).toFixed(1)}`;
  const hours = hoursTo(f, shown, end);
  const leaves = Math.min(end, Math.max(0, Math.log(most / f.start) / f.r_per_h));
  const unbounded = Array.from({ length: 61 }, (_, i) => (i * leaves) / 60);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.yeast.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={COURSE}
        xs={ticksTo(end)}
        ys={ticksTo(most)}
        xOf={xOf}
        yOf={yOf}
        xWord={t("experiments.yeast.course.axis_hours")}
        yWord={t("experiments.yeast.course.axis_amount")}
      />
      <line
        x1={COURSE.left}
        y1={yOf(f.capacity)}
        x2={COURSE.right}
        y2={yOf(f.capacity)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={COURSE.right} y={yOf(f.capacity) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`K = ${formatNumber(f.capacity, 0, locale)}`}
      </text>
      <polyline
        points={unbounded.map((h) => at(h, free(f, h))).join(" ")}
        fill="none"
        stroke={hue(FREE_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      {f.harvest_per_h > 0 && f.harvest_from_h < end && <HarvestMarks f={f} shown={shown} xOf={xOf} yOf={yOf} />}
      <polyline
        points={hours.map((h) => at(h, amount(f, h))).join(" ")}
        fill="none"
        stroke={hue(YEAST_HUE)}
        strokeWidth={2.4}
      />
      {CARLSON.map((n, h) =>
        h <= end ? <circle key={h} cx={xOf(h)} cy={yOf(n)} r={2.6} className="fill-current" stroke="none" /> : null,
      )}
      <circle cx={xOf(hour)} cy={yOf(amount(f, hour))} r={5} fill={hue(YEAST_HUE)} />
    </svg>
  );
}

/** The two smaller charts' frame in their own units. */
const SMALL = { width: 340, height: 206, left: 36, right: 328, top: 20, foot: 174 };

/**
 * What grows back an hour over the amount in the flask, a hill highest at half
 * the flask: Carlson's own hours as dots (what the yeast gained, over the mean
 * of the hour's two amounts), the harvest as a line, the flask now as the thick
 * dot. Where the hill stands above the line, the stock grows; below it, it shrinks.
 */
export function PaceView({ f, shown, hour }: { f: Flask; shown: YeastFigures; hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const gains = CARLSON.slice(1).map((b, k) => [(CARLSON[k] + b) / 2, b - CARLSON[k]] as const);
  const wide = 1.05 * Math.max(f.capacity, CARLSON[CARLSON.length - 1]);
  const high = 1.15 * Math.max(shown.most_growth, f.harvest_per_h, ...gains.map(([, g]) => g));
  const xOf = (n: number) => SMALL.left + (Math.min(n, wide) / wide) * (SMALL.right - SMALL.left);
  const yOf = (g: number) => SMALL.foot - (Math.max(0, g) / high) * (SMALL.foot - SMALL.top);
  const hill = Array.from({ length: 81 }, (_, i) => (i * f.capacity) / 80)
    .map((n) => `${xOf(n).toFixed(1)},${yOf(growth(f, n)).toFixed(1)}`)
    .join(" ");
  const now = amount(f, hour);
  const line = yOf(f.harvest_per_h);
  // The harvest's word sits inside the hill, where no curve crosses it: under the line,
  // but above it where the line passes over the hill or lies close to the axis.
  const under = f.harvest_per_h > shown.most_growth || line > SMALL.foot - 16 ? -5 : 12;
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.yeast.view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={SMALL}
        xs={ticksTo(wide)}
        ys={ticksTo(high)}
        xOf={xOf}
        yOf={yOf}
        xWord={t("experiments.yeast.pace.axis_amount")}
        yWord={t("experiments.yeast.pace.axis_growth")}
      />
      <polyline points={hill} fill="none" stroke={hue(YEAST_HUE)} strokeWidth={2.4} />
      {gains.map(([n, g]) => (
        <circle key={n} cx={xOf(n)} cy={yOf(g)} r={2.4} className="fill-current" stroke="none" />
      ))}
      {f.harvest_per_h > 0 && (
        <g>
          <line x1={SMALL.left} y1={line} x2={SMALL.right} y2={line} stroke={hue(HARVEST_HUE)} strokeWidth={2} />
          <text x={xOf(f.capacity / 2)} y={line + under} fontSize={9} textAnchor="middle" fill={hue(HARVEST_HUE)}>
            {t("experiments.yeast.course.harvest", { n: formatNumber(f.harvest_per_h, 0, locale) })}
          </text>
        </g>
      )}
      <circle cx={xOf(now)} cy={yOf(growth(f, now))} r={5} fill={hue(YEAST_HUE)} />
    </svg>
  );
}

/**
 * The trick: how fast a unit of yeast grows, over how much there is. By the
 * law a straight line from `r` in an empty flask down to naught at `K`; dashed
 * the same yeast without a limit, which would keep `r`; Carlson's hours as dots.
 */
export function TrickView({ f }: { f: Flask }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const seen = perUnit();
  const wide = 1.05 * Math.max(f.capacity, CARLSON[CARLSON.length - 1]);
  const high = 1.1 * Math.max(f.r_per_h, ...seen.map(([, g]) => g));
  const xOf = (n: number) => SMALL.left + (n / wide) * (SMALL.right - SMALL.left);
  const yOf = (g: number) => SMALL.foot - (g / high) * (SMALL.foot - SMALL.top);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.yeast.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.yeast.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={SMALL}
        xs={ticksTo(wide)}
        ys={ticksTo(high)}
        xOf={xOf}
        yOf={yOf}
        digits={high < 1 ? 1 : 0}
        xWord={w("axis_amount")}
        yWord={w("axis_growth")}
      />
      <line
        x1={SMALL.left}
        y1={yOf(f.r_per_h)}
        x2={SMALL.right}
        y2={yOf(f.r_per_h)}
        stroke={hue(FREE_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <text x={SMALL.right} y={yOf(f.r_per_h) + 12} fontSize={9} textAnchor="end" fill={hue(FREE_HUE)}>
        {w("free", { r: formatNumber(f.r_per_h, 4, locale) })}
      </text>
      <line
        x1={xOf(0)}
        y1={yOf(f.r_per_h)}
        x2={xOf(f.capacity)}
        y2={yOf(0)}
        stroke={hue(YEAST_HUE)}
        strokeWidth={2.4}
      />
      {seen.map(([n, g]) => (
        <circle key={n} cx={xOf(n)} cy={yOf(g)} r={2.6} className="fill-current" stroke="none" />
      ))}
    </svg>
  );
}
