/**
 * The drawings of the noon sun's page: `SkyView`, `YearChart`, `TrickView`.
 *
 * The page holds the state and the play, `analemma-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/analemma.ts`).
 */
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LAST_DAY, moment, type Moment, type Setup } from "./simulate/analemma";
import { STAGE, VIEW_FRAME } from "./stage";

/** The world's orbit and axis, without the day. */
export type Orbit = Omit<Setup, "day">;

/** The palette's blue for the tilt, orange for the sun, red for the ellipse. */
const TILT_HUE = 2;
const SUN_HUE = 3;
const ELLIPSE_HUE = 4;
/** A photo a week. */
const WEEK = 7;
/** Noon on the first of each month of 2000, days since noon on 1 January. */
const MONTHS = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
/** Two days this far apart round the year stand about equally high: they add up to twice the June solstice's day. */
const MIRROR = 344;
/** Below this tilt the month's letters would stand on one another. */
const LETTERS_FROM_DEG = 8;

/** The sky's panel and the stretched one, in the drawing's units; `perDeg` is both panels' scale upwards. */
const SCENE = { width: 400, height: 300, ground: 272, perDeg: 2.75, top: 12 };
const SKY = { left: 8, right: 132, middle: 68 };
const WIDE = { left: 148, right: 392, middle: 270, half: 100 };
/** How high the sky's equator stands in the south at 47.5° north, degrees. */
const EQUATOR_DEG = 42.5;
const EQUATOR_Y = SCENE.ground - EQUATOR_DEG * SCENE.perDeg;

/** The photos of a whole year, a day apart. */
export function yearPath(orbit: Orbit): Moment[] {
  return Array.from({ length: LAST_DAY + 1 }, (_, day) => moment({ ...orbit, day }));
}

/** The day as a date of the leap year 2000, in the reader's language. */
export function dateText(day: number, locale: string, month: "long" | "short" = "long"): string {
  const at = Date.UTC(2000, 0, 1 + Math.floor(day));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month, timeZone: "UTC" }).format(at);
}

/** The months' first letters in the reader's language. */
function monthLetters(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { month: "narrow", timeZone: "UTC" });
  // Chinese writes "1月": the number alone fits.
  return MONTHS.map((_, k) => format.format(Date.UTC(2000, k, 1)).replace("月", ""));
}

/** The minutes at the drawing's edge: 20, or as many twenties as the figure needs. */
const reachOf = (path: Moment[]) =>
  20 * Math.max(1, Math.ceil(Math.max(...path.map(({ ahead_min }) => Math.abs(ahead_min))) / 18));

const weeksTo = (path: Moment[], day: number) => path.filter((_, k) => k % WEEK === 0 && k <= day);

/** The meadow with a house at its edge, off the sun's way. */
function Ground() {
  const { ground } = SCENE;
  return (
    <g aria-hidden>
      <line x1={SKY.left} y1={ground} x2={SKY.right} y2={ground} stroke="currentColor" strokeWidth={2} />
      <rect x={12} y={ground - 16} width={18} height={16} className="fill-current" fillOpacity={0.6} />
      <path
        d={`M9,${ground - 16} L21,${ground - 26} L33,${ground - 16} Z`}
        className="fill-current"
        fillOpacity={0.6}
      />
    </g>
  );
}

/** The photos laid over one another, as wide as they are high on the sky. */
function Sky({ path, day, now }: { path: Moment[]; day: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sun = useChartHue()(SUN_HUE);
  const s = (key: string) => t(`experiments.analemma.scene.${key}`);
  const x = (at: Moment) => SKY.middle + SCENE.perDeg * at.right_deg;
  const y = (at: Moment) => EQUATOR_Y - SCENE.perDeg * at.up_deg;
  return (
    <g>
      <line
        x1={SKY.left}
        y1={EQUATOR_Y}
        x2={SKY.right}
        y2={EQUATOR_Y}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <Ground />
      {weeksTo(path, day).map((at, k) => (
        <circle key={k} cx={x(at)} cy={y(at)} r={1.8} fill={sun} fillOpacity={0.75} />
      ))}
      <circle cx={x(now)} cy={y(now)} r={4.5} fill={sun} />
      <text x={SKY.left + 4} y={20} fontSize={11} className="fill-current">
        {`${dateText(day, locale, "short")}, 12:00`}
      </text>
      <text x={SKY.left + 4} y={SCENE.ground + 16} fontSize={11} className="fill-current">
        {s("east")}
      </text>
      <text x={SKY.middle} y={SCENE.ground + 16} fontSize={11} textAnchor="middle" className="fill-current">
        {s("south")}
      </text>
      <text x={SKY.right - 4} y={SCENE.ground + 16} fontSize={11} textAnchor="end" className="fill-current">
        {s("west")}
      </text>
    </g>
  );
}

/** How far a month's letter stands off the line. */
const LETTER_OFF = 10;

/** The same figure pulled wide: the sundial's lead in minutes sideways, the months at its edge. */
function Stretched({ orbit, path, day, now }: { orbit: Orbit; path: Moment[]; day: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sun = useChartHue()(SUN_HUE);
  const reach = reachOf(path);
  const x = (at: Moment) => WIDE.middle + (at.ahead_min / reach) * WIDE.half;
  const y = (at: Moment) => EQUATOR_Y - SCENE.perDeg * at.declination_deg;
  const letters = orbit.tilt_deg < LETTERS_FROM_DEG ? [] : monthLetters(locale);
  /** A letter stands beside the line, square to it, on the figure's outside: right where the other half of the year
   *  lies left, down where the line runs level at the foot and up where it does at the top. */
  const beside = (first: number) => {
    const [before, after] = [path[Math.max(0, first - 3)], path[first + 3]];
    const [along, down] = [x(after) - x(before), y(after) - y(before)];
    const long = Math.hypot(along, down) || 1;
    const right = path[first].ahead_min >= path[MIRROR - first].ahead_min ? 1 : -1;
    const low = path[first].declination_deg < 0 ? 0.5 : -0.5;
    const out = (down * right - along * low >= 0 ? LETTER_OFF : -LETTER_OFF) / long;
    return { x: x(path[first]) + out * down, y: y(path[first]) - out * along + 3 };
  };
  return (
    <g>
      <line
        x1={WIDE.middle}
        y1={SCENE.top + 18}
        x2={WIDE.middle}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line
        x1={WIDE.left}
        y1={EQUATOR_Y}
        x2={WIDE.right}
        y2={EQUATOR_Y}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <line x1={WIDE.left} y1={SCENE.ground} x2={WIDE.right} y2={SCENE.ground} stroke="currentColor" />
      <polyline
        points={path.map((at) => `${x(at).toFixed(1)},${y(at).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={sun}
        strokeOpacity={0.4}
        strokeWidth={1.2}
      />
      {weeksTo(path, day).map((at, k) => (
        <circle key={k} cx={x(at)} cy={y(at)} r={2.4} fill={sun} fillOpacity={0.8} />
      ))}
      <circle cx={x(now)} cy={y(now)} r={5.5} fill={sun} />
      {letters.map((letter, k) => (
        <text key={k} {...beside(MONTHS[k])} fontSize={9} textAnchor="middle" className="fill-current">
          {letter}
        </text>
      ))}
      <text x={WIDE.middle - 62} y={22} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.analemma.scene.slow")}
      </text>
      <text x={WIDE.middle + 62} y={22} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.analemma.scene.fast")}
      </text>
      {[-reach, 0, reach].map((minutes) => (
        <text
          key={minutes}
          x={WIDE.middle + (minutes / reach) * WIDE.half}
          y={SCENE.ground + 16}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {`${minutes > 0 ? "+" : ""}${formatNumber(minutes, 0, locale)} min`}
        </text>
      ))}
    </g>
  );
}

/**
 * The camera's view to the south with every weekly photo so far, to scale but for the suns' size, and
 * beside it the same figure pulled wide, its whole path faint.
 */
export function SkyView({ orbit, path, day, now }: { orbit: Orbit; path: Moment[]; day: number; now: Moment }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.analemma.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sky path={path} day={day} now={now} />
      <Stretched orbit={orbit} path={path} day={day} now={now} />
    </svg>
  );
}

const CHART = { width: 320, height: 186, left: 34, right: 312, top: 28, base: 164 };

/** The sundial's lead over the year: what the tilt alone gives, what the ellipse alone, and both together. */
export function YearChart({ orbit, path, day, now }: { orbit: Orbit; path: Moment[]; day: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = reachOf(path);
  const x = (at: number) => CHART.left + (at / LAST_DAY) * (CHART.right - CHART.left);
  const y = (minutes: number) => (CHART.top + CHART.base) / 2 - (minutes / reach) * ((CHART.base - CHART.top) / 2);
  const line = (points: Moment[]) =>
    points.map((at, k) => `${x(k).toFixed(1)},${y(at.ahead_min).toFixed(1)}`).join(" ");
  const curves = [
    { key: "tilt", points: yearPath({ ...orbit, eccentricity: 0 }), stroke: hue(TILT_HUE), dash: "5 3", width: 1.5 },
    { key: "ellipse", points: yearPath({ ...orbit, tilt_deg: 0 }), stroke: hue(ELLIPSE_HUE), dash: "2 3", width: 1.5 },
    { key: "both", points: path, stroke: hue(SUN_HUE), dash: undefined, width: 2.2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.analemma.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-reach, 0, reach].map((minutes) => (
        <g key={minutes}>
          <line
            x1={CHART.left}
            y1={y(minutes)}
            x2={CHART.right}
            y2={y(minutes)}
            stroke="currentColor"
            strokeOpacity={minutes === 0 ? 0.9 : 0.25}
          />
          <text x={CHART.left - 4} y={y(minutes) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${minutes > 0 ? "+" : ""}${formatNumber(minutes, 0, locale)}`}
          </text>
        </g>
      ))}
      {curves.map(({ key, points, stroke, dash, width }, k) => (
        <g key={key}>
          <polyline points={line(points)} fill="none" stroke={stroke} strokeWidth={width} strokeDasharray={dash} />
          <line
            x1={8 + 104 * k}
            y1={12}
            x2={22 + 104 * k}
            y2={12}
            stroke={stroke}
            strokeWidth={width}
            strokeDasharray={dash}
          />
          <text x={26 + 104 * k} y={15} fontSize={9} className="fill-current">
            {t(`experiments.analemma.chart.${key}`)}
          </text>
        </g>
      ))}
      <circle cx={x(day)} cy={y(now.ahead_min)} r={4.5} fill={hue(SUN_HUE)} />
      {monthLetters(locale).map((letter, k) => (
        <text
          key={k}
          x={x(MONTHS[k] + 15)}
          y={CHART.height - 7}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {letter}
        </text>
      ))}
    </svg>
  );
}

const TRICK = { width: 480, height: 190, equator: 86, perDeg: 2.9, perMin: 3, middles: [80, 240, 400] };

/** The tilt's eight, the ellipse's line, and the earth's eight that both together make. */
export function TrickView({ orbit }: { orbit: Orbit }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const parts = [
    { key: "tilt", points: yearPath({ ...orbit, eccentricity: 0 }), stroke: hue(TILT_HUE) },
    { key: "ellipse", points: yearPath({ ...orbit, tilt_deg: 0 }), stroke: hue(ELLIPSE_HUE) },
    { key: "both", points: yearPath(orbit), stroke: hue(SUN_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.analemma.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(({ key, points, stroke }, k) => {
        const middle = TRICK.middles[k];
        const place = (at: Moment) =>
          `${(middle + TRICK.perMin * at.ahead_min).toFixed(1)},${(TRICK.equator - TRICK.perDeg * at.declination_deg).toFixed(1)}`;
        return (
          <g key={key}>
            <line x1={middle} y1={12} x2={middle} y2={160} stroke="currentColor" strokeOpacity={0.3} />
            <line
              x1={middle - 56}
              y1={TRICK.equator}
              x2={middle + 56}
              y2={TRICK.equator}
              stroke="currentColor"
              strokeOpacity={0.3}
            />
            <polyline points={points.map(place).join(" ")} fill="none" stroke={stroke} strokeWidth={3} />
            <text x={middle} y={180} fontSize={12} textAnchor="middle" className="fill-current">
              {t(`experiments.analemma.chart.${key}`)}
            </text>
          </g>
        );
      })}
      {["+", "="].map((sign, k) => (
        <text
          key={sign}
          x={160 + 160 * k}
          y={TRICK.equator + 8}
          fontSize={24}
          textAnchor="middle"
          className="fill-current"
        >
          {sign}
        </text>
      ))}
    </svg>
  );
}
