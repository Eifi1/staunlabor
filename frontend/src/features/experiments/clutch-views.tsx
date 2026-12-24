/**
 * The drawings of the pendulum with a free disc: `SceneView`, `SwingChart`,
 * `PeriodChart`, `DriftChart`.
 *
 * Apart from `clutch-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `clutch-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/clutch.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { amplitudeDeg, fastestM, figures, run, smallPeriodS, type Rig, type State } from "./simulate/clutch";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: two pivots, the reach a pendulum may take below them. */
const SCENE = { width: 560, height: 330, pivots: [140, 420], py: 36, reach: 236, half: 280 };
export const SIDE_HUES = [0, 3] as const;
/** Below this the disc counts as at rest on its axle, rad/s. */
const STILL = 1e-6;

/** One pendulum: the rod from the pivot, the disc on it with its mark (or a wheel's spokes), the clutch's hub. */
function Pendulum({ rig, s, x0, k, hue }: { rig: Rig; s: State; x0: number; k: number; hue: string }) {
  const [dx, dy] = [Math.sin(s.theta_rad), Math.cos(s.theta_rad)];
  const end = [x0 + dx * rig.rod_m * k, SCENE.py + dy * rig.rod_m * k];
  const centre = [x0 + dx * rig.at_m * k, SCENE.py + dy * rig.at_m * k];
  const r = rig.radius_m * k;
  // The mark, straight up at the start, turned by the disc's own angle (screen y points down).
  const mark = (a: number) => [centre[0] - Math.sin(s.phi_rad + a) * r, centre[1] - Math.cos(s.phi_rad + a) * r];
  const spokes = rig.shape === "ring" ? [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2] : [0];
  const [rx, ry] = mark(0);
  // The rod behind the disc, which sits on its axle in front of it: the mark is then never lost on the rod.
  return (
    <g>
      <line x1={x0} y1={SCENE.py} x2={end[0]} y2={end[1]} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={x0} cy={SCENE.py} r={5} className="fill-current" />
      <circle
        cx={centre[0]}
        cy={centre[1]}
        r={r}
        fill={hue}
        fillOpacity={rig.shape === "ring" ? 0.12 : 0.6}
        stroke={hue}
        strokeWidth={rig.shape === "ring" ? 5 : 1.5}
      />
      {spokes.map((a) => {
        const [mx, my] = mark(a);
        return (
          <line
            key={a}
            x1={centre[0]}
            y1={centre[1]}
            x2={mx}
            y2={my}
            stroke={a === 0 ? "currentColor" : hue}
            strokeWidth={a === 0 ? 3 : 1.5}
          />
        );
      })}
      <circle cx={rx} cy={ry} r={5} className="fill-current" />
      <circle
        cx={centre[0]}
        cy={centre[1]}
        r={6}
        fill={s.clamped ? "currentColor" : "var(--bg-surface-2)"}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The two pendulums side by side, each in its half: the rod, the disc with a
 * mark that stays straight up while the disc is free and at rest on its axle,
 * and turns with the rod while it is clamped (a wheel shows its spokes); the
 * hub filled while clamped. Under each its clutch, its swing and the disc's
 * own turning, if any.
 */
export function SceneView({ rig, states }: { rig: Rig; states: readonly [State, State] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const k = SCENE.reach / Math.max(rig.rod_m, rig.at_m + rig.radius_m);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.clutch.play.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.clutch.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={20} y1={SCENE.py - 8} x2={SCENE.width - 20} y2={SCENE.py - 8} stroke="currentColor" strokeWidth={3} />
      <line
        x1={SCENE.half}
        y1={SCENE.py}
        x2={SCENE.half}
        y2={SCENE.height - 8}
        stroke="currentColor"
        strokeOpacity={0.2}
      />
      {states.map((s, i) => {
        const x0 = SCENE.pivots[i];
        const spin = (Math.abs(s.spin_rad_s) * 60) / (2 * Math.PI);
        const turning = !s.clamped && Math.abs(s.spin_rad_s) > STILL;
        return (
          <g key={i}>
            <clipPath id={`${clip}-${i}`}>
              <rect x={i * SCENE.half} y={0} width={SCENE.half} height={SCENE.height} />
            </clipPath>
            <g clipPath={`url(#${clip}-${i})`}>
              <Pendulum rig={rig} s={s} x0={x0} k={k} hue={hue(SIDE_HUES[i])} />
            </g>
            <text
              x={x0}
              y={SCENE.height - 30}
              fontSize={16}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {p(`label_${s.clamped ? "clamped" : "free"}${s.waiting ? "_waiting" : ""}`)}
            </text>
            <text x={x0} y={SCENE.height - 10} fontSize={14} textAnchor="middle" className="fill-current">
              {turning
                ? p("label_spin", {
                    deg: formatNumber(amplitudeDeg(rig, s), 1, locale),
                    rpm: formatNumber(spin, 1, locale),
                  })
                : p("label_swing", { deg: formatNumber(amplitudeDeg(rig, s), 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A sample of the play: the time and both angles, °. */
export type Sample = readonly [number, number, number];

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, top: 14, base: 150 };
/** The seconds the chart shows. */
export const WINDOW_S = 15;
const LIMITS = [5, 10, 20, 30, 45, 60, 90];

/** Both angles over the last 15 seconds, left and right in their pendulum's colour: they drift apart. */
export function SwingChart({ samples, now }: { samples: readonly Sample[]; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = Math.max(WINDOW_S, now);
  const from = end - WINDOW_S;
  const shown = samples.filter(([time]) => time >= from);
  const most = shown.reduce((m, [, a, b]) => Math.max(m, Math.abs(a), Math.abs(b)), 0);
  const limit = LIMITS.find((l) => l >= most * 1.05) ?? LIMITS[LIMITS.length - 1];
  const x = (time: number) => CHART.left + ((time - from) / WINDOW_S) * (CHART.right - CHART.left);
  const mid = (CHART.top + CHART.base) / 2;
  const y = (deg: number) => mid - (deg / limit) * (mid - CHART.top);
  const line = (i: 1 | 2) => shown.map((row) => `${x(row[0]).toFixed(1)},${y(row[i]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.clutch.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {shown.length > 1 && <polyline points={line(1)} fill="none" stroke={hue(SIDE_HUES[0])} strokeWidth={1.8} />}
      {shown.length > 1 && <polyline points={line(2)} fill="none" stroke={hue(SIDE_HUES[1])} strokeWidth={1.8} />}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(limit, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 2} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-limit, 0, locale)}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.clutch.chart.axis_t")} ${formatNumber(end, 0, locale)}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.clutch.chart.axis_angle")}
      </text>
      <text x={CHART.left + 4} y={CHART.height - 4} fontSize={9} fill={hue(SIDE_HUES[0])}>
        {t("experiments.clutch.chart.left")}
      </text>
      <text x={CHART.left + 60} y={CHART.height - 4} fontSize={9} fill={hue(SIDE_HUES[1])}>
        {t("experiments.clutch.chart.right")}
      </text>
    </svg>
  );
}

/** The trick's charts, in their own units. */
const TRICK = { width: 320, height: 190, left: 36, right: 308, top: 16, base: 156 };
/** The disc's places the period is drawn for, m from the pivot. */
const PLACES = Array.from({ length: 96 }, (_, i) => 0.05 + i * 0.01);

/**
 * A small swing's period against where the disc sits below the pivot, on the
 * page's rod, free and clamped: far out the two meet, near the pivot the
 * disc's own turning counts most; the page's place dotted on both, the
 * clamped pendulum's fastest place marked.
 */
export function PeriodChart({ rig }: { rig: Rig }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => {
    const at = (d: number, clamped: boolean) => smallPeriodS({ ...rig, at_m: Math.min(d, rig.rod_m) }, clamped);
    const places = PLACES.filter((d) => d <= rig.rod_m);
    const free = places.map((d) => at(d, false));
    const clamped = places.map((d) => at(d, true));
    const best = fastestM(rig, true);
    return { places, free, clamped, best, bestT: at(best, true) };
  }, [rig]);
  const hi = Math.ceil(Math.max(...lines.clamped) * 2) / 2;
  const lo = Math.floor(Math.min(...lines.free) * 2) / 2;
  const last = lines.places[lines.places.length - 1];
  const x = (d: number) => TRICK.left + ((d - 0.05) / Math.max(last - 0.05, 0.01)) * (TRICK.right - TRICK.left);
  const y = (s: number) => TRICK.base - ((s - lo) / Math.max(hi - lo, 0.1)) * (TRICK.base - TRICK.top);
  const path = (values: number[]) =>
    lines.places.map((d, i) => `${x(d).toFixed(1)},${y(values[i]).toFixed(1)}`).join(" ");
  const here = Math.min(Math.max(rig.at_m, 0.05), last);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.clutch.view_period")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <polyline points={path(lines.free)} fill="none" stroke={hue(SIDE_HUES[0])} strokeWidth={2} />
      <polyline points={path(lines.clamped)} fill="none" stroke={hue(SIDE_HUES[1])} strokeWidth={2} />
      <circle cx={x(here)} cy={y(smallPeriodS({ ...rig, at_m: here }, false))} r={4} fill={hue(SIDE_HUES[0])} />
      <circle cx={x(here)} cy={y(smallPeriodS({ ...rig, at_m: here }, true))} r={4} fill={hue(SIDE_HUES[1])} />
      {lines.best >= 0.05 && lines.best <= last && (
        <g>
          <line
            x1={x(lines.best)}
            y1={y(lines.bestT)}
            x2={x(lines.best)}
            y2={TRICK.base}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <text x={x(lines.best)} y={TRICK.base - 4} fontSize={9} textAnchor="middle" className="fill-current">
            {`${formatNumber(lines.best * 100, 1, locale)} cm`}
          </text>
        </g>
      )}
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(hi, 1, locale)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(lo, 1, locale)}
      </text>
      <text x={TRICK.right} y={TRICK.height - 18} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.clutch.trick.axis_place")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.clutch.trick.axis_period")}
      </text>
      <text x={TRICK.left + 4} y={TRICK.height - 4} fontSize={9} fill={hue(SIDE_HUES[0])}>
        {t("experiments.clutch.trick.free")}
      </text>
      <text x={TRICK.left + 60} y={TRICK.height - 4} fontSize={9} fill={hue(SIDE_HUES[1])}>
        {t("experiments.clutch.trick.clamped")}
      </text>
    </svg>
  );
}

/** The longest drift drawn, s: a disc that hardly counts would take minutes to gain a swing. */
export const DRIFT_MOST_S = 40;

/**
 * Both pendulums let go together, free and clamped, until the free one has
 * gained a whole swing (at most 40 s), from the port's own runs: half-way
 * they swing against each other, at the end together again.
 */
export function DriftChart({ rig }: { rig: Rig }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const drift = useMemo(() => {
    const f = figures(rig);
    const whole = 1 / (1 / f.free_period_s - 1 / f.clamped_period_s);
    const span = Math.min(whole, DRIFT_MOST_S);
    return { span, whole, free: run(rig, false, span), clamped: run(rig, true, span) };
  }, [rig]);
  const limit = Math.max(rig.start_deg, 1);
  const x = (time: number) => TRICK.left + (time / drift.span) * (TRICK.right - TRICK.left);
  const mid = (TRICK.top + TRICK.base) / 2;
  const y = (deg: number) => mid - (deg / limit) * (mid - TRICK.top);
  const path = (r: typeof drift.free) =>
    r.t_s.map((time, i) => `${x(time).toFixed(1)},${y(r.angle_deg[i]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.clutch.view_drift")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={mid} x2={TRICK.right} y2={mid} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <polyline points={path(drift.free)} fill="none" stroke={hue(SIDE_HUES[0])} strokeWidth={1.4} />
      <polyline points={path(drift.clamped)} fill="none" stroke={hue(SIDE_HUES[1])} strokeWidth={1.4} />
      {drift.whole <= DRIFT_MOST_S && (
        <line
          x1={x(drift.whole / 2)}
          y1={TRICK.top}
          x2={x(drift.whole / 2)}
          y2={TRICK.base}
          stroke="currentColor"
          strokeDasharray="3 3"
        />
      )}
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(limit, 0, locale)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-limit, 0, locale)}
      </text>
      <text x={TRICK.right} y={TRICK.height - 18} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.clutch.chart.axis_t")} ${formatNumber(drift.span, 1, locale)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.clutch.chart.axis_angle")}
      </text>
      <text x={TRICK.left + 4} y={TRICK.height - 4} fontSize={9} fill={hue(SIDE_HUES[0])}>
        {t("experiments.clutch.trick.free")}
      </text>
      <text x={TRICK.left + 60} y={TRICK.height - 4} fontSize={9} fill={hue(SIDE_HUES[1])}>
        {t("experiments.clutch.trick.clamped")}
      </text>
    </svg>
  );
}
