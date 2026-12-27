/**
 * The drawings of the ball on a fingertip's page: `BallView`, `RunChart`, `LeastChart`. The page holds the state and the
 * play, `fingerball-sections.tsx` the text below it. Every number drawn is the port's (`simulate/fingerball.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { leastHz, type Build, type FingerballRun, type Setup } from "./simulate/fingerball";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const LEAN_HUE = 4;
const SOLID_HUE = 2;

type Vector = readonly [number, number, number];

/** The scene in its own units: the tip's middle, and the ball's radius for 0 and 1 m across. */
const SCENE = { width: 400, height: 300, cx: 200, cy: 250, r0: 32, rPerM: 144 };
/** The eye looks down by this much, radians. */
const EYE = 0.2;
/** Turns a second on the screen up to which the seams are drawn whole, and from which on they are all but gone: faster
 *  they would only flicker. */
const SEAMS = { whole: 1.5, gone: 3, faint: 0.12 };

/** A point of space in the picture's plane: to the right, up, and towards the eye. */
function seen([x, y, z]: Vector): Vector {
  return [x, z * Math.cos(EYE) + y * Math.sin(EYE), z * Math.sin(EYE) - y * Math.cos(EYE)];
}

/** Two directions square to `n` and to each other, turned `turns` round it: upright's x and y tilted over with `n`. */
function acrossOf(n: Vector, turns: number): [Vector, Vector] {
  const f = 1 / (1 + n[2]);
  const e: Vector = [1 - f * n[0] * n[0], -f * n[0] * n[1], -n[0]];
  const g: Vector = [-f * n[0] * n[1], 1 - f * n[1] * n[1], -n[1]];
  const [c, s] = [Math.cos(2 * Math.PI * turns), Math.sin(2 * Math.PI * turns)];
  return [
    [c * e[0] + s * g[0], c * e[1] + s * g[1], c * e[2] + s * g[2]],
    [c * g[0] - s * e[0], c * g[1] - s * e[1], c * g[2] - s * e[2]],
  ];
}

/** The part of a curve on the unit ball that faces the eye, as an SVG path on a ball of `r` round the origin. */
function facing(points: Vector[], r: number): string {
  let pen = false;
  return points
    .map((p) => {
      const [u, v, w] = seen(p);
      const command = w <= 0 ? "" : `${pen ? "L" : "M"}${(r * u).toFixed(1)},${(-r * v).toFixed(1)}`;
      pen = w > 0;
      return command;
    })
    .join("");
}

const ARC = Array.from({ length: 33 }, (_, i) => i / 32);

/** The seams: four half circles from pole to pole and the belt between them. */
function seamPaths(n: Vector, turns: number, r: number): { meridians: string[]; belt: string } {
  const [e, g] = acrossOf(n, turns);
  const at = (along: number, a: number, b: number): Vector => [
    along * n[0] + a * e[0] + b * g[0],
    along * n[1] + a * e[1] + b * g[1],
    along * n[2] + a * e[2] + b * g[2],
  ];
  const meridians = [0, 1, 2, 3].map((quarter) => {
    const [c, s] = [Math.cos((quarter * Math.PI) / 2), Math.sin((quarter * Math.PI) / 2)];
    return facing(
      ARC.map((i) => at(Math.cos(i * Math.PI), c * Math.sin(i * Math.PI), s * Math.sin(i * Math.PI))),
      r,
    );
  });
  const belt = facing(
    [...ARC, ...ARC.map((i) => 1 + i)].map((i) => at(0, Math.cos(i * Math.PI), Math.sin(i * Math.PI))),
    r,
  );
  return { meridians, belt };
}

/** What is drawn of a moment: between two samples, straight across. */
export interface Moment {
  t: number;
  x: number;
  y: number;
  lean: number;
  spin: number;
  turns: number;
}

/**
 * The ball on the finger from the side, a little from above: the fingertip as round as set, on the ball's scale; the
 * ball with its seams, one of them coloured, where it stands and turned as far as it has; and the line from the tip
 * through its middle, dashed, beside the upright. `pace` is how many turns a second the screen shows: the seams fade as
 * they would only flicker.
 */
export function BallView({ setup, moment, pace }: { setup: Setup; moment: Moment; pace: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, spin, lean, turns } = moment;
  const n: Vector = [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
  const r = SCENE.r0 + SCENE.rPerM * setup.diameter_m;
  const tip = (r * setup.tip_m) / (setup.diameter_m / 2);
  const [u, v] = seen(n);
  const [bx, by] = [SCENE.cx + (r + tip) * u, SCENE.cy - (r + tip) * v];
  const reach = 2 * r + tip + 16;
  const foot = Math.max(11, tip + 3);
  const fade = (SEAMS.gone - pace) / (SEAMS.gone - SEAMS.whole);
  const ink = Math.max(SEAMS.faint, Math.min(1, fade));
  const { meridians, belt } = seamPaths(n, turns, r);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fingerball.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${SCENE.cx - foot},${SCENE.height} L${SCENE.cx - tip},${SCENE.cy} A${tip},${tip} 0 0 1 ${SCENE.cx + tip},${SCENE.cy} L${SCENE.cx + foot},${SCENE.height} Z`}
        className="fill-current"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      <line
        x1={SCENE.cx}
        y1={SCENE.cy}
        x2={SCENE.cx}
        y2={SCENE.cy - reach}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      <g transform={`translate(${bx.toFixed(1)},${by.toFixed(1)})`}>
        <circle r={r} style={{ fill: "var(--bg-surface-2)" }} />
        <circle r={r} fill={hue(BALL_HUE)} fillOpacity={0.3} stroke="currentColor" strokeWidth={2} />
        <path d={belt} fill="none" stroke="currentColor" strokeWidth={1.5} />
        {meridians.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={i === 0 ? hue(LEAN_HUE) : "currentColor"}
            strokeWidth={i === 0 ? 4 : 1.5}
            strokeOpacity={ink}
          />
        ))}
      </g>
      <line
        x1={SCENE.cx}
        y1={SCENE.cy}
        x2={SCENE.cx + reach * u}
        y2={SCENE.cy - reach * v}
        stroke={hue(LEAN_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <text x={10} y={20} fontSize={14} className="fill-current">
        {`${formatNumber(spin, 1, locale)} ${t("experiments.fingerball.play.turns_unit")}`}
      </text>
      <text x={SCENE.width - 10} y={20} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(lean, 1, locale)}°`}
      </text>
    </svg>
  );
}

/** The run's chart in its own units: two panels over one time, the spin above, the lean below. */
const RUN = { width: 340, height: 230, left: 30, right: 328, spinTop: 20, spinBase: 102, leanTop: 132, leanBase: 204 };
/** The lean's panel reaches at least this far, degrees. */
const LEAN_DEG = 30;
/** Points a curve is drawn with, at most. */
const POINTS = 400;

/**
 * The spin and the lean over the time of the run, up to now: the spin falls to the least one (dashed) and past it; the
 * lean stays small and then grows.
 */
export function RunChart({ run, least, moment }: { run: FingerballRun; least: number; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.fingerball.chart.${key}`, values);
  const end = run.times_s[run.times_s.length - 1];
  const topSpin = 1.1 * Math.max(run.spins_hz[0], least);
  const topLean = useMemo(() => run.leans_deg.reduce((most, d) => Math.max(most, d), LEAN_DEG), [run]);
  const x = (s: number) => RUN.left + (s / end) * (RUN.right - RUN.left);
  const spinY = (hz: number) => RUN.spinBase - (Math.max(0, hz) / topSpin) * (RUN.spinBase - RUN.spinTop);
  const leanY = (deg: number) => RUN.leanBase - (deg / topLean) * (RUN.leanBase - RUN.leanTop);
  const every = Math.max(1, Math.ceil(run.times_s.length / POINTS));
  const shown = run.times_s.flatMap((s, i) => (i % every === 0 && s < moment.t ? [i] : []));
  const curve = (values: number[], y: (v: number) => number, now: number) =>
    [...shown.map((i) => [x(run.times_s[i]), y(values[i])]), [x(moment.t), y(now)]]
      .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
      .join(" ");
  const tick = (key: string, y: number, text: string) => (
    <text key={key} x={RUN.left - 4} y={y + 3} fontSize={9} textAnchor="end" className="fill-current">
      {text}
    </text>
  );
  const digits = end < 10 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.fingerball.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[
        [RUN.spinTop, RUN.spinBase],
        [RUN.leanTop, RUN.leanBase],
      ].map(([top, base]) => (
        <path
          key={top}
          d={`M${RUN.left},${top} V${base} H${RUN.right}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
      <line
        x1={RUN.left}
        y1={spinY(least)}
        x2={RUN.right}
        y2={spinY(least)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={curve(run.spins_hz, spinY, moment.spin)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      <circle cx={x(moment.t)} cy={spinY(moment.spin)} r={4} fill={hue(BALL_HUE)} />
      <polyline points={curve(run.leans_deg, leanY, moment.lean)} fill="none" stroke={hue(LEAN_HUE)} strokeWidth={2} />
      <circle cx={x(moment.t)} cy={leanY(moment.lean)} r={4} fill={hue(LEAN_HUE)} />
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_spin")}
      </text>
      <text x={RUN.width - 6} y={12} fontSize={9} textAnchor="end" className="fill-current">
        {c("least_line", { least: formatNumber(least, 1, locale) })}
      </text>
      <text x={4} y={124} fontSize={9} className="fill-current">
        {c("axis_lean")}
      </text>
      {tick("spin", spinY(topSpin / 1.1), formatNumber(topSpin / 1.1, 1, locale))}
      {tick("still", RUN.spinBase, formatNumber(0, 0, locale))}
      {tick("lean", RUN.leanTop, formatNumber(topLean, 0, locale))}
      {tick("upright", RUN.leanBase, formatNumber(0, 0, locale))}
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={x(share * end)} y={216} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(share * end, share === 0 ? 0 : digits, locale)}
        </text>
      ))}
      <text x={RUN.right} y={227} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_t")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the ball's width, cm, across, the least spin up. */
const LEAST = { width: 340, height: 200, left: 30, right: 326, top: 24, base: 164, from: 5, to: 50, most: 22 };
/** A tennis ball's width and a basketball's, cm. */
const TENNIS_CM = 6.7;
const BASKET_CM = 24;

/** The least spin over the ball's width, hollow and solid, on the page's fingertip; a tennis ball and a basketball on
 *  the hollow one's curve. */
export function LeastChart({ tip }: { tip: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fingerball.trick.${key}`);
  const x = (cm: number) => LEAST.left + ((cm - LEAST.from) / (LEAST.to - LEAST.from)) * (LEAST.right - LEAST.left);
  const y = (hz: number) => LEAST.base - (hz / LEAST.most) * (LEAST.base - LEAST.top);
  const at = (cm: number, build: Build) => leastHz(cm / 100, build, tip);
  const curve = (build: Build) =>
    Array.from({ length: 91 }, (_, i) => LEAST.from + i / 2)
      .map((cm) => `${x(cm).toFixed(1)},${y(at(cm, build)).toFixed(1)}`)
      .join(" ");
  const balls = [
    { key: "tennis", cm: TENNIS_CM, label: c("tennis"), at: x(TENNIS_CM) - 6, anchor: "start" as const },
    { key: "basket", cm: BASKET_CM, label: c("basket"), at: x(BASKET_CM), anchor: "middle" as const },
  ];
  return (
    <svg
      viewBox={`0 0 ${LEAST.width} ${LEAST.height}`}
      role="img"
      aria-label={t("experiments.fingerball.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${LEAST.left},${LEAST.top} V${LEAST.base} H${LEAST.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <polyline points={curve("solid")} fill="none" stroke={hue(SOLID_HUE)} strokeWidth={2} />
      <polyline points={curve("shell")} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      <text x={LEAST.right} y={y(at(LEAST.to, "solid")) - 12} fontSize={10} textAnchor="end" className="fill-current">
        {c("solid")}
      </text>
      <text x={LEAST.right} y={y(at(LEAST.to, "shell")) + 15} fontSize={10} textAnchor="end" className="fill-current">
        {c("shell")}
      </text>
      {balls.map((b) => (
        <g key={b.key}>
          <line
            x1={x(b.cm)}
            y1={y(at(b.cm, "shell"))}
            x2={x(b.cm)}
            y2={LEAST.base - 15}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <circle cx={x(b.cm)} cy={y(at(b.cm, "shell"))} r={4} fill={hue(BALL_HUE)} />
          <text x={b.at} y={LEAST.base - 5} fontSize={9} textAnchor={b.anchor} className="fill-current">
            {b.label}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((hz) => (
        <text key={hz} x={LEAST.left - 4} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {[5, 10, 20, 30, 40, 50].map((cm) => (
        <text key={cm} x={x(cm)} y={LEAST.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <text x={4} y={13} fontSize={9} className="fill-current">
        {c("axis_spin")}
      </text>
      <text x={LEAST.right} y={LEAST.base + 28} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_width")}
      </text>
    </svg>
  );
}
