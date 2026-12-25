/**
 * The drawings of the page of the satellite that stands still: `OrbitView`, `LapChart`.
 *
 * Apart from `geostation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `geostation-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/geostation.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BEAM_DEG,
  DAY_HEIGHT_KM,
  EARTH_KM,
  HEIGHTS_KM,
  lapS,
  look,
  offDeg,
  place,
  TURN_S,
  type Setup,
} from "./simulate/geostation";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two pictures side by side, in the drawing's units: the Earth from the north, to scale up to the highest orbit,
 *  and the house's sky as a disc. */
const VIEW = { width: 560, height: 296 };
const SPACE = { cx: 138, cy: 160, r: 118 };
const SKY = { cx: 420, cy: 160, r: 98 };
const PER_KM = SPACE.r / (EARTH_KM + HEIGHTS_KM[1]);
/** Points along an orbit, along the satellite's way behind it, and degrees between two of the ring's. */
const ORBIT_POINTS = 96;
const TRAIL_POINTS = 240;
const RING_STEP = 3;
const SATELLITE_HUE = 4;
const BEAM_HUE = 2;

type Point = readonly [number, number];
const rad = (deg: number) => (deg * Math.PI) / 180;
const list = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A place in the axes that turn with the ground, seen from above the north pole `t` seconds after the start: the
 *  Earth turns anticlockwise, the house begins at the foot of the picture. */
function fromNorth(x: number, y: number, t: number): Point {
  const turned = (2 * Math.PI * t) / TURN_S - Math.PI / 2;
  const across = x * Math.cos(turned) - y * Math.sin(turned);
  const up = x * Math.sin(turned) + y * Math.cos(turned);
  return [SPACE.cx + across * PER_KM, SPACE.cy - up * PER_KM];
}

/** A direction in the house's sky: overhead in the middle, the horizon the rim, north up and east at the right as on a
 *  map; nothing below the horizon. */
function inSky(s: Setup, t: number): Point | null {
  const { elevation_deg, azimuth_deg } = look(s, t);
  if (elevation_deg < 0) return null;
  const out = (SKY.r * (90 - elevation_deg)) / 90;
  const a = rad(azimuth_deg ?? 0);
  return [SKY.cx + out * Math.sin(a), SKY.cy - out * Math.cos(a)];
}

/** The runs of points above the horizon. */
function risen(points: readonly (Point | null)[]): Point[][] {
  const runs: Point[][] = [[]];
  for (const point of points) {
    if (point) runs[runs.length - 1].push(point);
    else if (runs[runs.length - 1].length > 0) runs.push([]);
  }
  return runs.filter((run) => run.length > 1);
}

/** The Earth from the north with the house on it, the orbit, the satellite and the line the dish was aimed along. */
function SpaceSide({ setup, t }: { setup: Setup; t: number }) {
  const hue = useChartHue();
  const orbit = useMemo(() => {
    const lap = lapS(setup.height_km);
    return Array.from({ length: ORBIT_POINTS + 1 }, (_, k) => {
      const at = (k * lap) / ORBIT_POINTS;
      const [x, y] = place(setup, at);
      return fromNorth(x, y, at);
    });
  }, [setup]);
  const [aimX, aimY] = place(setup, 0);
  const [x, y] = place(setup, t);
  const [hx, hy] = fromNorth(EARTH_KM * Math.cos(rad(setup.lat_deg)), 0, t);
  const [ax, ay] = fromNorth(aimX, aimY, t);
  const [sx, sy] = fromNorth(x, y, t);
  const [ex, ey] = fromNorth(EARTH_KM, 0, t);
  const aimed = look(setup, 0).elevation_deg > 0;
  return (
    <g>
      <polyline points={list(orbit)} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
      <circle cx={SPACE.cx} cy={SPACE.cy} r={EARTH_KM * PER_KM} className="fill-current" fillOpacity={0.25} />
      <line x1={SPACE.cx} y1={SPACE.cy} x2={ex} y2={ey} stroke="currentColor" strokeOpacity={0.6} />
      {aimed && <line x1={hx} y1={hy} x2={ax} y2={ay} stroke={hue(BEAM_HUE)} strokeWidth={2} />}
      {aimed && <circle cx={ax} cy={ay} r={8} fill="none" stroke={hue(BEAM_HUE)} strokeWidth={2} />}
      <circle cx={hx} cy={hy} r={3} fill={hue(BEAM_HUE)} />
      <circle cx={sx} cy={sy} r={4.5} fill={hue(SATELLITE_HUE)} />
    </g>
  );
}

/** The sky over the house: the ring of all satellites that stand still, the dish's direction, the satellite and the way
 *  it came. */
function SkySide({ setup, t }: { setup: Setup; t: number }) {
  const { t: words } = useTranslation();
  const hue = useChartHue();
  const { lat_deg } = setup;
  const ring = useMemo(() => {
    const still = { height_km: DAY_HEIGHT_KM, tilt_deg: 0, lat_deg };
    const easts = Array.from({ length: 360 / RING_STEP + 1 }, (_, k) => k * RING_STEP - 180);
    return risen(easts.map((east_deg) => inSky({ ...still, east_deg }, 0)));
  }, [lat_deg]);
  const back = Math.min(t, lapS(setup.height_km), TURN_S);
  const trail = risen(
    Array.from({ length: TRAIL_POINTS + 1 }, (_, k) => inSky(setup, t - back * (1 - k / TRAIL_POINTS))),
  );
  const aim = inSky(setup, 0);
  const now = inSky(setup, t);
  const letters = [
    ["north", SKY.cx, SKY.cy - SKY.r - 6, "middle"],
    ["south", SKY.cx, SKY.cy + SKY.r + 15, "middle"],
    ["east", SKY.cx + SKY.r + 6, SKY.cy + 5, "start"],
    ["west", SKY.cx - SKY.r - 6, SKY.cy + 5, "end"],
  ] as const;
  return (
    <g>
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.r} className="fill-current" fillOpacity={0.08} stroke="currentColor" />
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.r / 2} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      {letters.map(([key, x, y, anchor]) => (
        <text key={key} x={x} y={y} fontSize={13} textAnchor={anchor} className="fill-current">
          {words(`experiments.geostation.view.${key}`)}
        </text>
      ))}
      {ring.map((run, k) => (
        <polyline
          key={k}
          points={list(run)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="2 3"
        />
      ))}
      {trail.map((run, k) => (
        <polyline key={k} points={list(run)} fill="none" stroke={hue(SATELLITE_HUE)} strokeOpacity={0.6} />
      ))}
      {aim && <circle cx={aim[0]} cy={aim[1]} r={8} fill="none" stroke={hue(BEAM_HUE)} strokeWidth={2} />}
      {now && <circle cx={now[0]} cy={now[1]} r={4.5} fill={hue(SATELLITE_HUE)} />}
    </g>
  );
}

/**
 * The satellite `seconds` after the start, twice: at the left the Earth from above the north pole, turning, with the house
 * and the line its dish was aimed along; at the right the house's sky with the dish's direction and the satellite; below
 * them the clock and whether the dish hears it.
 */
export function OrbitView({ setup, seconds }: { setup: Setup; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.geostation.view.${key}`, o);
  const above = look(setup, 0).elevation_deg > 0 && look(setup, seconds).elevation_deg > 0;
  const hears = above && offDeg(setup, seconds) < BEAM_DEG;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.geostation.view_orbit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SPACE.cx} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {v("space")}
      </text>
      <text x={SKY.cx} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {v("sky")}
      </text>
      <SpaceSide setup={setup} t={seconds} />
      <SkySide setup={setup} t={seconds} />
      <text x={8} y={VIEW.height - 8} fontSize={13} className="fill-current">
        {v("clock", { hours: formatNumber(seconds / 3600, 1, locale) })}
      </text>
      <text
        x={VIEW.width - 8}
        y={VIEW.height - 8}
        fontSize={13}
        fontWeight={600}
        textAnchor="end"
        className="fill-current"
      >
        {v(hears ? "heard" : "unheard")}
      </text>
    </svg>
  );
}

/** The chart of the lap over the height, both on logarithmic axes: its frame, its laps' ends in hours. */
const CHART = { width: 340, height: 210, left: 40, right: 326, top: 30, base: 170, hours: [1, 48] };
const LAPS_H = [1, 3, 10] as const;
const HEIGHT_TICKS = [1000, 10_000] as const;

/** The lap over the height, always rising, and the one height where it meets a turn of the Earth. */
export function LapChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.geostation.chart.${key}`);
  const share = (value: number, [lo, hi]: readonly number[]) => Math.log(value / lo) / Math.log(hi / lo);
  const x = (km: number) => CHART.left + share(km, HEIGHTS_KM) * (CHART.right - CHART.left);
  const y = (seconds: number) => CHART.base - share(seconds / 3600, CHART.hours) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 61 }, (_, k): Point => {
    const km = HEIGHTS_KM[0] * (HEIGHTS_KM[1] / HEIGHTS_KM[0]) ** (k / 60);
    return [x(km), y(lapS(km))];
  });
  const [dayX, dayY] = [x(DAY_HEIGHT_KM), y(TURN_S)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.geostation.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {LAPS_H.map((h) => (
        <text key={h} x={CHART.left - 5} y={y(h * 3600) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(h, 0, locale)}
        </text>
      ))}
      {HEIGHT_TICKS.map((km) => (
        <g key={km}>
          <line x1={x(km)} y1={CHART.base} x2={x(km)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(km)} y={CHART.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(km, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={CHART.left}
        y1={dayY}
        x2={CHART.right}
        y2={dayY}
        stroke={hue(BEAM_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <line x1={dayX} y1={dayY} x2={dayX} y2={CHART.base} stroke={hue(SATELLITE_HUE)} strokeDasharray="2 3" />
      <polyline points={list(curve)} fill="none" stroke={hue(SATELLITE_HUE)} strokeWidth={2} />
      <circle cx={dayX} cy={dayY} r={5} fill={hue(SATELLITE_HUE)} />
      <text x={CHART.left + 6} y={dayY - 5} fontSize={10} className="fill-current">
        {c("turn")}
      </text>
      <text x={dayX - 6} y={CHART.base - 8} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(DAY_HEIGHT_KM, 0, locale)} km`}
      </text>
      <text x={4} y={14} fontSize={10} className="fill-current">
        {c("axis_lap")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
    </svg>
  );
}
