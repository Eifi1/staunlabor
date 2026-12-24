/**
 * The drawings of the hoop's page: `SceneView`, `RateChart`, `LiftChart`, `PeopleView`.
 *
 * Apart from `hulahoop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hulahoop-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/hulahoop.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CHOSEN,
  HIPS_M,
  leastBeat,
  LEAST_HOOP_M,
  MOST_HOOP_M,
  profile,
  share,
  TOP_M,
  type Body,
  type Setup,
  type State,
} from "./simulate/hulahoop";
import { STAGE, VIEW_FRAME } from "./stage";

const HOOP_HUE = 1;
const PUSH_HUE = 4;

type Point = readonly [x: number, y: number];

const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the two views' middles, how far the hoop may reach from them, the
 *  waist's height in the side view, how steeply that is looked down on, and the floor. */
const SCENE = { width: 620, height: 320, above: 155, side: 465, middle: 165, reach: 130, waist: 118, tilt: 0.22 };
const FLOOR = 262;
/** The least the body's radius is taken for when the drawing's scale is set, m. */
const SLIM_M = 0.07;
const TURN = Array.from({ length: 73 }, (_, i) => (i * Math.PI) / 36);

/** Where everything is at this moment, in metres round the middle of the hips' circle. */
interface Pose {
  /** The scale, units a metre. */
  k: number;
  radius: number;
  hoop: number;
  /** The body's middle, the direction in which the hoop's middle lies from it, the contact's height. */
  body: Point;
  out: number;
  z: number;
  slope: number;
  rolled: number;
}

function poseOf(setup: Setup, [delta, , z, turned, rolled]: State): Pose {
  const [radius, slope] = profile(setup.body, z);
  return {
    k: SCENE.reach / (setup.swing_m + setup.hoop_m - SLIM_M),
    radius,
    hoop: setup.hoop_m / 2,
    body: [setup.swing_m * Math.cos(turned), setup.swing_m * Math.sin(turned)],
    out: turned + delta,
    z,
    slope: Math.max(0, slope),
    rolled,
  };
}

/** From above: the hips' small circle, the body on it, the hoop and the point where they touch. */
function FromAbove({ pose, swing, fallen }: { pose: Pose; swing: number; fallen: boolean }) {
  const hue = useChartHue();
  const { k, radius, hoop, body, out, rolled } = pose;
  const at = (x: number, y: number): Point => [SCENE.above + k * x, SCENE.middle - k * y];
  const [cos, sin] = [Math.cos(out), Math.sin(out)];
  const middle = at(body[0] + (hoop - radius) * cos, body[1] + (hoop - radius) * sin);
  const trunk = at(...body);
  const touch = at(body[0] - radius * cos, body[1] - radius * sin);
  const far = SCENE.reach / k / Math.hypot(...body);
  const lean = at(body[0] * far, body[1] * far);
  const mark: Point = [middle[0] + k * hoop * Math.cos(rolled), middle[1] - k * hoop * Math.sin(rolled)];
  return (
    <g>
      <line
        x1={SCENE.above}
        y1={SCENE.middle}
        x2={lean[0]}
        y2={lean[1]}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      <circle cx={trunk[0]} cy={trunk[1]} r={k * radius} fill="currentColor" fillOpacity={0.35} stroke="currentColor" />
      <circle cx={SCENE.above} cy={SCENE.middle} r={k * swing} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={trunk[0]} cy={trunk[1]} r={3} className="fill-current" />
      <g opacity={fallen ? 0.35 : 1}>
        <circle
          data-testid="hoop"
          cx={middle[0]}
          cy={middle[1]}
          r={k * hoop}
          fill="none"
          stroke={hue(HOOP_HUE)}
          strokeWidth={5}
        />
        <circle cx={middle[0]} cy={middle[1]} r={3} fill={hue(HOOP_HUE)} />
        <circle cx={mark[0]} cy={mark[1]} r={5.5} fill="var(--bg-surface-2)" stroke={hue(HOOP_HUE)} strokeWidth={2.5} />
        {!fallen && <circle cx={touch[0]} cy={touch[1]} r={5} fill={hue(PUSH_HUE)} />}
      </g>
    </g>
  );
}

/** The dummy's outline from the side, `[x, y]` in metres from its axis and its waist. */
const outlineOf = (body: Body): Point[] => {
  const rows = Array.from({ length: 21 }, (_, i) => TOP_M - (i * (TOP_M + HIPS_M)) / 20);
  const right = rows.map((z): Point => [profile(body, z)[0], z]);
  return [...right, ...right.map(([r, z]): Point => [-r, z]).reverse()];
};

/** From the side, a little from above: the dummy on its pole and the hoop round it, or on the floor. */
function FromTheSide({ pose, body, fallen }: { pose: Pose; body: Body; fallen: boolean }) {
  const hue = useChartHue();
  const { k, radius, hoop, out, z, slope } = pose;
  const at = (x: number, y: number, up: number): Point => [
    SCENE.side + k * x,
    SCENE.waist - k * up - k * SCENE.tilt * y,
  ];
  const [cos, sin] = [Math.cos(out), Math.sin(out)];
  const flat = 1 / Math.hypot(1, slope);
  const [bx, by] = pose.body;
  // The hoop hangs from the point where it touches: its plane falls outwards as the body's side does.
  const ring = (u: number): readonly [x: number, y: number, up: number] => {
    const along = -radius + hoop * flat * (1 + Math.cos(u));
    const across = hoop * Math.sin(u);
    return [
      bx + along * cos - across * sin,
      by + along * sin + across * cos,
      z - hoop * flat * slope * (1 + Math.cos(u)),
    ];
  };
  const points = TURN.map(ring);
  // What lies behind the dummy is drawn before it, the rest after.
  const arc = (behind: boolean) => (
    <path
      d={points
        .slice(1)
        .map((to, i) => [points[i], to] as const)
        .filter(([from, to]) => (from[1] + to[1]) / 2 > by === behind)
        .map(([from, to]) => `M${line([at(...from)])} L${line([at(...to)])}`)
        .join(" ")}
      fill="none"
      stroke={hue(HOOP_HUE)}
      strokeWidth={behind ? 3.5 : 5}
      strokeLinecap="round"
    />
  );
  const [axis, ground] = at(bx, by, 0);
  const touch = at(bx - radius * cos, by - radius * sin, z);
  return (
    <g>
      <ellipse cx={SCENE.side} cy={FLOOR} rx={34} ry={7} className="fill-current" />
      {fallen ? (
        <ellipse
          cx={SCENE.side}
          cy={FLOOR}
          rx={k * hoop}
          ry={k * hoop * SCENE.tilt}
          fill="none"
          stroke={hue(HOOP_HUE)}
          strokeWidth={5}
        />
      ) : (
        arc(true)
      )}
      <line x1={axis} y1={ground} x2={SCENE.side} y2={FLOOR} stroke="currentColor" strokeWidth={6} />
      <polygon
        points={line(outlineOf(body).map(([x, up]) => at(bx + x, by, up)))}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <polygon
        points={line(outlineOf(body).map(([x, up]) => at(bx + x, by, up)))}
        fill="currentColor"
        fillOpacity={0.35}
      />
      {!fallen && arc(false)}
      {!fallen && <circle cx={touch[0]} cy={touch[1]} r={5} fill={hue(PUSH_HUE)} fillOpacity={sin > 0 ? 1 : 0.4} />}
    </g>
  );
}

/** The hoop round the swinging dummy, from above at the left and from the side at the right, with how
 *  many times a second each goes round. */
export function SceneView({ setup, now, fallen }: { setup: Setup; now: State; fallen: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hulahoop.scene.${key}`, values);
  const pose = poseOf(setup, now);
  const rate = fallen ? 0 : now[1] / (2 * Math.PI);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hulahoop.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FromAbove pose={pose} swing={setup.swing_m} fallen={fallen} />
      <FromTheSide pose={pose} body={setup.body} fallen={fallen} />
      <text x={8} y={22} fontSize={19} className="fill-current">
        {s("above")}
      </text>
      <text x={SCENE.width - 8} y={22} fontSize={19} textAnchor="end" className="fill-current">
        {s("side")}
      </text>
      <text x={8} y={314} fontSize={19} className="fill-current">
        {s("hips", { n: formatNumber(setup.beat_hz, 2, locale) })}
      </text>
      <text x={SCENE.width - 8} y={314} fontSize={19} textAnchor="end" className="fill-current">
        {s("hoop", { n: formatNumber(rate, 2, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 176, left: 30, right: 330, top: 26, base: 146 };

/** A chart's frame: its svg and its two axes. */
function Chart({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {children}
    </svg>
  );
}

/** Words on a chart, small and in its ink unless given a hue. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  fill,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  fill?: string;
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} fill={fill} className={fill ? undefined : "fill-current"}>
      {children}
    </text>
  );
}

/** A height on a chart for a value between `low` and `high`, held inside it. */
const heightOf = (low: number, high: number) => (v: number) =>
  CHART.base - ((Math.min(high, Math.max(low, v)) - low) / (high - low)) * (CHART.base - CHART.top);

/** The values at the upright axis: a faint line across and the number. */
function Rungs({ ticks, y, digits = 0 }: { ticks: readonly number[]; y: (v: number) => number; digits?: number }) {
  const locale = useLocale();
  return ticks.map((v) => (
    <g key={v}>
      <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
      <Words x={CHART.left - 4} y={y(v) + 3.5} anchor="end">
        {formatNumber(v, digits, locale)}
      </Words>
    </g>
  ));
}

/** One moment of the live run: the time, s, and the hoop's turns a second. */
export type Moment = readonly [seconds: number, rate: number];
/** How much of the past the curve shows, in seconds. */
export const TRACE_S = 12;

/** How often the hoop goes round, over the last twelve seconds, and the hips' beat (dashed). */
export function RateChart({ trace, beat }: { trace: readonly Moment[]; beat: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.hulahoop.chart.${key}`, values);
  const now = trace[trace.length - 1][0];
  const high = Math.max(3, Math.ceil(Math.max(beat, ...trace.map(([, rate]) => rate)) + 0.2));
  const y = heightOf(0, high);
  // A point from before the window is drawn at its edge.
  const x = (s: number) => Math.max(CHART.left, CHART.right - ((now - s) / TRACE_S) * (CHART.right - CHART.left));
  return (
    <Chart label={t("experiments.hulahoop.view_rate")}>
      <Rungs ticks={Array.from({ length: high + 1 }, (_, i) => i)} y={y} />
      <line
        x1={CHART.left}
        y1={y(beat)}
        x2={CHART.right}
        y2={y(beat)}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <polyline
        points={line(trace.map(([s, rate]) => [x(s), y(rate)]))}
        fill="none"
        stroke={hue(HOOP_HUE)}
        strokeWidth={2.4}
      />
      <Words x={6} y={14}>
        {c("rounds")}
      </Words>
      <Words x={CHART.right} y={14} anchor="end">
        {c("beat")}
      </Words>
      <Words x={CHART.left} y={CHART.base + 15}>
        {c("ago", { s: formatNumber(TRACE_S, 0, locale) })}
      </Words>
      <Words x={CHART.right} y={CHART.base + 15} anchor="end">
        {c("now")}
      </Words>
    </Chart>
  );
}

/** The heights the lift is drawn for, m, from the top down to the hips. */
const HEIGHTS = Array.from({ length: 81 }, (_, i) => TOP_M - (i * (TOP_M + HIPS_M)) / 80);

/** Where a height stands on the lift's chart: the top at the left, the hips at the right. */
const depthAt = (z: number) => CHART.left + ((TOP_M - z) / (TOP_M + HIPS_M)) * (CHART.right - CHART.left);

/** The lift's curve and its axes: kept while the setting stands, the page is drawn anew at every moment. */
const LiftCurve = memo(function LiftCurve({ setup, high }: { setup: Setup; high: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.hulahoop.chart.${key}`);
  const y = heightOf(0, high);
  return (
    <>
      <Rungs ticks={Array.from({ length: Math.floor(high) + 1 }, (_, i) => i)} y={y} />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" strokeDasharray="5 4" />
      <polyline
        points={line(HEIGHTS.map((z) => [depthAt(z), y(share(setup, z))]))}
        fill="none"
        stroke={hue(PUSH_HUE)}
        strokeWidth={2.4}
      />
      <Words x={6} y={14}>
        {c("lift")}
      </Words>
      {[-10, 0, 10, 20].map((cm) => (
        <g key={cm}>
          <line
            x1={depthAt(-cm / 100)}
            y1={CHART.base}
            x2={depthAt(-cm / 100)}
            y2={CHART.base + 3}
            stroke="currentColor"
          />
          <Words x={depthAt(-cm / 100)} y={CHART.base + 13} anchor="middle">
            {formatNumber(cm, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {c("axis_depth")}
      </Words>
    </>
  );
});

/** How much of its weight the hoop would be carried with at every height, and where it is now (the
 *  dot): above the dashed line it climbs, below it sinks. */
export function LiftChart({ setup, z }: { setup: Setup; z: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const high = Math.max(1.5, 1.1 * Math.max(share(setup, -HIPS_M), share(setup, TOP_M)));
  const here = Math.min(TOP_M, Math.max(-HIPS_M, z));
  return (
    <Chart label={t("experiments.hulahoop.view_lift")}>
      <LiftCurve setup={setup} high={high} />
      <circle
        data-testid="lift-now"
        cx={depthAt(here)}
        cy={heightOf(0, high)(share(setup, here))}
        r={4.5}
        fill={hue(HOOP_HUE)}
        stroke="currentColor"
      />
    </Chart>
  );
}

/** The trick's chart: beats a second between these, for hoops from the smallest to the largest. */
const PEOPLE = { low: 1, high: 2.5, points: 60 };

/** The slowest beat that carries a hoop on the page's body, over its size, and what people chose. */
export const PeopleView = memo(function PeopleView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.hulahoop.chart.${key}`);
  const y = heightOf(PEOPLE.low, PEOPLE.high);
  const x = (across: number) =>
    CHART.left + ((across - LEAST_HOOP_M) / (MOST_HOOP_M - LEAST_HOOP_M)) * (CHART.right - CHART.left);
  const curve = Array.from({ length: PEOPLE.points + 1 }, (_, i): Point => {
    const hoop_m = LEAST_HOOP_M + (i / PEOPLE.points) * (MOST_HOOP_M - LEAST_HOOP_M);
    return [x(hoop_m), y(leastBeat({ ...start, hoop_m }) ?? PEOPLE.low)];
  });
  return (
    <Chart label={t("experiments.hulahoop.view_people")}>
      <Rungs ticks={[1, 1.5, 2, 2.5]} y={y} digits={1} />
      <polyline points={line(curve)} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.4} />
      {CHOSEN.map(([across, beat]) => (
        <circle key={across} cx={x(across)} cy={y(beat)} r={4.5} fill={hue(HOOP_HUE)} stroke="currentColor" />
      ))}
      <Words x={6} y={14}>
        {c("per_second")}
      </Words>
      <Words x={x(0.83)} y={y(2.05)} fill={hue(HOOP_HUE)}>
        {c("chosen")}
      </Words>
      <Words x={x(0.62)} y={y(1.25)} fill={hue(PUSH_HUE)}>
        {c("least")}
      </Words>
      {[60, 80, 100, 120].map((cm) => (
        <Words key={cm} x={x(cm / 100)} y={CHART.base + 13} anchor={cm === 120 ? "end" : "middle"}>
          {formatNumber(cm, 0, locale)}
        </Words>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {c("axis_hoop")}
      </Words>
    </Chart>
  );
});
