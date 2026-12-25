/**
 * The drawings of the page of the shot that brings the ball back: `SceneView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `cueball-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `cueball-sections.tsx` the text below it. Every number drawn is the port's (`simulate/cueball.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OBJECT_M, RADIUS_M, TABLE_M, place, type Course, type Leg, type Place, type Shot } from "./simulate/cueball";
import { STAGE, VIEW_FRAME } from "./stage";

const SPEED_HUE = 2;
const SPIN_HUE = 4;
const TARGET_HUE = 1;

/** The scene in its own units: the magnified ball, the two arrows' common zero, and the table from the side. */
const SCENE = { width: 560, height: 246 };
const BALL = { cx: 128, cy: 74, r: 52 };
const ARROWS = { zero: 384, long: 158, speed: 46, spin: 92 };
const TABLE = { left: 8, scale: 544 / TABLE_M, cloth: 212 };
/** Marks along the table, m from where the balls meet. */
const MARKS = [-1.5, -1, -0.5, 0, 0.5];

/** The table's place of `x`, m from where the cue ball's middle stands as it touches the object ball. */
const along = (x: number) => TABLE.left + (OBJECT_M - 2 * RADIUS_M + x) * TABLE.scale;

/** The cue ball `t` seconds after the stroke, and the leg it is on. */
function cueAt(course: Course, t: number): { now: Place; leg: Leg } {
  const hit = course.hit_s !== null && t >= course.hit_s && course.after.length > 0;
  const legs = hit ? course.after : course.before;
  const begun = legs.filter((k) => k.start_s <= t);
  return { now: place(legs, t), leg: begun[begun.length - 1] ?? legs[0] };
}

/** Whether the cue ball slides on the cloth `t` seconds after the stroke. */
export function slides(course: Course, t: number): boolean {
  const { leg } = cueAt(course, t);
  return leg.sliding && t <= leg.start_s + leg.lasts_s;
}

/** The magnified ball from the side, turned as far as it has turned; before the stroke with the cue behind it. */
function BigBall({ height, turned, cue }: { height: number; turned: number; cue: boolean }) {
  const hue = useChartHue();
  const { cx, cy, r } = BALL;
  const tipY = cy - height * r;
  const tipX = cx - r * Math.sqrt(1 - height ** 2);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} style={{ fill: "var(--bg-surface)" }} stroke="currentColor" strokeWidth={2} />
      <g transform={`rotate(${((turned * 180) / Math.PI).toFixed(1)} ${cx} ${cy})`}>
        <line x1={cx} y1={cy - r + 2} x2={cx} y2={cy + r - 2} stroke="currentColor" strokeOpacity={0.35} />
        <circle cx={cx} cy={cy - r * 0.68} r={9} fill={hue(SPIN_HUE)} />
      </g>
      <circle cx={cx} cy={cy} r={2} className="fill-current" />
      {cue && (
        <g>
          <line x1={4} y1={tipY} x2={tipX - 6} y2={tipY} stroke="currentColor" strokeWidth={7} />
          <line x1={tipX - 6} y1={tipY} x2={tipX} y2={tipY} stroke={hue(SPEED_HUE)} strokeWidth={7} />
        </g>
      )}
    </g>
  );
}

/** One of the two speeds as an arrow from the common zero, its name and number over it. */
function SpeedArrow({
  y,
  value,
  most,
  hue,
  label,
}: {
  y: number;
  value: number;
  most: number;
  hue: string;
  label: string;
}) {
  const tip = ARROWS.zero + (value / most) * ARROWS.long;
  const sign = value < 0 ? -1 : 1;
  const head = Math.min(9, Math.abs(tip - ARROWS.zero));
  return (
    <g>
      <text x={ARROWS.zero} y={y - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {label}
      </text>
      <line x1={ARROWS.zero} y1={y} x2={tip - sign * head} y2={y} stroke={hue} strokeWidth={5} />
      <path d={`M${tip},${y} l${-sign * head},-7 v14 Z`} fill={hue} />
    </g>
  );
}

/** The table from the side, to scale: its cushions, the marks, the place of the hit and both balls. */
function Table({ shot, course, t }: { shot: Shot; course: Course; t: number }) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = RADIUS_M * TABLE.scale;
  const y = TABLE.cloth - r;
  const { now } = cueAt(course, t);
  const struck = course.hit_s !== null && t >= course.hit_s;
  const target = struck ? place(course.target, t).x_m : 2 * RADIUS_M;
  const last = course.target[course.target.length - 1];
  const gone = struck && course.target_cushion && t >= last.start_s + last.lasts_s;
  return (
    <g>
      <rect
        x={TABLE.left}
        y={TABLE.cloth}
        width={TABLE_M * TABLE.scale}
        height={5}
        className="fill-current"
        fillOpacity={0.4}
      />
      <rect x={TABLE.left - 7} y={TABLE.cloth - 12} width={7} height={17} className="fill-current" />
      <rect
        x={TABLE.left + TABLE_M * TABLE.scale}
        y={TABLE.cloth - 12}
        width={7}
        height={17}
        className="fill-current"
      />
      <line x1={along(0)} y1={180} x2={along(0)} y2={196} stroke="currentColor" strokeDasharray="3 3" />
      <text x={along(0)} y={174} fontSize={12} textAnchor="middle" className="fill-current">
        {words("experiments.cueball.play.meet")}
      </text>
      {MARKS.map((x) => (
        <g key={x}>
          <line x1={along(x)} y1={TABLE.cloth + 5} x2={along(x)} y2={TABLE.cloth + 10} stroke="currentColor" />
          <text x={along(x)} y={TABLE.cloth + 24} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(x, x % 1 === 0 ? 0 : 1, locale)}${x === 0 ? " m" : ""}`}
          </text>
        </g>
      ))}
      <circle cx={along(-shot.way_m)} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      {!gone && <circle cx={along(target)} cy={y} r={r} fill={hue(TARGET_HUE)} />}
      <circle
        cx={along(now.x_m)}
        cy={y}
        r={r}
        style={{ fill: "var(--bg-surface)" }}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The shot: the cue ball magnified and turning, before the stroke with the cue at its height; its speed and the
 * speed of its rim as two arrows from one zero, alike once it rolls; and the table from the side, to scale, with
 * both balls where they are now. `tempo` is how fast the drawing's clock runs, in words.
 */
export function SceneView({
  shot,
  course,
  t,
  ready,
  tempo,
}: {
  shot: Shot;
  course: Course;
  t: number;
  ready: boolean;
  tempo: string;
}) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { now } = cueAt(course, t);
  // The fastest either gets: at the stroke, or the rim's, at half the radius a quarter faster than the ball.
  const most = 1.25 * shot.speed_m_s;
  const p = (key: string) => words(`experiments.cueball.play.${key}`);
  // Rounded to naught, no minus before it.
  const speed = (v: number) => `${formatNumber(Math.abs(v) < 0.005 ? 0 : v, 2, locale)} m/s`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={words("experiments.cueball.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BigBall height={shot.height} turned={now.turned} cue={ready} />
      <text x={BALL.cx} y={BALL.cy + BALL.r + 18} fontSize={12} textAnchor="middle" className="fill-current">
        {p("magnified")}
      </text>
      <line x1={ARROWS.zero} y1={38} x2={ARROWS.zero} y2={54} stroke="currentColor" />
      <line x1={ARROWS.zero} y1={84} x2={ARROWS.zero} y2={100} stroke="currentColor" />
      <SpeedArrow
        y={ARROWS.speed}
        value={now.v_m_s}
        most={most}
        hue={hue(SPEED_HUE)}
        label={`${p("speed_now")} ${speed(now.v_m_s)}`}
      />
      <SpeedArrow
        y={ARROWS.spin}
        value={now.w_m_s}
        most={most}
        hue={hue(SPIN_HUE)}
        label={`${p("spin_now")} ${speed(now.w_m_s)}`}
      />
      <text x={ARROWS.zero} y={128} fontSize={12} textAnchor="middle" className="fill-current">
        {tempo}
      </text>
      <Table shot={shot} course={course} t={t} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 154, top: 24 };

/** The corners of a speed's line over `legs`, none past `until`: both speeds change evenly within a leg. */
function corners(legs: readonly Leg[], until: number, of: (p: Place) => number): [number, number][] {
  const last = legs[legs.length - 1];
  if (!last) return [];
  const to = Math.min(until, last.start_s + last.lasts_s);
  const starts = legs.map((k) => k.start_s).filter((s) => s < to);
  return [...starts, to].map((s) => [s, of(place(legs, s))]);
}

/**
 * The cue ball's speed and its rim's over time, from the stroke until a little after it rolls again: where the two
 * lines run together, it rolls. The hit is the dashed line; there the speed falls and the spin does not.
 */
export function SpeedChart({ course, t, end }: { course: Course; t: number; end: number }) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => words(`experiments.cueball.chart.${key}`);
  const slid = course.after.find((k) => k.sliding);
  const settled = slid ? slid.start_s + slid.lasts_s : (course.hit_s ?? end);
  const span = Math.min(end, course.hit_s === null ? end : 1.25 * settled + 0.05);
  const first = place(course.before, 0);
  const high = Math.max(first.v_m_s, first.w_m_s);
  const low = Math.min(0, first.w_m_s);
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - ((v - low) / (high - low)) * (CHART.base - CHART.top);
  const line = (legs: readonly Leg[], of: (p: Place) => number) =>
    corners(legs, span, of)
      .map(([s, v]) => `${x(s).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
  const { now } = cueAt(course, Math.min(t, span));
  const speedOf = (p: Place) => p.v_m_s;
  const spinOf = (p: Place) => p.w_m_s;
  const ways = [course.before, course.after];
  const number = (v: number) => formatNumber(v, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={words("experiments.cueball.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      {course.hit_s !== null && (
        <line
          x1={x(course.hit_s)}
          y1={CHART.top}
          x2={x(course.hit_s)}
          y2={CHART.base}
          stroke="currentColor"
          strokeDasharray="3 3"
        />
      )}
      {ways.map((legs, i) => (
        <g key={i} fill="none">
          <polyline points={line(legs, speedOf)} stroke={hue(SPEED_HUE)} strokeWidth={4} strokeOpacity={0.7} />
          <polyline points={line(legs, spinOf)} stroke={hue(SPIN_HUE)} strokeWidth={2} />
        </g>
      ))}
      {t <= span && (
        <g>
          <circle cx={x(t)} cy={y(now.v_m_s)} r={4} fill={hue(SPEED_HUE)} />
          <circle cx={x(t)} cy={y(now.w_m_s)} r={3} fill={hue(SPIN_HUE)} />
        </g>
      )}
      <rect x={CHART.left} y={5} width={8} height={8} fill={hue(SPEED_HUE)} />
      <text x={CHART.left + 12} y={12} fontSize={9} className="fill-current">
        {c("speed")}
      </text>
      <rect x={CHART.left + 134} y={5} width={8} height={8} fill={hue(SPIN_HUE)} />
      <text x={CHART.left + 146} y={12} fontSize={9} className="fill-current">
        {c("spin")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        m/s
      </text>
      <text x={CHART.left - 4} y={CHART.top + 5} fontSize={9} textAnchor="end" className="fill-current">
        {number(high)}
      </text>
      <text x={CHART.left - 4} y={y(0) + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      {CHART.base - y(0) > 12 && (
        <text x={CHART.left - 4} y={CHART.base + 3} fontSize={9} textAnchor="end" className="fill-current">
          {number(low)}
        </text>
      )}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${formatNumber(span, 2, locale)} s`}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: three pictures side by side. */
const TRICK = { width: 330, height: 124, panel: 110, y: 58, r: 17, cloth: 75 };

/** A ball turning backwards, the arrow round it against its way in. */
function Backspin({ cx }: { cx: number }) {
  const hue = useChartHue();
  const { y, r } = TRICK;
  const a = r - 6;
  return (
    <g>
      <circle cx={cx} cy={y} r={r} style={{ fill: "var(--bg-surface)" }} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M${cx + a},${y} A${a},${a} 0 1 0 ${cx},${y + a}`}
        fill="none"
        stroke={hue(SPIN_HUE)}
        strokeWidth={2.2}
        markerEnd="url(#cueball-spin)"
      />
    </g>
  );
}

/**
 * The trick in three moments: arriving, the ball runs forwards and turns backwards; hit, its speed has gone over to
 * the other ball and its spin has not; then the cloth pushes against the turning rim, and the push drives it back.
 */
export function TrickView() {
  const { t: words } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => words(`experiments.cueball.trick.${key}`);
  const { panel, y, r, cloth } = TRICK;
  const mid = (i: number) => panel * i + panel / 2;
  const arrow = (from: number, to: number, at: number, colour: string, head: string) => (
    <line x1={from} y1={at} x2={to} y2={at} stroke={colour} strokeWidth={3} markerEnd={`url(#cueball-${head})`} />
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={words("experiments.cueball.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {(
          [
            ["speed", hue(SPEED_HUE)],
            ["spin", hue(SPIN_HUE)],
            ["push", "currentColor"],
          ] as const
        ).map(([name, colour]) => (
          <marker
            key={name}
            id={`cueball-${name}`}
            viewBox="0 0 8 8"
            refX={5}
            refY={4}
            markerWidth={4}
            markerHeight={4}
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={colour} />
          </marker>
        ))}
      </defs>
      {[0, 1, 2].map((i) => (
        <line key={i} x1={panel * i + 5} y1={cloth} x2={panel * (i + 1) - 5} y2={cloth} stroke="currentColor" />
      ))}
      <Backspin cx={mid(0) - r - 3} />
      <circle cx={mid(0) + r + 3} cy={y} r={r} fill={hue(TARGET_HUE)} />
      {arrow(mid(0) - r - 20, mid(0) - 4, y - r - 10, hue(SPEED_HUE), "speed")}
      <Backspin cx={mid(1) - r} />
      <circle cx={mid(1) + r} cy={y} r={r} fill={hue(TARGET_HUE)} />
      {arrow(mid(1) + r - 14, mid(1) + r + 18, y - r - 10, hue(SPEED_HUE), "speed")}
      <Backspin cx={mid(2)} />
      {arrow(mid(2) + 16, mid(2) - 18, y - r - 10, hue(SPEED_HUE), "speed")}
      {arrow(mid(2) + 14, mid(2) - 26, cloth + 8, "currentColor", "push")}
      {(["arrives", "hit", "back"] as const).map((key, i) => (
        <text key={key} x={mid(i)} y={TRICK.height - 14} fontSize={10} textAnchor="middle" className="fill-current">
          {w(key)}
        </text>
      ))}
    </svg>
  );
}
