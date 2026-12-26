/**
 * The drawings of the high jumper's page: `SceneView`, `PassChart`, `BendChart`.
 *
 * Apart from `highjump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `highjump-sections.tsx` the text below it. The jumper is drawn from the port's own back and belly (`simulate/highjump.ts`), to
 * scale; only how the bar falls after a touch is ours.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import { overM, pose, type HighjumpFigures, type Jump, type Point, type Pose } from "./simulate/highjump";
import { STAGE, VIEW_FRAME } from "./stage";

const BAR_HUE = 4;
const BODY_HUE = 1;
const CENTRE_HUE = 3;

/** The scene in its own units: 80 to a metre, the bar's plane, the ground; the mat behind the bar, m. */
const SCENE = { width: 400, height: 300, x: 142, ground: 282, scale: 80 } as const;
const MAT = { from: 0.3, to: 2.55, high: 0.7 } as const;

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** How high the bar lies `t` after the peak: at rest until it is touched, then falling. */
function barM(jump: Jump, shown: HighjumpFigures, t: number): number {
  const fallen = shown.hit_s === null ? 0 : Math.max(0, t - shown.hit_s);
  return Math.max(0.03, jump.bar_cm / 100 - (G * fallen * fallen) / 2);
}

const RULER_X = 358;

/** Metres above the ground, with the bar's height as set. */
function Ruler({ y, bar }: { y: (metres: number) => number; bar: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = RULER_X;
  return (
    <g>
      <line x1={x} y1={y(0)} x2={x} y2={y(3.2)} stroke="currentColor" />
      {[0, 1, 2, 3].map((mark) => (
        <g key={mark}>
          <line x1={x} y1={y(mark)} x2={x + 5} y2={y(mark)} stroke="currentColor" />
          <text x={x + 8} y={y(mark) + 4} fontSize={12} className="fill-current">
            {`${mark}\u00a0m`}
          </text>
        </g>
      ))}
      <path d={`M${x - 1},${y(bar)} l-9,-5 v10 Z`} fill={hue(BAR_HUE)} />
      <text
        x={x - 13}
        y={y(bar) + 4}
        fontSize={12}
        textAnchor="end"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {`${formatNumber(bar, 2, locale)}\u00a0m`}
      </text>
    </g>
  );
}

/** The jumper: back and belly as one outline, a head at its end, the arm along the back. */
function Jumper({ body, at }: { body: Pose; at: (point: Point) => Point }) {
  const hue = useChartHue();
  const [crown, chin] = [0, 1].map((k): Point => {
    const [a, b] = [body.back[k], body.belly[k]];
    return at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  });
  // The outline from the neck to the toes; the head is a circle that ends at the crown.
  const trunk = [...body.back.slice(1), ...body.belly.slice(1).reverse()].map(at);
  const [shoulder, hand] = body.arm.map(at);
  return (
    <g aria-hidden>
      <polygon
        points={line(trunk)}
        fill={hue(BODY_HUE)}
        fillOpacity={0.45}
        stroke={hue(BODY_HUE)}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <ellipse
        cx={(crown[0] + chin[0]) / 2}
        cy={(crown[1] + chin[1]) / 2}
        rx={0.135 * SCENE.scale}
        ry={0.095 * SCENE.scale}
        transform={`rotate(${(Math.atan2(chin[1] - crown[1], chin[0] - crown[0]) * 180) / Math.PI} ${(crown[0] + chin[0]) / 2} ${(crown[1] + chin[1]) / 2})`}
        fill={hue(BODY_HUE)}
        fillOpacity={0.45}
        stroke={hue(BODY_HUE)}
        strokeWidth={1.5}
      />
      <line
        x1={shoulder[0]}
        y1={shoulder[1]}
        x2={hand[0]}
        y2={hand[1]}
        stroke={hue(BODY_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The jumper from the side at one moment, the bar end on, the centre of mass and its whole path. */
export function SceneView({ jump, shown, at }: { jump: Jump; shown: HighjumpFigures; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (metres: number) => SCENE.x + metres * SCENE.scale;
  const y = (metres: number) => SCENE.ground - metres * SCENE.scale;
  const place = ([px, py]: Point): Point => [x(px), y(py)];
  const body = pose(jump, shown.turns, at);
  // The path is a parabola through the peak: two ends and where their tangents meet are enough.
  const path = [shown.start_s, 0, shown.end_s].map((s) => pose(jump, shown.turns, s).centre);
  const bend = (from: Point, to: Point): Point => [(from[0] + to[0]) / 2, shown.peak_m];
  const [start, peak, end] = path;
  const ways = [start, bend(start, peak), peak, bend(peak, end), end].map((point) => place(point).join(","));
  const centre = place(body.centre);
  const bar = barM(jump, shown, at);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.highjump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={SCENE.ground} x2={RULER_X} y2={SCENE.ground} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={x(0)} y1={y(0)} x2={x(0)} y2={y(jump.bar_cm / 100)} stroke="currentColor" strokeOpacity={0.35} />
      <Jumper body={body} at={place} />
      <rect
        x={x(MAT.from)}
        y={y(MAT.high)}
        width={(MAT.to - MAT.from) * SCENE.scale}
        height={MAT.high * SCENE.scale}
        rx={5}
        fill="var(--bg-surface-2)"
        fillOpacity={0.7}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <path
        d={`M${ways[0]} Q${ways[1]} ${ways[2]} Q${ways[3]} ${ways[4]}`}
        fill="none"
        stroke={hue(CENTRE_HUE)}
        strokeWidth={2}
        strokeDasharray="2 4"
        strokeLinecap="round"
      />
      <circle
        cx={centre[0]}
        cy={centre[1]}
        r={5}
        fill={hue(CENTRE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      {/* Over the centre of mass, which passes a finger's breadth above it and would hide it. */}
      <circle cx={x(0)} cy={y(bar) + 3} r={3} fill={hue(BAR_HUE)} />
      <Ruler y={y} bar={jump.bar_cm / 100} />
    </svg>
  );
}

/** The charts in their own units. */
const CHART = { width: 340, height: 200, left: 40, right: 328, base: 162, top: 28 } as const;
/** The times the pass is drawn for, s about the peak. */
const PASS = { from: -0.35, to: 0.4 } as const;
const MOMENTS = Array.from({ length: 101 }, (_, k) => PASS.from + ((PASS.to - PASS.from) * k) / 100);

/** Where a line goes through the bar's plane, its heights; none before and after the body passes. */
function through(points: Point[]): number[] {
  return points.slice(1).flatMap((to, k) => {
    const from = points[k];
    if (from[0] < 0 === to[0] < 0) return [];
    return [from[1] + (from[0] / (from[0] - to[0])) * (to[1] - from[1])];
  });
}

/** A label that stays readable over a line. */
function Label({ x, y, anchor, text }: { x: number; y: number; anchor: "start" | "middle" | "end"; text: string }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={11}
      textAnchor={anchor}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

/** What is over the bar at every moment: the body between back and belly, the centre of mass, the bar and the present moment. */
export function PassChart({ jump, shown, at }: { jump: Jump; shown: HighjumpFigures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const bar = jump.bar_cm / 100;
  const low = Math.min(bar - 0.1, shown.peak_m - 0.5);
  const high = Math.max(bar + 0.1, shown.peak_m + 0.4);
  const x = (s: number) => CHART.left + ((s - PASS.from) / (PASS.to - PASS.from)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - ((m - low) / (high - low)) * (CHART.base - CHART.top);
  const passing = useMemo(
    () =>
      MOMENTS.filter((s) => s >= shown.start_s).flatMap((s) => {
        const body = pose(jump, shown.turns, s);
        const [back, belly] = [through(body.back), through(body.belly)];
        return back.length > 0 && belly.length > 0 ? [{ s, back: Math.min(...back), belly: Math.max(...belly) }] : [];
      }),
    [jump, shown],
  );
  const centre = MOMENTS.map((s): Point => [x(s), y(shown.peak_m - (G * s * s) / 2)]);
  const levels = Array.from({ length: 12 }, (_, k) => (Math.ceil(low * 5) + k) / 5).filter((level) => level <= high);
  const outline = [
    ...passing.map(({ s, back }): Point => [x(s), y(back)]),
    ...passing.map(({ s, belly }): Point => [x(s), y(belly)]).reverse(),
  ];
  const now = Math.min(PASS.to, Math.max(PASS.from, at));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.highjump.view_pass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
      </clipPath>
      {levels.map((level) => (
        <g key={level}>
          <line
            x1={CHART.left}
            y1={y(level)}
            x2={CHART.right}
            y2={y(level)}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={CHART.left - 6} y={y(level) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(level, 1, locale)}
          </text>
        </g>
      ))}
      <line x1={x(now)} y1={CHART.top} x2={x(now)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} />
      <g clipPath={`url(#${clip})`}>
        <polygon points={line(outline)} fill={hue(BODY_HUE)} fillOpacity={0.4} stroke={hue(BODY_HUE)} />
        <polyline
          points={line(centre)}
          fill="none"
          stroke={hue(CENTRE_HUE)}
          strokeWidth={2}
          strokeDasharray="2 4"
          strokeLinecap="round"
        />
      </g>
      <line x1={CHART.left} y1={y(bar)} x2={CHART.right} y2={y(bar)} stroke={hue(BAR_HUE)} strokeWidth={2} />
      <Label x={CHART.right - 2} y={y(bar) + 14} anchor="end" text={t("experiments.highjump.pass.bar")} />
      <Label x={x(0)} y={y(shown.peak_m - 0.34)} anchor="middle" text={t("experiments.highjump.pass.centre")} />
      {[-0.2, 0, 0.2, 0.4].map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={6} y={15} fontSize={11} className="fill-current">
        {t("experiments.highjump.pass.axis_height")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.highjump.pass.axis_time")}
      </text>
    </svg>
  );
}

const BENDS = Array.from({ length: 21 }, (_, k) => 5 * k);
const LOWEST_CM = -13;
const HIGHEST_CM = 2;

/** How far the highest bar lies over the centre's peak, for every bend: with the page's knees, and with straight ones. */
export function BendChart({ jump }: { jump: Jump }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () => [jump.knee_deg, 0].map((knee_deg) => BENDS.map((bend_deg) => 100 * overM({ ...jump, bend_deg, knee_deg }))),
    [jump],
  );
  const x = (bend: number) => CHART.left + (bend / 100) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - ((cm - LOWEST_CM) / (HIGHEST_CM - LOWEST_CM)) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.highjump.view_bend")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-12, -8, -4, 0].map((level) => (
        <g key={level}>
          <line
            x1={CHART.left}
            y1={y(level)}
            x2={CHART.right}
            y2={y(level)}
            stroke={level === 0 ? hue(CENTRE_HUE) : "currentColor"}
            strokeWidth={level === 0 ? 2 : 1}
            strokeDasharray={level === 0 ? "2 4" : undefined}
            strokeOpacity={level === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(level) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(level, 0, locale)}
          </text>
        </g>
      ))}
      {curves.map((curve, k) => (
        <polyline
          key={k === 0 ? "bent" : "straight"}
          points={line(curve.map((cm, i): Point => [x(BENDS[i]), y(cm)]))}
          fill="none"
          stroke={hue(BAR_HUE)}
          strokeWidth={2.5}
          strokeDasharray={k === 0 ? undefined : "6 4"}
        />
      ))}
      <Label x={CHART.left + 4} y={y(0) - 5} anchor="start" text={t("experiments.highjump.bend.centre")} />
      <Label x={x(38)} y={y(-7.4)} anchor="start" text={t("experiments.highjump.bend.straight")} />
      {[0, 20, 40, 60, 80, 100].map((bend) => (
        <text key={bend} x={x(bend)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {`${bend}°`}
        </text>
      ))}
      <text x={6} y={15} fontSize={11} className="fill-current">
        {t("experiments.highjump.bend.axis_over")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.highjump.bend.axis_bend")}
      </text>
    </svg>
  );
}
