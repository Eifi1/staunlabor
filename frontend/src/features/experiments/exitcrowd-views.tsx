/**
 * The drawings of the crowd at a door: `RoomView`, `OutChart`, `PaceChart`, `PillarChart`.
 *
 * The page (`exitcrowd-page.tsx`) holds the state and the play, `exitcrowd-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/exitcrowd.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DOOR_M,
  GAPS,
  GONE_M,
  PACE_TIMES_S,
  PACES,
  PEOPLE,
  PILLAR_RADIUS_M,
  PILLAR_TIMES_S,
  pillarAt,
  ROOM_M,
  RUSH_M_S,
  STEP_S,
  survey,
  type Crowd,
  type Setup,
  type Survey,
} from "./simulate/exitcrowd";
import { STAGE, VIEW_FRAME } from "./stage";

const CROWD_HUE = 0;
const NOW_HUE = 2;

/** The room from above: units a metre, the door's line, the middle line and the drawing's size. */
const ROOM = { scale: 29, door: 312, middle: 150, width: 360, height: 300 };
/** The loads between which the colour fills, N on a metre of girth, by their logarithm: standing in line, and wedged at the door. */
const LOAD = { faint: 100, full: 10_000 };

const fullness = (load: number) =>
  Math.min(1, Math.max(0, Math.log(Math.max(load, 1) / LOAD.faint) / Math.log(LOAD.full / LOAD.faint)));

/** The walls of the room, open at the left, with the gap of the door; and the pillar. */
function Walls({ setup, door }: { setup: Setup; door: string }) {
  const { scale, door: x0, middle } = ROOM;
  const half = (DOOR_M / 2) * scale;
  const side = (ROOM_M / 2) * scale;
  const pillar = pillarAt(setup);
  return (
    <g>
      <path
        d={`M0,${middle - side} H${x0} V${middle - half} M${x0},${middle + half} V${middle + side} H0`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      {pillar && (
        <circle
          cx={x0 + pillar[0] * scale}
          cy={middle - pillar[1] * scale}
          r={PILLAR_RADIUS_M * scale}
          className="fill-current"
        />
      )}
      <text x={x0 + 7} y={middle - half - 10} fontSize={12} className="fill-current">
        {door}
      </text>
    </g>
  );
}

/** Everyone from above as a circle as wide as the shoulders, the fuller its colour the harder pressed; who is through is grey. */
export function RoomView({ crowd, setup }: { crowd: Crowd; setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(CROWD_HUE);
  const { scale, door, middle, width, height } = ROOM;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.exitcrowd.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Walls setup={setup} door={`${formatNumber(DOOR_M, 0, locale)}\u00a0m`} />
      {crowd.here
        .filter((i) => crowd.x[i] < GONE_M)
        .map((i) => (
          <circle
            key={i}
            cx={(door + crowd.x[i] * scale).toFixed(1)}
            cy={(middle - crowd.y[i] * scale).toFixed(1)}
            r={(crowd.r[i] * scale).toFixed(1)}
            fill={crowd.out[i] ? "currentColor" : colour}
            fillOpacity={crowd.out[i] ? 0.25 : 0.1 + 0.9 * fullness(crowd.load[i])}
            stroke={crowd.out[i] ? "currentColor" : colour}
            strokeWidth={1.2}
          />
        ))}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 340, height: 200, left: 38, right: 328, top: 26, base: 160 };

/** A chart's frame, its marks on both axes and their names: the upright one's above it, the other's under it. */
function Axes({
  xs,
  ys,
  x,
  y,
  names,
  digits,
}: {
  xs: readonly number[];
  ys: readonly number[];
  x: (v: number) => number;
  y: (v: number) => number;
  names: { x: string; y: string };
  digits: number;
}) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {xs.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(v)} y={CHART.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(v, digits, locale)}
          </text>
        </g>
      ))}
      {ys.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 4} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 6} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {names.y}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={10} textAnchor="end" className="fill-current">
        {names.x}
      </text>
    </g>
  );
}

function ChartFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {children}
    </svg>
  );
}

const line = (from: number, to: number, start: number, end: number) => (v: number) =>
  start + ((v - from) / (to - from)) * (end - start);

/** The stairs of a run: one up for everyone who goes through, level while nobody does, on to `until`. */
function stairs(out: readonly number[], until: number, x: (s: number) => number, y: (n: number) => number) {
  const steps = out.map((s, i) => `H${x(s).toFixed(1)} V${y(i + 1).toFixed(1)}`);
  return `M${x(0)},${y(0)} ${steps.join(" ")} H${x(until).toFixed(1)}`;
}

/** The longest run the time axis has room for at first, s, and the marks' distance on it; a longer run makes it longer. */
const SPAN_S = 180;
const MARK_S = 60;

/** How many are out over the time, this run; and faint behind it the last one that ended. */
export function OutChart({ crowd, before }: { crowd: Crowd; before: Crowd | null }) {
  const { t } = useTranslation();
  const colour = useChartHue()(NOW_HUE);
  const now = crowd.steps * STEP_S;
  const was = before ? before.steps * STEP_S : 0;
  const span = Math.max(SPAN_S, Math.ceil(Math.max(now, was) / MARK_S) * MARK_S);
  const x = line(0, span, CHART.left, CHART.right);
  const y = line(0, PEOPLE, CHART.base, CHART.top);
  // At most seven marks: their numbers stay clear of each other however long a run takes.
  const every = MARK_S * Math.ceil(span / MARK_S / 6);
  return (
    <ChartFrame label={t("experiments.exitcrowd.view_out")}>
      <Axes
        xs={Array.from({ length: Math.floor(span / every) + 1 }, (_, i) => i * every)}
        ys={[0, 40, 80, 120]}
        x={x}
        y={y}
        names={{ x: t("experiments.exitcrowd.out.axis_time"), y: t("experiments.exitcrowd.out.axis_out") }}
        digits={0}
      />
      {before && (
        <path
          d={stairs(before.out_s, was, x, y)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeOpacity={0.6}
        />
      )}
      <path d={stairs(crowd.out_s, now, x, y)} fill="none" stroke={colour} strokeWidth={2} />
    </ChartFrame>
  );
}

/** The surveys' scale for the seconds until all are out. */
const TIMES = { from: 60, to: 180, marks: [60, 90, 120, 150, 180] };

/** Ten crowds: their mean as a dot, their scatter as a bar up and down. */
function Ten({ found, x, y, colour }: { found: Survey; x: number; y: (s: number) => number; colour: string }) {
  if (found.mean_s === null || found.scatter_s === null) return null;
  return (
    <g stroke={colour} fill={colour}>
      <line x1={x} y1={y(found.mean_s - found.scatter_s)} x2={x} y2={y(found.mean_s + found.scatter_s)} />
      <circle cx={x} cy={y(found.mean_s)} r={3.5} />
    </g>
  );
}

/** How long 120 take to get out, over the pace each wants to go at: ten crowds at every pace. */
export function PaceChart() {
  const { t } = useTranslation();
  const colour = useChartHue()(NOW_HUE);
  const x = line(0.8, 5.2, CHART.left, CHART.right);
  const y = line(TIMES.from, TIMES.to, CHART.base, CHART.top);
  const found = PACES.map((pace, i) => ({ pace, of: survey(PACE_TIMES_S[i]) }));
  return (
    <ChartFrame label={t("experiments.exitcrowd.view_paces")}>
      <Axes
        xs={[1, 2, 3, 4, 5]}
        ys={TIMES.marks}
        x={x}
        y={y}
        names={{ x: t("experiments.exitcrowd.paces.axis_pace"), y: t("experiments.exitcrowd.paces.axis_time") }}
        digits={0}
      />
      <polyline
        points={found.map(({ pace, of }) => `${x(pace)},${y(of.mean_s ?? TIMES.from)}`).join(" ")}
        fill="none"
        stroke={colour}
        strokeOpacity={0.5}
      />
      {found.map(({ pace, of }) => (
        <Ten key={pace} found={of} x={x(pace)} y={y} colour={colour} />
      ))}
    </ChartFrame>
  );
}

const WAYS = [
  ["middle", 2, -4],
  ["aside", 3, 4],
] as const;

/** The same with a pillar before the door, at 4 m/s, over its distance: in the middle, and to the side; the door without one dashed. */
export function PillarChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = line(0.7, 1.6, CHART.left, CHART.right);
  const y = line(TIMES.from, TIMES.to, CHART.base, CHART.top);
  const free = survey(PACE_TIMES_S[PACES.indexOf(RUSH_M_S)]).mean_s ?? TIMES.from;
  const words = (key: string) => t(`experiments.exitcrowd.pillars.${key}`);
  return (
    <ChartFrame label={t("experiments.exitcrowd.view_pillars")}>
      <Axes
        xs={GAPS}
        ys={TIMES.marks}
        x={x}
        y={y}
        names={{ x: words("axis_gap"), y: t("experiments.exitcrowd.paces.axis_time") }}
        digits={1}
      />
      <line
        x1={CHART.left}
        y1={y(free)}
        x2={CHART.right}
        y2={y(free)}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="5 4"
      />
      {WAYS.map(([way, index, shift], row) => (
        <g key={way}>
          {GAPS.map((gap, i) => (
            <Ten key={gap} found={survey(PILLAR_TIMES_S[way][i])} x={x(gap) + shift} y={y} colour={hue(index)} />
          ))}
          <circle cx={CHART.right - 128} cy={CHART.top + 6 + 15 * row} r={3.5} fill={hue(index)} />
          <text x={CHART.right - 120} y={CHART.top + 9.5 + 15 * row} fontSize={10} className="fill-current">
            {words(way)}
          </text>
        </g>
      ))}
    </ChartFrame>
  );
}
