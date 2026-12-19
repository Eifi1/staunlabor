/**
 * The drawings of the tippe top's page: `TopView` (the ball from the side as it
 * tips over), `TiltChart` (its tilt and its centre of mass's height over time)
 * and `SpinChart` (the trick: its spin about its own axis and about the
 * vertical).
 *
 * Apart from `tippe-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tippe-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/tippe.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RUN_S, type TippeFigures, type TippeRun, type Top, type Vector } from "./simulate/tippe";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the ball's middle and radius, the table. */
const SCENE = { width: 400, height: 248, cx: 170, cy: 132, r: 84 };
const FLOOR = SCENE.cy + SCENE.r;
const HEAVY_HUE = 1;
const STEM_HUE = 4;
const MARK_HUE = 2;
const CM_HUE = 0;
/** Points along each arc of the heavy half's outline, and dots round the ball's middle. */
const ARC = 24;
const DOTS = 8;

const turnsOf = (radS: number) => radS / (2 * Math.PI);
const degOf = (rad: number) => (rad * 180) / Math.PI;

/** A point `p` of the ball (in units of its radius, from its middle) on the scene. */
const onScene = (p: Vector) => [SCENE.cx + SCENE.r * p[0], SCENE.cy - SCENE.r * p[2]] as const;
const pathOf = (points: Vector[]) =>
  points.map((p, i) => `${i === 0 ? "M" : "L"}${onScene(p)[0].toFixed(1)},${onScene(p)[1].toFixed(1)}`).join(" ") +
  " Z";
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * The heavy half, the one away from the stem, as the eye sees it from the
 * front (the eye looks along +y): the outline's half on the heavy side, then
 * the near half of the circle that parts the two halves.
 */
function heavyHalf(k: Vector): Vector[] {
  const n = Math.hypot(k[0], k[2]);
  const p: Vector = n < 1e-9 ? [1, 0, 0] : [-k[2] / n, 0, k[0] / n];
  const q = cross(k, p);
  const sense = q[1] < 0 ? 1 : -1;
  const out: Vector[] = [];
  // The outline from +p round the heavy side to −p.
  const start = Math.atan2(p[2], p[0]);
  const turn = p[0] * k[2] - p[2] * k[0] > 0 ? -1 : 1;
  for (let j = 0; j <= ARC; j++) {
    const a = start + (turn * Math.PI * j) / ARC;
    out.push([Math.cos(a), 0, Math.sin(a)]);
  }
  // Back from −p to +p over the near half of the parting circle.
  for (let j = 0; j <= ARC; j++) {
    const a = Math.PI - (Math.PI * j) / ARC;
    const s = sense * Math.sin(a);
    out.push([Math.cos(a) * p[0] + s * q[0], 0, Math.cos(a) * p[2] + s * q[2]]);
  }
  return out;
}

/**
 * The ball from the side at sample `i` of `run`: its heavy half shaded, the
 * stem's place a red cap, dots round its middle that turn with it (the near
 * ones solid), its centre of mass with its height above the table, and the
 * tilt and the two spins written above it. The drawing follows the ball as it
 * wanders on the table.
 */
export function TopView({ top, run, i }: { top: Top; run: TippeRun; i: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.tippe.view.${key}`);
  const k = run.axes[i];
  const e = run.marks[i];
  const side = cross(k, e);
  const alpha = top.offset;
  const [gx, gy] = onScene([-alpha * k[0], 0, -alpha * k[2]]);
  const [sx, sy] = onScene(k);
  const [ax0, ay0] = onScene([-1.25 * k[0], 0, -1.25 * k[2]]);
  const [ax1, ay1] = onScene([1.25 * k[0], 0, 1.25 * k[2]]);
  const n = (x: number, d: number) => formatNumber(x, d, locale);
  const sense = (radS: number) => (radS >= 0 ? "↺" : "↻");
  const own = run.own_rad_s[i];
  const vertical = run.vertical_rad_s[i];
  const dimX = SCENE.cx + SCENE.r + 44;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tippe.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={FLOOR} x2={SCENE.width - 10} y2={FLOOR} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.r} fill="currentColor" fillOpacity={0.06} stroke="currentColor" />
      <path d={pathOf(heavyHalf(k))} fill={hue(HEAVY_HUE)} fillOpacity={0.35} />
      <line x1={ax0} y1={ay0} x2={ax1} y2={ay1} stroke="currentColor" strokeDasharray="4 3" />
      <line
        x1={SCENE.cx}
        y1={SCENE.cy - SCENE.r - 22}
        x2={SCENE.cx}
        y2={FLOOR}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      {Array.from({ length: DOTS }, (_, j) => {
        const a = (2 * Math.PI * j) / DOTS;
        const p: Vector = [0, 1, 2].map((c) => Math.cos(a) * e[c] + Math.sin(a) * side[c]) as Vector;
        if (p[1] > 0) return null;
        const [x, y] = onScene(p);
        return <circle key={j} cx={x} cy={y} r={j === 0 ? 4.5 : 3} fill={j === 0 ? hue(MARK_HUE) : "currentColor"} />;
      })}
      <circle cx={sx} cy={sy} r={7} fill={hue(STEM_HUE)} fillOpacity={k[1] > 0 ? 0.4 : 1} />
      <line x1={gx} y1={gy} x2={dimX + 6} y2={gy} stroke={hue(CM_HUE)} strokeDasharray="3 3" />
      <line x1={dimX} y1={FLOOR} x2={dimX} y2={gy} stroke={hue(CM_HUE)} strokeWidth={1.5} />
      <circle cx={gx} cy={gy} r={5} fill={hue(CM_HUE)} stroke="white" strokeWidth={1.2} />
      <text x={dimX + 8} y={(gy + FLOOR) / 2 + 4} fontSize={13} className="fill-current">
        {`${n(1000 * run.heights_m[i], 1)} mm`}
      </text>
      <text x={10} y={22} fontSize={13} className="fill-current">
        {`${v("tilt")} ${n(degOf(run.tilts_rad[i]), 0)}°`}
      </text>
      <text x={SCENE.width - 10} y={22} fontSize={13} textAnchor="end" className="fill-current">
        {`${v("vertical")} ${sense(vertical)} ${n(Math.abs(turnsOf(vertical)), 1)}`}
      </text>
      <text x={SCENE.width - 10} y={40} fontSize={13} textAnchor="end" className="fill-current">
        {`${v("own")} ${sense(own)} ${n(Math.abs(turnsOf(own)), 1)}`}
      </text>
    </svg>
  );
}

/** A chart's frame in its own units. */
const CHART = { width: 360, height: 190, left: 38, right: 318, top: 18, base: 160 };
const xOfTime = (s: number) => CHART.left + (Math.min(s, RUN_S) / RUN_S) * (CHART.right - CHART.left);
/** At most this many points per curve. */
const MOST_POINTS = 400;

/** Every so many of the first `upTo + 1` samples of `values`, the last always among them, as chart points. */
function pointsOf(run: TippeRun, values: number[], upTo: number, y: (value: number) => number): string {
  const stride = Math.max(1, Math.ceil(values.length / MOST_POINTS));
  const out: string[] = [];
  for (let j = 0; j <= upTo; j += stride) out.push(`${xOfTime(run.times_s[j]).toFixed(1)},${y(values[j]).toFixed(1)}`);
  out.push(`${xOfTime(run.times_s[upTo]).toFixed(1)},${y(values[upTo]).toFixed(1)}`);
  return out.join(" ");
}

/** The time axis's ticks, every 2 s. */
function TimeTicks({ label }: { label: string }) {
  const locale = useLocale();
  return (
    <>
      {[0, 2, 4, 6, 8, 10, 12].map((s) => (
        <text key={s} x={xOfTime(s)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {label}
      </text>
    </>
  );
}

/**
 * The tilt over time up to now (0° upright, 180° on its head), the centre of
 * mass's height on the right-hand scale (the same curve: it is `R − a·cos θ`),
 * when it first lay level, and now.
 */
export function TiltChart({ top, run, i }: { top: Top; run: TippeRun; i: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tippe.chart.${key}`);
  const y = (rad: number) => CHART.base - (degOf(rad) / 180) * (CHART.base - CHART.top);
  const mm = (cos: number) => formatNumber(1000 * (top.radius_m - top.offset * top.radius_m * cos), 1, locale);
  const half = run.half_s;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tippe.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.right} y1={CHART.top} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0, 90, 180].map((deg) => (
        <g key={deg}>
          <line
            x1={CHART.left}
            y1={y((deg * Math.PI) / 180)}
            x2={CHART.right}
            y2={y((deg * Math.PI) / 180)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text
            x={CHART.left - 4}
            y={y((deg * Math.PI) / 180) + 3}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
          <text x={CHART.right + 4} y={y((deg * Math.PI) / 180) + 3} fontSize={9} className="fill-current">
            {mm(Math.cos((deg * Math.PI) / 180))}
          </text>
        </g>
      ))}
      {half !== null && run.times_s[i] >= half && (
        <line
          x1={xOfTime(half)}
          y1={CHART.top}
          x2={xOfTime(half)}
          y2={CHART.base}
          stroke={hue(MARK_HUE)}
          strokeDasharray="3 3"
        />
      )}
      <polyline points={pointsOf(run, run.tilts_rad, i, y)} fill="none" stroke={hue(HEAVY_HUE)} strokeWidth={2} />
      <circle cx={xOfTime(run.times_s[i])} cy={y(run.tilts_rad[i])} r={4} fill={hue(HEAVY_HUE)} />
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_tilt")}
      </text>
      <text x={CHART.width - 4} y={11} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
      <TimeTicks label={c("axis_t")} />
    </svg>
  );
}

/**
 * The trick: the page's top's spin about its own axis and seen from above, in
 * turns a second over its run, with the turned top's spin from Jellett's
 * integral dashed. The one crosses naught as the axis lies level; the other
 * keeps its sign throughout.
 */
export function SpinChart({ run, shown }: { run: TippeRun; shown: TippeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tippe.trick.${key}`);
  const most = Math.max(...run.own_rad_s.map(Math.abs), ...run.vertical_rad_s.map(Math.abs)) * 1.05;
  const y = (radS: number) => (CHART.top + CHART.base) / 2 - (radS / most) * ((CHART.base - CHART.top) / 2);
  const last = run.times_s.length - 1;
  const end = shown.end_spin_rad_s;
  const label = (radS: number) => formatNumber(turnsOf(radS), 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tippe.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      {[end, -end].map((radS) => (
        <line
          key={radS}
          x1={CHART.left}
          y1={y(radS)}
          x2={CHART.right}
          y2={y(radS)}
          stroke="currentColor"
          strokeDasharray="4 3"
          strokeOpacity={0.6}
        />
      ))}
      <polyline
        points={pointsOf(run, run.vertical_rad_s, last, y)}
        fill="none"
        stroke={hue(STEM_HUE)}
        strokeWidth={2}
      />
      <polyline points={pointsOf(run, run.own_rad_s, last, y)} fill="none" stroke={hue(HEAVY_HUE)} strokeWidth={2} />
      {[most, 0, -most].map((radS) => (
        <text key={radS} x={CHART.left - 4} y={y(radS) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {label(radS)}
        </text>
      ))}
      <text x={CHART.right} y={y(end) - 4} fontSize={9} textAnchor="end" fill={hue(STEM_HUE)}>
        {`${c("vertical")} ${label(end)}`}
      </text>
      <text x={CHART.right} y={y(-end) + 12} fontSize={9} textAnchor="end" fill={hue(HEAVY_HUE)}>
        {`${c("own")} ${label(-end)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {c("axis_spin")}
      </text>
      <TimeTicks label={c("axis_t")} />
    </svg>
  );
}
