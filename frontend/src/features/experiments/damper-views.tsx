/**
 * The drawings of the ball in the tower's page: `SceneView`, `TraceChart`, `ResponseChart`,
 * `LagView`, `PointsView`.
 *
 * Apart from `damper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `damper-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/damper.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { answers, bestDamping, fixedPoints, HOUSE_HZ, LEAN_CM, sway, type Setup, type State } from "./simulate/damper";
import { STAGE, VIEW_FRAME } from "./stage";

const TOWER_HUE = 0;
const BALL_HUE = 1;
const JAMMED_HUE = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: sideways half a unit is a centimetre, the ropes 8.5 units a metre. The
 *  room under the tower's top (its middle, half its width, its ceiling and floor) and the whole
 *  tower beside it. */
const SCENE = { width: 580, height: 330, cx: 345, half: 200, top: 34, floor: 288, ropeUnit: 8.5, cm: 0.5, most: 30 };
const WHOLE = { cx: 54, top: 60, foot: 300, half: 15, lean: 1.1 };
/** The ball's radius for 660 t; others by the cube root of their mass. */
const BALL_R = 30;

/** The whole tower in small, bent as it sways, the ball's room marked. */
function WholeTower({ x }: { x: number }) {
  const { cx, top, foot, half, lean } = WHOLE;
  const heights = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const middle = (h: number) => cx + x * lean * h * h;
  const width = (h: number) => half * (1.3 - 0.55 * h);
  const y = (h: number) => foot - (foot - top) * h;
  const left = heights.map((h) => [middle(h) - width(h), y(h)] as const);
  const right = heights.map((h) => [middle(h) + width(h), y(h)] as const).reverse();
  return (
    <g>
      <polygon points={line([...left, ...right])} className="fill-current" fillOpacity={0.18} stroke="currentColor" />
      <line x1={middle(1)} y1={top} x2={middle(1.1)} y2={top - 26} stroke="currentColor" strokeWidth={2} />
      <rect x={middle(0.85) - 9} y={y(0.9)} width={18} height={24} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={cx - 40} y1={foot} x2={cx + 40} y2={foot} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** A piston from the room's wall to the ball, thicker the harder it brakes. */
function Piston({ wall, ball, y, damping }: { wall: number; ball: number; y: number; damping: number }) {
  const inwards = Math.sign(ball - wall);
  const thick = 4 + 26 * Math.sqrt(damping);
  return (
    <g stroke="currentColor">
      <line x1={wall + inwards * 8} y1={y} x2={ball} y2={y} strokeWidth={2} />
      <rect
        x={Math.min(wall, wall + inwards * 28)}
        y={y - thick / 2}
        width={28}
        height={thick}
        fill="var(--bg-surface-2)"
      />
    </g>
  );
}

/** The wind's push now: an arrow above the tower's top, as long as it is strong; none in the moment it turns. */
function Wind({ push }: { push: number }) {
  const { cx } = SCENE;
  const tip = cx + 46 * push;
  const long = Math.abs(tip - cx);
  if (long < 2) return null;
  const head = Math.min(8, long) * Math.sign(push);
  return (
    <g stroke="currentColor" strokeWidth={3} fill="none">
      <line x1={cx} y1={18} x2={tip} y2={18} />
      <path
        d={`M${tip - head},${18 - 0.75 * Math.abs(head)} L${tip},18 L${tip - head},${18 + 0.75 * Math.abs(head)}`}
      />
    </g>
  );
}

/** Centimetres left and right of the tower at rest, under the room. */
function Ruler() {
  const locale = useLocale();
  const { cx, floor, cm: unit } = SCENE;
  return (
    <g>
      {[-200, -100, 0, 100, 200].map((cm) => (
        <g key={cm}>
          <line x1={cx + unit * cm} y1={floor + 8} x2={cx + unit * cm} y2={floor + 14} stroke="currentColor" />
          <text x={cx + unit * cm} y={floor + 32} fontSize={18} textAnchor="middle" className="fill-current">
            {formatNumber(Math.abs(cm), 0, locale)}
          </text>
        </g>
      ))}
      <text x={cx + unit * 200 + 24} y={floor + 32} fontSize={18} className="fill-current">
        cm
      </text>
    </g>
  );
}

/**
 * The room under the tower's top with the ball on its ropes and between its pistons, swaying to
 * the scale of the ruler below, which stands with the ground; the wind's push above; the whole
 * tower in small at the left. Swings wider than the room are drawn at its edge, and a word says so.
 */
export function SceneView({ setup, now }: { setup: Setup; now: State }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, half, top, floor, most } = SCENE;
  const [x, r, , , phase] = now;
  const hung = setup.ball_t > 0;
  const radius = BALL_R * Math.cbrt(setup.ball_t / 660);
  const room = half - radius - 30;
  const sways = clamp(SCENE.cm * x, -most, most);
  const middle = cx + sways;
  const ball = middle + clamp(SCENE.cm * r, -room, room);
  const depth = top + 10 + SCENE.ropeUnit * setup.rope_m;
  const beyond = SCENE.cm * Math.abs(x) > most || (hung && SCENE.cm * Math.abs(r) > room);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.damper.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WholeTower x={sways} />
      <Wind push={Math.sin(phase)} />
      <text x={cx - 60} y={24} fontSize={18} textAnchor="end" className="fill-current">
        {t("experiments.damper.scene.wind")}
      </text>
      <line x1={cx} y1={top} x2={cx} y2={floor + 14} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 5" />
      <rect
        x={middle - half}
        y={top}
        width={2 * half}
        height={floor - top}
        fill={hue(TOWER_HUE)}
        fillOpacity={0.08}
        stroke={hue(TOWER_HUE)}
        strokeWidth={5}
      />
      <path d={`M${middle},${floor + 4} l-6,9 h12 z`} fill={hue(TOWER_HUE)} />
      {hung && (
        <g>
          <line x1={middle - 14} y1={top} x2={ball - 14} y2={depth} stroke="currentColor" strokeWidth={2} />
          <line x1={middle + 14} y1={top} x2={ball + 14} y2={depth} stroke="currentColor" strokeWidth={2} />
          {setup.damping > 0 && (
            <>
              <Piston wall={middle - half} ball={ball - radius} y={depth} damping={setup.damping} />
              <Piston wall={middle + half} ball={ball + radius} y={depth} damping={setup.damping} />
            </>
          )}
          <circle data-testid="ball" cx={ball} cy={depth} r={radius} fill={hue(BALL_HUE)} stroke="currentColor" />
        </g>
      )}
      {beyond && (
        <text x={SCENE.width - 8} y={24} fontSize={16} textAnchor="end" className="fill-current">
          {t("experiments.damper.scene.beyond")}
        </text>
      )}
      <Ruler />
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

/** One moment of the live swing: the time, the tower's sway and the ball's place in space, cm. */
export type Moment = readonly [seconds: number, house: number, ball: number];
/** How much of the past the trace shows, in seconds. */
export const TRACE_S = 60;

/** The last minute of the tower's sway and of the ball's place in space. */
export function TraceChart({ trace, hung }: { trace: readonly Moment[]; hung: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.damper.chart.${key}`);
  const now = trace.length > 0 ? trace[trace.length - 1][0] : 0;
  const widest = trace.reduce((most, [, house, ball]) => Math.max(most, Math.abs(house), hung ? Math.abs(ball) : 0), 0);
  const top = Math.max(60, Math.ceil(widest / 20) * 20);
  const x = (s: number) => CHART.right - ((now - s) / TRACE_S) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (cm: number) => middle - (cm / top) * (middle - CHART.top);
  return (
    <Chart label={t("experiments.damper.view_trace")}>
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.3} />
      {hung && (
        <polyline
          points={line(trace.map(([s, , ball]) => [x(s), y(ball)]))}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeWidth={1.6}
        />
      )}
      <polyline
        points={line(trace.map(([s, house]) => [x(s), y(house)]))}
        fill="none"
        stroke={hue(TOWER_HUE)}
        strokeWidth={2.4}
      />
      <Words x={CHART.left - 4} y={CHART.top + 4} anchor="end">
        {formatNumber(top, 0, locale)}
      </Words>
      <Words x={CHART.left - 4} y={CHART.base} anchor="end">
        {formatNumber(-top, 0, locale)}
      </Words>
      <Words x={6} y={12}>
        cm
      </Words>
      <Words x={CHART.left + 10} y={14} fill={hue(TOWER_HUE)}>
        {c("tower")}
      </Words>
      {hung && (
        <Words x={CHART.right} y={14} anchor="end" fill={hue(BALL_HUE)}>
          {c("ball")}
        </Words>
      )}
      <Words x={CHART.right} y={CHART.base + 15} anchor="end">
        {c("now")}
      </Words>
      <Words x={CHART.left} y={CHART.base + 15}>
        {t("experiments.damper.chart.ago", { s: formatNumber(TRACE_S, 0, locale) })}
      </Words>
    </Chart>
  );
}

/** The wind's times the slider and the curve run over, in seconds. */
export const WIND = { lowest: 4.5, highest: 10 } as const;
const CURVE_POINTS = 260;

/** A sway curve over the wind's time from `from` to `to`, cut at `top`. */
function curveOf(setup: Setup, from: number, to: number, top: number) {
  return Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const s = from + (i / CURVE_POINTS) * (to - from);
    return [s, Math.min(top, (sway(setup, 1 / (HOUSE_HZ * s)) ?? Infinity) * LEAN_CM)] as const;
  });
}

/** Whole numbers along the foot and the words under them. */
function TimeAxis({ from, to, step, x }: { from: number; to: number; step: number; x: (s: number) => number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ticks: number[] = [];
  for (let s = Math.ceil(from / step) * step; s <= to + 1e-9; s += step) ticks.push(s);
  return (
    <>
      {ticks.map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={CHART.base} x2={x(s)} y2={CHART.base + 3} stroke="currentColor" />
          <Words x={x(s)} y={CHART.base + 13} anchor="middle">
            {formatNumber(s, step < 1 ? 1 : 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={CHART.right} y={CHART.height - 5} anchor="end">
        {t("experiments.damper.chart.axis")}
      </Words>
    </>
  );
}

/**
 * How far the tower sways in the end for every beat of the wind: without the ball (dashed), with
 * it, and the wind set now (the dot). Curves higher than the chart are cut at its top. Kept while
 * its setting stands: the page is drawn anew at every moment of the swing.
 */
export const ResponseChart = memo(function ResponseChart({ setup, hung }: { setup: Setup; hung: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.damper.chart.${key}`);
  const top = 60;
  const x = (s: number) => CHART.left + ((s - WIND.lowest) / (WIND.highest - WIND.lowest)) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / top) * (CHART.base - CHART.top);
  const place = (points: readonly (readonly [number, number])[]) => line(points.map(([s, cm]) => [x(s), y(cm)]));
  const now = (sway(hung ? setup : { ...setup, ball_t: 0 }, 1 / (HOUSE_HZ * setup.wind_s)) ?? Infinity) * LEAN_CM;
  return (
    <Chart label={t("experiments.damper.view_response")}>
      <polyline
        points={place(curveOf({ ...setup, ball_t: 0 }, WIND.lowest, WIND.highest, top))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="4 3"
      />
      {hung && (
        <polyline
          points={place(curveOf(setup, WIND.lowest, WIND.highest, top))}
          fill="none"
          stroke={hue(TOWER_HUE)}
          strokeWidth={2.2}
        />
      )}
      <circle
        cx={x(clamp(setup.wind_s, WIND.lowest, WIND.highest))}
        cy={y(Math.min(top, now))}
        r={4.5}
        fill={hue(TOWER_HUE)}
        stroke="currentColor"
      />
      <Words x={CHART.left - 4} y={CHART.top + 4} anchor="end">
        {formatNumber(top, 0, locale)}
      </Words>
      <Words x={CHART.left - 4} y={CHART.base} anchor="end">
        0
      </Words>
      <Words x={6} y={12}>
        cm
      </Words>
      <Words x={CHART.right} y={14} anchor="end">
        {c("without")}
      </Words>
      {hung && (
        <Words x={CHART.right} y={28} anchor="end" fill={hue(TOWER_HUE)}>
          {c("with")}
        </Words>
      )}
      <TimeAxis from={WIND.lowest} to={WIND.highest} step={1} x={x} />
    </Chart>
  );
});

/**
 * One sway of the page's tower in the wind of its own beat: how fast it moves to the right, and
 * where the ball then is, whose place in space the pull on the tower follows; each to its own
 * height. Whenever the tower goes one way, the ball is on the other side.
 */
export function LagView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.damper.chart.${key}`);
  const both = answers(setup, 1 / (HOUSE_HZ * setup.wind_s));
  if (both === null) return null;
  const [house, ball] = both.map(([re, im]) => Math.atan2(im, re));
  const behind = house - ball;
  const x = (turns: number) => CHART.left + turns * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (v: number) => middle - v * (middle - CHART.top - 4);
  const turns = Array.from({ length: 121 }, (_, i) => i / 120);
  const speed = turns.map((n) => [x(n), y(Math.cos(2 * Math.PI * n))] as const);
  const place = turns.map((n) => [x(n), y(Math.sin(2 * Math.PI * n - behind))] as const);
  return (
    <Chart label={t("experiments.damper.view_lag")}>
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={line(speed)} fill="none" stroke={hue(TOWER_HUE)} strokeWidth={2.4} />
      <polyline points={line(place)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.4} />
      <Words x={CHART.left} y={14} fill={hue(TOWER_HUE)}>
        {c("speed")}
      </Words>
      <Words x={CHART.right} y={14} anchor="end" fill={hue(BALL_HUE)}>
        {c("place")}
      </Words>
      <Words x={CHART.left - 6} y={CHART.top + 10} anchor="end">
        →
      </Words>
      <Words x={CHART.left - 6} y={CHART.base - 4} anchor="end">
        ←
      </Words>
      <Words x={CHART.right} y={CHART.base + 15} anchor="end">
        {c("one_sway")}
      </Words>
    </Chart>
  );
}

const POINTS = { from: 6, to: 7.6, top: 40, strong: 0.3, weak: 0.01 };

/**
 * Three ways to brake the same ball on its best ropes, in a tower without damping of its own:
 * hardly, as is best, and far too hard. All three curves pass through the same two points.
 */
export function PointsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.damper.chart.${key}`);
  const { from, to, top } = POINTS;
  const bare = { ...setup, own: 0 };
  const best = bestDamping(0.01);
  const curves = [
    { key: "weak", damping: POINTS.weak, stroke: hue(BALL_HUE), dash: undefined },
    { key: "strong", damping: POINTS.strong, stroke: hue(JAMMED_HUE), dash: "5 3" },
    { key: "right", damping: best, stroke: hue(TOWER_HUE), dash: undefined },
  ];
  const x = (s: number) => CHART.left + ((s - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / top) * (CHART.base - CHART.top);
  return (
    <Chart label={t("experiments.damper.view_points")}>
      {curves.map(({ key, damping, stroke, dash }) => (
        <polyline
          key={key}
          points={line(curveOf({ ...bare, damping }, from, to, top).map(([s, cm]) => [x(s), y(cm)]))}
          fill="none"
          stroke={stroke}
          strokeWidth={key === "right" ? 2.8 : 1.6}
          strokeDasharray={dash}
        />
      ))}
      {fixedPoints(0.01, 1 / 1.01).map((g) => (
        <circle
          key={g}
          cx={x(1 / (HOUSE_HZ * g))}
          cy={y((sway({ ...bare, damping: best }, g) ?? 0) * LEAN_CM)}
          r={4}
          fill="currentColor"
        />
      ))}
      <Words x={CHART.left - 4} y={CHART.top + 4} anchor="end">
        {formatNumber(top, 0, locale)}
      </Words>
      <Words x={CHART.left - 4} y={CHART.base} anchor="end">
        0
      </Words>
      <Words x={6} y={12}>
        cm
      </Words>
      {/* All above the frame: the weak pistons' cut peak stands where a third line would. */}
      {curves.map(({ key, stroke }) => (
        <Words
          key={key}
          x={key === "weak" ? CHART.left + 10 : CHART.right}
          y={key === "right" ? 22 : 11}
          anchor={key === "weak" ? "start" : "end"}
          fill={stroke}
        >
          {c(key)}
        </Words>
      ))}
      <TimeAxis from={from} to={to} step={0.5} x={x} />
    </Chart>
  );
}
