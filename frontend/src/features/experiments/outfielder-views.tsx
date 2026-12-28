/**
 * The drawings of catching a high ball: `SceneView`, `ImageChart`, `TrickView`.
 *
 * The page (`outfielder-page.tsx`) holds the state and the play, `outfielder-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/outfielder.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BALLS } from "./outfielder-balls";
import {
  flight,
  run,
  START_M,
  STEPS_PER_S,
  type Ball,
  type CatchFigures,
  type Step,
  type Throw,
} from "./simulate/outfielder";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const RUNNER_HUE = 2;
const OVER_HUE = 4;

/** The scene in its own units: its size, the room at the sides and over the ball, the numbers' strip under the ground. */
const SCENE = { width: 560, height: 300, side: 22, top: 14, foot: 30 };
/** From the ground to the eyes, m: the drawing's own, the engine reckons from the eyes. */
const EYES_M = 1.7;
/** The ball's dots and the runner's looks, one every so many steps. */
const DOT_STEPS = STEPS_PER_S / 4;
const LOOK_STEPS = STEPS_PER_S / 2;
/** The numbers on the ground, every so many metres. */
const MARK_M = 10;

/** One scale for both ways, so that every angle is drawn as it is. */
function layoutOf(steps: readonly Step[], shown: CatchFigures) {
  const far = Math.max(shown.land_m, ...steps.map((s) => s.z)) + 1;
  const wide = SCENE.width - 2 * SCENE.side;
  const high = SCENE.height - SCENE.top - SCENE.foot;
  const scale = Math.min(wide / far, high / (shown.height_m + EYES_M));
  const ground = SCENE.height - SCENE.foot;
  return {
    scale,
    far,
    ground,
    x: (m: number) => SCENE.side + m * scale,
    y: (m: number) => ground - (m + EYES_M) * scale,
  };
}
type Layout = ReturnType<typeof layoutOf>;

/** A figure as tall as a person is on the scene's scale, its legs apart by `stride`, -1 to 1. */
function Person({ at, layout, hue, stride }: { at: number; layout: Layout; hue: string; stride: number }) {
  const { x, y, ground, scale } = layout;
  const head = Math.max(2.4, 0.16 * scale);
  const hip = ground - 0.85 * scale;
  const foot = 0.45 * scale * stride;
  return (
    <g stroke={hue} strokeWidth={2.2} strokeLinecap="round" fill="none">
      <path d={`M${x(at)},${y(0)} V${hip} L${x(at) - foot},${ground} M${x(at)},${hip} L${x(at) + foot},${ground}`} />
      <circle cx={x(at)} cy={y(0)} r={head} fill={hue} stroke="none" />
    </g>
  );
}

/** The ground with its metres from the thrower. */
function Ground({ layout }: { layout: Layout }) {
  const { x, ground, far } = layout;
  const marks = Array.from({ length: Math.floor(far / MARK_M) + 1 }, (_, i) => i * MARK_M);
  return (
    <g>
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" strokeOpacity={0.5} />
      {marks.map((m) => (
        <g key={m}>
          <line x1={x(m)} y1={ground} x2={x(m)} y2={ground + 4} stroke="currentColor" />
          <text x={x(m)} y={ground + 20} fontSize={15} textAnchor="middle" className="fill-current">
            {m}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The throw from the side, to scale: the ball with a dot for every quarter of a second behind it, the runner with his gaze to the ball now
 * and, finer, every half second; his starting place on the ground; and once the ball is down, a cross where it came to eye level.
 */
export function SceneView({
  balls,
  steps,
  shown,
  at,
}: {
  balls: readonly Ball[];
  steps: readonly Step[];
  shown: CatchFigures;
  /** Which of the flight's moments. */
  at: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const layout = useMemo(() => layoutOf(steps, shown), [steps, shown]);
  const { x, y, ground } = layout;
  const [ball, runner] = [balls[at], steps[at]];
  const past = balls.slice(0, at + 1);
  const dots = past.filter((_, i) => i % DOT_STEPS === 0);
  const looks = past.flatMap((b, i) => (i > 0 && i % LOOK_STEPS === 0 ? [{ b, z: steps[i].z }] : []));
  const down = at === balls.length - 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.outfielder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground layout={layout} />
      <line x1={x(START_M)} y1={ground - 5} x2={x(START_M)} y2={ground + 5} stroke={hue(RUNNER_HUE)} strokeWidth={3} />
      {looks.map(({ b, z }) => (
        <line
          key={b.t}
          x1={x(z)}
          y1={y(0)}
          x2={x(b.x)}
          y2={y(b.y)}
          stroke={hue(RUNNER_HUE)}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      ))}
      {dots.map((b) => (
        <circle key={b.t} cx={x(b.x)} cy={y(b.y)} r={2.6} fill={hue(BALL_HUE)} fillOpacity={0.55} />
      ))}
      <line
        x1={x(runner.z)}
        y1={y(0)}
        x2={x(ball.x)}
        y2={y(ball.y)}
        stroke={hue(RUNNER_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <Person at={0} layout={layout} hue="currentColor" stride={0.6} />
      <Person at={runner.z} layout={layout} hue={hue(RUNNER_HUE)} stride={Math.cos(2 * runner.z)} />
      {down && (
        <path
          d={`M${x(ball.x) - 6},${y(0) - 6} l12,12 m0,-12 l-12,12`}
          stroke={hue(BALL_HUE)}
          strokeWidth={2.4}
          fill="none"
        />
      )}
      <circle cx={x(ball.x)} cy={y(ball.y)} r={5} fill={hue(BALL_HUE)} />
    </svg>
  );
}

/** The charts' frame, in their own units; the curves' names stand in its upper left corner, where no even climb passes. */
const CHART = { width: 320, height: 200, left: 34, right: 310, top: 24, base: 172, key: 13 };
/** How far over an even climb's end the scale goes, and the steps its marks may have, cm. */
const HEADROOM = 1.35;
const MARKS_CM = [20, 50, 100, 200];

interface Curve {
  key: string;
  words: string;
  hue: string;
  dashed?: boolean;
  balls: readonly Ball[];
  steps: readonly Step[];
}

/** A curve's path up to the frame's top, broken where the ball is over the runner or behind him. */
function pathOf(curve: Curve, x: (t: number) => number, y: (cm: number) => number, highest: number): string {
  let pen = "M";
  const parts: string[] = [];
  curve.balls.forEach((b, i) => {
    const image = curve.steps[i]?.image;
    // The last moment has the ball at the eyes themselves or on the horizon: no height to be read.
    if (image == null || 100 * image > highest || i >= curve.balls.length - 1) {
      pen = "M";
      return;
    }
    parts.push(`${pen}${x(b.t).toFixed(1)},${y(100 * image).toFixed(1)}`);
    pen = "L";
  });
  return parts.join(" ");
}

/** The image's height over the time, one curve a runner, with its axes and names. */
function ImageCurves({
  curves,
  seconds,
  highest,
  label,
}: {
  curves: Curve[];
  seconds: number;
  highest: number;
  label: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const x = (s: number) => CHART.left + (s / seconds) * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / highest) * (CHART.base - CHART.top);
  const step = MARKS_CM.find((cm) => highest / cm <= 5) ?? 500;
  const marks = Array.from({ length: Math.floor(highest / step) + 1 }, (_, i) => i * step);
  const ticks = Array.from({ length: Math.floor(seconds) + 1 }, (_, i) => i);
  const c = (key: string) => t(`experiments.outfielder.image.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map((cm) => (
        <g key={cm}>
          <line x1={CHART.left - 3} y1={y(cm)} x2={CHART.left} y2={y(cm)} stroke="currentColor" />
          <text x={CHART.left - 5} y={y(cm) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      {ticks.map((s) => (
        <g key={s}>
          <line x1={x(s)} y1={CHART.base} x2={x(s)} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x(s)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
            {s}
          </text>
        </g>
      ))}
      <text x={4} y={13} fontSize={9.5} className="fill-current">
        {c("axis")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9.5} textAnchor="end" className="fill-current">
        {c("seconds")}
      </text>
      {curves.map((curve, i) => {
        const line = CHART.top + 8 + i * CHART.key;
        const stroke = { stroke: curve.hue, strokeWidth: 2, strokeDasharray: curve.dashed ? "4 3" : undefined };
        return (
          <g key={curve.key}>
            <path d={pathOf(curve, x, y, highest)} fill="none" {...stroke} />
            <line x1={CHART.left + 8} y1={line - 3} x2={CHART.left + 26} y2={line - 3} {...stroke} />
            {/* On a ground of its own: a ball far over his head has its curve pass here. */}
            <text
              x={CHART.left + 31}
              y={line}
              fontSize={9.5}
              className="fill-current"
              stroke="var(--bg-surface-2)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              {curve.words}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The scale's top, cm: over where the climb the runner first sees would end if it stayed even. */
const topOf = (shown: CatchFigures) => 100 * HEADROOM * (shown.rate_start ?? 1) * shown.flight_s;

/**
 * How high the ball's image stands on a pane 1 m in front of the runner's eyes, up to now, and dashed how high it would stand for him had he
 * stayed where he was: straight where it climbs evenly.
 */
export function ImageChart({
  balls,
  steps,
  standing,
  shown,
  at,
}: {
  balls: readonly Ball[];
  steps: readonly Step[];
  standing: readonly Step[];
  shown: CatchFigures;
  at: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.outfielder.image.${key}`);
  const upTo = <T,>(all: readonly T[]) => all.slice(0, at + 1);
  return (
    <ImageCurves
      label={t("experiments.outfielder.view_image")}
      seconds={shown.flight_s}
      highest={topOf(shown)}
      curves={[
        {
          key: "standing",
          words: c("standing"),
          hue: "currentColor",
          dashed: true,
          balls: upTo(balls),
          steps: upTo(standing),
        },
        { key: "runner", words: c("runner"), hue: hue(RUNNER_HUE), balls: upTo(balls), steps: upTo(steps) },
      ]}
    />
  );
}

/** The trick's scale: the longest of the three flights, s, and the top, cm. */
const TRICK = { seconds: 3.5, highest: 200 };

/** The three balls as someone sees them who stays where he is: one image slows down and sinks, one climbs all but evenly, one runs away
 *  upwards. */
export function TrickView({ start }: { start: Throw }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const seen = useMemo(
    () =>
      BALLS.map(([key, speed]) => {
        const thrown: Throw = { ...start, speed_m_s: speed, runner: "stand" };
        const balls = flight(thrown);
        return { key, balls, steps: run(thrown, balls) };
      }),
    [start],
  );
  const hues = { short: hue(BALL_HUE), right: hue(RUNNER_HUE), over: hue(OVER_HUE) };
  return (
    <ImageCurves
      label={t("experiments.outfielder.view_trick")}
      seconds={TRICK.seconds}
      highest={TRICK.highest}
      curves={seen.map((ball) => ({
        ...ball,
        words: t(`experiments.outfielder.trick.${ball.key}`),
        hue: hues[ball.key],
      }))}
    />
  );
}
