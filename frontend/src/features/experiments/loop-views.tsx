/**
 * The drawings of the ball in the loop: `SceneView` (the track from the side,
 * the ball, its push and weight, the least start), `PushView` (the circle's
 * push round the loop) and `TrickView` (the least start over the rails' gap).
 *
 * Apart from `loop-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `loop-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/loop.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BODIES,
  leastRatio,
  normalG,
  pieces,
  point,
  RAMP_DEG,
  type Body,
  type Loop,
  type LoopFigures,
  type LoopRun,
  type Moment,
} from "./simulate/loop";
import { G } from "./simulate/constants";
import { TO_RAD } from "./simulate/python";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units, and its margin. */
const SCENE = { width: 400, height: 300, pad: 16 };
/** The track drawn as this many points. */
const TRACK_POINTS = 360;
/** Pixels an arrow is long for the body's weight, and the longest push drawn. */
const ARROW_PX = 9;
const MOST_ARROW_PX = 60;
const PUSH_HUE = 1;
const BALL_HUE = 2;
const FLIGHT_HUE = 3;

/** The scene's world box, m: the track, the ramp up to above the start and the least start. */
function frameOf(loop: Loop, shown: LoopFigures) {
  const track = pieces(loop);
  const top = Math.max(loop.start_m, shown.least_m, 2 * shown.path_m + shown.lift_m) * 1.12 + 0.02;
  const end = track[track.length - 1];
  const [rampX] = point(track, -(top - loop.start_m) / Math.sin(RAMP_DEG * TO_RAD));
  const left = Math.min(rampX, -loop.loop_m) - 0.02;
  const right = end.x_m + end.length_m + 0.02;
  const bottom = -shown.lift_m - 0.03;
  const scale = Math.min(
    (SCENE.width - 2 * SCENE.pad) / (right - left),
    (SCENE.height - 2 * SCENE.pad) / (top - bottom),
  );
  const x0 = (SCENE.width - scale * (right - left)) / 2;
  return {
    top,
    scale,
    x: (x: number) => x0 + (x - left) * scale,
    y: (y: number) => SCENE.height - SCENE.pad - (y - bottom) * scale,
  };
}

type Frame = ReturnType<typeof frameOf>;

/** The running surface: the centre's path moved out by the rolling radius, from above the start to the far end. */
function Track({ loop, shown, frame }: { loop: Loop; shown: LoopFigures; frame: Frame }) {
  const track = pieces(loop);
  const end = track[track.length - 1];
  const from = -(frame.top - loop.start_m) / Math.sin(RAMP_DEG * TO_RAD);
  const to = end.from_m + end.length_m;
  const points = Array.from({ length: TRACK_POINTS + 1 }, (_, i) => {
    const [x, y, slope] = point(track, from + ((to - from) * i) / TRACK_POINTS);
    const px = x + shown.lift_m * Math.sin(slope);
    const py = y - shown.lift_m * Math.cos(slope);
    return `${frame.x(px).toFixed(1)},${frame.y(py).toFixed(1)}`;
  });
  return (
    <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
  );
}

/** The body where it is now: a ball with a spoke that turns as it rolls, or a block along the slope. */
function BodyMark({ loop, now, frame }: { loop: Loop; now: Moment; frame: Frame }) {
  const hue = useChartHue();
  const r = Math.max(3, (loop.ball_m / 2) * frame.scale);
  const cx = frame.x(now.x_m);
  const cy = frame.y(now.y_m);
  const turn = (-now.turn_rad * 180) / Math.PI;
  if (loop.body === "block")
    return (
      <rect
        x={cx - r}
        y={cy - r}
        width={2 * r}
        height={2 * r}
        rx={1.5}
        fill={hue(BALL_HUE)}
        fillOpacity={0.85}
        transform={`rotate(${turn.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`}
      />
    );
  return (
    <g transform={`rotate(${turn.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`}>
      <circle cx={cx} cy={cy} r={r} fill={hue(BALL_HUE)} fillOpacity={loop.body === "hollow" ? 0.35 : 0.85} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={hue(BALL_HUE)} strokeWidth={1.5} />
      <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="white" strokeWidth={1.2} />
    </g>
  );
}

/** An arrow from (x, y), `dx`, `dy` long in the scene's pixels. */
function Arrow({
  x,
  y,
  dx,
  dy,
  colour,
  label,
}: {
  x: number;
  y: number;
  dx: number;
  dy: number;
  colour: string;
  label: string;
}) {
  const length = Math.hypot(dx, dy);
  if (length < 1) return null;
  const ux = dx / length;
  const uy = dy / length;
  const tip = `${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}`;
  const wing = (side: number) =>
    `${(x + dx - 5 * ux + 3 * side * uy).toFixed(1)},${(y + dy - 5 * uy - 3 * side * ux).toFixed(1)}`;
  return (
    <g stroke={colour} fill={colour}>
      <line x1={x} y1={y} x2={x + dx} y2={y + dy} strokeWidth={1.6} />
      <polygon points={`${tip} ${wing(1)} ${wing(-1)}`} stroke="none" />
      <text x={x + dx + 4 * ux + 2} y={y + dy + 4 * uy + 3} fontSize={9} stroke="none">
        {label}
      </text>
    </g>
  );
}

/** The flight's parabola, dashed, from where the body left to where it lands, and the two marks. */
function FlightPath({ loop, course, frame }: { loop: Loop; course: LoopRun; frame: Frame }) {
  const hue = useChartHue();
  if (course.leave_s === null) return null;
  const s = course.s_m[course.s_m.length - 1];
  const v = course.v_m_s[course.v_m_s.length - 1];
  const [x0, y0, phi] = point(pieces(loop), s);
  const tau = course.end_s - course.leave_s;
  const at = (k: number) => {
    const t = (tau * k) / 24;
    return `${frame.x(x0 + v * Math.cos(phi) * t).toFixed(1)},${frame.y(y0 + v * Math.sin(phi) * t - (G / 2) * t * t).toFixed(1)}`;
  };
  const points = Array.from({ length: 25 }, (_, k) => at(k));
  const [lx, ly] = points[points.length - 1].split(",").map(Number);
  return (
    <g stroke={hue(FLIGHT_HUE)} fill="none">
      <polyline points={points.join(" ")} strokeDasharray="3 3" strokeWidth={1.4} />
      <circle cx={frame.x(x0)} cy={frame.y(y0)} r={3} />
      <path d={`M${lx - 4},${ly - 4} l8,8 m0,-8 l-8,8`} strokeWidth={1.6} />
    </g>
  );
}

/**
 * The track from the side: the ramp from above the start, its bend, the flat,
 * the loop and the flat out, drawn to scale; the least start dashed across the
 * ramp; the body where it is now, with the track's push as an arrow from its
 * centre (to scale with its weight, the grey arrow down) while it is on the
 * track; and once it has left, its flight dashed from the leave (a ring) to the
 * landing (a cross).
 */
export function SceneView({
  loop,
  shown,
  course,
  now,
}: {
  loop: Loop;
  shown: LoopFigures;
  course: LoopRun;
  now: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const frame = frameOf(loop, shown);
  const least = frame.y(shown.least_m);
  const cx = frame.x(now.x_m);
  const cy = frame.y(now.y_m);
  // The push along the track's normal towards the body, as long as its weights.
  const push = now.push_g === null ? 0 : Math.min(MOST_ARROW_PX, ARROW_PX * now.push_g);
  const slope = now.slope_rad ?? 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.loop.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SCENE.pad} y1={least} x2={frame.x(0)} y2={least} stroke={hue(PUSH_HUE)} strokeDasharray="5 4" />
      <text x={frame.x(0) - 2} y={least - 4} fontSize={10} textAnchor="end" fill={hue(PUSH_HUE)}>
        {t("experiments.loop.scene.least", { h: formatNumber(100 * shown.least_m, 1, locale) })}
      </text>
      <Track loop={loop} shown={shown} frame={frame} />
      {now.phase !== "track" && <FlightPath loop={loop} course={course} frame={frame} />}
      {now.phase === "track" && (
        <Arrow
          x={cx}
          y={cy}
          dx={-push * Math.sin(slope)}
          dy={-push * Math.cos(slope)}
          colour={hue(PUSH_HUE)}
          label="N"
        />
      )}
      <Arrow x={cx} y={cy} dx={0} dy={ARROW_PX} colour="currentColor" label="mg" />
      <BodyMark loop={loop} now={now} frame={frame} />
    </svg>
  );
}

/** The push chart's frame in its own units. */
const CHART = { width: 320, height: 196, left: 34, right: 308, top: 24, base: 168 };
const ANGLES = Array.from({ length: 145 }, (_, i) => 2.5 * i);

/**
 * The circle's push round the loop, in weights, from its foot (0°) over its
 * top (180°) and back: solid where the body is on the track, dashed where the
 * curve would have to pull (below naught) or where it never gets; the body's
 * angle now as a dot.
 */
export function PushView({ loop, shown, now }: { loop: Loop; shown: LoopFigures; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const pushes = ANGLES.map((phi) => normalG(loop, phi));
  const high = Math.max(2, Math.ceil(Math.max(...pushes)));
  const low = Math.min(-1, Math.floor(Math.min(...pushes)));
  const xOf = (phi: number) => CHART.left + (phi / 360) * (CHART.right - CHART.left);
  const yOf = (g: number) => CHART.base - ((g - low) / (high - low)) * (CHART.base - CHART.top);
  const reached = shown.leave_deg ?? shown.turn_deg ?? 360;
  const line = (keep: (phi: number) => boolean) =>
    ANGLES.filter(keep)
      .map((phi) => `${xOf(phi).toFixed(1)},${yOf(normalG(loop, phi)).toFixed(1)}`)
      .join(" ");
  const onCircle = now.phase === "track" && now.y_m > 1e-9;
  const phiNow = ((Math.atan2(now.x_m, shown.path_m - now.y_m) * 180) / Math.PI + 360) % 360;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.loop.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={yOf(0)} x2={CHART.right} y2={yOf(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 90, 180, 270, 360].map((phi) => (
        <text key={phi} x={xOf(phi)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${phi}°`}
        </text>
      ))}
      {Array.from({ length: high - low + 1 }, (_, i) => low + i).map((g) => (
        <text key={g} x={CHART.left - 4} y={yOf(g) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {g}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 2} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.loop.chart.axis_phi")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.loop.chart.axis_push")}
      </text>
      <polyline points={line(() => true)} fill="none" stroke={hue(PUSH_HUE)} strokeDasharray="3 3" />
      <polyline points={line((phi) => phi <= reached)} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2} />
      {onCircle && <circle cx={xOf(phiNow)} cy={yOf(normalG(loop, phiNow))} r={4} fill={hue(BALL_HUE)} />}
    </svg>
  );
}

/** The trick's frame in its own units, and the rails' gaps it spans, as shares of the ball's width. */
const TRICK = { width: 320, height: 200, left: 40, right: 304, top: 16, base: 168, low: 2.4, high: 4.4 };
const SHARES = Array.from({ length: 46 }, (_, i) => (0.9 * i) / 45);

/**
 * The trick: the least start in the centre circle's radii over how far apart
 * the rails touch the ball, as a share of its width: a solid ball and a hollow
 * one rise from 2.7 and 2.83 as the ball sits deeper and spins faster; a block,
 * which does not roll, stays at 2.5. The page's setting as a dot.
 */
export function TrickView({ loop }: { loop: Loop }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (share: number) => TRICK.left + (share / 0.9) * (TRICK.right - TRICK.left);
  const yOf = (ratio: number) =>
    TRICK.base - ((Math.min(ratio, TRICK.high) - TRICK.low) / (TRICK.high - TRICK.low)) * (TRICK.base - TRICK.top);
  const curve = (body: Body) =>
    SHARES.map((share) => `${xOf(share).toFixed(1)},${yOf(leastRatio(body, share)).toFixed(1)}`).join(" ");
  const share = loop.body === "block" ? 0 : loop.gap_m / loop.ball_m;
  const here = leastRatio(loop.body, share);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.loop.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 0.3, 0.6, 0.9].map((s) => (
        <text key={s} x={xOf(s)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      {[2.5, 3, 3.5, 4].map((r) => (
        <text key={r} x={TRICK.left - 4} y={yOf(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(r, 1, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.loop.trick.axis_gap")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.loop.trick.axis_least")}
      </text>
      {BODIES.map((body, i) => (
        <g key={body}>
          <polyline points={curve(body)} fill="none" stroke={hue(i + 1)} strokeWidth={2} />
          <text
            x={xOf(0.42)}
            y={yOf(leastRatio(body, 0.42)) + (body === "solid" ? 12 : -5)}
            fontSize={9}
            fill={hue(i + 1)}
          >
            {t(`experiments.loop.play.${body}`)}
          </text>
        </g>
      ))}
      <circle cx={xOf(share)} cy={yOf(here)} r={4.5} fill="currentColor" />
      <text x={xOf(share) + 7} y={yOf(here) + 12} fontSize={10} className="fill-current">
        {t("experiments.loop.trick.dot", { r: formatNumber(here, 2, locale) })}
      </text>
    </svg>
  );
}
