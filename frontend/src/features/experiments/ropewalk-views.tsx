/**
 * The drawings of the rope walker's page: `WalkerView`, `TiltChart`, `LengthChart`.
 *
 * Apart from `ropewalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `ropewalk-sections.tsx` the text below it, and this file the drawings.
 * Every tilt and every time is the port's (`simulate/ropewalk.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FALL_RAD, MOST_DROOP, POLE_KG, figures, tiltOf, type Setup, type Walk } from "./simulate/ropewalk";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 1;
const POLE_HUE = 2;
const ALONE_HUE = 4;

const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The scene, seen along the rope: the rope's place and the scale, px a metre. 14 m of pole at 30° fit in. */
const SCENE = { width: 560, height: 336, x: 280, rope: 176, m: 34 } as const;
/** The walker's parts above the rope, px: the hips and hands, the shoulders, the head. */
const BODY = { hands: 34, shoulders: 49, head: 57.5 } as const;

/** The figure standing on the rope, turned by his tilt about it, with or without a pole. */
function Walker({ tilt, setup, dashed = false }: { tilt: number; setup: Setup | null; dashed?: boolean }) {
  const hue = useChartHue();
  const { hands, shoulders, head } = BODY;
  const half = setup ? (setup.pole_m / 2) * SCENE.m : 0;
  const droop = setup ? setup.droop_m * SCENE.m : 0;
  return (
    <g
      transform={`translate(${SCENE.x} ${SCENE.rope}) rotate(${degrees(tilt).toFixed(2)})`}
      fill="none"
      stroke={dashed ? hue(ALONE_HUE) : hue(BODY_HUE)}
      strokeWidth={dashed ? 2.5 : 3.5}
      strokeDasharray={dashed ? "3 4" : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={`M 0 0 L -2.5 -17 L 0 -${hands} L 0 -${shoulders} M 0 0 L 2.5 -17 L 0 -${hands}`} />
      {/* Hands at the pole, or the arms stretched out where there is none. */}
      <path
        d={
          setup
            ? `M -13 -${hands} L -10 -42 L 0 -${shoulders} L 10 -42 L 13 -${hands}`
            : `M -23 -${shoulders} L 23 -${shoulders}`
        }
      />
      <circle cy={-head} r={5} fill={dashed ? "var(--bg-surface-2)" : hue(BODY_HUE)} />
      {setup && (
        // A parabola: its control point lies as far above the hands as its ends hang below.
        <path
          d={`M ${-half} ${droop - hands} Q 0 ${-hands - droop} ${half} ${droop - hands}`}
          stroke={hue(POLE_HUE)}
          strokeWidth={3}
        />
      )}
    </g>
  );
}

/** Which way the visitor's hand pushes, an arrow at the walker's shoulders. */
function HandArrow({ hand }: { hand: number }) {
  if (hand === 0) return null;
  const y = SCENE.rope - 78;
  const x = SCENE.x - hand * 58;
  return (
    <path
      d={`M ${x} ${y} h ${hand * 36} m ${-hand * 9} -6 l ${hand * 9} 6 l ${-hand * 9} 6`}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

/**
 * The walker from the front, the rope coming towards the reader; dashed, the same walker without a
 * pole, let go or held the same way from the same moment.
 */
export function WalkerView({
  setup,
  walk,
  ghost,
  hand = 0,
}: {
  setup: Setup;
  walk: Walk;
  ghost: Walk | null;
  hand?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.ropewalk.scene.${key}`, o);
  const { x, rope, width, height } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.ropewalk.view_walker")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The rope, running from his feet towards the reader. */}
      <path
        d={`M ${x - 1.5} ${rope} L ${x - 9} ${height} L ${x + 9} ${height} L ${x + 1.5} ${rope} Z`}
        className="fill-current"
        fillOpacity={0.35}
      />
      <line x1={x} y1={rope} x2={x} y2={rope - 74} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 4" />
      {ghost && <Walker tilt={tiltOf(ghost)} setup={null} dashed />}
      <Walker tilt={tiltOf(walk)} setup={setup.pole_kg > 0 ? setup : null} />
      <HandArrow hand={hand} />
      <g fontSize={13} className="fill-current">
        <text x={10} y={18}>
          {w("tilt", { tilt: formatNumber(Math.abs(degrees(tiltOf(walk))), 1, locale) })}
        </text>
        <text x={width - 10} y={18} textAnchor="end">
          {w("time", { t: formatNumber(walk.t_s, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** One picture of the past: the time, his tilt and that of the walker without a pole, rad. */
export interface Moment {
  t: number;
  tilt: number;
  alone: number | null;
}

/** The tilt chart's frame, and how many seconds it shows: a fall's first, then the last ten. */
const CHART = { width: 340, height: 190, left: 34, right: 330, top: 22, base: 142 } as const;
const SHORT_S = 4;
export const LONG_S = 10;

/** How far he has tilted since the start, and the walker without a pole beside him. */
export function TiltChart({ moments, alone }: { moments: readonly Moment[]; alone: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.ropewalk.chart.${key}`);
  const now = moments[moments.length - 1]?.t ?? 0;
  const long = now > SHORT_S;
  const from = Math.max(0, now - LONG_S);
  const span = long ? LONG_S : SHORT_S;
  const x = (s: number) => CHART.left + ((s - from) / span) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (rad: number) => middle - (Math.max(-1, Math.min(1, rad / FALL_RAD)) * (CHART.base - CHART.top)) / 2;
  const seen = moments.filter((m) => m.t >= from);
  const line = (points: readonly (readonly [number, number])[]) =>
    points.map(([s, rad]) => `${x(s).toFixed(1)},${y(rad).toFixed(1)}`).join(" ");
  const ticks = Array.from({ length: span + 1 }, (_, i) => Math.ceil(from) + i).filter(
    (s) => s <= from + span && (!long || s % 2 === 0),
  );
  const legend = CHART.height - 7;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ropewalk.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[CHART.top, CHART.base].map((edge) => (
        <line
          key={edge}
          x1={CHART.left}
          y1={edge}
          x2={CHART.right}
          y2={edge}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="3 3"
        />
      ))}
      {alone && (
        <polyline
          points={line(seen.flatMap((m) => (m.alone === null ? [] : [[m.t, m.alone] as const])))}
          fill="none"
          stroke={hue(ALONE_HUE)}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}
      <polyline
        points={line(seen.map((m) => [m.t, m.tilt] as const))}
        fill="none"
        stroke={hue(BODY_HUE)}
        strokeWidth={2.5}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {w("axis_tilt")}
        </text>
        {[30, 0, -30].map((deg) => (
          <text key={deg} x={CHART.left - 5} y={y((deg * Math.PI) / 180) + 3} textAnchor="end">
            {deg < 0 ? `−${-deg}°` : `${deg}°`}
          </text>
        ))}
        {ticks.map((s) => (
          <text key={s} x={x(s)} y={CHART.base + 13} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 27} textAnchor="end">
          {w("axis_time")}
        </text>
        {alone && (
          <>
            <line x1={34} y1={legend - 3} x2={54} y2={legend - 3} stroke={hue(BODY_HUE)} strokeWidth={2.5} />
            <text x={59} y={legend}>
              {w("with")}
            </text>
            <line
              x1={180}
              y1={legend - 3}
              x2={200}
              y2={legend - 3}
              stroke={hue(ALONE_HUE)}
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <text x={205} y={legend}>
              {w("without")}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

/** The trick's chart: the falling time over the pole's length, s and m. */
const LENGTHS = { width: 340, height: 214, left: 30, right: 328, top: 26, base: 146, from: 1, to: 14, low: 1, high: 3 };

/** How long a fall takes with a 13 kg pole of every length, straight and drooping, and without one. */
export function LengthChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.ropewalk.lengths.${key}`);
  const { left, right, top, base, from, to, low, high } = LENGTHS;
  const x = (m: number) => left + ((m - from) / (to - from)) * (right - left);
  const y = (s: number) => base - ((s - low) / (high - low)) * (base - top);
  const fall = (pole_kg: number, pole_m: number, droop: number) =>
    figures({ pole_kg, pole_m, droop_m: droop * pole_m, delay_s: 0.27 }).fall_s;
  const lengths = Array.from({ length: 2 * (to - from) + 1 }, (_, i) => from + i / 2);
  const line = (kg: number, droop: number) =>
    lengths.map((m) => `${x(m).toFixed(1)},${y(fall(kg, m, droop)).toFixed(1)}`).join(" ");
  const rows = [
    { key: "droops", points: line(POLE_KG, MOST_DROOP), colour: hue(POLE_HUE), dash: "5 3" },
    { key: "straight", points: line(POLE_KG, 0), colour: hue(BODY_HUE), dash: undefined },
    { key: "none", points: line(0, 0), colour: hue(ALONE_HUE), dash: "2 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${LENGTHS.width} ${LENGTHS.height}`}
      role="img"
      aria-label={t("experiments.ropewalk.view_lengths")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {rows.map(({ key, points, colour, dash }) => (
        <polyline key={key} points={points} fill="none" stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      ))}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {w("axis_fall")}
        </text>
        {[1, 2, 3].map((s) => (
          <text key={s} x={left - 5} y={y(s) + 3} textAnchor="end">
            {s}
          </text>
        ))}
        {[2, 4, 6, 8, 10, 12, 14].map((m) => (
          <text key={m} x={x(m)} y={base + 13} textAnchor="middle">
            {m}
          </text>
        ))}
        <text x={right} y={base + 26} textAnchor="end">
          {w("axis_length")}
        </text>
        {rows.map(({ key, colour, dash }, i) => {
          const at = base + 38 + 12 * i;
          return (
            <g key={key}>
              <line x1={34} y1={at - 3} x2={58} y2={at - 3} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
              <text x={64} y={at}>
                {w(key)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
