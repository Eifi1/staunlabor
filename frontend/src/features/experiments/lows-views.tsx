/**
 * The drawings of the page on the wind that goes round: `MapView` (the low's
 * isobars, the parcels on their way and the reader's own), `ForcesView` (what
 * pushes at the reader's parcel now) and `TrickView` (how far from the middle it
 * is, hour by hour, beside the same parcel on an earth that stands still).
 *
 * Apart from `lows-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lows-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/lows.ts`).
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARRIVED_M,
  coriolis,
  FARTHEST_START_KM,
  NEAREST_START_KM,
  path,
  pull,
  SPAN_S,
  stateAt,
  STEP_S,
  WIDTH_M,
  type Path,
  type State,
  type Weather,
} from "./simulate/lows";
import { STAGE, VIEW_FRAME } from "./stage";

const OWN_HUE = 0;
const PRESSURE_HUE = 1;
const CORIOLIS_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** The map: 2400 by 1800 km, the low in the middle, north up. */
const MAP = { width: 480, height: 360, cx: 240, cy: 180, px_km: 0.2 };
/** The pressure far from the low, and from one line of equal pressure to the next, hPa. */
const AROUND_HPA = 1015;
const ISOBAR_HPA = 2.5;
/** The other parcels: how far out they start, km, and how many stand there. */
export const RINGS = [
  { km: 400, count: 6 },
  { km: 700, count: 9 },
  { km: 1000, count: 12 },
] as const;
/** How much of its way a parcel of the rings trails, in the model's steps. */
const TRAIL_STEPS = 108;

/** Where a parcel stands on the map. */
const mapPoint = (x: number, y: number) =>
  `${(MAP.cx + (x / 1000) * MAP.px_km).toFixed(1)},${(MAP.cy - (y / 1000) * MAP.px_km).toFixed(1)}`;

/** A parcel's way from the step `from` to now, every `every` steps and its place now. */
function trail(way: Path, from: number, seconds: number, every: number): string {
  const upTo = Math.min(seconds, way.arrived_s ?? SPAN_S) / STEP_S;
  const points: string[] = [];
  for (let i = Math.max(0, Math.ceil(from / every) * every); i < upTo; i += every) {
    points.push(mapPoint(way.states[i][0], way.states[i][1]));
  }
  const [x, y] = stateAt(way, seconds);
  points.push(mapPoint(x, y));
  return points.join(" ");
}

/** The lines of equal pressure: their distance from the middle, m, and their pressure, hPa. */
function isobars(low_hpa: number): { hpa: number; r: number }[] {
  const lines = [];
  for (let under = ISOBAR_HPA; under < low_hpa; under += ISOBAR_HPA) {
    lines.push({ hpa: AROUND_HPA - under, r: WIDTH_M * Math.sqrt(-2 * Math.log(under / low_hpa)) });
  }
  return lines;
}

/** The lines of equal pressure, every fifth hPa a little stronger. */
function Isobars({ low_hpa }: { low_hpa: number }) {
  return isobars(low_hpa).map(({ hpa, r }) => (
    <circle
      key={hpa}
      cx={MAP.cx}
      cy={MAP.cy}
      r={(r / 1000) * MAP.px_km}
      fill="none"
      stroke="currentColor"
      strokeOpacity={hpa % 5 === 0 ? 0.5 : 0.25}
    />
  ));
}

/**
 * Every fifth hPa in figures, where there is room between two of them; written
 * as on a weather chart, 1005 without a mark for the thousand, and over the
 * parcels' trails, which would cross them out.
 */
function IsobarLabels({ low_hpa }: { low_hpa: number }) {
  // The labels climb straight up from the middle; each needs 13 units to itself.
  const labels = isobars(low_hpa)
    .filter(({ hpa }) => hpa % 5 === 0)
    .map(({ hpa, r }) => ({ hpa, y: MAP.cy - (r / 1000) * MAP.px_km }))
    .filter(({ y }, k, all) => y > 14 && y < MAP.cy - 24 && (k === 0 || all[k - 1].y + 13 < y || all[k - 1].y <= 14));
  return labels.map(({ hpa, y }) => (
    <text key={hpa} x={MAP.cx} y={y + 4} fontSize={11} textAnchor="middle" className="fill-current" {...HALO}>
      {hpa}
    </text>
  ));
}

/** The parcels that start together at one distance: one way, turned for each of them. */
function Ring({ way, count, seconds }: { way: Path; count: number; seconds: number }) {
  if (way.arrived_s !== null && seconds >= way.arrived_s) return null;
  const line = trail(way, seconds / STEP_S - TRAIL_STEPS, seconds, 6);
  const [x, y] = stateAt(way, seconds);
  const [cx, cy] = mapPoint(x, y).split(",");
  return Array.from({ length: count }, (_, k) => (
    <g key={k} transform={`rotate(${((k + 0.5) * -360) / count} ${MAP.cx} ${MAP.cy})`}>
      <polyline points={line} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={3} className="fill-current" />
    </g>
  ));
}

/**
 * The weather chart: the low's isobars, the parcels let go round it with the
 * way they came, and the reader's own in colour with all of its way. A tap puts
 * the reader's parcel there.
 */
export function MapView({
  weather,
  ways,
  own,
  bearing,
  seconds,
  clock,
  onPlace,
}: {
  weather: Weather;
  /** The ways of the parcels that start at the `RINGS`' distances. */
  ways: readonly Path[];
  own: Path;
  /** Where the reader's parcel starts, degrees from east against the clock. */
  bearing: number;
  seconds: number;
  /** The time gone by, in words. */
  clock: string;
  onPlace?: (km: number, bearing: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [x, y] = stateAt(own, seconds);
  const [cx, cy] = mapPoint(x, y).split(",");
  const place = (event: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!p || !onPlace) return;
    const [east, north] = [(p[0] - MAP.cx) / MAP.px_km, (MAP.cy - p[1]) / MAP.px_km];
    const km = Math.min(FARTHEST_START_KM, Math.max(NEAREST_START_KM, Math.round(Math.hypot(east, north) / 10) * 10));
    onPlace(km, (Math.atan2(north, east) * 180) / Math.PI);
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.lows.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPlace ? "cursor-crosshair" : ""}`}
      onClick={onPlace && place}
    >
      <Isobars low_hpa={weather.low_hpa} />
      <circle
        cx={MAP.cx}
        cy={MAP.cy}
        r={(ARRIVED_M / 1000) * MAP.px_km}
        fill="none"
        stroke="currentColor"
        strokeDasharray="2 2"
      />
      {RINGS.map(({ km, count }, k) => (
        <Ring key={km} way={ways[k]} count={count} seconds={seconds} />
      ))}
      <IsobarLabels low_hpa={weather.low_hpa} />
      <g transform={`rotate(${-bearing} ${MAP.cx} ${MAP.cy})`}>
        <polyline points={trail(own, 0, seconds, 2)} fill="none" stroke={hue(OWN_HUE)} strokeWidth={2.5} />
        <circle cx={cx} cy={cy} r={6} fill={hue(OWN_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      </g>
      <text x={MAP.cx} y={MAP.cy + 6} fontSize={17} fontWeight={700} textAnchor="middle" className="fill-current">
        {t("experiments.lows.scene.low")}
      </text>
      <text x={10} y={20} fontSize={13} className="fill-current" {...HALO}>
        {clock}
      </text>
      <line x1={10} y1={MAP.height - 12} x2={110} y2={MAP.height - 12} stroke="currentColor" strokeWidth={2} />
      <text x={60} y={MAP.height - 18} fontSize={11} textAnchor="middle" className="fill-current" {...HALO}>
        {formatNumber(100 / MAP.px_km, 0, locale)} km
      </text>
    </svg>
  );
}

/** The forces' drawing: the parcel at `cx`, `cy`, its longest arrow, and the words beside it. */
const FORCES = { width: 420, height: 200, cx: 100, cy: 100, reach: 86, words: 212 };

interface Push {
  key: string;
  /** East and north, in the unit of `size`. */
  east: number;
  north: number;
  color: string;
}

/** One arrow from the parcel, `scale` units long for one of its own; none under two units. */
function Arrow({ push, scale, wide }: { push: Push; scale: number; wide?: boolean }) {
  const [dx, dy] = [push.east * scale, -push.north * scale];
  const long = Math.hypot(dx, dy);
  if (long < 2) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(wide ? 12 : 9, long);
  const [tx, ty] = [FORCES.cx + dx, FORCES.cy + dy];
  const [bx, by] = [tx - ux * head, ty - uy * head];
  const half = head * 0.5;
  return (
    <g fill={push.color} stroke={push.color} opacity={wide ? 0.45 : 1}>
      <line x1={FORCES.cx} y1={FORCES.cy} x2={bx} y2={by} strokeWidth={wide ? 9 : 3} />
      <path
        d={`M${tx},${ty} L${bx - uy * half},${by + ux * half} L${bx + uy * half},${by - ux * half} Z`}
        strokeWidth={wide ? 3 : 1}
      />
    </g>
  );
}

/** What pushes at a parcel of this place and speed, per kilogram, m/s². */
function pushes(weather: Weather, [x, y, u, v]: State): { pressure: number[]; coriolis: number[]; drag: number[] } {
  const r = Math.hypot(x, y);
  const p = pull(weather.low_hpa, r) / r;
  const f = coriolis(weather.latitude_deg);
  const k = weather.drag_per_h / 3600;
  return { pressure: [-p * x, -p * y], coriolis: [f * v, -f * u], drag: [-k * u, -k * v] };
}

/**
 * The reader's parcel by itself, north up as on the map: the wind as a broad
 * pale arrow, and what pushes at it: the pressure towards the low, the earth's
 * turning across the wind, the ground against it; each with its size in words.
 */
export function ForcesView({
  weather,
  own,
  bearing,
  seconds,
  fastest_ms,
}: {
  weather: Weather;
  own: Path;
  bearing: number;
  seconds: number;
  fastest_ms: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [cos, sin] = [Math.cos((bearing * Math.PI) / 180), Math.sin((bearing * Math.PI) / 180)];
  const turned = ([e, n]: readonly number[]) => ({ east: e * cos - n * sin, north: e * sin + n * cos });
  const now = stateAt(own, seconds);
  const force = pushes(weather, now);
  const f = Math.abs(coriolis(weather.latitude_deg));
  // One scale for the whole way, so that an arrow that grows is a force that grows.
  const most = Math.max(pull(weather.low_hpa, WIDTH_M), Math.max(f, weather.drag_per_h / 3600) * fastest_ms);
  const arrows: Push[] = [
    { key: "pressure", ...turned(force.pressure), color: hue(PRESSURE_HUE) },
    { key: "coriolis", ...turned(force.coriolis), color: hue(CORIOLIS_HUE) },
    { key: "drag", ...turned(force.drag), color: "currentColor" },
  ];
  const wind: Push = { key: "wind", ...turned([now[2], now[3]]), color: hue(OWN_HUE) };
  // The isobar through the parcel, straight as it looks this near: across the way to the low.
  const [ax, ay] = [now[0] / Math.hypot(now[0], now[1]), now[1] / Math.hypot(now[0], now[1])];
  const along = turned([-ay, ax]);
  const said = [
    { ...wind, text: `${formatNumber(3.6 * Math.hypot(now[2], now[3]), 0, locale)} km/h` },
    ...arrows.map((a) => ({ ...a, text: `${formatNumber(1000 * Math.hypot(a.east, a.north), 1, locale)} mN/kg` })),
  ];
  return (
    <svg
      viewBox={`0 0 ${FORCES.width} ${FORCES.height}`}
      role="img"
      aria-label={t("experiments.lows.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={FORCES.cx - along.east * 92}
        y1={FORCES.cy + along.north * 92}
        x2={FORCES.cx + along.east * 92}
        y2={FORCES.cy - along.north * 92}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <Arrow push={wind} scale={FORCES.reach / fastest_ms} wide />
      {arrows.map((push) => (
        <Arrow key={push.key} push={push} scale={FORCES.reach / most} />
      ))}
      <circle cx={FORCES.cx} cy={FORCES.cy} r={6} fill={hue(OWN_HUE)} stroke="var(--bg-surface-2)" />
      {said.map(({ key, color, text }, k) => (
        <g key={key} transform={`translate(${FORCES.words} ${26 + 45 * k})`}>
          <line
            x1={0}
            y1={0}
            x2={22}
            y2={0}
            stroke={color}
            strokeWidth={key === "wind" ? 9 : 3}
            opacity={key === "wind" ? 0.45 : 1}
          />
          <text x={30} y={4} fontSize={13} className="fill-current">
            {t(`experiments.lows.forces.${key}`)}
          </text>
          <text x={30} y={20} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's frame in its own units, and its hours. */
const TRICK = { width: 320, height: 214, left: 34, right: 308, top: 22, base: 178 };
const TRICK_TICKS = [0, 12, 24, 36, 48, 60, 72];

/**
 * How far from the middle the reader's parcel is, hour by hour: on an earth
 * that stands still, without drag, and as it is set.
 */
export function TrickView({ weather }: { weather: Weather }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = weather.start_km * 1.05;
  const x = (seconds: number) => TRICK.left + (seconds / SPAN_S) * (TRICK.right - TRICK.left);
  const y = (km: number) => TRICK.base - (km / top) * (TRICK.base - TRICK.top);
  const lines = [
    { key: "still", way: path({ ...weather, latitude_deg: 0, drag_per_h: 0 }), color: hue(PRESSURE_HUE), dash: "4 3" },
    { key: "aloft", way: path({ ...weather, drag_per_h: 0 }), color: "currentColor", dash: undefined },
    { key: "own", way: path(weather), color: hue(OWN_HUE), dash: undefined },
  ];
  const curve = (way: Path) =>
    way.states.map(([e, n], i) => `${x(i * STEP_S).toFixed(1)},${y(Math.hypot(e, n) / 1000).toFixed(1)}`).join(" ");
  const step = weather.start_km > 500 ? 200 : 100;
  const heights = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.lows.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {TRICK_TICKS.map((h) => (
        <text key={h} x={x(h * 3600)} y={TRICK.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {h}
        </text>
      ))}
      {heights.map((km) => (
        <text key={km} x={TRICK.left - 4} y={y(km) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.lows.trick.axis_time")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.lows.trick.axis_distance")}
      </text>
      {lines.map(({ key, way, color, dash }) => (
        <g key={key}>
          <polyline
            points={curve(way)}
            fill="none"
            stroke={color}
            strokeWidth={key === "own" ? 2.5 : 1.5}
            strokeDasharray={dash}
          />
          {way.arrived_s !== null && <circle cx={x(way.arrived_s)} cy={y(ARRIVED_M / 1000)} r={3} fill={color} />}
        </g>
      ))}
    </svg>
  );
}

/** The trick's three lines and what each is, under the chart. */
export function TrickLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entries = [
    { key: "still", color: hue(PRESSURE_HUE), dash: "4 3", wide: 1.5 },
    { key: "aloft", color: "currentColor", dash: undefined, wide: 1.5 },
    { key: "own", color: hue(OWN_HUE), dash: undefined, wide: 2.5 },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {entries.map(({ key, color, dash, wide }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg width={22} height={8} aria-hidden="true">
            <line x1={0} y1={4} x2={22} y2={4} stroke={color} strokeWidth={wide} strokeDasharray={dash} />
          </svg>
          {t(`experiments.lows.trick.${key}`)}
        </li>
      ))}
    </ul>
  );
}
