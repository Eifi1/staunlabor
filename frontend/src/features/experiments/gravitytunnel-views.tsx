/**
 * The drawings of the page on falling through the Earth: `RaceView`, `RaceLegend`, `TimeChart`, `PullChart`. The page
 * holds the state and the play, `gravitytunnel-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/gravitytunnel.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DISTANCE_KM,
  place,
  pullG,
  RADIUS_KM,
  trip,
  type Earth,
  type Setup,
  type TunnelFigures,
} from "./simulate/gravitytunnel";
import { STAGE, VIEW_FRAME } from "./stage";

const YOURS_HUE = 1;
const MIDDLE_HUE = 4;
const SATELLITE_HUE = 2;

type Point = readonly [number, number];

/** The Earth in the drawing's own units. */
const GLOBE = { width: 360, height: 312, x: 180, y: 156, r: 138 };
/** The edges of the layers drawn, km from the middle: the mantle's two, the core's and the inner core's. */
const EDGES_KM = [5701, 3480, 1221.5];

/** The place on the ground `angle` round from the common mouth on top, to the right. */
const onGround = (angle: number): Point => [GLOBE.x + GLOBE.r * Math.sin(angle), GLOBE.y - GLOBE.r * Math.cos(angle)];

/** A place in a tunnel, −1 at the first mouth and 1 at the second. */
const between = ([x1, y1]: Point, [x2, y2]: Point, along: number): Point => [
  x1 + ((x2 - x1) * (along + 1)) / 2,
  y1 + ((y2 - y1) * (along + 1)) / 2,
];

/** The Earth cut open: one tone if it is the same all through, else a darker one for each layer further in. */
function Globe({ earth }: { earth: Earth }) {
  const { x, y, r } = GLOBE;
  return (
    <g fill="currentColor">
      <circle cx={x} cy={y} r={r} fillOpacity={0.16} stroke="currentColor" strokeWidth={1.5} />
      {earth === "layered" &&
        EDGES_KM.map((edge) => <circle key={edge} cx={x} cy={y} r={(r * edge) / RADIUS_KM} fillOpacity={0.13} />)}
    </g>
  );
}

/** A tunnel: two walls and the empty space between them. */
function Tunnel({ from, to }: { from: Point; to: Point }) {
  const ends = { x1: from[0], y1: from[1], x2: to[0], y2: to[1] };
  return (
    <g strokeLinecap="round">
      <line {...ends} stroke="currentColor" strokeWidth={11} />
      <line {...ends} stroke="var(--bg-surface-2)" strokeWidth={8.5} />
    </g>
  );
}

/**
 * The Earth cut open along both tunnels, which start at the same mouth on top: the reader's and the one through the
 * middle, a capsule falling in each, and a satellite that skims the ground the other way round. The dashed line is the
 * satellite's shadow on the middle tunnel.
 */
export function RaceView({ setup, shown, clock }: { setup: Setup; shown: TunnelFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { distance_km: distance, earth } = setup;
  const falls = useMemo(
    () => ({ yours: trip({ distance_km: distance, earth }), middle: trip({ distance_km: DISTANCE_KM[1], earth }) }),
    [distance, earth],
  );
  const mouth = onGround(0);
  const end = onGround(distance / RADIUS_KM);
  const bottom = onGround(Math.PI);
  const yours = between(mouth, end, place(falls.yours, clock));
  const middle = between(mouth, bottom, place(falls.middle, clock));
  const satellite = onGround(-Math.PI * Math.min(1, clock / shown.satellite_s));
  return (
    <svg
      viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
      role="img"
      aria-label={t(`experiments.gravitytunnel.view_${earth}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Globe earth={earth} />
      <Tunnel from={mouth} to={bottom} />
      <Tunnel from={mouth} to={end} />
      <line
        x1={satellite[0]}
        y1={satellite[1]}
        x2={GLOBE.x}
        y2={satellite[1]}
        stroke={hue(SATELLITE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      <circle cx={satellite[0]} cy={satellite[1]} r={5} fill={hue(SATELLITE_HUE)} />
      <circle cx={middle[0]} cy={middle[1]} r={7.5} fill="none" stroke={hue(MIDDLE_HUE)} strokeWidth={3} />
      <circle cx={yours[0]} cy={yours[1]} r={5} fill={hue(YOURS_HUE)} />
      <text x={10} y={20} fontSize={13} className="fill-current">
        {`${formatNumber(clock / 60, 1, locale)}\u00a0min`}
      </text>
    </svg>
  );
}

/** Which mark is which, in words beside their colours. */
export function RaceLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const marks = [
    { key: "yours", index: YOURS_HUE, ring: false },
    { key: "middle", index: MIDDLE_HUE, ring: true },
    { key: "satellite", index: SATELLITE_HUE, ring: false },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {marks.map(({ key, index, ring }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
            <circle
              cx={6}
              cy={6}
              r={4.5}
              fill={ring ? "none" : hue(index)}
              stroke={hue(index)}
              strokeWidth={ring ? 2.5 : 0}
            />
          </svg>
          {t(`experiments.gravitytunnel.legend.${key}`)}
        </li>
      ))}
    </ul>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 360, height: 230, left: 40, right: 346, base: 186, top: 30 };

interface Axis {
  /** What the axis goes up to; it starts at `from`. */
  from: number;
  to: number;
  marks: number[];
  words: string;
}

const alongX = ({ from, to }: Axis, v: number) => CHART.left + ((v - from) / (to - from)) * (CHART.right - CHART.left);
const upY = ({ from, to }: Axis, v: number) => CHART.base - ((v - from) / (to - from)) * (CHART.base - CHART.top);

const curve = (x: Axis, y: Axis, points: Point[]) =>
  points.map(([a, b]) => `${alongX(x, a).toFixed(1)},${upY(y, b).toFixed(1)}`).join(" ");

/** The axes with their marks and words. */
function Axes({ x, y, digits }: { x: Axis; y: Axis; digits: number }) {
  const locale = useLocale();
  const { left, right, base, top, height } = CHART;
  return (
    <g className="fill-current" fontSize={12}>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {x.marks.map((v) => (
        <text key={`x${v}`} x={alongX(x, v)} y={base + 17} textAnchor={v === x.to ? "end" : "middle"}>
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {y.marks.map((v) => (
        <text key={`y${v}`} x={left - 6} y={upY(y, v) + 4} textAnchor="end">
          {formatNumber(v, digits, locale)}
        </text>
      ))}
      <text x={6} y={17}>
        {y.words}
      </text>
      <text x={right} y={height - 7} textAnchor="end">
        {x.words}
      </text>
    </g>
  );
}

const TIME_POINTS = 61;

/** How long the fall takes over how far apart the tunnel's ends are, in both Earths, and the reader's tunnel. */
export function TimeChart({ setup, minutes }: { setup: Setup; minutes: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gravitytunnel.chart.${key}`);
  const x: Axis = { from: 0, to: 20015, marks: [5000, 10000, 15000], words: c("distance") };
  const y: Axis = { from: 37, to: 43, marks: [38, 40, 42], words: c("time") };
  const times = useMemo(() => {
    const [low, high] = DISTANCE_KM;
    const over = (earth: Earth) =>
      Array.from({ length: TIME_POINTS }, (_, i): Point => {
        const distance_km = Math.min(high, low + ((high - low) * i) / (TIME_POINTS - 1));
        return [distance_km, trip({ distance_km, earth }).time_s / 60];
      });
    return { uniform: over("uniform"), layered: over("layered") };
  }, []);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.gravitytunnel.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes x={x} y={y} digits={0} />
      <polyline
        points={curve(x, y, times.uniform)}
        fill="none"
        stroke={hue(SATELLITE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline points={curve(x, y, times.layered)} fill="none" stroke={hue(MIDDLE_HUE)} strokeWidth={2} />
      <text x={CHART.right} y={upY(y, 42.5)} fontSize={12} textAnchor="end" className="fill-current">
        {c("uniform")}
      </text>
      <text x={alongX(x, 9000)} y={upY(y, 39.7)} fontSize={12} textAnchor="end" className="fill-current">
        {c("layered")}
      </text>
      <circle
        cx={alongX(x, setup.distance_km)}
        cy={upY(y, minutes)}
        r={5.5}
        fill={hue(YOURS_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The pull over the distance from the middle, in both Earths. */
export function PullChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gravitytunnel.chart.${key}`);
  const x: Axis = { from: 0, to: RADIUS_KM, marks: [0, 2000, 4000, RADIUS_KM], words: c("from_middle") };
  const y: Axis = { from: 0, to: 1.2, marks: [0.5, 1], words: c("pull") };
  const pulls = (earth: Earth) =>
    Array.from({ length: 185 }, (_, i): Point => {
      // In steps of 34.8 km, a hundredth of the core: so its edge, where the curve breaks, is a point of its own.
      const radius = Math.min(RADIUS_KM, 34.8 * i);
      return [radius, pullG(radius, earth)];
    });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.gravitytunnel.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes x={x} y={y} digits={1} />
      <polyline
        points={curve(x, y, pulls("uniform"))}
        fill="none"
        stroke={hue(SATELLITE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline points={curve(x, y, pulls("layered"))} fill="none" stroke={hue(MIDDLE_HUE)} strokeWidth={2} />
      <text x={alongX(x, 1850)} y={upY(y, 0.8)} fontSize={12} textAnchor="end" className="fill-current">
        {c("layered")}
      </text>
      <text x={alongX(x, 3800)} y={upY(y, 0.42)} fontSize={12} className="fill-current">
        {c("uniform")}
      </text>
    </svg>
  );
}
