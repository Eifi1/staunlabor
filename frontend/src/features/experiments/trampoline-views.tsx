/**
 * The drawings of the trampoline's page: `SceneView`, `HeightsChart`, `MomentChart`.
 *
 * Apart from `trampoline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `trampoline-sections.tsx` the text below it. The scene is to scale, its scale chosen so that the highest jump fits; the person is a
 * sketch whose centre of mass, feet and bent knees are where the port says (`simulate/trampoline.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FRAME_M, JUMPS, oneJump, type Jumper, type TrampolineFigures } from "./simulate/trampoline";
import { STAGE, VIEW_FRAME } from "./stage";

const PUSH_HUE = 4;
const BODY_HUE = 1;
const LEVEL_HUE = 3;

/** The scene in its own units: the trampoline's middle, the ruler, the room above and below. */
const SCENE = { width: 400, height: 300, x: 158, ruler: 340, top: 8, bottom: 26 } as const;
/** Half the bed's length with its springs, and the sketch's heights over the feet with straight legs, metres. */
const HALF_BED_M = 2.14;
const BODY = { centre: 1, hips: 0.92, shoulders: 1.45, head: 1.67, foot: 0.16 } as const;
/** An arrow's length per body weight at most, and the longest arrow. */
const ARROW = { unit: 9, longest: 105 } as const;

interface Point {
  x: number;
  y: number;
}

/** The jumper: feet at `feet`, hips lower by the legs' bend, the knees where thigh and shank meet, the arms up. */
function Person({ feet, bent, scale }: { feet: Point; bent: number; scale: number }) {
  const up = (metres: number) => feet.y - metres * scale;
  const [hips, shoulders, head] = [BODY.hips - bent, BODY.shoulders - bent, BODY.head - bent];
  const out = Math.sqrt(Math.max(0, (BODY.hips / 2) ** 2 - (hips / 2) ** 2));
  const { x } = feet;
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.75} aria-hidden>
      <path
        d={`M${x},${feet.y - 1} L${x + out * scale},${up(hips / 2)} L${x},${up(hips)}`}
        strokeWidth={Math.max(2, 0.1 * scale)}
      />
      <line x1={x} y1={up(hips)} x2={x} y2={up(shoulders)} strokeWidth={Math.max(3, 0.2 * scale)} />
      <path
        d={`M${x - 0.28 * scale},${up(shoulders + 0.52)} L${x},${up(shoulders)} L${x + 0.28 * scale},${up(shoulders + 0.52)}`}
        strokeWidth={Math.max(1.5, 0.06 * scale)}
      />
      <circle cx={x} cy={up(head)} r={0.12 * scale} className="fill-current" fillOpacity={0.75} stroke="none" />
    </g>
  );
}

/** The frame, the floor under it and the bed, pressed down in the middle. */
function Trampoline({ rest, depth, scale }: { rest: number; depth: number; scale: number }) {
  const { x } = SCENE;
  const [half, foot, low] = [HALF_BED_M * scale, BODY.foot * scale, rest + depth * scale];
  const floor = rest + FRAME_M * scale;
  const knee = rest + 0.4 * depth * scale;
  return (
    <g>
      <line x1={4} y1={floor} x2={SCENE.ruler - 14} y2={floor} stroke="currentColor" strokeOpacity={0.5} />
      {[-half, half].map((end) => (
        <line key={end} x1={x + end} y1={rest} x2={x + end} y2={floor} stroke="currentColor" strokeWidth={3} />
      ))}
      <path
        d={`M${x - half},${rest} Q${x - 0.45 * half},${knee} ${x - foot},${low} L${x + foot},${low} Q${x + 0.45 * half},${knee} ${x + half},${rest}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** Metres above where the body is when it stands, with the body's own mark on them and the height this jump will reach. */
function Ruler({
  zero,
  scale,
  most,
  now,
  next,
}: {
  zero: number;
  scale: number;
  most: number;
  now: number;
  next: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { ruler: x } = SCENE;
  const every = scale < 26 ? 2 : 1;
  const marks = Array.from({ length: Math.floor(most / every) + 1 }, (_, k) => k * every);
  const y = (metres: number) => zero - metres * scale;
  return (
    <g>
      <line x1={x} y1={y(0)} x2={x} y2={y(most)} stroke="currentColor" />
      {marks.map((mark) => (
        <g key={mark}>
          <line x1={x} y1={y(mark)} x2={x + 5} y2={y(mark)} stroke="currentColor" />
          <text x={x + 9} y={y(mark) + 4} fontSize={12} className="fill-current">
            {`${mark}\u00a0m`}
          </text>
        </g>
      ))}
      <line x1={x - 34} y1={y(next)} x2={x} y2={y(next)} stroke={hue(BODY_HUE)} strokeWidth={2} strokeDasharray="4 3" />
      <path d={`M${x - 2},${y(now)} l-9,-5 v10 Z`} fill={hue(BODY_HUE)} />
      <text x={x + 9} y={y(0) + 19} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.trampoline.scene.standing")}
      </text>
    </g>
  );
}

/** The jumper over, on and in the mat, with the mat's push and the body's weight as arrows. */
export function SceneView({ shown }: { shown: TrampolineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { x, height, top, bottom } = SCENE;
  const most = Math.max(1, ...shown.heights_m);
  // From the floor to the raised hands at the highest point.
  const scale = (height - top - bottom) / (FRAME_M + most + 2.05);
  const rest = height - bottom - FRAME_M * scale;
  const feet = { x, y: rest - (shown.body_m + shown.bent_m) * scale };
  const centre = rest - (shown.body_m + BODY.centre) * scale;
  const unit = Math.min(ARROW.unit, ARROW.longest / shown.jump.peak);
  const right = x + 0.52 * scale + 6;
  const left = x - 0.42 * scale - 4;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${height}`}
      role="img"
      aria-label={t("experiments.trampoline.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {(["push", "weight"] as const).map((key) => (
          <marker
            key={key}
            id={`${id}-${key}`}
            viewBox="0 0 8 8"
            refX={5}
            refY={4}
            markerWidth={3.4}
            markerHeight={3.4}
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={key === "push" ? hue(PUSH_HUE) : "currentColor"} />
          </marker>
        ))}
      </defs>
      <Trampoline rest={rest} depth={shown.mat_m} scale={scale} />
      <Person feet={feet} bent={shown.bent_m} scale={scale} />
      <circle cx={x} cy={centre} r={4} fill={hue(BODY_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      <line
        x1={left}
        y1={centre}
        x2={left}
        y2={centre + unit}
        stroke="currentColor"
        strokeWidth={3}
        markerEnd={`url(#${id}-weight)`}
      />
      {shown.push > 0.3 && (
        <>
          <line
            x1={right}
            y1={feet.y}
            x2={right}
            y2={feet.y - unit * shown.push}
            stroke={hue(PUSH_HUE)}
            strokeWidth={4}
            markerEnd={`url(#${id}-push)`}
          />
          <text
            x={right + 9}
            y={feet.y - unit * shown.push + 5}
            fontSize={14}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {`${formatNumber(shown.push, 1, locale)}×`}
          </text>
        </>
      )}
      <Ruler zero={rest - BODY.centre * scale} scale={scale} most={most} now={shown.body_m} next={shown.jump.next_m} />
    </svg>
  );
}

/** The charts in their own units. */
const CHART = { width: 340, height: 190, left: 40, right: 328, base: 152, top: 30 } as const;

/** Even steps of 1, 2 or 5 times a power of ten, four or five of them up to `top`. */
function levelsTo(top: number): number[] {
  const rough = top / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 5, 10].find((s) => s * power >= rough) ?? 10) * power;
  return Array.from({ length: Math.floor(top / step + 1e-9) + 1 }, (_, k) => k * step);
}

/** The levels, their figures and lines, and the chart's two names. */
function Grid({ levels, y, names }: { levels: number[]; y: (value: number) => number; names: [string, string] }) {
  const locale = useLocale();
  const digits = levels.length > 1 && levels[1] < 0.1 ? 2 : levels.length > 1 && levels[1] < 1 ? 1 : 0;
  return (
    <>
      {levels.map((level) => (
        <g key={level}>
          <line
            x1={CHART.left}
            y1={y(level)}
            x2={CHART.right}
            y2={y(level)}
            stroke="currentColor"
            strokeOpacity={level === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(level) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(level, digits, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={11} className="fill-current">
        {names[0]}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {names[1]}
      </text>
    </>
  );
}

/** How high each jump goes, the present one ringed, and the height where gain and loss are equal. */
export function HeightsChart({ shown, at }: { shown: TrampolineFigures; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const heights = shown.heights_m;
  const highest = Math.max(...heights);
  const level = shown.level_m;
  const near = level !== null && level > 0.12 * highest && level < 1.6 * highest;
  const top = 1.12 * Math.max(highest, near ? level : 0);
  const x = (jump: number) => CHART.left + 8 + (jump / JUMPS) * (CHART.right - CHART.left - 14);
  const y = (metres: number) => CHART.base - (metres / top) * (CHART.base - CHART.top);
  const now = Math.min(Math.floor(at), heights.length - 1);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.trampoline.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid
        levels={levelsTo(top)}
        y={y}
        names={[t("experiments.trampoline.chart.axis_height"), t("experiments.trampoline.chart.axis_jumps")]}
      />
      {near && (
        <line
          x1={CHART.left}
          y1={y(level)}
          x2={CHART.right}
          y2={y(level)}
          stroke={hue(LEVEL_HUE)}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}
      <polyline
        points={heights.map((h, k) => `${x(k).toFixed(1)},${y(h).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BODY_HUE)}
        strokeOpacity={0.5}
      />
      {heights.map((h, k) => (
        <circle key={k} cx={x(k)} cy={y(h)} r={3} fill={hue(BODY_HUE)} />
      ))}
      <circle cx={x(now)} cy={y(heights[now])} r={6} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2} />
      {[0, 5, 10, 15, 20].map((jump) => (
        <text key={jump} x={x(jump)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {jump}
        </text>
      ))}
    </svg>
  );
}

/** The fall the trick's chart is drawn for, metres. */
const MOMENT_FROM_M = 2;
const MOMENTS = Array.from({ length: 61 }, (_, k) => k / 60);

/** What the same stretch brings at every moment of the contact, beside what it brings on firm ground. */
export function MomentChart({ jumper }: { jumper: Jumper }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lifts = MOMENTS.map((moment) => 100 * oneJump({ ...jumper, moment }, MOMENT_FROM_M).lift_m);
  const ground = 100 * jumper.stretch_m;
  const top = 1.15 * Math.max(...lifts);
  const x = (moment: number) => CHART.left + moment * (CHART.right - CHART.left);
  const y = (cm: number) => CHART.base - (cm / top) * (CHART.base - CHART.top);
  const names = [
    { key: "touch", at: 0, anchor: "start" },
    { key: "deepest", at: 0.5, anchor: "middle" },
    { key: "leave", at: 1, anchor: "end" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.trampoline.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid
        levels={levelsTo(top)}
        y={y}
        names={[t("experiments.trampoline.trick.axis_lift"), t("experiments.trampoline.trick.axis_moment")]}
      />
      <polyline
        points={MOMENTS.map((moment, k) => `${x(moment).toFixed(1)},${y(lifts[k]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PUSH_HUE)}
        strokeWidth={2.5}
      />
      <line
        x1={CHART.left}
        y1={y(ground)}
        x2={CHART.right}
        y2={y(ground)}
        stroke={hue(LEVEL_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text
        x={x(0.5)}
        y={y(ground) - 7}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {t("experiments.trampoline.trick.ground", { cm: formatNumber(ground, 0, locale) })}
      </text>
      {names.map(({ key, at, anchor }) => (
        <text key={key} x={x(at)} y={CHART.base + 14} fontSize={11} textAnchor={anchor} className="fill-current">
          {t(`experiments.trampoline.trick.${key}`)}
        </text>
      ))}
    </svg>
  );
}
