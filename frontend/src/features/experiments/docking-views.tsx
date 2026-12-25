/**
 * The drawings of the page of the ship that brakes to catch up: `SceneView`, the ship's way as seen from the station, and
 * `StartChart`, the first half hour after a push forwards and after a brake.
 *
 * Apart from `docking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `docking-sections.tsx` the text below it. Every place drawn is the port's (`simulate/docking.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, flyAt, type Approach, type Push } from "./simulate/docking";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 480, height: 300 };
/** The room round the way: for the names beside ship and station and the lines of words at the top and the foot. */
const MARGIN = { left: 40, right: 44, top: 64, bottom: 76 };
const SHIP_HUE = 0;
const STATION_HUE = 1;
/** Points of the way in a lap, and for what share of a lap a push's flame is drawn. */
const POINTS_A_LAP = 60;
const FLAME = 0.03;
/** The widest the scale's bar may be. */
const BAR = 110;
/** The words over a line keep a rim of the drawing's ground. */
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 4,
  paintOrder: "stroke",
  strokeLinejoin: "round",
} as const;

type Point = [number, number];

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The largest of 1, 2, 5, 10 … metres that is no wider than the bar may be. */
function roundLength(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return ten * ([5, 2].find((k) => k * ten <= most) ?? 1);
}

/** The scale that holds the whole way so far, the start and the station, the same in both directions. */
function scaleOf(way: Point[], gapM: number) {
  const xs = [...way.map(([x]) => x), 0, -gapM];
  const ys = [...way.map(([, y]) => y), 0];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const wide = SCENE.width - MARGIN.left - MARGIN.right;
  const high = SCENE.height - MARGIN.top - MARGIN.bottom;
  const metres = Math.max((x1 - x0) / wide, (y1 - y0) / high);
  const place = ([x, y]: Point): Point => [
    MARGIN.left + wide / 2 + (x - (x0 + x1) / 2) / metres,
    MARGIN.top + high / 2 - (y - (y0 + y1) / 2) / metres,
  ];
  return { metres, place };
}

/** A push on the way: an arrow the way it pushed. */
function PushMark({ at, push }: { at: Point; push: Push }) {
  const size = Math.hypot(push.ahead_m_s, push.up_m_s) || 1;
  const turned = (Math.atan2(-push.up_m_s / size, push.ahead_m_s / size) * 180) / Math.PI;
  return (
    <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${turned.toFixed(1)})`}>
      <path d="M0,0 H16 M11,-4 L17,0 L11,4" fill="none" stroke="currentColor" strokeWidth={1.8} />
    </g>
  );
}

function Station({ at: [x, y] }: { at: Point }) {
  const fill = useChartHue()(STATION_HUE);
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} fill={fill}>
      <rect x={-9} y={-3} width={18} height={6} rx={2} />
      <rect x={-8} y={-11} width={4} height={22} />
      <rect x={4} y={-11} width={4} height={22} />
    </g>
  );
}

/** The ship, its nose the way it flies; a flame against its last push while that is fresh. */
function Ship({ at: [x, y], flame }: { at: Point; flame: Push | null }) {
  const hue = useChartHue();
  const turned = flame ? (Math.atan2(-flame.up_m_s, flame.ahead_m_s) * 180) / Math.PI : 0;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {flame && <path d="M-7,-4 L-20,0 L-7,4 Z" fill={hue(3)} transform={`rotate(${turned.toFixed(1)})`} />}
      <path d="M-7,-5 H1 L8,0 L1,5 H-7 Z" fill={hue(SHIP_HUE)} stroke="var(--bg-surface-2)" />
    </g>
  );
}

/** The words at the edges: the way both fly, the laps since the first push, the scale and where the Earth is. */
function Edges({ laps, metres }: { laps: number; metres: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height } = SCENE;
  const length = roundLength(BAR * metres);
  const kilometres = length >= 1000;
  const foot = height - 14;
  return (
    <g fontSize={12} className="fill-current">
      <text x={14} y={22}>
        {t("experiments.docking.drawing.flight")}
      </text>
      <text x={width - 14} y={22} textAnchor="end">
        {t("experiments.docking.drawing.lap", { laps: formatNumber(laps, 2, locale) })}
      </text>
      <path
        d={`M14,${foot - 4} v4 h${(length / metres).toFixed(1)} v-4`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={14} y={foot - 9}>
        {`${formatNumber(kilometres ? length / 1000 : length, 0, locale)}\u00a0${kilometres ? "km" : "m"}`}
      </text>
      <text x={width - 14} y={foot} textAnchor="end">
        {t("experiments.docking.drawing.earth")}
      </text>
    </g>
  );
}

/** The ship's way as seen from the station, which stands still here: ahead to the right, away from the Earth upwards. */
export function SceneView({
  approach,
  pushes,
  seconds,
}: {
  approach: Approach;
  pushes: readonly Push[];
  seconds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lap = 60 * figures(approach).lap_min;
  const step = lap / POINTS_A_LAP;
  const times = [...Array.from({ length: Math.floor(seconds / step) + 1 }, (_, i) => i * step), seconds];
  const way = flyAt(approach, pushes, times).map(([ahead, up]): Point => [ahead, up]);
  const { metres, place } = scaleOf(way, 1000 * approach.gap_km);
  const given = pushes.filter((push) => push.at_s <= seconds);
  const marks = flyAt(
    approach,
    pushes,
    given.map((push) => push.at_s),
  );
  const last = given.at(-1);
  const here = way[way.length - 1];
  const [shipX, shipY] = place(here);
  const [startX, startY] = place([-1000 * approach.gap_km, 0]);
  const [stationX, stationY] = place([0, 0]);
  const above = here[1] >= 0;
  const first = given[0];
  const startAbove = first !== undefined && first.ahead_m_s + first.up_m_s < 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.docking.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={0}
        y1={stationY}
        x2={SCENE.width}
        y2={stationY}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 5"
      />
      <polyline points={line(way.map(place))} fill="none" stroke={hue(SHIP_HUE)} strokeWidth={2} />
      <circle cx={startX} cy={startY} r={4} fill="var(--bg-surface-2)" stroke="currentColor" />
      {given.map((push, i) => (
        <PushMark key={i} at={place([marks[i][0], marks[i][1]])} push={push} />
      ))}
      <Station at={[stationX, stationY]} />
      <Ship at={[shipX, shipY]} flame={last && seconds - last.at_s < FLAME * lap ? last : null} />
      <g fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
        {Math.min(Math.hypot(shipX - startX, shipY - startY), stationX - startX) > 48 && (
          <text x={startX} y={startY + (startAbove ? -11 : 20)}>
            {t("experiments.docking.drawing.start")}
          </text>
        )}
        <text x={stationX} y={stationY + (above ? 26 : -17)}>
          {t("experiments.docking.drawing.station")}
        </text>
        <text x={shipX} y={shipY + (above ? -13 : 21)}>
          {t("experiments.docking.drawing.ship")}
        </text>
      </g>
      <Edges laps={seconds / lap} metres={metres} />
    </svg>
  );
}

const CHART = { width: 440, height: 250, left: 52, right: 424, top: 30, base: 210 };
/** The chart's half hour, and the metres it goes up and down. */
const MINUTES = 30;
const REACH_M = 700;

/** How much nearer the ship comes in the first half hour, pushed forwards and braked by the same. */
export function StartChart({ approach }: { approach: Approach }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const x = (min: number) => left + ((right - left) * min) / MINUTES;
  const y = (metres: number) => (top + base) / 2 - ((base - top) / 2) * (metres / REACH_M);
  const curves = useMemo(() => {
    const minutes = Array.from({ length: 2 * MINUTES + 1 }, (_, i) => i / 2);
    const nearer = (sign: number) =>
      flyAt(
        approach,
        [{ at_s: 0, ahead_m_s: sign * approach.push_m_s, up_m_s: 0 }],
        minutes.map((min) => 60 * min),
      ).map(([ahead], i): Point => [minutes[i], ahead + 1000 * approach.gap_km]);
    return { forwards: nearer(1), braked: nearer(-1) };
  }, [approach]);
  const drawn = (curve: Point[]) => line(curve.map(([min, metres]): Point => [x(min), y(metres)]));
  const even = figures(approach).even_min;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.docking.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" />
      <polyline points={drawn(curves.forwards)} fill="none" stroke={hue(SHIP_HUE)} strokeWidth={2.5} />
      <polyline
        points={drawn(curves.braked)}
        fill="none"
        stroke={hue(STATION_HUE)}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      <circle cx={x(even)} cy={y(0)} r={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={11} className="fill-current">
        {[600, 300, 0, -300, -600].map((metres) => (
          <text key={metres} x={left - 6} y={y(metres) + 4} textAnchor="end">
            {formatNumber(metres, 0, locale)}
          </text>
        ))}
        {[0, 10, 20, 30].map((min) => (
          <text key={min} x={x(min)} y={base + 14} textAnchor="middle">
            {min}
          </text>
        ))}
        <text x={8} y={16}>
          {t("experiments.docking.chart.nearer")}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {t("experiments.docking.chart.minutes")}
        </text>
        <text x={x(23)} y={y(480)} textAnchor="end" {...HALO}>
          {t("experiments.docking.chart.braked")}
        </text>
        <text x={x(23)} y={y(-480)} textAnchor="end" {...HALO}>
          {t("experiments.docking.chart.forwards")}
        </text>
      </g>
    </svg>
  );
}
