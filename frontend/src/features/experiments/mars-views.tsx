/**
 * The drawings of the page of the bus to Mars: `SceneView`, `GapChart`, `TrickView`.
 *
 * The page (`mars-page.tsx`) holds the state and the play, `mars-sections.tsx` the text below it.
 * Every place and day is the port's (`simulate/mars.ts`). The two circles and the way between them
 * are to scale; the sun, the planets and the probe are drawn far larger, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  crossing,
  DAYS,
  EARTH_MKM,
  figures,
  LEAST_KM_S,
  MARS_LAP_D,
  MARS_MKM,
  nextLaunch,
  places,
  WINDOW_D,
  type Launch,
  type MarsFigures,
} from "./simulate/mars";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the earth, of Mars, of the sun and of the probe's way. */
const EARTH_HUE = 0;
const MARS_HUE = 4;
const SUN_HUE = 3;
const PROBE_HUE = 2;

type Place = readonly [number, number];

/** The solar system in units, Mars's circle 140 across from the middle. */
const SCENE = { width: 420, height: 336, cx: 210, cy: 170, mars: 140, foot: 326 };
const K = SCENE.mars / MARS_MKM;
/** The way is drawn from so many places, evenly in time. */
const STEPS = 90;

const placeOf = (deg: number, mkm: number): Place => {
  const angle = (deg * Math.PI) / 180;
  return [SCENE.cx + K * mkm * Math.cos(angle), SCENE.cy - K * mkm * Math.sin(angle)];
};
const wayOf = (way: readonly Place[]) => way.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The four things drawn, in the lower corners, clear of the circles. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.mars.scene.${key}`);
  const right = SCENE.width - 10;
  const text = { fontSize: 13, className: "fill-current" };
  return (
    <>
      <circle cx={14} cy={SCENE.foot - 23} r={5} fill={hue(EARTH_HUE)} />
      <text x={24} y={SCENE.foot - 18} {...text}>
        {s("earth")}
      </text>
      <circle cx={14} cy={SCENE.foot - 5} r={5} fill={hue(MARS_HUE)} />
      <text x={24} y={SCENE.foot} {...text}>
        {s("mars")}
      </text>
      <circle cx={right} cy={SCENE.foot - 23} r={3.5} className="fill-current" />
      <text x={right - 10} y={SCENE.foot - 18} textAnchor="end" {...text}>
        {s("probe")}
      </text>
      <circle cx={right} cy={SCENE.foot - 5} r={5} fill="none" stroke={hue(MARS_HUE)} strokeDasharray="3 2" />
      <text x={right - 10} y={SCENE.foot} textAnchor="end" {...text}>
        {s("then")}
      </text>
    </>
  );
}

/**
 * The sun in the middle, both planets on their circles and the probe on its way, `days` after the
 * launch. The picture is turned so that the earth always starts on the right. The dashed ring is
 * where Mars will be as the probe crosses its circle: there from the start, so that a visitor who
 * keeps the picture still sees whether they meet.
 */
export function SceneView({ launch, shown, days }: { launch: Launch; shown: MarsFigures; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { flight } = shown;
  const end = flight?.days ?? shown.lap_d;
  const way = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) => {
        const there = places(launch, (end * i) / STEPS);
        return placeOf(there.probe_deg, there.probe_mkm);
      }),
    [launch, end],
  );
  const now = places(launch, days);
  const probe = placeOf(now.probe_deg, now.probe_mkm);
  const mars = placeOf(now.mars_deg, MARS_MKM);
  const earth = placeOf(now.earth_deg, EARTH_MKM);
  const start = placeOf(0, EARTH_MKM);
  const flown = [...way.slice(0, Math.floor((STEPS * days) / end) + 1), probe];
  const arrived = flight !== null && days >= flight.days;
  const then = flight ? placeOf(places(launch, flight.days).mars_deg, MARS_MKM) : null;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.mars.scene.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mars.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[EARTH_MKM, MARS_MKM].map((mkm) => (
        <circle
          key={mkm}
          cx={SCENE.cx}
          cy={SCENE.cy}
          r={K * mkm}
          fill="none"
          stroke={hue(mkm === MARS_MKM ? MARS_HUE : EARTH_HUE)}
          strokeOpacity={0.55}
        />
      ))}
      <circle cx={SCENE.cx} cy={SCENE.cy} r={9} fill={hue(SUN_HUE)} />
      <polyline points={wayOf(way)} fill="none" stroke={hue(PROBE_HUE)} strokeDasharray="4 4" strokeOpacity={0.8} />
      <polyline points={wayOf(flown)} fill="none" stroke={hue(PROBE_HUE)} strokeWidth={3} />
      <circle cx={start[0]} cy={start[1]} r={7} fill="none" stroke={hue(EARTH_HUE)} strokeDasharray="3 2" />
      {then && <circle cx={then[0]} cy={then[1]} r={10} fill="none" stroke={hue(MARS_HUE)} strokeDasharray="4 3" />}
      {arrived && !shown.met && (
        <line x1={probe[0]} y1={probe[1]} x2={mars[0]} y2={mars[1]} stroke="currentColor" strokeDasharray="2 4" />
      )}
      <circle cx={earth[0]} cy={earth[1]} r={6} fill={hue(EARTH_HUE)} />
      <circle cx={mars[0]} cy={mars[1]} r={6} fill={hue(MARS_HUE)} />
      <circle cx={probe[0]} cy={probe[1]} r={4} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={1.5} />
      <text x={10} y={20} fontSize={14} className="fill-current">
        {s("day", { n: n(days) })}
      </text>
      {arrived && (
        <text x={SCENE.width - 10} y={20} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
          {shown.met ? s("met") : s("apart", { km: n(shown.gap_mkm ?? 0) })}
        </text>
      )}
      <Legend />
    </svg>
  );
}

/** The chart's plot in the drawing's units, and the top of its scale, million km. */
const CHART = { width: 560, height: 236, left: 44, right: 546, top: 42, bottom: 186, most: 460 };
/** A place every four days. */
const CHART_STEP_D = 4;

/**
 * How far the probe and Mars are apart as the probe crosses Mars's circle, over the day of the
 * launch, for the push that is set. The line comes down to naught on the days of the bus only.
 */
export function GapChart({ launch, shown }: { launch: Launch; shown: MarsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const push = launch.push_km_s;
  const line = useMemo(
    () =>
      Array.from({ length: (DAYS[1] - DAYS[0]) / CHART_STEP_D + 1 }, (_, i) => {
        const day = DAYS[0] + CHART_STEP_D * i;
        return [day, figures({ day, push_km_s: push }).gap_mkm ?? 0] as const;
      }),
    [push],
  );
  const x = (day: number) => CHART.left + ((day - DAYS[0]) / (DAYS[1] - DAYS[0])) * (CHART.right - CHART.left);
  const y = (mkm: number) => CHART.bottom - (mkm / CHART.most) * (CHART.bottom - CHART.top);
  const n = (v: number) => formatNumber(v, 0, locale);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.mars.chart.${key}`, values);
  const text = { fontSize: 14, className: "fill-current" };
  const first = shown.lead_deg === null ? null : nextLaunch(DAYS[0], shown.lead_deg);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mars.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={17} {...text}>
        {c("axis_gap")}
      </text>
      {[0, 200, 400].map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 7} y={y(v) + 5} textAnchor="end" {...text}>
            {n(v)}
          </text>
        </g>
      ))}
      {[-200, 0, 200, 400, 600, 800].map((day) => (
        <text key={day} x={x(day)} y={CHART.bottom + 19} textAnchor={day === 800 ? "end" : "middle"} {...text}>
          {n(day)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle" {...text}>
        {c("axis_day")}
      </text>
      {first === null ? (
        <text x={(CHART.left + CHART.right) / 2} y={y(290)} textAnchor="middle" {...text}>
          {c("none")}
        </text>
      ) : (
        <>
          {[first, first + WINDOW_D].map((day) => (
            <g key={day}>
              <line
                x1={x(day)}
                y1={CHART.top}
                x2={x(day)}
                y2={CHART.bottom}
                stroke={hue(PROBE_HUE)}
                strokeDasharray="4 4"
              />
              <text x={x(day)} y={CHART.top - 6} textAnchor="middle" {...text}>
                {c("bus", { day: n(day) })}
              </text>
            </g>
          ))}
          <polyline
            points={wayOf(line.map(([day, mkm]) => [x(day), y(mkm)]))}
            fill="none"
            stroke={hue(MARS_HUE)}
            strokeWidth={2.5}
          />
          <circle
            cx={x(launch.day)}
            cy={y(shown.gap_mkm ?? 0)}
            r={6}
            fill="currentColor"
            stroke="var(--bg-surface)"
            strokeWidth={1.5}
          />
        </>
      )}
    </svg>
  );
}

/** The timetable in the drawing's units: days −120 to 980 on `left` to `right`, four rows. */
const TABLE = { width: 420, height: 226, left: 104, right: 414, first: -120, last: 980, row: 46, top: 26, bar: 11 };
const TABLE_PUSHES = [LEAST_KM_S, 4, 5] as const;

const tableX = (day: number) =>
  TABLE.left + ((day - TABLE.first) / (TABLE.last - TABLE.first)) * (TABLE.right - TABLE.left);

/** One leg of a trip: a bar as long as its days, their number above it. A wait is a hollow bar. */
function Leg({
  from,
  days,
  row,
  words,
  fill,
}: {
  from: number;
  days: number;
  row: number;
  words: string;
  fill: string;
}) {
  const top = TABLE.top + TABLE.row * row;
  return (
    <>
      <rect
        x={tableX(from)}
        y={top}
        width={tableX(from + days) - tableX(from)}
        height={TABLE.bar}
        fill={fill}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <text
        x={tableX(from + days / 2)}
        y={top - 6}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {words}
      </text>
    </>
  );
}

/**
 * The timetable: three pushes, each with its flights from the two buses, and the sparing round trip
 * with its wait. The upright lines are the days on which the earth passes Mars.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.mars.trick.${key}`, values);
  const daysOf = (days: number) => c("days", { n: formatNumber(days, 0, locale) });
  const rows = TABLE_PUSHES.map((push) => {
    const flight = crossing(push);
    const days = flight?.days ?? 0;
    const first = nextLaunch(DAYS[0], (flight?.round_deg ?? 0) - (360 * days) / MARS_LAP_D);
    return { push, days, first };
  });
  const [{ first, days }] = rows;
  const wait = figures({ day: 0, push_km_s: LEAST_KM_S }).wait_d ?? 0;
  const label = { x: 8, fontSize: 13, className: "fill-current" };
  const foot = TABLE.height - 28;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.mars.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, WINDOW_D].map((day) => (
        <g key={day}>
          <line x1={tableX(day)} y1={6} x2={tableX(day)} y2={foot} stroke={hue(MARS_HUE)} strokeDasharray="4 4" />
          <text x={tableX(day)} y={TABLE.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
            {c("nearest")}
          </text>
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={r.push}>
          <text y={TABLE.top + TABLE.row * i + TABLE.bar} {...label}>
            {`${formatNumber(r.push, i === 0 ? 2 : 0, locale)} km/s`}
          </text>
          {[r.first, r.first + WINDOW_D].map((from) => (
            <Leg key={from} from={from} days={r.days} row={i} words={daysOf(r.days)} fill={hue(PROBE_HUE)} />
          ))}
        </g>
      ))}
      <text y={TABLE.top + TABLE.row * 3 + TABLE.bar} {...label}>
        {c("both")}
      </text>
      <Leg from={first} days={days} row={3} words={daysOf(days)} fill={hue(PROBE_HUE)} />
      <Leg
        from={first + days}
        days={wait}
        row={3}
        words={c("wait", { n: formatNumber(wait, 0, locale) })}
        fill="var(--bg-surface)"
      />
      <Leg from={first + days + wait} days={days} row={3} words={daysOf(days)} fill={hue(PROBE_HUE)} />
    </svg>
  );
}
