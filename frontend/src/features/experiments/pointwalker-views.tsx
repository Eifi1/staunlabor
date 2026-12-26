/**
 * The drawings of the page of eleven dots, one person: `WalkerView`, `LeftChart`, `LoopsView`.
 *
 * Apart from `pointwalker-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `pointwalker-sections.tsx` the text below it. Every dot drawn is the port's (`simulate/pointwalker.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CHOICES,
  LOOK_S,
  places,
  pose,
  shifts,
  STEPS,
  type Dots,
  type Point,
  type PointwalkerFigures,
  type Show,
} from "./simulate/pointwalker";
import { STAGE, VIEW_FRAME } from "./stage";

/** The dots' and the ankles' loops' colours in the charts; the walker's own dots shine in the text's colour, since the
 *  palette's blue is hardly seen in the dark. */
const DOT_HUE = 2;
const LOOP_HUE = 4;

/** The bones, and the trunk from head over shoulders to hips, by the pose's dots. */
const BONES: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 6],
  [1, 2],
  [2, 3],
  [1, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [6, 9],
  [9, 10],
];

/** The lines both of whose dots are lit. */
export const linesOf = (dots: Dots) => BONES.filter((ends) => ends.every((dot) => CHOICES[dots].includes(dot)));

/** The scene: its middle, a body's height, where the soles stand, a dot. */
const SCENE = { width: 420, height: 360, middle: 210, body: 310, foot: 338, dot: 8 };

const sceneX = (x: number) => SCENE.middle + x * SCENE.body;
const sceneY = (y: number) => SCENE.foot - y * SCENE.body;

/** The dots and nothing else, or, where the reader asks for them, the lines between the joints. */
export function WalkerView({ show, seconds, lines = false }: { show: Show; seconds: number; lines?: boolean }) {
  const { t } = useTranslation();
  const moved = useMemo(() => shifts(show), [show]);
  const lit = CHOICES[show.dots];
  const at = places(show, moved, seconds);
  const place = (dot: number) => at[lit.indexOf(dot)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pointwalker.view_walker")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lines &&
        linesOf(show.dots).map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={sceneX(place(a)[0])}
            y1={sceneY(place(a)[1])}
            x2={sceneX(place(b)[0])}
            y2={sceneY(place(b)[1])}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeWidth={3}
          />
        ))}
      {at.map(([x, y], i) => (
        <circle key={lit[i]} cx={sceneX(x)} cy={sceneY(y)} r={SCENE.dot} className="fill-current" />
      ))}
    </svg>
  );
}

/** The chart: its frame, and the least height between two numbers on its left. */
const CHART = { width: 340, height: 210, left: 34, right: 324, top: 36, bottom: 162, apart: 13 };

/** How many pairs of dots have kept their distance, over the first step cycle. */
export function LeftChart({
  left,
  shown,
  cycle_s,
  seconds,
}: {
  left: readonly number[];
  shown: PointwalkerFigures;
  cycle_s: number;
  seconds: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (step: number) => CHART.left + (step / STEPS) * (CHART.right - CHART.left);
  const y = (pairs: number) => CHART.bottom - (pairs / shown.pairs) * (CHART.bottom - CHART.top);
  const line = left.map((pairs, k) => `${x(k).toFixed(1)},${y(pairs).toFixed(1)}`).join(" ");
  const now = Math.min(STEPS, Math.floor((STEPS * seconds) / cycle_s + 1e-9));
  const look = x((STEPS * LOOK_S) / cycle_s);
  const numbers = [shown.pairs, shown.after_cycle, 0].filter(
    (value, i, all) => i === 0 || Math.abs(y(value) - y(all[i - 1])) >= CHART.apart,
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pointwalker.view_left")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={11} className="fill-current">
        {t("experiments.pointwalker.left.title")}
      </text>
      <polyline
        points={`${CHART.left},${CHART.top} ${CHART.left},${CHART.bottom} ${CHART.right},${CHART.bottom}`}
        fill="none"
        stroke="currentColor"
      />
      {numbers.map((value) => (
        <text key={value} x={CHART.left - 6} y={y(value) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      {[0, 0.5, 1].map((part) => (
        <text
          key={part}
          x={x(part * STEPS)}
          y={CHART.bottom + 16}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(part * cycle_s, part === 0 ? 0 : 2, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 10} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.pointwalker.left.time")}
      </text>
      <line x1={look} y1={CHART.top} x2={look} y2={CHART.bottom} stroke="currentColor" strokeDasharray="4 3" />
      <text x={look + 6} y={CHART.top + 9} fontSize={11} fontWeight={600} className="fill-current">
        {`${formatNumber(LOOK_S, 1, locale)} s: ${formatNumber(shown.after_look, 0, locale)}`}
      </text>
      <polyline points={line} fill="none" stroke={hue(DOT_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x(now)} cy={y(left[now])} r={4.5} fill={hue(DOT_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The two walkers: a panel's width, a body's height, where the lower end stands. */
const LOOPS = { width: 340, height: 206, panel: 170, body: 156, foot: 178, dot: 4 };
/** The share of the cycle at which an ankle is on its way forward: there its arrow stands. */
const ARROW_AT = [0.78, 0.84] as const;
const LOOP_POINTS = 80;

/** The same moment upright and upside down, with the way of the ankles. */
export function LoopsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const still = pose(0);
  const loop = Array.from({ length: LOOP_POINTS + 1 }, (_, k) => pose(k / LOOP_POINTS)[8]);
  return (
    <svg
      viewBox={`0 0 ${LOOPS.width} ${LOOPS.height}`}
      role="img"
      aria-label={t("experiments.pointwalker.view_loops")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="pointwalker-way" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(LOOP_HUE)} />
        </marker>
      </defs>
      {(["upright", "inverted"] as const).map((way, i) => {
        const px = ([x]: Point) => LOOPS.panel * (i + 0.5) + x * LOOPS.body;
        const py = ([, y]: Point) => LOOPS.foot - (way === "upright" ? y : 1 - y) * LOOPS.body;
        const [from, to] = ARROW_AT.map((p) => pose(p)[8]);
        return (
          <g key={way}>
            {BONES.map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                x1={px(still[a])}
                y1={py(still[a])}
                x2={px(still[b])}
                y2={py(still[b])}
                stroke="currentColor"
                strokeOpacity={0.35}
                strokeWidth={2}
              />
            ))}
            <polyline
              points={loop.map((at) => `${px(at).toFixed(1)},${py(at).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(LOOP_HUE)}
              strokeWidth={2}
            />
            <line
              x1={px(from)}
              y1={py(from)}
              x2={px(to)}
              y2={py(to)}
              stroke={hue(LOOP_HUE)}
              strokeWidth={2}
              markerEnd="url(#pointwalker-way)"
            />
            {still.map((at, dot) => (
              <circle key={dot} cx={px(at)} cy={py(at)} r={LOOPS.dot} fill={hue(DOT_HUE)} />
            ))}
            <text
              x={LOOPS.panel * (i + 0.5)}
              y={LOOPS.height - 8}
              fontSize={11}
              textAnchor="middle"
              className="fill-current"
            >
              {t(`experiments.pointwalker.loops.${way}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
