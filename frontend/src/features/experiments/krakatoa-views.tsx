/**
 * The drawings of the page on the bang round the world: `WorldView`, `PassagesChart`, `TrickView`.
 *
 * Apart from `krakatoa-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `krakatoa-sections.tsx` the text below it. Every number drawn is the port's (`simulate/krakatoa.ts`); the coasts are
 * the world map's (Natural Earth, public domain), for the picture alone.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EARTH_KM,
  END_H,
  front,
  ringKm,
  seenFrom,
  STATIONS,
  type PulseFigures,
  type Setup,
  type Vector,
  type Volcano,
} from "./simulate/krakatoa";
import { OUTLINES } from "./simulate/worldmap-outlines";
import { STAGE, VIEW_FRAME } from "./stage";
import { LAND } from "./worldmap-land";

const OUT_HUE = 4;
const BACK_HUE = 0;
const EAR_HUE = 2;

/** The two halves of the globe in the drawing's units: the near one round the volcano, the far one round its antipode. */
const WORLD = { width: 340, height: 216, y: 104, r: 78, near: 86, far: 254 };
type Side = "near" | "far";

/** Words over the coasts: a ground of the frame's own colour round every letter. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" as const };

/** Where a place is drawn on its half of the globe; the far half is seen from the other side, so left and right change. */
function spot([x, y, z]: Vector): { side: Side; x: number; y: number } {
  const side = z >= 0 ? "near" : "far";
  return { side, x: WORLD[side] + (side === "near" ? x : -x) * WORLD.r, y: WORLD.y - y * WORLD.r };
}

/** A closed line on the globe as the path of what lies on one half; it breaks off at the edge. */
function pathOn(side: Side, points: readonly Vector[]): string {
  let pen = false;
  let path = "";
  for (const point of [...points, points[0]]) {
    const at = spot(point);
    if (at.side === side) path += `${pen ? "L" : "M"}${at.x.toFixed(1)},${at.y.toFixed(1)}`;
    pen = at.side === side;
  }
  return path;
}

/** Every coast as points on the ball, seen from above the volcano. */
function coasts(volcano: Volcano): Vector[][] {
  return [...LAND, ...Object.values(OUTLINES).flat()].map((ring) =>
    Array.from({ length: ring.length / 2 }, (_, k) => seenFrom(volcano, ring[2 * k + 1], ring[2 * k])),
  );
}

/** The half's edge, its coasts and the great circle through volcano and barometer, a straight line from here. */
function Half({ side, volcano, toward }: { side: Side; volcano: Volcano; toward: Vector }) {
  const lines = useMemo(() => coasts(volcano).map((ring) => pathOn(side, ring)), [side, volcano]);
  const long = Math.hypot(toward[0], toward[1]);
  const [dx, dy] = [(WORLD.r * toward[0]) / long, (WORLD.r * toward[1]) / long];
  const across = side === "near" ? dx : -dx;
  return (
    <g>
      <circle cx={WORLD[side]} cy={WORLD.y} r={WORLD.r} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={lines.join("")} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={0.8} />
      <line
        x1={WORLD[side] - across}
        y1={WORLD.y + dy}
        x2={WORLD[side] + across}
        y2={WORLD.y - dy}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="1 4"
      />
    </g>
  );
}

/** The barometer: a dot and its name, written towards the middle of its half. */
function Barometer({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const at = spot(seenFrom(setup.volcano, ...STATIONS[setup.station]));
  const left = at.x > WORLD[at.side] - 12;
  return (
    <g>
      <circle cx={at.x} cy={at.y} r={3.6} className="fill-current" {...HALO} strokeWidth={2} />
      <text
        x={at.x + (left ? -6 : 6)}
        y={at.y - 6}
        fontSize={10}
        textAnchor={left ? "end" : "start"}
        className="fill-current"
        {...HALO}
      >
        {t(`experiments.krakatoa.stations.${setup.station}`)}
      </text>
    </g>
  );
}

/**
 * The globe as its two halves, seen from far above the volcano and from far above its antipode, coasts and all: the ring of
 * the pressure wave where it is after `hours`, as long as it is; the barometer; and how far away the bangs were heard.
 */
export function WorldView({ setup, shown, hours }: { setup: Setup; shown: PulseFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.krakatoa.world.${key}`, o);
  const ring = front(setup, hours);
  const outward = Math.floor((3.6 * hours * setup.speed_m_s) / (Math.PI * EARTH_KM)) % 2 === 0;
  const toward = seenFrom(setup.volcano, ...STATIONS[setup.station]);
  const colour = hue(outward ? OUT_HUE : BACK_HUE);
  return (
    <svg
      viewBox={`0 0 ${WORLD.width} ${WORLD.height}`}
      role="img"
      aria-label={t("experiments.krakatoa.view_world")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["near", "far"] as const).map((side) => (
        <g key={side}>
          <text x={WORLD[side]} y={16} fontSize={10} textAnchor="middle" className="fill-current">
            {w(side)}
          </text>
          <Half side={side} volcano={setup.volcano} toward={toward} />
        </g>
      ))}
      <circle
        cx={WORLD.near}
        cy={WORLD.y}
        r={WORLD.r * Math.sin(shown.ear_km / EARTH_KM)}
        fill="none"
        stroke={hue(EAR_HUE)}
        strokeWidth={1.6}
        strokeDasharray="4 3"
      />
      <path
        d={`M${WORLD.far - 4},${WORLD.y}h8M${WORLD.far},${WORLD.y - 4}v8`}
        stroke="currentColor"
        strokeWidth={1.4}
        fill="none"
      />
      <path
        d={`M${WORLD.near},${WORLD.y - 5}l5,9h-10Z`}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={0.8}
      />
      {hours > 0 && (
        <path
          d={pathOn("near", ring) + pathOn("far", ring)}
          fill="none"
          stroke={colour}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <Barometer setup={setup} />
      <line x1={12} y1={203} x2={34} y2={203} stroke={hue(EAR_HUE)} strokeWidth={1.6} strokeDasharray="4 3" />
      <text x={40} y={206.5} fontSize={10} className="fill-current">
        {w("ear", { km: formatNumber(shown.ear_km, 0, locale) })}
      </text>
      <text x={328} y={206.5} fontSize={10} textAnchor="end" className="fill-current tabular-nums">
        {w("clock", { h: formatNumber(hours, 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart of the passages in its own units: two rows, six days across. */
const CHART = { width: 340, height: 188, left: 12, right: 328, reckoned: 50, seen: 130, foot: 166, spike: 17 };
const hourX = (h: number) => CHART.left + (h / END_H) * (CHART.right - CHART.left);

/** A row of passages: the outward ones up, the returning ones down, each with its number; faint where `now` has not come. */
function Passages({ y, times, now }: { y: number; times: readonly (number | null)[]; now: number }) {
  const hue = useChartHue();
  return (
    <g>
      <line x1={CHART.left} y1={y} x2={CHART.right} y2={y} stroke="currentColor" strokeOpacity={0.6} />
      {times.map((h, k) => {
        if (h === null) return null;
        const up = k % 2 === 0;
        return (
          <g key={k} opacity={h <= now ? 1 : 0.6}>
            <line
              x1={hourX(h)}
              y1={y}
              x2={hourX(h)}
              y2={y + (up ? -CHART.spike : CHART.spike)}
              stroke={hue(up ? OUT_HUE : BACK_HUE)}
              strokeWidth={3}
            />
            <text
              x={hourX(h)}
              y={y + (up ? -CHART.spike - 3 : CHART.spike + 10)}
              fontSize={10}
              textAnchor="middle"
              className="fill-current"
              {...HALO}
            >
              {k + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** When the wave passes the barometer, reckoned above and as it was read below, over six days. */
export function PassagesChart({
  shown,
  seen,
  hours,
}: {
  shown: PulseFigures;
  seen: readonly (number | null)[];
  hours: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.krakatoa.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.krakatoa.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line
        x1={hourX(hours)}
        y1={18}
        x2={hourX(hours)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="3 3"
      />
      <text x={CHART.left + 5} y={13} fontSize={10} className="fill-current">
        {c("reckoned")}
      </text>
      <Passages y={CHART.reckoned} times={shown.passages_h} now={hours} />
      <text x={CHART.left + 5} y={93} fontSize={10} className="fill-current" {...HALO}>
        {c("read")}
      </text>
      {seen.length ? (
        <Passages y={CHART.seen} times={seen} now={END_H} />
      ) : (
        <text x={CHART.width / 2} y={CHART.seen} fontSize={10} textAnchor="middle" className="fill-current" {...HALO}>
          {c("none")}
        </text>
      )}
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      {[0, 24, 48, 72, 96, 120, 144].map((h) => (
        <g key={h}>
          <line x1={hourX(h)} y1={CHART.foot} x2={hourX(h)} y2={CHART.foot + 4} stroke="currentColor" />
          <text
            x={hourX(h)}
            y={CHART.foot + 15}
            fontSize={10}
            textAnchor={h === 0 ? "start" : h === END_H ? "end" : "middle"}
            className="fill-current"
          >
            {h === END_H ? `${formatNumber(h, 0, locale)}\u00a0h` : formatNumber(h, 0, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart in its own units; the ring's length is drawn up to `top` km. */
const TRICK = { width: 340, height: 186, left: 44, right: 318, foot: 150, head: 28, top: 60_000 };
const HALF_KM = Math.PI * EARTH_KM;

/** How long the ring is after which way: on the ball, where it shrinks again, and on a flat world, where it only grows. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.krakatoa.trick.${key}`);
  const x = (km: number) => TRICK.left + (km / HALF_KM) * (TRICK.right - TRICK.left);
  const y = (km: number) => TRICK.foot - (km / TRICK.top) * (TRICK.foot - TRICK.head);
  const ball = Array.from({ length: 61 }, (_, k) => (k * HALF_KM) / 60)
    .map((way) => `${x(way).toFixed(1)},${y(ringKm(way)).toFixed(1)}`)
    .join(" ");
  const flatEnd = TRICK.top / (2 * Math.PI);
  const n = (km: number) => formatNumber(km, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.krakatoa.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.head} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      <polyline points={ball} fill="none" stroke={hue(OUT_HUE)} strokeWidth={2.5} />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(flatEnd)}
        y2={y(TRICK.top)}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <text x={x(flatEnd) + 6} y={TRICK.head + 8} fontSize={10} className="fill-current">
        {c("flat")}
      </text>
      <text
        x={x(HALF_KM / 2)}
        y={y(ringKm(HALF_KM / 2)) + 18}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("ball")}
      </text>
      <text x={8} y={14} fontSize={10} className="fill-current">
        {c("up")}
      </text>
      {[0, 20_000, 40_000, 60_000].map((km) => (
        <text key={km} x={TRICK.left - 5} y={y(km) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {n(km)}
        </text>
      ))}
      {[5000, 10_000, 15_000, 20_000].map((km) => (
        <text key={km} x={x(km)} y={TRICK.foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {n(km)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.foot + 28} fontSize={10} textAnchor="end" className="fill-current">
        {c("across")}
      </text>
    </svg>
  );
}
