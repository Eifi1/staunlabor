/**
 * The drawings of the page of the telescope that turns by turning a wheel: `SceneView`, `CourseChart`, `TorqueChart`.
 *
 * Apart from `reactionwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `reactionwheel-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/reactionwheel.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, lastsS, moment, MOST_RPM, type Moment, type Setup } from "./simulate/reactionwheel";
import { STAGE, VIEW_FRAME } from "./stage";

const WHEEL_HUE = 2;
const SCOPE_HUE = 4;
const PUSH_HUE = 1;
const ROD_HUE = 3;

/** The scene in its own units: the telescope's middle, how far off the stars stand, the readings' column. */
const SCENE = { width: 560, height: 300, cx: 170, cy: 150, star: 134, side: 372, bar: 172 };
/** The spokes of the drawn wheel, and its radius. */
const SPOKES = [0, 60, 120, 180, 240, 300];
const WHEEL_R = 19;

const degrees = (rad: number) => (rad * 180) / Math.PI;

/** A point `r` from the telescope's middle, `angle` rad anticlockwise from where it began. */
const around = (r: number, angle: number) => [SCENE.cx + r * Math.cos(angle), SCENE.cy - r * Math.sin(angle)] as const;

/** A four-pointed star with its name beside it. */
function Star({ angle, name, faint = false }: { angle: number; name?: string; faint?: boolean }) {
  const [x, y] = around(SCENE.star, angle);
  // Left of the telescope the line of sight comes from the right: the name stands above or below the star instead.
  const left = Math.cos(angle) < -0.5;
  const above = y < SCENE.cy + 1;
  return (
    <g fillOpacity={faint ? 0.4 : 1}>
      <path
        d={`M${x},${y - 7} L${x + 2},${y - 2} L${x + 7},${y} L${x + 2},${y + 2} L${x},${y + 7} L${x - 2},${y + 2} L${x - 7},${y} L${x - 2},${y - 2} Z`}
        className="fill-current"
      />
      {name && (
        <text
          x={left ? x : x + 11}
          y={left ? y + (above ? -12 : 20) : y + 4}
          fontSize={12}
          textAnchor={left ? "middle" : "start"}
          className="fill-current"
        >
          {name}
        </text>
      )}
    </g>
  );
}

/** The telescope lying along the x axis about its middle: tube, open lid, panels, and the rods, lit when they push. */
function Tube({ rods }: { rods: boolean }) {
  const hue = useChartHue();
  return (
    <g stroke="currentColor" strokeWidth={2} fill="none">
      {[-1, 1].map((side) => (
        <g key={side}>
          <line x1={-30} y1={side * 24} x2={-30} y2={side * 42} />
          <rect x={-46} y={side < 0 ? -92 : 42} width={32} height={50} className="fill-current" fillOpacity={0.15} />
        </g>
      ))}
      <rect x={-78} y={-24} width={156} height={48} rx={5} fill="var(--bg-surface-2)" />
      <line x1={78} y1={-24} x2={102} y2={-44} strokeWidth={3} />
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={-2}
          y1={side * 29}
          x2={66}
          y2={side * 29}
          stroke={rods ? hue(ROD_HUE) : "currentColor"}
          strokeOpacity={rods ? 1 : 0.4}
          strokeWidth={rods ? 4 : 2}
        />
      ))}
    </g>
  );
}

/** The wheel in the telescope's middle, one spoke coloured, `turned` rad anticlockwise against the telescope. */
function Wheel({ turned }: { turned: number }) {
  const hue = useChartHue();
  return (
    <g transform={`rotate(${(-degrees(turned)).toFixed(2)})`} stroke={hue(WHEEL_HUE)}>
      <circle r={WHEEL_R} fill="none" strokeWidth={5} />
      {SPOKES.map((at) => (
        <line key={at} x2={WHEEL_R} transform={`rotate(${at})`} strokeWidth={1.5} strokeOpacity={0.6} />
      ))}
      <circle cx={WHEEL_R - 7} r={4} fill={hue(WHEEL_HUE)} stroke="none" />
    </g>
  );
}

/** The push from outside: a bent arrow behind the tube's back end, anticlockwise. */
function Push() {
  const hue = useChartHue();
  return (
    <g stroke={hue(PUSH_HUE)} strokeWidth={3} fill="none">
      <path d="M-86,-34 A92,92 0 0 0 -86,34" />
      <path d="M-86,34 L-94,24 M-86,34 L-85,21" />
    </g>
  );
}

/** The wheel's speed as a bar from the middle, the telescope's angle, the time and how much faster it is shown. */
function Readings({ now, t: seconds, lapse }: { now: Moment; t: number; lapse: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.reactionwheel.play.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const middle = SCENE.side + SCENE.bar / 2;
  const reach = (Math.min(1, Math.abs(now.wheel_rpm) / MOST_RPM) * SCENE.bar) / 2;
  const big = { x: SCENE.side, fontSize: 18, fontWeight: 600, className: "fill-current" };
  const small = { x: SCENE.side, fontSize: 12, className: "fill-current" };
  return (
    <g>
      <text {...small} y={34}>
        {p("scene_wheel")}
      </text>
      <text {...big} y={56} style={{ fill: hue(WHEEL_HUE) }}>
        {`${n(Math.round(now.wheel_rpm) || 0)} ${p("rpm_unit")}`}
      </text>
      <rect x={SCENE.side} y={66} width={SCENE.bar} height={12} fill="none" stroke="currentColor" />
      <rect x={now.wheel_rpm < 0 ? middle - reach : middle} y={66} width={reach} height={12} fill={hue(WHEEL_HUE)} />
      <line x1={middle} y1={62} x2={middle} y2={82} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={11} className="fill-current">
        <text x={SCENE.side} y={94}>
          {n(-MOST_RPM)}
        </text>
        <text x={middle} y={94} textAnchor="middle">
          0
        </text>
        <text x={SCENE.side + SCENE.bar} y={94} textAnchor="end">
          {n(MOST_RPM)}
        </text>
      </g>
      <text {...small} y={134}>
        {p("scene_angle")}
      </text>
      <text {...big} y={156} style={{ fill: hue(SCOPE_HUE) }}>
        {`${n(degrees(now.angle_rad), 1)}°`}
      </text>
      <text {...small} y={196}>
        {p("scene_time")}
      </text>
      <text {...big} y={218}>
        {`${n(seconds / 60, 1)} min`}
      </text>
      <text {...small} y={258}>
        {p("scene_lapse", { times: n(lapse) })}
      </text>
    </g>
  );
}

/**
 * The telescope from the side of the axis it turns about, its wheel in the middle, and the star it is to point at: the
 * target of a turn, or the one it holds; beside it the wheel's speed, the angle and the time.
 */
export function SceneView({
  setup,
  now,
  t: seconds,
  turned,
  lapse,
}: {
  setup: Setup;
  now: Moment;
  t: number;
  turned: number;
  lapse: number;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reactionwheel.play.${key}`);
  const hold = setup.scene === "hold";
  const target = hold ? 0 : (setup.angle_deg * Math.PI) / 180;
  const [x1, y1] = around(112, now.angle_rad);
  const [x2, y2] = around(SCENE.star, now.angle_rad);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.reactionwheel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {target !== 0 && <Star angle={0} faint />}
      <Star angle={target} name={p(hold ? "star" : "target")} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeDasharray="3 3" />
      <g transform={`translate(${SCENE.cx},${SCENE.cy}) rotate(${(-degrees(now.angle_rad)).toFixed(3)})`}>
        <Tube rods={hold && setup.rods} />
        {hold && setup.load_nm > 0 && <Push />}
        <Wheel turned={turned} />
      </g>
      <Readings now={now} t={seconds} lapse={lapse} />
    </svg>
  );
}

/** The course's two strips over one time, in the chart's own units. */
const COURSE = { width: 320, height: 196, left: 42, right: 308, upper: [22, 84], lower: [112, 174] } as const;
const COURSE_POINTS = 160;

/** The telescope's angle above and the wheel's speed below, over the whole time watched, with the moment now. */
export function CourseChart({ setup, t: seconds }: { setup: Setup; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const c = (key: string) => t(`experiments.reactionwheel.chart.${key}`);
  const goal = setup.scene === "turn" && setup.angle_deg !== 0 ? setup.angle_deg : 90;
  const [low, high] = [Math.min(0, goal), Math.max(0, goal)];
  // A telescope that cannot turn, or is not asked to, is shown standing for a minute.
  const span = lastsS(setup) || 60;
  const [top, foot] = COURSE.upper;
  const [above, below] = COURSE.lower;
  const x = (at: number) => COURSE.left + (Math.min(at, span) / span) * (COURSE.right - COURSE.left);
  const lines = useMemo(() => {
    const seen = Array.from({ length: COURSE_POINTS + 1 }, (_, i) => {
      const at = (i * span) / COURSE_POINTS;
      return { at, now: moment(setup, at) };
    });
    const px = (at: number) => COURSE.left + (at / span) * (COURSE.right - COURSE.left);
    const angle = (rad: number) => foot - ((degrees(rad) - low) / (high - low)) * (foot - top);
    const speed = (rpm: number) => below - ((rpm + MOST_RPM) / (2 * MOST_RPM)) * (below - above);
    const line = (y: (now: Moment) => number) =>
      seen.map(({ at, now }) => `${px(at).toFixed(1)},${y(now).toFixed(1)}`).join(" ");
    return { angle: line((now) => angle(now.angle_rad)), speed: line((now) => speed(now.wheel_rpm)) };
  }, [setup, span, low, high, top, foot, above, below]);
  const middle = (above + below) / 2;
  const tick = { fontSize: 9, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.reactionwheel.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.35}>
        {[top, foot, above, middle, below].map((y) => (
          <line key={y} x1={COURSE.left} y1={y} x2={COURSE.right} y2={y} />
        ))}
      </g>
      <text {...tick} x={COURSE.left} y={14}>
        {c("angle")}
      </text>
      <text {...tick} x={COURSE.left} y={104}>
        {c("speed")}
      </text>
      <g {...tick} textAnchor="end">
        <text x={COURSE.left - 4} y={top + 3}>{`${n(high)}°`}</text>
        <text x={COURSE.left - 4} y={foot + 3}>{`${n(low)}°`}</text>
        <text x={COURSE.left - 4} y={above + 3}>
          {n(MOST_RPM)}
        </text>
        <text x={COURSE.left - 4} y={middle + 3}>
          0
        </text>
        <text x={COURSE.left - 4} y={below + 3}>
          {n(-MOST_RPM)}
        </text>
        <text x={COURSE.right} y={COURSE.height - 7}>{`${n(span / 60, 1)} min`}</text>
      </g>
      <text {...tick} x={COURSE.left} y={COURSE.height - 7}>
        0
      </text>
      <polyline points={lines.angle} fill="none" stroke={hue(SCOPE_HUE)} strokeWidth={2} />
      <polyline points={lines.speed} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={2} />
      {/* In two pieces, so that it does not cross the lower half's heading. */}
      {[COURSE.upper, COURSE.lower].map(([from, to]) => (
        <line
          key={from}
          x1={x(seconds)}
          y1={from - 4}
          x2={x(seconds)}
          y2={to + 4}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  );
}

/** The trick's chart in its own units, and the motor's torques it compares, N·m. */
const TORQUES = { width: 320, height: 190, left: 42, right: 308, top: 34, foot: 158 };
const COMPARED = [0.8, 0.4, 0.2] as const;

/** The wheel's speed, either way, through the same turn made hard, gently and more gently: three humps, one area. */
export function TorqueChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const c = (key: string) => t(`experiments.reactionwheel.chart.${key}`);
  const turns = COMPARED.map((torque_nm) => {
    const s = { ...setup, torque_nm };
    return { s, torque_nm, lasts: lastsS(s), peak: Math.abs(figures(s).peak_rpm) };
  });
  const span = Math.max(...turns.map(({ lasts }) => lasts));
  const x = (at: number) => TORQUES.left + (at / span) * (TORQUES.right - TORQUES.left);
  const y = (rpm: number) => TORQUES.foot - (Math.abs(rpm) / MOST_RPM) * (TORQUES.foot - TORQUES.top);
  const tick = { fontSize: 9, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${TORQUES.width} ${TORQUES.height}`}
      role="img"
      aria-label={t("experiments.reactionwheel.view_torques")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {turns.map(({ s, torque_nm, lasts, peak }, k) => (
        <g key={torque_nm}>
          <polygon
            points={Array.from({ length: 121 }, (_, i) => (i * lasts) / 120)
              .map((at) => `${x(at).toFixed(1)},${y(moment(s, at).wheel_rpm).toFixed(1)}`)
              .join(" ")}
            fill={hue(k + 2)}
            fillOpacity={0.15}
            stroke={hue(k + 2)}
            strokeWidth={2}
          />
          <text {...tick} x={x(lasts / 2) + 3} y={y(peak) - 4}>
            {`${n(torque_nm, 1)} N·m: ${n(lasts / 60, 1)} min`}
          </text>
        </g>
      ))}
      <line x1={TORQUES.left} y1={TORQUES.foot} x2={TORQUES.right} y2={TORQUES.foot} stroke="currentColor" />
      <line x1={TORQUES.left} y1={TORQUES.top} x2={TORQUES.left} y2={TORQUES.foot} stroke="currentColor" />
      <text {...tick} x={6} y={12}>
        {c("speed")}
      </text>
      <text {...tick} x={TORQUES.left - 4} y={TORQUES.top + 3} textAnchor="end">
        {n(MOST_RPM)}
      </text>
      <text {...tick} x={TORQUES.left - 4} y={TORQUES.foot + 3} textAnchor="end">
        0
      </text>
      <text {...tick} x={TORQUES.right} y={TORQUES.height - 12} textAnchor="end">
        {`${c("time")} ${n(span / 60, 1)} min`}
      </text>
    </svg>
  );
}
