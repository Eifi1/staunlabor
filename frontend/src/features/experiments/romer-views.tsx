/**
 * The drawings of the late moon's page: `OrbitView`, `TimetableChart`, `SumView`.
 *
 * Apart from `romer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `romer-sections.tsx` the text below it, and this file the drawings.
 * Every way and every minute is the port's (`simulate/romer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AU_M,
  JUPITER_M,
  SYNODIC_DAYS,
  VISIBLE_DAYS,
  allowedS,
  intervalDays,
  isVisible,
  lateS,
  type RoemerFigures,
  type Setup,
} from "./simulate/romer";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the light's extra way and the lateness, the earth, the sun, the reader's timetable. */
const LATE_HUE = 1;
const EARTH_HUE = 2;
const SUN_HUE = 4;
const PLAN_HUE = 2;

/** The scene: the sun's place, the earth's orbit (Jupiter's distance follows, to scale), Jupiter and Io's orbit enlarged. */
const SCENE = { width: 560, height: 250, sun: 92, cy: 142, orbit: 62, jupiter: 16, io: 28 } as const;
const JUPITER_X = SCENE.sun + (JUPITER_M / AU_M) * SCENE.orbit;
/** How far along the shadow Io stands when it is at the shadow's edge. */
const EDGE_X = Math.sqrt(SCENE.io ** 2 - SCENE.jupiter ** 2);

/** The words at the top: the day and the eclipse, how late it is seen and how far off the reader's timetable is. */
function SceneWords({ setup, shown }: { setup: Setup; shown: RoemerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.romer.scene.${key}`, o);
  const minutes = (seconds: number) => formatNumber(Math.abs(seconds) / 60, 1, locale);
  return (
    <g fontSize={13} className="fill-current">
      <text x={10} y={20}>
        {w("day", { day: formatNumber(setup.day, 0, locale), n: String(shown.eclipses) })}
      </text>
      <text x={10} y={40} fontSize={15} fontWeight={600}>
        {w("late", { late: minutes(shown.late_s) })}
      </text>
      {setup.minutes > 0 && (
        <text x={SCENE.width - 10} y={20} textAnchor="end">
          {w(shown.miss_s < 0 ? "early" : "still", {
            minutes: formatNumber(setup.minutes, 1, locale),
            miss: minutes(shown.miss_s),
          })}
        </text>
      )}
      {!shown.visible && (
        <text x={10} y={SCENE.height - 7}>
          {w("hidden")}
        </text>
      )}
    </g>
  );
}

/**
 * Sun, earth and Jupiter from above, turning with Jupiter, at the moment of an eclipse: Io at the
 * edge of the shadow (going in before the next opposition, coming out after the last), the light's
 * way to the earth, and in colour the part of it that is longer than at the opposition. The two
 * orbits are to scale with one another, the bodies and Io's orbit are not.
 */
export function OrbitView({ setup, shown }: { setup: Setup; shown: RoemerFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.romer.scene.${key}`);
  const { sun, cy, orbit } = SCENE;
  const angle = (2 * Math.PI * setup.day) / SYNODIC_DAYS;
  const earth = { x: sun + orbit * Math.cos(angle), y: cy - orbit * Math.sin(angle) };
  const side = setup.day <= SYNODIC_DAYS / 2 ? -1 : 1;
  const io = { x: JUPITER_X + EDGE_X, y: cy + side * SCENE.jupiter };
  const way = Math.hypot(io.x - earth.x, io.y - earth.y);
  const share = ((shown.extra_way_m / AU_M) * orbit) / way;
  const turn = { x: earth.x + share * (io.x - earth.x), y: earth.y + share * (io.y - earth.y) };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.romer.view_orbit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={sun} cy={cy} r={orbit} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <rect
        x={JUPITER_X}
        y={cy - SCENE.jupiter}
        width={SCENE.width - 8 - JUPITER_X}
        height={2 * SCENE.jupiter}
        className="fill-current"
        fillOpacity={0.22}
      />
      <circle
        cx={JUPITER_X}
        cy={cy}
        r={SCENE.io}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
      <g strokeWidth={2} strokeDasharray={shown.visible ? undefined : "2 5"}>
        <line x1={io.x} y1={io.y} x2={turn.x} y2={turn.y} stroke="currentColor" strokeOpacity={0.6} />
        <line x1={turn.x} y1={turn.y} x2={earth.x} y2={earth.y} stroke={hue(LATE_HUE)} strokeWidth={4} />
      </g>
      <circle cx={sun} cy={cy} r={9} fill={hue(SUN_HUE)} />
      <circle cx={JUPITER_X} cy={cy} r={SCENE.jupiter} className="fill-current" />
      <circle cx={io.x} cy={io.y} r={4.5} fill={hue(LATE_HUE)} stroke="currentColor" />
      <circle cx={earth.x} cy={earth.y} r={6} fill={hue(EARTH_HUE)} />
      <g
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {/* On the side away from the earth, or the light's way would run through the word. */}
        <text x={sun} y={side < 0 ? cy + 25 : cy - 15}>
          {w("sun")}
        </text>
        <text x={earth.x} y={side < 0 ? earth.y - 12 : earth.y + 21}>
          {w("earth")}
        </text>
        <text x={JUPITER_X} y={cy + 45}>
          {w("jupiter")}
        </text>
        <text x={508} y={cy + 34}>
          {w("shadow")}
        </text>
        <text x={io.x + 10} y={side < 0 ? io.y - 8 : io.y + 18} textAnchor="start">
          {w("io")}
        </text>
      </g>
      <SceneWords setup={setup} shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 340, height: 204, left: 30, right: 328, top: 36, base: 150 } as const;
const STEPS = 100;
/** Every how many eclipses a dot is drawn, and the least the axis reaches, minutes. */
const EVERY = 4;
const LEAST_TOP = 20;

/**
 * How late the eclipses are seen from one opposition to the next (dots, where they can be seen at
 * all) and what the reader's timetable allows (the line): with the right minutes it runs through them.
 */
export function TimetableChart({ setup, shown }: { setup: Setup; shown: RoemerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.romer.chart.${key}`, o);
  const top = Math.max(LEAST_TOP, setup.minutes);
  const x = (day: number) => CHART.left + (day / SYNODIC_DAYS) * (CHART.right - CHART.left);
  const y = (seconds: number) => CHART.base - (seconds / 60 / top) * (CHART.base - CHART.top);
  const interval = intervalDays();
  const days = Array.from({ length: Math.floor(SYNODIC_DAYS / interval / EVERY) + 1 }, (_, k) => k * EVERY * interval);
  const plan = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * SYNODIC_DAYS)
    .map((day) => `${x(day).toFixed(1)},${y(allowedS(day, setup.minutes)).toFixed(1)}`)
    .join(" ");
  const legend = CHART.height - 8;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.romer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(VISIBLE_DAYS)}
        y={CHART.top}
        width={x(SYNODIC_DAYS - VISIBLE_DAYS) - x(VISIBLE_DAYS)}
        height={CHART.base - CHART.top}
        className="fill-current"
        fillOpacity={0.1}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={plan} fill="none" stroke={hue(PLAN_HUE)} strokeWidth={2.5} />
      {days.filter(isVisible).map((day) => (
        <circle key={day} cx={x(day)} cy={y(lateS(day))} r={2.6} fill={hue(LATE_HUE)} />
      ))}
      <circle
        cx={x(setup.day)}
        cy={y(shown.late_s)}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={shown.visible ? undefined : "2 2"}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {w("axis_late")}
        </text>
        <text x={x(SYNODIC_DAYS / 2)} y={CHART.top - 7} textAnchor="middle">
          {w("hidden")}
        </text>
        {[0, 10, 20, 30]
          .filter((minutes) => minutes <= top)
          .map((minutes) => (
            <text key={minutes} x={CHART.left - 5} y={y(60 * minutes) + 3} textAnchor="end">
              {minutes}
            </text>
          ))}
        {[0, 100, 200, 300].map((day) => (
          <text key={day} x={x(day)} y={CHART.base + 13} textAnchor="middle">
            {day}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 28} textAnchor="end">
          {w("axis_days")}
        </text>
        <circle cx={34} cy={legend - 3} r={2.6} fill={hue(LATE_HUE)} />
        <text x={41} y={legend}>
          {w("seen")}
        </text>
        <line x1={150} y1={legend - 3} x2={168} y2={legend - 3} stroke={hue(PLAN_HUE)} strokeWidth={2.5} />
        <text x={173} y={legend}>
          {w("plan", { minutes: formatNumber(setup.minutes, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The sum's drawing: the rows' eclipses, the last one the last within the four months. */
const SUM = { width: 340, height: 160, bar: 74, long: 180, first: 34, row: 32, thick: 16 } as const;
const COUNTS = [1, 10, 30, 67] as const;

/** How late Io's 1st, 10th, 30th and 67th eclipse after an opposition is: nothing one would notice, then minutes. */
export function SumView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.romer.sum.${key}`, o);
  const rows = COUNTS.map((n) => ({ n, late: lateS(n * intervalDays()) }));
  const longest = rows[rows.length - 1].late;
  const words = (seconds: number) =>
    seconds < 60
      ? `${formatNumber(seconds, seconds < 1 ? 1 : 0, locale)} s`
      : `${formatNumber(seconds / 60, 1, locale)} min`;
  return (
    <svg
      viewBox={`0 0 ${SUM.width} ${SUM.height}`}
      role="img"
      aria-label={t("experiments.romer.view_sum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={8} y={16}>
          {w("title")}
        </text>
        {rows.map(({ n, late }, i) => {
          const y = SUM.first + i * SUM.row;
          const long = Math.max(1, (late / longest) * SUM.long);
          return (
            <g key={n}>
              <text x={8} y={y + 12}>
                {w("number", { n: String(n) })}
              </text>
              <rect x={SUM.bar} y={y} width={long} height={SUM.thick} fill={hue(LATE_HUE)} />
              <text x={SUM.bar + long + 8} y={y + 12} fontWeight={600}>
                {words(late)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
