/**
 * The drawings of why winter is cold: `SkyView`, `YearChart`, `BeamView`, `UprightChart`.
 *
 * Apart from `seasons-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `seasons-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/seasons.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  YEAR,
  YEAR_DAYS,
  calendar,
  declinationDeg,
  nOf,
  skyPoint,
  sun,
  type SkyPoint,
  type YearDay,
} from "./simulate/seasons";
import { STAGE, VIEW_FRAME } from "./stage";

const TODAY_HUE = 0;
const REFERENCE_HUE = 2;
const UPRIGHT_HUE = 4;
const RAD = Math.PI / 180;
/** The solstices of 2026 as whole days: 21 June and 21 December. */
const MARKS = calendar();
export const JUNE_DAY = Math.round(MARKS.june);
export const DECEMBER_DAY = Math.round(MARKS.december);
export const NEAREST_DAY = Math.round(MARKS.perihelion);

/** A day of 2026 as the reader's language writes it, short ("3 Jan") or long ("3 January"). */
export function dateText(day: number, locale: string, month: "short" | "long" = "long"): string {
  const at = Date.UTC(YEAR, 0, Math.round(day));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month, timeZone: "UTC" }).format(at);
}

/** Hours as "8 h 34 min". */
export function hoursMinutes(hours: number, locale: string): string {
  const total = Math.round(hours * 60);
  return `${formatNumber(Math.floor(total / 60), 0, locale)} h ${String(total % 60).padStart(2, "0")} min`;
}

/** The dome in its own units: the observer's place, the sky's radius, the camera's height above the ground. */
const SKY = { width: 360, height: 252, cx: 180, cy: 172, r: 148, look: 25 };
const LOOK_SIN = Math.sin(SKY.look * RAD);
const LOOK_COS = Math.cos(SKY.look * RAD);
/** Where the camera stands, degrees from the north through the east: south-south-east of the
 *  observer in the northern half of the earth, north-north-west in the southern, so the noon
 *  sun stands in front, to the left of the middle, and the paths draw apart as ellipses (seen
 *  from straight behind the observer, they crowded along the dome's rim). */
const cameraOf = (latitude: number) => (latitude >= 0 ? 160 : 340) * RAD;

type Direction = { east: number; north: number; up: number };

/** A direction on the sky, seen at a slant from above by the camera at `camera`. */
function project(p: Direction, camera: number): [number, number] {
  const [ce, cn] = [Math.sin(camera), Math.cos(camera)];
  const right = -cn * p.east + ce * p.north;
  const up = -LOOK_SIN * (ce * p.east + cn * p.north) + LOOK_COS * p.up;
  return [SKY.cx + SKY.r * right, SKY.cy - SKY.r * up];
}

/** The day's path in runs above and below the horizon, every 2° of hour angle. */
function pathRuns(latitude: number, dec: number, camera: number): { up: boolean; points: string }[] {
  const runs: { up: boolean; points: string[] }[] = [];
  for (let h = -180; h <= 180; h += 2) {
    const p = skyPoint(latitude, dec, h);
    const [x, y] = project(p, camera);
    const up = p.up >= 0;
    const last = runs[runs.length - 1];
    if (last && last.up === up) last.points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    else runs.push({ up, points: [`${x.toFixed(1)},${y.toFixed(1)}`] });
  }
  return runs.map((r) => ({ up: r.up, points: r.points.join(" ") }));
}

/** The compass on the horizon: its four letters just outside the ground's rim. */
function Compass({ camera }: { camera: number }) {
  const { t } = useTranslation();
  const at = (east: number, north: number) => project({ east, north, up: 0 }, camera);
  const marks: [string, [number, number]][] = [
    [t("experiments.seasons.sky.n"), at(0, 1)],
    [t("experiments.seasons.sky.e"), at(1, 0)],
    [t("experiments.seasons.sky.s"), at(0, -1)],
    [t("experiments.seasons.sky.w"), at(-1, 0)],
  ];
  return (
    <g fontSize={11} className="fill-current" textAnchor="middle">
      {marks.map(([word, [x, y]]) => {
        const [dx, dy] = [x - SKY.cx, y - SKY.cy];
        const far = Math.hypot(dx, dy) || 1;
        return (
          <text key={word} x={x + (11 * dx) / far} y={y + (11 * dy) / far + 4}>
            {word}
          </text>
        );
      })}
    </g>
  );
}

/**
 * The sky over the place as a dome seen at a slant from above: the day's path
 * (bold, dotted where it runs under the horizon), the paths at both solstices
 * and the equinoxes (thin), the noon sun with its height, and the observer in
 * the middle of the ground.
 */
export function SkyView({ latitude, day, tilt }: { latitude: number; day: number; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const camera = cameraOf(latitude);
  const dec = declinationDeg(sun(nOf(day)).longitude_deg, tilt);
  const references = tilt > 0 ? [tilt, 0, -tilt] : [0];
  const noon: SkyPoint = skyPoint(latitude, dec, 0);
  const [sx, sy] = project(noon, camera);
  const label = (d: number) =>
    d === 0 ? t("experiments.seasons.sky.equinox") : dateText(d > 0 ? JUNE_DAY : DECEMBER_DAY, locale, "short");
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.seasons.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${SKY.cx - SKY.r},${SKY.cy} A${SKY.r},${SKY.r} 0 0 1 ${SKY.cx + SKY.r},${SKY.cy}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
      />
      <ellipse
        cx={SKY.cx}
        cy={SKY.cy}
        rx={SKY.r}
        ry={SKY.r * LOOK_SIN}
        className="fill-current"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {references.map((d) => {
        const runs = pathRuns(latitude, d, camera);
        const [lx, ly] = project(skyPoint(latitude, d, 0), camera);
        return (
          <g key={d}>
            {runs
              .filter((r) => r.up)
              .map((r) => (
                <polyline
                  key={r.points}
                  points={r.points}
                  fill="none"
                  stroke={hue(REFERENCE_HUE)}
                  strokeOpacity={0.6}
                />
              ))}
            <text x={lx + 22} y={ly + 17} fontSize={9} textAnchor="end" className="fill-current">
              {label(d)}
            </text>
          </g>
        );
      })}
      {pathRuns(latitude, dec, camera).map((r) => (
        <polyline
          key={`${r.up}${r.points}`}
          points={r.points}
          fill="none"
          stroke={hue(TODAY_HUE)}
          strokeWidth={r.up ? 2.5 : 1.2}
          strokeDasharray={r.up ? undefined : "2 3"}
          strokeOpacity={r.up ? 1 : 0.6}
        />
      ))}
      <circle cx={sx} cy={sy} r={7} fill={hue(TODAY_HUE)} fillOpacity={noon.up >= 0 ? 1 : 0.35} />
      <text x={sx} y={sy - 11} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(noon.altitude_deg, 1, locale)}°`}
      </text>
      <Compass camera={camera} />
      <g stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
        <circle cx={SKY.cx} cy={SKY.cy - 15} r={2.6} fill="currentColor" />
        <line x1={SKY.cx} y1={SKY.cy - 12} x2={SKY.cx} y2={SKY.cy - 3} />
        <line x1={SKY.cx} y1={SKY.cy - 3} x2={SKY.cx - 3} y2={SKY.cy + 3} />
        <line x1={SKY.cx} y1={SKY.cy - 3} x2={SKY.cx + 3} y2={SKY.cy + 3} />
      </g>
    </svg>
  );
}

/** The year's charts in their own units: the panels' tops and feet, the days' span. */
const YEAR_PLOT = {
  width: 360,
  height: 236,
  left: 42,
  right: 350,
  dayTop: 16,
  dayFoot: 98,
  lightTop: 136,
  lightFoot: 216,
};
/** The first day of each month in 2026. */
const MONTH_STARTS = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
const xOfDay = (d: number) => YEAR_PLOT.left + ((d - 1) / (YEAR_DAYS - 1)) * (YEAR_PLOT.right - YEAR_PLOT.left);

/** A curve over the year between `top` and `foot`, from naught to `most`. */
function curve(values: number[], top: number, foot: number, most: number): string {
  return values
    .map((v, i) => `${xOfDay(i + 1).toFixed(1)},${(foot - (Math.min(v, most) / most) * (foot - top)).toFixed(1)}`)
    .join(" ");
}

/** The months along the foot: a tick at each first, the name of every third. */
function Months({ y }: { y: number }) {
  const locale = useLocale();
  const name = (m: number) =>
    new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(Date.UTC(YEAR, m, 1));
  return (
    <g className="fill-current" fontSize={9}>
      {MONTH_STARTS.map((d, m) => (
        <g key={d}>
          <line x1={xOfDay(d)} y1={y} x2={xOfDay(d)} y2={y + 3} stroke="currentColor" />
          {m % 3 === 0 && (
            <text x={xOfDay(d) + 2} y={y + 12}>
              {name(m)}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/** The light's scale: the most of the year, rounded up to a hundred W/m², at least 500. */
export const lightTop = (days: YearDay[]) =>
  Math.max(500, Math.ceil(Math.max(...days.map((d) => d.insolation_w_m2)) / 100) * 100);

/**
 * The year at the place: the day's length over the year (above, 0 to 24 h)
 * and the light a level square metre gets in a day at the top of the air
 * (below, the day's mean in W/m²), the chosen day as a line through both.
 */
export function YearChart({ days, day }: { days: YearDay[]; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const P = YEAR_PLOT;
  const top = lightTop(days);
  const today = days[Math.round(day) - 1];
  const x = xOfDay(Math.round(day));
  const yDay = P.dayFoot - (today.day_h / 24) * (P.dayFoot - P.dayTop);
  const yLight = P.lightFoot - (today.insolation_w_m2 / top) * (P.lightFoot - P.lightTop);
  const right = x > (P.left + P.right) / 2;
  return (
    <svg
      viewBox={`0 0 ${P.width} ${P.height}`}
      role="img"
      aria-label={t("experiments.seasons.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[P.dayFoot, P.lightFoot].map((y) => (
        <line key={y} x1={P.left} y1={y} x2={P.right} y2={y} stroke="currentColor" />
      ))}
      <line
        x1={P.left}
        y1={(P.dayTop + P.dayFoot) / 2}
        x2={P.right}
        y2={(P.dayTop + P.dayFoot) / 2}
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeDasharray="3 3"
      />
      <polyline
        points={curve(
          days.map((d) => d.day_h),
          P.dayTop,
          P.dayFoot,
          24,
        )}
        fill="none"
        stroke={hue(TODAY_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={curve(
          days.map((d) => d.insolation_w_m2),
          P.lightTop,
          P.lightFoot,
          top,
        )}
        fill="none"
        stroke={hue(REFERENCE_HUE)}
        strokeWidth={2}
      />
      <line x1={x} y1={P.dayTop - 4} x2={x} y2={P.lightFoot} stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={x} cy={yDay} r={4} fill={hue(TODAY_HUE)} />
      <circle cx={x} cy={yLight} r={4} fill={hue(REFERENCE_HUE)} />
      <g fontSize={9} className="fill-current" textAnchor={right ? "end" : "start"}>
        <text x={x + (right ? -6 : 6)} y={yDay - 6}>
          {hoursMinutes(today.day_h, locale)}
        </text>
        <text x={x + (right ? -6 : 6)} y={yLight - 6}>
          {`${formatNumber(today.insolation_w_m2, 0, locale)} W/m²`}
        </text>
      </g>
      <g fontSize={9} className="fill-current" textAnchor="end">
        <text x={P.left - 4} y={P.dayTop + 4}>
          24 h
        </text>
        <text x={P.left - 4} y={(P.dayTop + P.dayFoot) / 2 + 3}>
          12 h
        </text>
        <text x={P.left - 4} y={P.dayFoot}>
          0
        </text>
        <text x={P.left - 4} y={P.lightTop + 4}>
          {formatNumber(top, 0, locale)}
        </text>
        <text x={P.left - 4} y={P.lightFoot}>
          0
        </text>
      </g>
      <g fontSize={9} className="fill-current">
        <text x={P.left + 4} y={P.dayTop - 5}>
          {t("experiments.seasons.chart.day_axis")}
        </text>
        <text x={P.left + 4} y={P.lightTop - 5}>
          {t("experiments.seasons.chart.light_axis")}
        </text>
      </g>
      <Months y={P.lightFoot} />
    </svg>
  );
}

/** One beam at noon in its own units: a metre in px, the ground's line, the panel's width. */
const BEAM = { width: 360, height: 150, metre: 34, ground: 122, panel: 180 };

/** A beam one metre across falling at `altitude` on level ground, from the upper left, its foot marked
 *  and ending near the panel's right edge, so the whole of a low sun's long foot stays in sight. */
function Beam({ altitude, x0, word }: { altitude: number | null; x0: number; word: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { metre, ground, panel } = BEAM;
  if (altitude === null || altitude <= 0) {
    return (
      <text x={x0 + panel / 2} y={ground - 50} fontSize={10} textAnchor="middle" className="fill-current">
        {`${word}: ${t("experiments.seasons.trick.down")}`}
      </text>
    );
  }
  const a = altitude * RAD;
  const length = metre / Math.sin(a);
  const foot = Math.max(x0 + 14, x0 + panel - 14 - length);
  // The beam's two edges, along the rays, from the ground back up past the panel's top.
  const reach = 300;
  const [dx, dy] = [-Math.cos(a) * reach, -Math.sin(a) * reach];
  const area = 1 / Math.sin(a);
  return (
    <g>
      <clipPath id={`seasons-beam-${x0}`}>
        <rect x={x0} y={0} width={panel} height={BEAM.height} />
      </clipPath>
      <g clipPath={`url(#seasons-beam-${x0})`}>
        <path
          d={`M${foot},${ground} L${foot + dx},${ground + dy} L${foot + length + dx},${ground + dy} L${foot + length},${ground} Z`}
          fill={hue(TODAY_HUE)}
          fillOpacity={0.3}
        />
        <line x1={foot} y1={ground} x2={foot + length} y2={ground} stroke={hue(TODAY_HUE)} strokeWidth={4} />
      </g>
      <line x1={x0 + 6} y1={ground} x2={x0 + panel - 6} y2={ground} stroke="currentColor" />
      <text x={x0 + panel - 8} y={14} fontSize={10} textAnchor="end" className="fill-current">
        {`${word}: ${formatNumber(altitude, 1, locale)}°`}
      </text>
      <text x={x0 + panel / 2} y={ground + 16} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.seasons.trick.beam", { area: formatNumber(area, 2, locale) })}
      </text>
    </g>
  );
}

/** Why a low sun warms less: a beam a metre across at the noon of each solstice,
 *  spread over the ground it falls on. */
export function BeamView({ june, december }: { june: number | null; december: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${BEAM.width} ${BEAM.height}`}
      role="img"
      aria-label={t("experiments.seasons.view_beam")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Beam altitude={june} x0={0} word={dateText(JUNE_DAY, locale, "short")} />
      <Beam altitude={december} x0={BEAM.panel} word={dateText(DECEMBER_DAY, locale, "short")} />
    </svg>
  );
}

/**
 * The tilt against the distance: the light a day over the year at the place
 * with the earth's tilt (bold) and with the axis upright (dashed), where only
 * the distance to the sun changes it, most at the perihelion.
 */
export function UprightChart({ tilted, upright, nearest }: { tilted: YearDay[]; upright: YearDay[]; nearest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const P = { ...YEAR_PLOT, height: 132, lightTop: 22, lightFoot: 110 };
  const top = lightTop(tilted);
  const near = upright[Math.round(nearest) - 1];
  const yNear = P.lightFoot - (near.insolation_w_m2 / top) * (P.lightFoot - P.lightTop);
  return (
    <svg
      viewBox={`0 0 ${P.width} ${P.height}`}
      role="img"
      aria-label={t("experiments.seasons.view_upright")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={P.left} y1={P.lightFoot} x2={P.right} y2={P.lightFoot} stroke="currentColor" />
      <polyline
        points={curve(
          tilted.map((d) => d.insolation_w_m2),
          P.lightTop,
          P.lightFoot,
          top,
        )}
        fill="none"
        stroke={hue(REFERENCE_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={curve(
          upright.map((d) => d.insolation_w_m2),
          P.lightTop,
          P.lightFoot,
          top,
        )}
        fill="none"
        stroke={hue(UPRIGHT_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <circle cx={xOfDay(near.day)} cy={yNear} r={4} fill={hue(UPRIGHT_HUE)} />
      <text x={xOfDay(near.day) + 6} y={yNear - 9} fontSize={9} className="fill-current">
        {`${dateText(near.day, locale, "short")}: ${formatNumber(near.insolation_w_m2, 0, locale)} W/m²`}
      </text>
      <g fontSize={9} className="fill-current" textAnchor="end">
        <text x={P.left - 4} y={P.lightTop + 4}>
          {formatNumber(top, 0, locale)}
        </text>
        <text x={P.left - 4} y={P.lightFoot}>
          0
        </text>
      </g>
      <g fontSize={9}>
        <line x1={P.left + 6} y1={8} x2={P.left + 22} y2={8} stroke={hue(REFERENCE_HUE)} strokeWidth={2} />
        <text x={P.left + 26} y={11} className="fill-current">
          {t("experiments.seasons.trick.tilted")}
        </text>
        <line
          x1={P.left + 150}
          y1={8}
          x2={P.left + 166}
          y2={8}
          stroke={hue(UPRIGHT_HUE)}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
        <text x={P.left + 170} y={11} className="fill-current">
          {t("experiments.seasons.trick.upright")}
        </text>
      </g>
      <Months y={P.lightFoot} />
    </svg>
  );
}
