/**
 * The drawings of the hammer's page: `SceneView`, `ForceChart`, `ShareChart`.
 *
 * Apart from `hammer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hammer-sections.tsx` the text below it, and this file the drawings.
 * Where the heads are and what the face presses with is the port's (`simulate/hammer.ts`); the shapes
 * of head, handle and hollow are drawn, and the shot is drawn as grains that move together.
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  forceN,
  SPEED,
  speedOf,
  wayM,
  type Blow,
  type BlowFigures,
  type Setup,
  type Stretch,
} from "./simulate/hammer";
import { STAGE, VIEW_FRAME } from "./stage";

const SHOT_HUE = 0;
const SOLID_HUE = 1;
const FACE_HUE = 4;

type Point = readonly [x: number, y: number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Both heads worked out: the one with shot, the solid one, and the page's numbers. */
export interface Pair {
  setup: Setup;
  blow: Blow;
  solid: Blow;
  shown: BlowFigures;
}

/** The picture runs from 4 ms before the blow to 16 ms after it, s. */
export const FROM_S = -0.004;
export const TO_S = 0.016;

/** The stretch the head is in at a time after the first touch. */
const stretchAt = ({ stretches }: Blow, t: number): Stretch =>
  stretches.find((p) => t < p.start + p.lasts) ?? stretches[stretches.length - 1];

/** Where the head is, m down from the first touch, and how fast it goes down, m/s. */
function seenAt(blow: Blow, t: number): { way: number; speed: number } {
  if (t <= 0) return { way: SPEED * t, speed: SPEED };
  const p = stretchAt(blow, t);
  return { way: wayM(p, t - p.start), speed: speedOf(p, t - p.start) };
}

/** 2200 units a metre: the head is 5 cm across and high, the anvil's top at 330. */
const SCENE = { width: 560, height: 420, scale: 2200, anvil: 330, head: 116, half: 56, face: 24, wall: 8 };
/** The two heads' middles, and which way their handles point. */
const PLACES = { solid: { x: 150, side: -1 }, shot: { x: 410, side: 1 } } as const;
/** A grain's radius and the room it takes; the whole head as shot would stand 74 units high. */
const GRAIN = { r: 3.4, pitch: 7.4, whole: 74 };

/** The hollow and the shot in it, `gap` units before the front wall; `foot` is that wall's inside. */
function Shot({ x, foot, setup, gap }: { x: number; foot: number; setup: Setup; gap: number }) {
  const hue = useChartHue();
  const rows = Math.max(1, Math.round((setup.share * GRAIN.whole) / GRAIN.pitch));
  const inner = SCENE.half - SCENE.wall;
  const columns = Math.floor((2 * inner) / GRAIN.pitch);
  const high = rows * GRAIN.pitch + setup.gap_m * SCENE.scale;
  const left = x - (columns * GRAIN.pitch) / 2 + GRAIN.pitch / 2;
  return (
    <>
      <rect x={x - inner} y={foot - high} width={2 * inner} height={high} fill="var(--bg-surface-2)" />
      <g fill={hue(SHOT_HUE)} data-testid="shot" transform={`translate(0 ${(foot - gap).toFixed(1)})`}>
        {Array.from({ length: rows * columns }, (_, i) => (
          <circle
            key={i}
            cx={left + (i % columns) * GRAIN.pitch}
            cy={-(Math.floor(i / columns) + 0.5) * GRAIN.pitch}
            r={GRAIN.r}
          />
        ))}
      </g>
    </>
  );
}

/** One hammer from the side, `way` m below the first touch: handle, head, and the face squeezed on the anvil. */
function Head({ way, place, children }: { way: number; place: keyof typeof PLACES; children?: ReactNode }) {
  const hue = useChartHue();
  const { x, side } = PLACES[place];
  const foot = SCENE.anvil - SCENE.face + way * SCENE.scale;
  const middle = foot - SCENE.head / 2;
  const edge = side < 0 ? 0 : SCENE.width;
  const face = Math.max(2, Math.min(SCENE.face, SCENE.anvil - foot));
  return (
    <g data-testid={`head-${place}`} data-way={way.toFixed(5)}>
      <line
        x1={x + side * SCENE.half}
        y1={middle}
        x2={edge}
        y2={middle}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={16}
      />
      <rect
        x={x - SCENE.half}
        y={foot - SCENE.head}
        width={2 * SCENE.half}
        height={SCENE.head}
        rx={5}
        fill={hue(SOLID_HUE)}
        stroke="currentColor"
      />
      {children}
      <rect
        x={x - SCENE.half + 6}
        y={foot}
        width={2 * SCENE.half - 12}
        height={face}
        fill={hue(FACE_HUE)}
        stroke="currentColor"
      />
    </g>
  );
}

/** Two hammers strike an anvil at once: a solid one, and one with loose shot in its head. */
export function SceneView({ pair, t }: { pair: Pair; t: number }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const { setup, blow, solid } = pair;
  const [full, filled] = [seenAt(solid, t), seenAt(blow, t)];
  const s = (key: string, n?: string) => translate(`experiments.hammer.scene.${key}`, { n });
  const speed = (v: number) => {
    const size = formatNumber(Math.abs(v), 1, locale);
    if (Math.abs(v) < 0.05) return s("still");
    return s(v > 0 ? "down" : "up", size);
  };
  const waiting = blow.landed_s === null || t < blow.landed_s;
  // The shot keeps its speed while the head is slowed, stopped and thrown back.
  const gap = waiting ? Math.max(0, setup.gap_m - (t > 0 ? SPEED * t - filled.way : 0)) : 0;
  const words = (x: number, y: number, text: string) => (
    <text x={x} y={y} fontSize={20} textAnchor="middle" className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={translate("experiments.hammer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={30} y={SCENE.anvil} width={SCENE.width - 60} height={20} fill="currentColor" fillOpacity={0.45} />
      <Head way={full.way} place="solid" />
      <Head way={filled.way} place="shot">
        {setup.share > 0 && (
          <Shot
            x={PLACES.shot.x}
            foot={SCENE.anvil - SCENE.face - SCENE.wall + filled.way * SCENE.scale}
            setup={setup}
            gap={gap * SCENE.scale}
          />
        )}
      </Head>
      {words(PLACES.solid.x, 378, s("solid"))}
      {words(PLACES.solid.x, 406, speed(full.speed))}
      {words(PLACES.shot.x, 378, s("shot", formatNumber(100 * setup.share, 0, locale)))}
      {words(PLACES.shot.x, 406, speed(filled.speed))}
      {words(SCENE.width / 2, 28, s("clock", formatNumber(1000 * t, 1, locale)))}
    </svg>
  );
}

const CHART = { width: 340, height: 180, left: 34, right: 324, top: 26, base: 150 };

/** Words on a chart, small, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A chart's frame with its two scales and their names, one that does not dock beside the scene on a phone. */
function Chart({
  label,
  up,
  along,
  levels,
  places,
  children,
}: {
  label: string;
  up: string;
  along: string;
  levels: readonly { at: number; text: string }[];
  places: readonly { at: number; text: string }[];
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {levels.map(({ at, text }) => (
        <g key={text}>
          <line x1={CHART.left} y1={at} x2={CHART.right} y2={at} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={CHART.left - 4} y={at + 3.5} anchor="end">
            {text}
          </Words>
        </g>
      ))}
      {places.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} y1={CHART.base} x2={at} y2={CHART.base + 4} stroke="currentColor" />
          <Words x={at} y={CHART.base + 14} anchor="middle">
            {text}
          </Words>
        </g>
      ))}
      {children}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <Words x={8} y={14}>
        {up}
      </Words>
      <Words x={CHART.right} y={CHART.height - 3} anchor="end">
        {along}
      </Words>
    </svg>
  );
}

/** A line of the list under a chart: how it is drawn, and what it is. */
function Key({ hue, dash, children }: { hue: number; dash?: string; children: ReactNode }) {
  const colour = useChartHue();
  return (
    <li className="flex items-center gap-2">
      <svg aria-hidden width={26} height={8} className="shrink-0">
        <line x1={0} y1={4} x2={26} y2={4} stroke={colour(hue)} strokeWidth={2.4} strokeDasharray={dash} />
      </svg>
      <span>{children}</span>
    </li>
  );
}

/** A round step that leaves two to five of them up to `top`. */
function roundStep(top: number): number {
  const ten = 10 ** Math.floor(Math.log10(top));
  return [0.2, 0.5, 1, 2].map((m) => m * ten).find((step) => top / step <= 5) ?? 2 * ten;
}
const steps = (top: number) => {
  const step = roundStep(top);
  return { step, values: Array.from({ length: Math.floor(top / step + 1e-9) + 1 }, (_, i) => i * step) };
};
const digitsOf = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));

/** How long the chart of the force runs, s: past the last press and the landing, within the picture's time. */
function shownFor({ blow, solid }: Pair): number {
  const ends = [...blow.stretches, ...solid.stretches].filter((p) => p.omega > 0).map((p) => p.start + p.lasts);
  return 1.12 * Math.max(...[...ends, blow.landed_s ?? 0].filter((end) => end <= TO_S));
}

const PRESS_POINTS = 24;
/** The force over the time up to `to`: a curve while the face presses, naught between. */
const forces = (blow: Blow, to: number): Point[] =>
  blow.stretches
    .filter((p) => p.omega > 0 && p.start <= to)
    .flatMap((p): Point[] => {
      const inside = Array.from({ length: PRESS_POINTS + 1 }, (_, i) => (i / PRESS_POINTS) * p.lasts);
      return inside.map((since) => [p.start + since, Math.max(0, forceN(p, since))]);
    })
    .concat([[to, 0]]);

/** What the faces press on the anvil with over the time, the moment the shot lands marked. */
export function ForceChart({ pair, t }: { pair: Pair; t: number }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.hammer.chart.${key}`);
  const { blow, solid, shown } = pair;
  const [long, high] = [shownFor(pair), 1.05 * shown.solid_peak_n];
  const x = (s: number) => CHART.left + (Math.min(s, long) / long) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - (n / high) * (CHART.base - CHART.top);
  const [kilo, milli] = [steps(high / 1000), steps(1000 * long)];
  const curve = (which: Blow) => line(forces(which, long).map(([s, n]) => [x(s), y(n)]));
  return (
    <>
      <Chart
        label={translate("experiments.hammer.view_force")}
        up={c("axis_force")}
        along={c("axis_time")}
        levels={kilo.values.map((v) => ({ at: y(1000 * v), text: formatNumber(v, digitsOf(kilo.step), locale) }))}
        places={milli.values.map((v) => ({ at: x(v / 1000), text: formatNumber(v, digitsOf(milli.step), locale) }))}
      >
        {t > 0 && t < long && (
          <line x1={x(t)} y1={CHART.top} x2={x(t)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.5} />
        )}
        <polyline points={curve(solid)} fill="none" stroke={hue(SOLID_HUE)} strokeWidth={2.4} strokeDasharray="6 4" />
        <polyline points={curve(blow)} fill="none" stroke={hue(SHOT_HUE)} strokeWidth={2.4} />
        {blow.landed_s !== null && (
          <polygon
            data-testid="landing"
            points={line([
              [x(blow.landed_s), CHART.base - 2],
              [x(blow.landed_s) - 6, CHART.base - 14],
              [x(blow.landed_s) + 6, CHART.base - 14],
            ])}
            fill={hue(SHOT_HUE)}
            stroke="currentColor"
          />
        )}
      </Chart>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-caption sm:grid-cols-2">
        <Key hue={SOLID_HUE} dash="6 4">
          {c("solid")}
        </Key>
        <Key hue={SHOT_HUE}>{c("shot")}</Key>
      </ul>
    </>
  );
}

/** The trick's chart: shares of shot up to 70 %, bounces up to the solid head's. */
const SHARE_TOP = 0.7;

/** How hard the head bounces over how much of it is shot: landing late, on steel, and too early, on rubber. */
export const ShareChart = memo(function ShareChart({ late, early }: { late: Setup; early: Setup }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.hammer.chart.${key}`);
  const top = 1.08 * SPEED * late.restitution;
  const x = (share: number) => CHART.left + (share / SHARE_TOP) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / top) * (CHART.base - CHART.top);
  const curve = (setup: Setup) =>
    line(
      Array.from({ length: 71 }, (_, i) => (i / 70) * SHARE_TOP).map((share) => [
        x(share),
        y(figures({ ...setup, share }).rebound),
      ]),
    );
  const quiet = figures(late).quiet_share;
  return (
    <>
      <Chart
        label={translate("experiments.hammer.view_share")}
        up={c("axis_rebound")}
        along={c("axis_share")}
        levels={steps(top).values.map((v) => ({ at: y(v), text: formatNumber(v, digitsOf(steps(top).step), locale) }))}
        places={[0, 0.2, 0.4, 0.6].map((share) => ({ at: x(share), text: formatNumber(100 * share, 0, locale) }))}
      >
        <polyline points={curve(early)} fill="none" stroke={hue(FACE_HUE)} strokeWidth={2.4} strokeDasharray="6 4" />
        <polyline points={curve(late)} fill="none" stroke={hue(SHOT_HUE)} strokeWidth={2.4} />
        <circle cx={x(quiet)} cy={y(0)} r={5} fill={hue(SHOT_HUE)} stroke="currentColor" />
      </Chart>
      <ul className="grid grid-cols-1 gap-1 text-caption">
        <Key hue={SHOT_HUE}>{c("late")}</Key>
        <Key hue={FACE_HUE} dash="6 4">
          {c("early")}
        </Key>
      </ul>
    </>
  );
});
