/**
 * The drawings of the governor's page: `SceneView`, `SpeedChart`, `FunnelChart`, `RunsView`.
 *
 * Apart from `governor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `governor-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/governor.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  atRest,
  LEAST_GAIN,
  MOST_GAIN,
  RATED_RPM,
  rpm,
  settled,
  step,
  type GovernorFigures,
  type Setup,
  type State,
} from "./simulate/governor";
import { STAGE, VIEW_FRAME } from "./stage";

const STEAM_HUE = 0;
const BALL_HUE = 1;
const EAGER_HUE = 4;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the spindle's place and pivot, the arms (0.5 m), how far the circle of
 *  the balls is tilted towards the eye, the steam pipe, the flywheel. */
const SCENE = { width: 580, height: 330, cx: 236, pivot: 46, arm: 120, tilt: 0.16, foot: 302 };
const PIPE = { x: 50, half: 20, top: 66, foot: 318, flap: 214, crank: 34 };
const WHEEL = { x: 474, y: 142, r: 92 };

/** The steam pipe and the flap in it: along the pipe when open, across it when shut. */
function SteamPipe({ steam }: { steam: number }) {
  const hue = useChartHue();
  const { x, half, top, foot, flap } = PIPE;
  const lean = (1 - steam) * (Math.PI / 2);
  const [dx, dy] = [(half - 2) * Math.sin(lean), (half - 2) * Math.cos(lean)];
  return (
    <g>
      <rect x={x - half} y={flap} width={2 * half} height={foot - flap} fill={hue(STEAM_HUE)} fillOpacity={0.45} />
      <rect
        x={x - half}
        y={top}
        width={2 * half}
        height={flap - top}
        fill={hue(STEAM_HUE)}
        fillOpacity={0.45 * steam}
      />
      <path d={`M${x - half},${top} V${foot} M${x + half},${top} V${foot}`} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${x - 9},${top + 26} l9,-12 l9,12 M${x},${top + 14} v34`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={x - dx} y1={flap - dy} x2={x + dx} y2={flap + dy} stroke="currentColor" strokeWidth={6} />
    </g>
  );
}

/** The crank on the flap's axle and the rod that ties it to the sleeve; without the rod the flap stays. */
function Linkage({ steam, sleeve, tied }: { steam: number; sleeve: number; tied: boolean }) {
  const { x, flap, crank } = PIPE;
  const lean = (0.5 - steam) * 1.2;
  const tip = [x + crank * Math.cos(lean), flap - crank * Math.sin(lean)] as const;
  return (
    <g stroke="currentColor" strokeWidth={3} fill="none">
      <line x1={x} y1={flap} x2={tip[0]} y2={tip[1]} />
      {tied && <line x1={tip[0]} y1={tip[1]} x2={SCENE.cx - 16} y2={sleeve} strokeWidth={2} />}
      <circle cx={x} cy={flap} r={4} className="fill-current" />
    </g>
  );
}

/** One ball with its arm above and its link to the sleeve below, at `turned` round the spindle. */
function Ball({ turned, phi, sleeve, side }: { turned: number; phi: number; sleeve: number; side: string }) {
  const hue = useChartHue();
  const { cx, pivot, arm, tilt } = SCENE;
  const out = arm * Math.sin(phi);
  const x = cx + out * Math.cos(turned);
  const y = pivot + arm * Math.cos(phi) + tilt * out * Math.sin(turned);
  // Nearer to the eye a little larger.
  const radius = 14 + 2 * Math.sin(turned);
  return (
    <g stroke="currentColor">
      <polyline
        points={line([
          [cx, pivot],
          [x, y],
          [cx, sleeve],
        ])}
        fill="none"
        strokeWidth={3}
      />
      <circle data-testid={`ball-${side}`} cx={x} cy={y} r={radius} fill={hue(BALL_HUE)} />
    </g>
  );
}

/** The spindle with its two balls and the sleeve they lift: what is behind first. */
function Governor({ phi, turned }: { phi: number; turned: number }) {
  const { cx, pivot, arm, foot } = SCENE;
  const sleeve = pivot + 2 * arm * Math.cos(phi);
  const one = <Ball key="one" side="one" turned={turned} phi={phi} sleeve={sleeve} />;
  const other = <Ball key="other" side="other" turned={turned + Math.PI} phi={phi} sleeve={sleeve} />;
  const oneBehind = Math.sin(turned) < 0;
  return (
    <g>
      {oneBehind ? one : other}
      <line x1={cx} y1={pivot - 18} x2={cx} y2={foot} stroke="currentColor" strokeWidth={5} />
      <rect
        x={cx - 16}
        y={sleeve - 8}
        width={32}
        height={16}
        rx={3}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <circle cx={cx} cy={pivot} r={5} className="fill-current" />
      {oneBehind ? other : one}
      <rect x={cx - 34} y={foot} width={68} height={10} className="fill-current" />
    </g>
  );
}

/** The flywheel, turned by `turned`, and the belt that drives the spindle from its hub. */
function Flywheel({ turned }: { turned: number }) {
  const { x, y, r } = WHEEL;
  const spokes = [0, 1, 2, 3, 4, 5].map((i) => turned + (i * Math.PI) / 3);
  return (
    <g stroke="currentColor">
      <path
        d={`M${x - 8},${y + 10} L${SCENE.cx + 34},${SCENE.foot + 1} M${x + 6},${y + 12} L${SCENE.cx + 34},${SCENE.foot + 9}`}
        strokeOpacity={0.6}
        fill="none"
      />
      <circle cx={x} cy={y} r={r} fill="none" strokeWidth={13} strokeOpacity={0.75} />
      {spokes.map((angle, i) => (
        <line
          key={i}
          x1={x}
          y1={y}
          x2={x + (r - 6) * Math.cos(angle)}
          y2={y + (r - 6) * Math.sin(angle)}
          strokeWidth={i === 0 ? 7 : 3}
        />
      ))}
      <circle cx={x} cy={y} r={12} className="fill-current" />
    </g>
  );
}

/**
 * The governor at work: the steam pipe with its flap at the left, the spindle with the two balls and
 * the sleeve they lift in the middle, the flywheel at the right, with the numbers of this moment.
 */
export function SceneView({ setup, now }: { setup: Setup; now: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.governor.scene.${key}`, values);
  const [phi, , omega, steam, turned] = now;
  const sleeve = SCENE.pivot + 2 * SCENE.arm * Math.cos(phi);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.governor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SteamPipe steam={steam} />
      <Linkage steam={steam} sleeve={sleeve} tied={setup.regulated} />
      <Flywheel turned={turned} />
      <Governor phi={phi} turned={turned} />
      <text x={8} y={26} fontSize={18} className="fill-current">
        {s("steam", { n: formatNumber(100 * steam, 0, locale) })}
      </text>
      <text x={WHEEL.x} y={284} fontSize={18} textAnchor="middle" className="fill-current">
        {s("speed", { n: formatNumber(rpm(omega), 1, locale) })}
      </text>
      <text x={WHEEL.x} y={310} fontSize={18} textAnchor="middle" className="fill-current">
        {s("load", { n: formatNumber(100 * setup.load, 0, locale) })}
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

/** Words on a chart, small and in its ink: a hue is only a dot before them, since the palette's red and
 *  purple are too dark to read on the dark ground. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  dot,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  dot?: string;
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {dot && <tspan fill={dot}>{"● "}</tspan>}
      {children}
    </text>
  );
}

/** A height on a chart for turns a minute between `low` and `high`. */
const heightOf = (low: number, high: number) => (v: number) =>
  CHART.base - ((v - low) / (high - low)) * (CHART.base - CHART.top);

/** The speeds at the axis: a line across and its number, the rated speed's a little stronger. */
function SpeedAxis({ ticks, y }: { ticks: readonly number[]; y: (v: number) => number }) {
  const locale = useLocale();
  return (
    <>
      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === RATED_RPM ? 0.45 : 0.15}
          />
          <Words x={CHART.left - 4} y={y(v) + 3.5} anchor="end">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={12}>
        1/min
      </Words>
    </>
  );
}

/** One moment of the live run: the time, s, and the speed, turns a minute. */
export type Moment = readonly [seconds: number, speed: number];
/** How much of the past the curve shows, in seconds. */
export const TRACE_S = 30;

/** The speed over the last half minute, and where it should settle (dashed). */
export function SpeedChart({ trace, target }: { trace: readonly Moment[]; target: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.governor.chart.${key}`, values);
  const now = trace.length > 0 ? trace[trace.length - 1][0] : 0;
  const speeds = trace.map(([, speed]) => speed);
  const low = Math.min(40, 10 * Math.floor(Math.min(...speeds, 50) / 10));
  const high = Math.max(60, 10 * Math.ceil(Math.max(...speeds, 50) / 10 - 1e-9));
  const every = high - low > 60 ? 20 : high - low > 20 ? 10 : 5;
  const ticks: number[] = [];
  for (let v = low; v <= high; v += every) ticks.push(v);
  const y = heightOf(low, high);
  // A point from before the window is drawn at its edge.
  const x = (s: number) => Math.max(CHART.left, CHART.right - ((now - s) / TRACE_S) * (CHART.right - CHART.left));
  return (
    <Chart label={t("experiments.governor.view_trace")}>
      <SpeedAxis ticks={ticks} y={y} />
      {target !== null && (
        <line
          x1={CHART.left}
          y1={y(target)}
          x2={CHART.right}
          y2={y(target)}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="5 4"
        />
      )}
      <polyline
        points={line(trace.map(([s, speed]) => [x(s), y(speed)]))}
        fill="none"
        stroke={hue(BALL_HUE)}
        strokeWidth={2.2}
      />
      <Words x={CHART.right} y={14} anchor="end">
        {target === null ? "" : c("target")}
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

const FUNNEL = { low: 40, high: 60, light: 0.1, heavy: 0.9, points: 90 };

/**
 * The speed the engine settles at over the governor's eagerness, for a tenth and for nine tenths of
 * the load and for the load set now (the dot): a funnel. Shaded where the engine hunts at that load.
 * Kept while its setting stands: the page is drawn anew at every moment of the run.
 */
export const FunnelChart = memo(function FunnelChart({ setup, shown }: { setup: Setup; shown: GovernorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.governor.chart.${key}`, values);
  const x = (gain: number) =>
    CHART.left + ((gain - LEAST_GAIN) / (MOST_GAIN - LEAST_GAIN)) * (CHART.right - CHART.left);
  const y = heightOf(FUNNEL.low, FUNNEL.high);
  const curve = (load: number) =>
    line(
      Array.from({ length: FUNNEL.points + 1 }, (_, i) => {
        const gain = LEAST_GAIN + (i / FUNNEL.points) * (MOST_GAIN - LEAST_GAIN);
        return [x(gain), y(rpm(settled(load, gain)[1]))] as const;
      }),
    );
  const edge = x(shown.gain_edge ?? LEAST_GAIN);
  const share = (load: number) => ({ n: formatNumber(100 * load, 0, locale) });
  return (
    <Chart label={t("experiments.governor.view_funnel")}>
      <rect
        data-testid="hunting"
        x={edge}
        y={CHART.top}
        width={CHART.right - edge}
        height={CHART.base - CHART.top}
        fill={hue(EAGER_HUE)}
        fillOpacity={0.18}
      />
      <SpeedAxis ticks={[40, 45, 50, 55, 60]} y={y} />
      {[FUNNEL.light, FUNNEL.heavy].map((load) => (
        <polyline key={load} points={curve(load)} fill="none" stroke="currentColor" strokeWidth={1.6} />
      ))}
      <polyline points={curve(setup.load)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.4} />
      <circle cx={x(setup.gain)} cy={y(shown.speed_rpm)} r={4.5} fill={hue(BALL_HUE)} stroke="currentColor" />
      <Words x={74} y={y(56.5)}>
        {c("at_load", share(FUNNEL.light))}
      </Words>
      <Words x={74} y={y(42.5)}>
        {c("at_load", share(FUNNEL.heavy))}
      </Words>
      <Words x={CHART.right} y={14} anchor="end" dot={hue(EAGER_HUE)}>
        {c("hunting")}
      </Words>
      {[5, 10, 15, 20].map((gain) => (
        <g key={gain}>
          <line x1={x(gain)} y1={CHART.base} x2={x(gain)} y2={CHART.base + 3} stroke="currentColor" />
          <Words x={x(gain)} y={CHART.base + 13} anchor="middle">
            {formatNumber(gain, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {c("axis_gain")}
      </Words>
    </Chart>
  );
});

/** The trick's two governors, per cent of the valve a centimetre, and the load's step they meet. */
const RUNS = { gentle: 3, eager: 12, from: 0.5, to: 0.8, seconds: 20, every: 0.05, low: 45, high: 51 };

/** The same step of the load, met by a gentle and by an eager governor, for twenty seconds. */
export const RunsView = memo(function RunsView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.governor.chart.${key}`);
  const [gentle, eager] = useMemo(
    () =>
      [RUNS.gentle, RUNS.eager].map((gain) => {
        const setup = { ...start, gain, load: RUNS.to };
        let y = atRest({ ...setup, load: RUNS.from });
        const run: Moment[] = [[0, rpm(y[2])]];
        for (let i = 1; i <= Math.round(RUNS.seconds / RUNS.every); i++) {
          y = step(setup, y, RUNS.every);
          run.push([i * RUNS.every, rpm(y[2])]);
        }
        return run;
      }),
    [start],
  );
  const x = (s: number) => CHART.left + (s / RUNS.seconds) * (CHART.right - CHART.left);
  const y = heightOf(RUNS.low, RUNS.high);
  const curve = (run: readonly Moment[]) => line(run.map(([s, speed]) => [x(s), y(speed)]));
  return (
    <Chart label={t("experiments.governor.view_runs")}>
      <SpeedAxis ticks={[46, 48, 50]} y={y} />
      <polyline points={curve(eager)} fill="none" stroke={hue(EAGER_HUE)} strokeWidth={1.8} strokeDasharray="5 2" />
      <polyline points={curve(gentle)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.6} />
      <Words x={CHART.left + 20} y={14} dot={hue(BALL_HUE)}>
        {c("gentle")}
      </Words>
      <Words x={CHART.right} y={14} anchor="end" dot={hue(EAGER_HUE)}>
        {c("eager")}
      </Words>
      {[0, 5, 10, 15, 20].map((s) => (
        <Words key={s} x={x(s)} y={CHART.base + 13} anchor={s === 20 ? "end" : "middle"}>
          {formatNumber(s, 0, locale)}
        </Words>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {c("axis_time")}
      </Words>
    </Chart>
  );
});
