/**
 * The drawings of the clock-keeping satellite's page: `SceneView`, `LapChart`, `TiltChart`.
 *
 * Apart from `sunsync-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `sunsync-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/sunsync.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_KM,
  HEIGHT_KM,
  hourAfter,
  ORBITS,
  passHours,
  place,
  syncLimitKm,
  syncTiltDeg,
  YEAR_DAYS,
  type Orbit,
} from "./simulate/sunsync";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the Sun with the Earth's way round it, and the Earth from above its north pole. */
const SCENE = { width: 480, height: 310 };
const YEAR = { cx: 98, cy: 150, r: 70, earth: 8, hand: 15 };
const DIAL = { cx: 340, cy: 150, earth: 50, ring: 108, words: 126 };
const ORBIT_HUE = 0;
const SUN_HUE = 3;
const PLACE_HUE = 1;
/** The satellite is drawn far too slow: a lap in so many days of the clock. */
const DAYS_A_LAP = 45;
/** The points along a drawn lap, degrees apart. */
const LAP_STEP = 3;
const LAP = Array.from({ length: 360 / LAP_STEP + 1 }, (_, i) => i * LAP_STEP);
const MONTHS = Array.from({ length: 12 }, (_, i) => (i * YEAR_DAYS) / 12);

/** A clock's time, "10:30", of hours of any size. */
export function clockText(hours: number): string {
  const minutes = ((Math.round(hours * 60) % 1440) + 1440) % 1440;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The point `r` from `(cx, cy)` in the direction `deg`, counted from the right against the clock, as the Earth turns. */
function toward({ cx, cy }: { cx: number; cy: number }, r: number, deg: number): [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(angle), cy - r * Math.sin(angle)];
}

/** Where a local time lies on the dial: noon at the left, towards the Sun. */
const hourDeg = (hour: number) => 180 + 15 * (hour - 12);

const line = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The Earth on its way round the Sun, seen from the north, with the orbit's plane as a bar; the months gone by stay. */
function YearRound({ orbit, day }: { orbit: Orbit; day: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, r, earth, hand } = YEAR;
  const bar = (at: number, now: boolean) => {
    const round = (360 * at) / YEAR_DAYS;
    const [ex, ey] = toward(YEAR, r, round);
    const along = round + hourDeg(hourAfter(orbit, at));
    const [ax, ay] = toward({ cx: ex, cy: ey }, hand, along);
    const [bx, by] = toward({ cx: ex, cy: ey }, -hand, along);
    return (
      <g key={now ? "now" : at} opacity={now ? 1 : 0.4}>
        <circle cx={ex} cy={ey} r={now ? earth : earth - 3} fill="currentColor" fillOpacity={0.5} />
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={hue(ORBIT_HUE)} strokeWidth={now ? 3 : 2} />
        <circle cx={ax} cy={ay} r={now ? 4 : 2.5} fill={hue(ORBIT_HUE)} />
      </g>
    );
  };
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" />
      <circle cx={cx} cy={cy} r={11} fill={hue(SUN_HUE)} />
      <text x={cx} y={cy + 26} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.sunsync.drawing.sun")}
      </text>
      {MONTHS.filter((at) => at < day).map((at) => bar(at, false))}
      {bar(day, true)}
    </>
  );
}

/** The Earth from above its north pole, the Sun at the left, inside a dial of the local time. */
function Dial({ orbit }: { orbit: Orbit }) {
  const hue = useChartHue();
  const { cx, cy, earth, ring, words } = DIAL;
  const [sx, sy] = toward(DIAL, ring, hourDeg(orbit.hour));
  return (
    <>
      <circle cx={cx} cy={cy} r={earth} fill="var(--bg-surface-2)" stroke="currentColor" />
      <path
        d={`M${cx},${cy - earth} A${earth},${earth} 0 0 1 ${cx},${cy + earth} Z`}
        fill="currentColor"
        fillOpacity={0.4}
      />
      <circle cx={cx} cy={cy} r={ring} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      {Array.from({ length: 24 }, (_, hour) => {
        const [ax, ay] = toward(DIAL, ring, hourDeg(hour));
        const [bx, by] = toward(DIAL, ring - (hour % 6 === 0 ? 7 : 4), hourDeg(hour));
        return <line key={hour} x1={ax} y1={ay} x2={bx} y2={by} stroke="currentColor" />;
      })}
      {[0, 6, 12, 18].map((hour) => {
        const [x, y] = toward(DIAL, words, hourDeg(hour));
        return (
          <text key={hour} x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
            {hour}
          </text>
        );
      })}
      <circle cx={sx} cy={sy} r={4.5} fill="var(--bg-surface-2)" stroke={hue(ORBIT_HUE)} strokeWidth={2} />
    </>
  );
}

/** The orbit over the dial, true in size beside the Earth: solid over the northern half, dashed under the southern. */
function OrbitOverDial({ orbit, day }: { orbit: Orbit; day: number }) {
  const hue = useChartHue();
  const { earth } = DIAL;
  const size = earth * (1 + orbit.height_km / EARTH_KM);
  const now = hourAfter(orbit, day);
  const at = (along: number): [number, number] => {
    const [latitude, ahead] = place(orbit.tilt_deg, along);
    return toward(DIAL, size * Math.cos((latitude * Math.PI) / 180), hourDeg(now + ahead));
  };
  const [hx, hy] = at(0);
  const [x, y] = at((360 * day) / DAYS_A_LAP);
  return (
    <>
      <polyline
        points={line(LAP.filter((u) => u <= 180).map(at))}
        fill="none"
        stroke={hue(ORBIT_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <polyline
        points={line(LAP.filter((u) => u >= 180).map(at))}
        fill="none"
        stroke={hue(ORBIT_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={hx} cy={hy} r={5.5} fill={hue(ORBIT_HUE)} />
      <circle cx={x} cy={y} r={4} fill={hue(PLACE_HUE)} stroke="var(--bg-surface-2)" />
    </>
  );
}

/**
 * The year at the left, the orbit as the hand of a clock at the right: the dot is where the satellite
 * crosses the equator southwards, the ring on the dial where it did on the first day.
 */
export function SceneView({ orbit, day }: { orbit: Orbit; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.sunsync.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <YearRound orbit={orbit} day={day} />
      <Dial orbit={orbit} />
      <OrbitOverDial orbit={orbit} day={day} />
      <text x={12} y={height - 9} fontSize={14} className="fill-current">
        {t("experiments.sunsync.drawing.day", { day: formatNumber(Math.floor(day), 0, locale) })}
      </text>
      <text x={width - 12} y={height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.sunsync.drawing.equator", { time: clockText(hourAfter(orbit, day)) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 178, left: 38, right: 308, base: 142, top: 28 };

/** The lap as strips that do not jump from one side of the chart to the other. */
function lapStrips(orbit: Orbit, hour: number): [number, number][][] {
  const strips: [number, number][][] = [];
  let before = Number.NaN;
  for (const along of LAP) {
    const [latitude, ahead] = place(orbit.tilt_deg, along);
    const local = (((hour + ahead) % 24) + 24) % 24;
    if (!(Math.abs(local - before) < 12)) strips.push([]);
    strips[strips.length - 1].push([local, latitude]);
    before = local;
  }
  return strips;
}

/** The local time under the satellite along one lap, over the latitude; the night at the equinox shaded, the two passes
 *  over the chosen latitude as dots. */
export function LapChart({ orbit, day, latitude }: { orbit: Orbit; day: number; latitude: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const hour = hourAfter(orbit, day);
  const x = (hours: number) => left + (hours / 24) * (right - left);
  const y = (lat: number) => base - ((lat + 90) / 180) * (base - top);
  const passes: number[] = passHours(orbit.tilt_deg, latitude) ?? [];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.sunsync.view_lap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={x(6) - left} height={base - top} fill="currentColor" fillOpacity={0.15} />
      <rect x={x(18)} y={top} width={right - x(18)} height={base - top} fill="currentColor" fillOpacity={0.15} />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <line
        x1={left}
        y1={y(latitude)}
        x2={right}
        y2={y(latitude)}
        stroke={hue(PLACE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {lapStrips(orbit, hour).map((strip, i) => (
        <polyline
          key={i}
          points={line(strip.map(([hours, lat]) => [x(hours), y(lat)]))}
          fill="none"
          stroke={hue(ORBIT_HUE)}
          strokeWidth={2}
        />
      ))}
      {passes.map((ahead, i) => {
        const local = (((hour + ahead) % 24) + 24) % 24;
        const late = local > 20;
        return (
          <g key={i === 0 ? "south" : "north"}>
            <circle cx={x(local)} cy={y(latitude)} r={4} fill={hue(PLACE_HUE)} />
            <text
              x={x(local) + (late ? -7 : 7)}
              y={y(latitude) + (latitude > 0 ? 12 : -5)}
              fontSize={10}
              textAnchor={late ? "end" : "start"}
              className="fill-current"
            >
              {clockText(local)}
            </text>
          </g>
        );
      })}
      {[0, 6, 12, 18, 24].map((hours) => (
        <text key={hours} x={x(hours)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {hours}
        </text>
      ))}
      {[-90, -45, 0, 45, 90].map((lat) => (
        <text key={lat} x={left - 5} y={y(lat) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${lat < 0 ? "−" : ""}${Math.abs(lat)}°`}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.sunsync.chart.latitude")}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sunsync.chart.local")}
      </text>
    </svg>
  );
}

/** The points along the trick's curve. */
const CURVE_POINTS = 120;

/** The tilt that keeps the time over the height, up to the last height that has one; Sentinel-2 as a dot. */
export function TiltChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const limit = useMemo(() => syncLimitKm(), []);
  const x = (km: number) => left + (km / HEIGHT_KM[1]) * (right - left);
  const y = (tilt: number) => base - ((tilt - 90) / 90) * (base - top);
  const points = Array.from({ length: CURVE_POINTS }, (_, i): [number, number] => {
    // Closer together towards the end, where the curve grows steep.
    const share = 1 - (1 - i / CURVE_POINTS) ** 2;
    const km = HEIGHT_KM[0] + (limit - HEIGHT_KM[0]) * share;
    return [x(km), y(syncTiltDeg(km) ?? 180)];
  });
  const { height_km, tilt_deg } = ORBITS.sentinel;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.sunsync.view_tilt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <polyline points={line([...points, [x(limit), y(180)]])} fill="none" stroke={hue(ORBIT_HUE)} strokeWidth={2} />
      <line x1={x(limit)} y1={y(180)} x2={x(limit)} y2={base} stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={x(limit)} cy={y(180)} r={4} fill="var(--bg-surface-2)" stroke={hue(ORBIT_HUE)} strokeWidth={2} />
      <circle cx={x(height_km)} cy={y(tilt_deg)} r={4.5} fill={hue(PLACE_HUE)} />
      <text x={x(height_km) + 7} y={y(tilt_deg) + 8} fontSize={9} className="fill-current">
        {`Sentinel-2: ${formatNumber(tilt_deg, 1, locale)}°`}
      </text>
      <text x={x(limit) - 8} y={y(180) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sunsync.chart.end", { km: String(Math.round(limit)) })}
      </text>
      {[90, 120, 150, 180].map((tilt) => (
        <text key={tilt} x={left - 5} y={y(tilt) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${tilt}°`}
        </text>
      ))}
      {[0, 2000, 4000, 6000].map((km) => (
        <text key={km} x={x(km)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {km}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.sunsync.chart.tilt")}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sunsync.chart.height")}
      </text>
    </svg>
  );
}
