/**
 * The drawings of the pumped pendulum's page: `SceneView`, `SwingChart`,
 * `TensionChart`, `TimingChart`.
 *
 * Apart from `pumping-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pumping-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/pumping.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, gainAt, gainRule, lengthOf, run, smallPeriodS, type Rope, type State } from "./simulate/pumping";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the pulley, the rope's reach at its longest, the handle's side, the bob. */
const SCENE = { width: 560, height: 300, px: 250, py: 42, reach: 220, side: 520, wheel: 9, bob: 12, grip: 150 };
const BOB_HUE = 0;
const ROPE_HUE = 3;

/** A point of the bob's recent path, in metres from the pulley: across, down. */
export type TrailPoint = readonly [number, number];

/** Where the bob is, in metres from the pulley's axis: across and down. */
export function bobAt(rope: Rope, s: State): TrailPoint {
  const length = lengthOf(rope, s.short);
  return [length * Math.sin(s.theta_rad), length * Math.cos(s.theta_rad)];
}

/**
 * The exhibit from the front: the pulley under the ceiling, the rope from it
 * to the bob and over a second pulley down to the handle, which sinks by what
 * a pull takes in; the bob's last second as a faint trail; the last turning
 * point's angle on both sides, dashed; the angle now.
 */
export function SceneView({
  rope,
  s,
  amplitudeDeg,
  trail,
  slack,
}: {
  rope: Rope;
  s: State;
  amplitudeDeg: number | null;
  trail: readonly TrailPoint[];
  slack: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { px, py, wheel, side } = SCENE;
  const k = SCENE.reach / rope.length_m;
  const [bx, by] = bobAt(rope, s);
  const x = px + bx * k;
  const y = py + by * k;
  const sunk = s.short ? rope.length_m * rope.pull * k : 0;
  const grip = py + SCENE.grip + sunk;
  const reach = lengthOf(rope, s.short) * k;
  const guide = amplitudeDeg !== null && amplitudeDeg > 0.5 ? (amplitudeDeg * Math.PI) / 180 : null;
  const path = trail.map(([a, b]) => `${(px + a * k).toFixed(1)},${(py + b * k).toFixed(1)}`).join(" ");
  const deg = (s.theta_rad * 180) / Math.PI;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pumping.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={px - 60} y1={py - wheel - 4} x2={side + 24} y2={py - wheel - 4} stroke="currentColor" strokeWidth={3} />
      {guide !== null &&
        [-1, 1].map((sign) => (
          <line
            key={sign}
            x1={px}
            y1={py}
            x2={px + sign * reach * Math.sin(guide)}
            y2={py + reach * Math.cos(guide)}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeDasharray="4 4"
          />
        ))}
      {path && <polyline points={path} fill="none" stroke={hue(BOB_HUE)} strokeOpacity={0.35} strokeWidth={2} />}
      <circle cx={px} cy={py - wheel / 2} r={wheel} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={side} cy={py - wheel / 2} r={wheel} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={px} y1={py - wheel * 1.5} x2={side} y2={py - wheel * 1.5} stroke={hue(ROPE_HUE)} strokeWidth={2} />
      <line x1={side + wheel} y1={py - wheel / 2} x2={side + wheel} y2={grip} stroke={hue(ROPE_HUE)} strokeWidth={2} />
      <line
        x1={px}
        y1={py}
        x2={x}
        y2={y}
        stroke={hue(ROPE_HUE)}
        strokeWidth={2}
        strokeDasharray={slack ? "3 3" : undefined}
      />
      <circle cx={x} cy={y} r={SCENE.bob} fill={hue(BOB_HUE)} />
      <rect x={side + wheel - 12} y={grip} width={24} height={9} rx={4} className="fill-current" />
      <text x={side + wheel - 16} y={grip + 8} fontSize={12} textAnchor="end" className="fill-current">
        {t(s.short ? "experiments.pumping.play.rope_in" : "experiments.pumping.play.rope_out")}
      </text>
      <text x={10} y={22} fontSize={13} className="fill-current">
        {`θ = ${formatNumber(deg, 1, locale)}°`}
      </text>
      <text x={10} y={40} fontSize={12} className="fill-current">
        {`L = ${formatNumber(lengthOf(rope, s.short), 2, locale)} m`}
      </text>
      {slack && (
        <text x={px} y={SCENE.height - 12} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
          {t("experiments.pumping.play.slack_short")}
        </text>
      )}
    </svg>
  );
}

/** A sample of the play: the time, the angle in °, whether the rope is in. */
export type Sample = readonly [number, number, boolean];

/** The chart's frame, in its own units: the angle's band and the rope's strip under it. */
const CHART = { width: 320, height: 176, left: 34, right: 308, top: 14, base: 118, ropeLong: 134, ropeShort: 148 };
/** The seconds the chart shows. */
export const WINDOW_S = 20;
const LIMITS = [10, 15, 30, 45, 60, 90, 120];

/**
 * The angle over the last 20 seconds, scaled to the largest swing in them, and
 * under it the rope: up while it is let out, down while it is pulled in, so
 * the rhythm of the hand stands under the swing it pumps.
 */
export function SwingChart({ samples, now }: { samples: readonly Sample[]; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = Math.max(WINDOW_S, now);
  const from = end - WINDOW_S;
  const shown = samples.filter(([time]) => time >= from);
  const most = shown.reduce((m, [, deg]) => Math.max(m, Math.abs(deg)), 0);
  const limit = LIMITS.find((l) => l >= most * 1.05) ?? LIMITS[LIMITS.length - 1];
  const x = (time: number) => CHART.left + ((time - from) / WINDOW_S) * (CHART.right - CHART.left);
  const mid = (CHART.top + CHART.base) / 2;
  const y = (deg: number) => mid - (deg / limit) * (mid - CHART.top);
  const angle = shown.map(([time, deg]) => `${x(time).toFixed(1)},${y(deg).toFixed(1)}`).join(" ");
  const rope = shown
    .map(([time, , short]) => `${x(time).toFixed(1)},${short ? CHART.ropeShort : CHART.ropeLong}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pumping.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.ropeShort} stroke="currentColor" />
      {angle && <polyline points={angle} fill="none" stroke={hue(BOB_HUE)} strokeWidth={1.8} />}
      {rope && <polyline points={rope} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={1.8} />}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(limit, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 2} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-limit, 0, locale)}
      </text>
      <text x={CHART.left + 4} y={CHART.ropeLong - 3} fontSize={9} className="fill-current">
        {t("experiments.pumping.chart.long")}
      </text>
      <text x={CHART.left + 4} y={CHART.ropeShort + 10} fontSize={9} className="fill-current">
        {t("experiments.pumping.chart.short")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.pumping.chart.axis_t")} ${formatNumber(end, 0, locale)}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.pumping.chart.axis_angle")}
      </text>
    </svg>
  );
}

/** The trick's charts, in their own units. */
const TRICK = { width: 320, height: 180, left: 34, right: 308, top: 16, base: 150 };
/** The swing the rope's pull is drawn for, °. */
export const TRICK_DEG = 45;

/**
 * The rope's pull over one swing of 45° on the page's rope, without pulling,
 * in the bob's weights, the angle faint behind it: twice a swing most, at the
 * bottom, where a pull pays; twice least, at the turning points, where the
 * hand gives the rope back.
 */
export function TensionChart({ lengthM }: { lengthM: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const swing = useMemo(() => {
    const rope: Rope = { length_m: lengthM, pull: 0, start_deg: TRICK_DEG, friction: false, timing_deg: 0 };
    // A swing of 45° takes 4 % longer than a small one: 1.1 small periods hold a whole one.
    const r = run(rope, smallPeriodS(lengthM) * 1.1, false);
    const turnsAt = r.events.filter(([, kind]) => kind === "turn").map(([time]) => time);
    const period = turnsAt[1] ?? r.t_s[r.t_s.length - 1];
    const keep = r.t_s.map((_, i) => i).filter((i) => r.t_s[i] <= period);
    const { tension_bottom: top, tension_turn: low } = figures(rope);
    return { r, keep, period, half: turnsAt[0] ?? period / 2, top, low };
  }, [lengthM]);
  const { r, keep, period, half, top, low } = swing;
  const most = 2;
  const x = (time: number) => TRICK.left + (time / period) * (TRICK.right - TRICK.left);
  const y = (v: number) => TRICK.base - (v / most) * (TRICK.base - TRICK.top);
  const yAngle = (deg: number) => TRICK.base - ((deg / TRICK_DEG + 1) / 2) * (TRICK.base - TRICK.top);
  const line = (values: number[], at: (v: number) => number) =>
    keep.map((i) => `${x(r.t_s[i]).toFixed(1)},${at(values[i]).toFixed(1)}`).join(" ");
  const bottoms = [half / 2, (3 * half) / 2];
  const ends = [0, half, period];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.pumping.view_tension")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={y(1)} x2={TRICK.right} y2={y(1)} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={line(r.angle_deg, yAngle)} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <polyline points={line(r.tension, y)} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2} />
      {bottoms.map((time) => (
        <g key={time}>
          <circle cx={x(time)} cy={y(top)} r={4} fill={hue(ROPE_HUE)} />
          <text x={x(time)} y={y(top) - 7} fontSize={9} textAnchor="middle" className="fill-current">
            {t("experiments.pumping.trick.pull")}
          </text>
        </g>
      ))}
      {ends.map((time) => (
        <g key={time}>
          <circle cx={x(time)} cy={y(low)} r={4} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={1.5} />
          <text
            x={Math.min(TRICK.right - 2, Math.max(TRICK.left + 2, x(time)))}
            y={y(low) + 15}
            fontSize={9}
            textAnchor={time === 0 ? "start" : time === period ? "end" : "middle"}
            className="fill-current"
          >
            {t("experiments.pumping.trick.give")}
          </text>
        </g>
      ))}
      <text x={TRICK.left - 7} y={y(top) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 2, locale)}
      </text>
      <text x={TRICK.left - 7} y={y(low) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(low, 2, locale)}
      </text>
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.pumping.trick.axis_swing")} ${formatNumber(period, 2, locale)} s`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.pumping.trick.axis_tension")}
      </text>
    </svg>
  );
}

/** The timings the gain is drawn at, °. */
const TIMINGS = Array.from({ length: 19 }, (_, i) => -90 + 10 * i);

/**
 * What one pull and one let-out make of a small swing on the page's rope,
 * without friction, against where in the swing the hand pulls: the port's
 * own runs as dots joined, and dashed the first-order rule
 * `1 + 3·(ΔL/L)·cos 2δ`; over the line at 1 the swing grows.
 */
export function TimingChart({ rope }: { rope: Rope }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { length_m: lengthM, pull } = rope;
  const gains = useMemo(
    () => TIMINGS.map((d) => gainAt({ length_m: lengthM, pull, start_deg: 0, friction: false, timing_deg: d }, d)),
    [lengthM, pull],
  );
  const rule = (d: number) => gainRule(rope, d);
  const hi = Math.max(1.02, ...gains, rule(0));
  const lo = Math.min(0.98, ...gains, rule(90));
  const x = (d: number) => TRICK.left + ((d + 90) / 180) * (TRICK.right - TRICK.left);
  const y = (g: number) => TRICK.base - ((g - lo) / (hi - lo)) * (TRICK.base - TRICK.top);
  const points = TIMINGS.map((d, i) => `${x(d).toFixed(1)},${y(gains[i]).toFixed(1)}`).join(" ");
  const dashed = Array.from({ length: 91 }, (_, i) => -90 + 2 * i)
    .map((d) => `${x(d).toFixed(1)},${y(rule(d)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.pumping.view_timing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={y(1)} x2={TRICK.right} y2={y(1)} stroke="currentColor" strokeOpacity={0.4} />
      <polyline points={dashed} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3" />
      <polyline points={points} fill="none" stroke={hue(BOB_HUE)} strokeWidth={2} />
      {TIMINGS.map((d, i) => (
        <circle key={d} cx={x(d)} cy={y(gains[i])} r={2.5} fill={hue(BOB_HUE)} />
      ))}
      <text x={TRICK.left - 4} y={y(1) + 3} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(hi, 2, locale)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(lo, 2, locale)}
      </text>
      {[-90, 0, 90].map((d) => (
        <text key={d} x={x(d)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(d, 0, locale)}°`}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.pumping.trick.axis_timing")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.pumping.trick.axis_gain")}
      </text>
    </svg>
  );
}
