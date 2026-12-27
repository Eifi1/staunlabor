/**
 * The drawings of the bungee jump: `SceneView` (the bridge, the rope and the
 * jumper beside the speed and the rope's pull over the clock), `FallView` (the
 * acceleration while the rope is slack, over the depth) and `TrickView` (the
 * pull at the lowest point over how far the rope stretched).
 *
 * Apart from `bungee-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bungee-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/bungee.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CORD_KG_M,
  HEAD_M,
  LB_KG,
  figures,
  pullWeightsAt,
  slackAcceleration,
  slackSpeedSq,
  type BungeeFigures,
  type BungeeRun,
  type Jump,
  type Moment,
} from "./simulate/bungee";
import { G } from "./simulate/constants";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the bridge's column on the left, the chart's frame on the right. */
const SCENE = { width: 400, height: 300, top: 26, foot: 272, anchor: 92, left: 206, right: 372 };
/** The chart's window, s, and its ticks. */
const WINDOW_S = 30;
const TIME_TICKS = [0, 5, 10, 15, 20, 25, 30];
const SPEED_HUE = 0;
const PULL_HUE = 1;
const ROPE_HUE = 2;
const WATER = "#38bdf8";

/** Depth ticks every 10, 20 or 50 m down to `deepest`. */
function depthTicks(deepest: number): number[] {
  const step = deepest > 160 ? 50 : deepest > 70 ? 20 : 10;
  return Array.from({ length: Math.floor(deepest / step) + 1 }, (_, i) => i * step);
}

/** From the feet to the crown of the drawn jumper: some three times their size on the scale beside them, or they could not be seen. */
const DRAWN = 26.6;

/**
 * Where the drawn feet are, with the real ones `depth` down. The head is what must be at its depth, since it is what comes near the
 * water (Marcel, 2026-12-27), so the figure's excess reaches up along the rope; at the bridge there is no room for it yet.
 */
const feetAt = (depth: number, yOf: (m: number) => number) =>
  Math.max(SCENE.top, yOf(Math.max(depth, 0) + HEAD_M) - DRAWN);

/** The jumper head down, feet at (x, y). */
function Jumper({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={2.2} strokeLinecap="round" fill="none">
      <line x1={x - 3} y1={y} x2={x} y2={y + 9} />
      <line x1={x + 3} y1={y} x2={x} y2={y + 9} />
      <line x1={x} y1={y + 9} x2={x} y2={y + 19} />
      <line x1={x - 6} y1={y + 18} x2={x + 6} y2={y + 18} />
      <circle cx={x} cy={y + 23} r={3.6} fill={color} />
    </g>
  );
}

/** The rope: folded beside the jumper while slack (its free side to the bend at `(L + y)/2`), straight once taut. */
function Rope({ jump, depth, yOf, color }: { jump: Jump; depth: number; yOf: (m: number) => number; color: string }) {
  const x = SCENE.anchor;
  if (depth >= jump.rope_m) {
    return <line x1={x} y1={SCENE.top} x2={x} y2={feetAt(depth, yOf)} stroke={color} strokeWidth={2} />;
  }
  const bend = yOf((jump.rope_m + Math.max(depth, 0)) / 2);
  const path = `M${x - 4},${SCENE.top} L${x - 4},${bend} Q${x},${bend + 7} ${x + 1},${bend} L${x + 1},${feetAt(depth, yOf)}`;
  return <path d={path} fill="none" stroke={color} strokeWidth={2} />;
}

/** The left column: the bridge, its depth scale, the water, the rope's length and the lowest point, a stone, the jumper. */
function Column({
  jump,
  shown,
  now,
  stoneM,
}: {
  jump: Jump;
  shown: BungeeFigures;
  now: Moment;
  stoneM: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const deepest = Math.max(jump.height_m, shown.head_m) * 1.04;
  const yOf = (m: number) => SCENE.top + (m / deepest) * (SCENE.foot - SCENE.top);
  const water = yOf(jump.height_m);
  // The lowest point's words under its line: above it hangs the jumper.
  const guides = [
    { m: jump.rope_m, label: t("experiments.bungee.scene.rope"), color: "currentColor", dy: -3 },
    { m: shown.head_m, label: t("experiments.bungee.scene.lowest"), color: hue(PULL_HUE), dy: 10 },
  ];
  return (
    <g>
      <rect x={10} y={water} width={170} height={SCENE.foot - water + 8} fill={WATER} fillOpacity={0.25} />
      <line x1={10} y1={water} x2={180} y2={water} stroke={WATER} strokeWidth={1.5} />
      <rect x={14} y={SCENE.top - 8} width={86} height={8} className="fill-current" fillOpacity={0.55} />
      {depthTicks(deepest).map((m) => (
        <text key={m} x={8} y={yOf(m) + 3} fontSize={9} textAnchor="start" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {guides.map((g) => (
        <g key={g.label}>
          <line x1={30} y1={yOf(g.m)} x2={178} y2={yOf(g.m)} stroke={g.color} strokeDasharray="3 3" />
          <text x={178} y={yOf(g.m) + g.dy} fontSize={9} textAnchor="end" fill={g.color}>
            {`${g.label} ${formatNumber(g.m, 1, locale)} m`}
          </text>
        </g>
      ))}
      {stoneM !== null && stoneM < deepest && (
        <g>
          <circle cx={SCENE.anchor + 34} cy={yOf(stoneM)} r={3.5} className="fill-current" />
          <text x={SCENE.anchor + 42} y={yOf(stoneM) + 3} fontSize={9} className="fill-current">
            {t("experiments.bungee.scene.stone")}
          </text>
        </g>
      )}
      <Rope jump={jump} depth={now.depth_m} yOf={yOf} color={hue(ROPE_HUE)} />
      <Jumper x={SCENE.anchor} y={feetAt(now.depth_m, yOf)} color={hue(SPEED_HUE)} />
      <text x={30} y={SCENE.height - 6} fontSize={9} className="fill-current">
        {t("experiments.bungee.scene.depth")}
      </text>
    </g>
  );
}

/** The speed and the rope's pull over the clock's first 30 s, with the moment now. */
function Chart({ course, clock }: { course: BungeeRun; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = course.t_s.flatMap((s, i) => (s <= WINDOW_S ? [i] : []));
  const fastest = Math.max(10, ...shown.map((i) => Math.abs(course.speed_m_s[i])));
  const vTop = Math.ceil(fastest / 10) * 10;
  const pTop = Math.max(1, Math.ceil(Math.max(...shown.map((i) => course.pull[i]))));
  const xOf = (s: number) => SCENE.left + (s / WINDOW_S) * (SCENE.right - SCENE.left);
  const vOf = (v: number) => SCENE.foot - ((v + vTop) / (2 * vTop)) * (SCENE.foot - SCENE.top);
  const pOf = (p: number) => SCENE.foot - (p / pTop) * (SCENE.foot - SCENE.top);
  const line = (values: number[], yOf: (v: number) => number) =>
    shown.map((i) => `${xOf(course.t_s[i]).toFixed(1)},${yOf(values[i]).toFixed(1)}`).join(" ");
  const x = xOf(Math.min(clock, WINDOW_S));
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.right} y1={SCENE.top} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={vOf(0)} x2={SCENE.right} y2={vOf(0)} stroke="currentColor" strokeOpacity={0.3} />
      {[-vTop, 0, vTop].map((v) => (
        <text key={v} x={SCENE.left - 3} y={vOf(v) + 3} fontSize={9} textAnchor="end" fill={hue(SPEED_HUE)}>
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {[0, pTop].map((p) => (
        <text key={p} x={SCENE.right + 3} y={pOf(p) + 3} fontSize={9} fill={hue(PULL_HUE)}>
          {formatNumber(p, 0, locale)}
        </text>
      ))}
      {TIME_TICKS.map((s) => (
        <text key={s} x={xOf(s)} y={SCENE.foot + 11} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bungee.chart.axis_t")}
      </text>
      <text x={SCENE.left} y={SCENE.top - 8} fontSize={9} fill={hue(SPEED_HUE)}>
        {t("experiments.bungee.chart.speed")}
      </text>
      <text x={SCENE.right} y={SCENE.top - 8} fontSize={9} textAnchor="end" fill={hue(PULL_HUE)}>
        {t("experiments.bungee.chart.pull")}
      </text>
      <polyline points={line(course.speed_m_s, vOf)} fill="none" stroke={hue(SPEED_HUE)} strokeWidth={1.6} />
      <polyline points={line(course.pull, pOf)} fill="none" stroke={hue(PULL_HUE)} strokeWidth={1.6} />
      {clock <= WINDOW_S && (
        <line x1={x} y1={SCENE.top} x2={x} y2={SCENE.foot} stroke="currentColor" strokeDasharray="2 3" />
      )}
    </g>
  );
}

/**
 * The bridge from the side, its depth scale in metres, the water under it, the
 * rope folded while slack and straight once taut, the jumper head down at the
 * clock's depth, a stone let go with the jumper while the rope is slack, the
 * rope's length and the lowest point dashed; beside it the speed (downwards
 * positive) and the rope's pull in the jumper's weights over the first 30 s.
 */
export function SceneView({ jump, course, now, clock }: { jump: Jump; course: BungeeRun; now: Moment; clock: number }) {
  const { t } = useTranslation();
  const shown = figures(jump);
  const stone = clock > 0 && course.taut_s !== null && clock <= course.taut_s ? (G * clock * clock) / 2 : null;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bungee.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column jump={jump} shown={shown} now={now} stoneM={stone} />
      <Chart course={course} clock={clock} />
    </svg>
  );
}

/** The fall's frame in its own units. */
const FALL = { width: 320, height: 200, left: 40, right: 300, top: 16, base: 170 };

/**
 * The acceleration while the rope is slack, in g, over the depth down to the
 * rope's length (Heck et al.'s eqs. 7 and 10): the page's rope, the same rope
 * without its mass (1 g, a stone's), and dashed a rope as heavy as its jumper.
 */
export function FallView({ jump }: { jump: Jump }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The same cords cut to the length at which they weigh as much as the jumper.
  const heavy: Jump = { ...jump, rope_mass: true, rope_m: jump.jumper_kg / (jump.cords * CORD_KG_M), height_m: 500 };
  const usable = heavy.rope_m >= 2 && heavy.rope_m <= 100;
  const curve = (j: Jump) =>
    Array.from({ length: 61 }, (_, i) => {
      const y = (j.rope_m * i) / 60;
      return [i / 60, slackAcceleration(j, y, Math.sqrt(slackSpeedSq(j, y))) / G] as const;
    });
  const mine = curve(jump);
  const other = usable ? curve(heavy) : [];
  const top = Math.max(1.2, ...mine.map(([, a]) => a), ...other.map(([, a]) => a));
  const xOf = (share: number) => FALL.left + share * (FALL.right - FALL.left);
  const yOf = (a: number) => FALL.base - ((a - 1) / (top - 1)) * (FALL.base - FALL.top) * 0.95;
  const points = (c: readonly (readonly [number, number])[]) =>
    c.map(([s, a]) => `${xOf(s).toFixed(1)},${yOf(a).toFixed(1)}`).join(" ");
  const end = mine[mine.length - 1][1];
  return (
    <svg
      viewBox={`0 0 ${FALL.width} ${FALL.height}`}
      role="img"
      aria-label={t("experiments.bungee.view_fall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={FALL.left} y1={FALL.base} x2={FALL.right} y2={FALL.base} stroke="currentColor" />
      <line x1={FALL.left} y1={FALL.top} x2={FALL.left} y2={FALL.base} stroke="currentColor" />
      {[1, top].map((a) => (
        <text key={a} x={FALL.left - 4} y={yOf(a) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(a, 2, locale)}
        </text>
      ))}
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={xOf(s)} y={FALL.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(100 * s, 0, locale)} %`}
        </text>
      ))}
      <text x={FALL.right} y={FALL.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bungee.fall.axis_y")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.bungee.fall.axis_a")}
      </text>
      {other.length > 0 && (
        <polyline points={points(other)} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      )}
      <polyline points={points(mine)} fill="none" stroke={hue(SPEED_HUE)} strokeWidth={2} />
      <text x={xOf(1) - 4} y={yOf(end) - 6} fontSize={9} textAnchor="end" fill={hue(SPEED_HUE)}>
        {t("experiments.bungee.fall.end", { g: formatNumber(end, 3, locale) })}
      </text>
      {other.length > 0 && (
        <text x={xOf(0.55)} y={yOf(other[33][1]) - 6} fontSize={9} textAnchor="end" fill={hue(ROPE_HUE)}>
          {t("experiments.bungee.fall.heavy")}
        </text>
      )}
    </svg>
  );
}

/** The trick's frame in its own units, and its stretches (the lowest point over the rope's length). */
const TRICK = { width: 320, height: 220, left: 40, right: 300, top: 16, base: 186 };
const STRETCH = { low: 1.5, high: 4.5 } as const;
const PULL_TOP = 6;

/**
 * The trick: the rope's pull at the lowest point, in the jumper's weights,
 * over how many times its length the rope stretched to: `2·(1 + μ/4 + ε)/ε`.
 * Without the rope's mass the curve is the same for every jumper and rope;
 * the page's jump, MIT's 200 lb on four cords and Riffi's record cord on it.
 */
export function TrickView({ jump }: { jump: Jump }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = figures(jump);
  const mit = figures({ jumper_kg: 200 * LB_KG, rope_m: 20, cords: 4, rope_mass: false, height_m: 50 });
  const riffi = 610 / 249.9;
  const xOf = (s: number) =>
    TRICK.left + ((s - STRETCH.low) / (STRETCH.high - STRETCH.low)) * (TRICK.right - TRICK.left);
  const yOf = (n: number) => TRICK.base - (Math.min(n, PULL_TOP) / PULL_TOP) * (TRICK.base - TRICK.top);
  const curve = Array.from({ length: 61 }, (_, i) => {
    const s = STRETCH.low + ((STRETCH.high - STRETCH.low) * i) / 60;
    return `${xOf(s).toFixed(1)},${yOf(pullWeightsAt(s, 0)).toFixed(1)}`;
  }).join(" ");
  const dots = [
    // MIT's label under its dot: the page's own sits just above it on the curve.
    { key: "mit", s: mit.stretched, n: mit.pull_weights, color: "currentColor", dy: 14 },
    { key: "riffi", s: riffi, n: pullWeightsAt(riffi, 0), color: "currentColor", dy: -6 },
    { key: "now", s: now.stretched, n: now.pull_weights, color: hue(PULL_HUE), dy: -6 },
  ].filter((d) => d.s >= STRETCH.low && d.s <= STRETCH.high);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bungee.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[0, 2, 4, 6].map((n) => (
        <text key={n} x={TRICK.left - 4} y={yOf(n) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      {[2, 3, 4].map((s) => (
        <text key={s} x={xOf(s)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(100 * s, 0, locale)} %`}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.bungee.trick.axis_s")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.bungee.trick.axis_n")}
      </text>
      <polyline points={curve} fill="none" stroke={hue(SPEED_HUE)} strokeWidth={2} />
      {dots.map((d) => (
        <g key={d.key}>
          <circle cx={xOf(d.s)} cy={yOf(d.n)} r={4} fill={d.color} />
          <text x={xOf(d.s) + 6} y={yOf(d.n) + d.dy} fontSize={9} fill={d.color}>
            {t(`experiments.bungee.trick.${d.key}`, { n: formatNumber(d.n, 2, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
