/**
 * The drawings of the page on bread dough: `DoughView` (the dough in its jar with its bubbles, and beside it a wall between two of
 * them, magnified, with its thinnest spot), `RiseView` (how big the dough is over the hours, dashed as if no gas got out) and
 * `TrickView` (how far it rises before a wall tears, over how strongly it stiffens). Every number drawn is the port's
 * (`simulate/dough.ts`). The page (`dough-page.tsx`) holds the state and the play, `dough-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HOURS, SAFE, STIFFENING, limit, type Dough, type DoughLimit, type DoughState } from "./simulate/dough";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the dough and of the gas that would be in it. */
const HUES = { dough: 0, gas: 1 } as const;

/** The jar in the drawing's own units: its walls, its floor, its rim, and how high the fresh dough stands. */
const JAR = { left: 16, right: 152, floor: 214, rim: 30, fresh: 34 } as const;
/** The bubbles that stand for all of them: columns, rows, and a fresh one's radius. */
const BUBBLES = { columns: 5, rows: 6, radius: 2.1 } as const;
/** The gas that gets away: how many bubbles of it, how long one is on its way, h, and how far it climbs. */
const PUFFS = { count: 5, last_h: 0.4, climb: 24 } as const;

/** Where the bubbles sit, as shares of the dough's width and height: rows set off against one another, none in line. */
const PLACES = Array.from({ length: BUBBLES.columns * BUBBLES.rows }, (_, k) => {
  const row = Math.floor(k / BUBBLES.columns);
  const across = (k % BUBBLES.columns) + (row % 2 === 0 ? 0.36 : 0.64);
  return { x: across / BUBBLES.columns, y: (row + 0.5 + 0.12 * Math.sin(5 * k)) / BUBBLES.rows };
});

/** The dough in the jar, its bubbles, and the gas above it once a wall has torn. */
function Jar({ now, hours }: { now: DoughState; hours: number }) {
  const hue = useChartHue();
  const height = JAR.fresh * now.rise;
  const top = JAR.floor - height;
  const width = JAR.right - JAR.left;
  // A tenth of the fresh dough is gas: from that and the volume now, how much wider a bubble has grown.
  const radius = BUBBLES.radius * Math.cbrt((now.gas_share * now.rise) / 0.1);
  return (
    <g>
      <rect x={JAR.left} y={top} width={width} height={height} rx={4} fill={hue(HUES.dough)} fillOpacity={0.45} />
      {PLACES.map(({ x, y }, k) => (
        <circle
          key={k}
          cx={(JAR.left + x * width).toFixed(1)}
          cy={(top + y * height).toFixed(1)}
          r={radius.toFixed(2)}
          fill="var(--bg-surface-2)"
          stroke={hue(HUES.dough)}
          strokeWidth={0.8}
        />
      ))}
      {now.phase === "leaking" &&
        Array.from({ length: PUFFS.count }, (_, k) => {
          const way = (hours / PUFFS.last_h + k / PUFFS.count) % 1;
          return (
            <circle
              key={k}
              cx={JAR.left + 18 + 25 * ((2 * k) % PUFFS.count)}
              cy={(top - 6 - way * PUFFS.climb).toFixed(1)}
              r={3.5}
              fill="none"
              stroke={hue(HUES.gas)}
              strokeWidth={1.5}
              strokeOpacity={(1 - way).toFixed(2)}
            />
          );
        })}
      <path
        d={`M${JAR.left - 3},${JAR.rim} V${JAR.floor + 3} H${JAR.right + 3} V${JAR.rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <line
        x1={JAR.left}
        x2={JAR.right}
        y1={JAR.floor - JAR.fresh}
        y2={JAR.floor - JAR.fresh}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
    </g>
  );
}

/** The wall magnified: its box, the middle, units of drawing for a micrometre, the thin spot's half width and the gap of a torn one. */
const WALL = { left: 172, right: 350, top: 28, bottom: 164, mid: 96, scale: 0.24, half: 34, gap: 7 } as const;
const WALL_X = (WALL.left + WALL.right) / 2;

/** One edge of the wall, from left to right: even, and towards the middle down to the thin spot's half thickness. */
function edge(half: number, thin: number, from: number, to: number): [number, number][] {
  return Array.from({ length: 41 }, (_, k): [number, number] => {
    const x = from + (k / 40) * (to - from);
    const off = Math.min(1, Math.abs(x - WALL_X) / WALL.half);
    return [x, thin + (half - thin) * Math.sin((off * Math.PI) / 2) ** 2];
  });
}

/** A piece of the wall as a closed outline: its upper edge there, its lower one back. */
function piece(half: number, thin: number, from: number, to: number): string {
  const line = edge(half, thin, from, to);
  const points = [...line.map(([x, y]) => [x, WALL.mid - y]), ...line.reverse().map(([x, y]) => [x, WALL.mid + y])];
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function Wall({ now }: { now: DoughState }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const torn = now.phase === "leaking";
  const half = (now.wall_um * WALL.scale) / 2;
  const thin = torn ? half / 3 : (now.thin_um * WALL.scale) / 2;
  const pieces = torn
    ? [piece(half, thin, WALL.left, WALL_X - WALL.gap), piece(half, thin, WALL_X + WALL.gap, WALL.right)]
    : [piece(half, thin, WALL.left, WALL.right)];
  const name = (key: string) => t(`experiments.dough.chart.${key}`);
  return (
    <g>
      <rect
        x={WALL.left}
        y={WALL.top}
        width={WALL.right - WALL.left}
        height={WALL.bottom - WALL.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {pieces.map((points, k) => (
        <polygon key={k} points={points} fill={hue(HUES.dough)} fillOpacity={0.75} />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={WALL_X} y={18}>
          {name("wall_title")}
        </text>
        <text x={WALL_X} y={WALL.top + 15}>
          {name("bubble")}
        </text>
        <text x={WALL_X} y={WALL.bottom - 7}>
          {name("bubble")}
        </text>
      </g>
    </g>
  );
}

/** The dough `hours` after kneading, and a wall between two of its bubbles. */
export function DoughView({ now, hours }: { now: DoughState; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const um = (value: number) => `${formatNumber(value, 0, locale)}${NBSP}µm`;
  const name = (key: string) => t(`experiments.dough.chart.${key}`);
  const spot = now.phase === "leaking" ? name("torn") : um(now.thin_um);
  return (
    <svg
      viewBox="0 0 360 226"
      role="img"
      aria-label={t("experiments.dough.view_dough")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jar now={now} hours={hours} />
      <Wall now={now} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={WALL_X} y={181}>{`${name("wall")}: ${um(now.wall_um)}`}</text>
        <text x={WALL_X} y={198}>{`${name("spot")}: ${spot}`}</text>
        <text x={WALL_X} y={217}>
          {`${formatNumber(hours, 1, locale)}${NBSP}h · ${formatNumber(now.volume_l, 1, locale)}${NBSP}L`}
        </text>
      </g>
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 360, height: 218, left: 32, right: 346, top: 28, base: 178 } as const;
/** How far the axis of the dough's size goes. */
const MOST = { rise: 6, trick: 5 } as const;

const chartX = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const chartY = (rise: number, most: number) => CHART.base - ((rise - 1) / (most - 1)) * (CHART.base - CHART.top);

/** The frame of a chart, its two names and the ticks: how many times the fresh size upwards, `across` along the foot. */
function Axes({ most, across, up, along }: { most: number; across: [string, number][]; up: string; along: string }) {
  return (
    <>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {up}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {along}
        </text>
        {Array.from({ length: most }, (_, k) => k + 1).map((rise) => (
          <text key={rise} x={CHART.left - 8} y={chartY(rise, most) + 4} textAnchor="end">
            {rise}
          </text>
        ))}
        {across.map(([tick, share]) => (
          <text key={tick} x={chartX(share)} y={CHART.base + 16} textAnchor="middle">
            {tick}
          </text>
        ))}
      </g>
    </>
  );
}

/** How big the dough is over the hours, and dashed how big it would be if every wall held. */
export function RiseView({ ends, now, hours }: { ends: DoughLimit; now: DoughState; hours: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (h: number) => chartX(h / HOURS[1]);
  const y = (rise: number) => chartY(rise, MOST.rise);
  const pace = (ends.rise - 1) / (ends.hours - ends.from_h);
  /** Where the straight rise leaves the chart: at its right edge or through its top. */
  const last = Math.min(HOURS[1], ends.from_h + (MOST.rise - 1) / pace);
  const turn = Math.min(ends.hours, HOURS[1]);
  const at = (h: number) => 1 + pace * (h - ends.from_h);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dough.view_rise")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        most={MOST.rise}
        across={[0, 1, 2, 3, 4].map((h) => [String(h), h / HOURS[1]])}
        up={t("experiments.dough.chart.size")}
        along={t("experiments.dough.chart.time")}
      />
      <polyline
        points={`${x(turn)},${y(at(turn))} ${x(last)},${y(at(last))}`}
        fill="none"
        stroke={hue(HUES.gas)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline
        points={`${x(0)},${y(1)} ${x(ends.from_h)},${y(1)} ${x(turn)},${y(at(turn))} ${x(HOURS[1])},${y(at(turn))}`}
        fill="none"
        stroke={hue(HUES.dough)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x(hours)} cy={y(now.rise)} r={5} fill={hue(HUES.dough)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The doughs named in the trick's chart: how strongly they stiffen, their name's key, and where it stands beside the dot. */
const NAMED = [
  { stiffening: 0, key: "none", dx: 6, dy: -20, anchor: "start" },
  { stiffening: 1.6, key: "vivant", dx: -9, dy: -4, anchor: "end" },
  { stiffening: 1.8, key: "hereward", dx: -9, dy: -8, anchor: "end" },
] as const;
/** The dough the trick speaks of: the page's own at the start, whatever the sliders say. */
const START: Dough = { stiffening: 0, thinner_pct: 1, yeast_g: 15 };

/** How many times its size a dough reaches before a wall tears, over how strongly it stiffens. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (stiffening: number) => chartY(limit({ ...START, stiffening }).rise, MOST.trick);
  const curve = useMemo(
    () =>
      Array.from({ length: 121 }, (_, k) => {
        const { rise } = limit({ ...START, stiffening: (k / 120) * STIFFENING[1] });
        return `${chartX(k / 120).toFixed(1)},${chartY(rise, MOST.trick).toFixed(1)}`;
      }).join(" "),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dough.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        most={MOST.trick}
        across={[0, 1, SAFE].map((m) => [String(m), m / STIFFENING[1]])}
        up={t("experiments.dough.chart.size_end")}
        along={t("experiments.dough.chart.stiffening")}
      />
      <line
        x1={chartX(SAFE / STIFFENING[1])}
        x2={chartX(SAFE / STIFFENING[1])}
        y1={CHART.top}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline points={curve} fill="none" stroke={hue(HUES.dough)} strokeWidth={2.5} strokeLinejoin="round" />
      {NAMED.map(({ stiffening, key, dx, dy, anchor }) => (
        <g key={key}>
          <circle cx={chartX(stiffening / STIFFENING[1])} cy={y(stiffening)} r={4.5} fill={hue(HUES.dough)} />
          <text
            x={chartX(stiffening / STIFFENING[1]) + dx}
            y={y(stiffening) + dy}
            fontSize={11}
            textAnchor={anchor}
            className="fill-current"
          >
            {t(`experiments.dough.chart.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
