/**
 * The drawings of the giant swing's page: `SceneView`, `EnergyChart`, `TrickChart`.
 *
 * Apart from `giantswing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `giantswing-sections.tsx` the text below it. The body is a sketch, its centre of mass where the port says
 * (`simulate/giantswing.ts`); only its hip bends, by as much as that takes.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_M,
  BEND_DEG,
  gainJ,
  MOVE_DEG,
  type Giant,
  type Moment,
  type Move,
  type State,
} from "./simulate/giantswing";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 1;
const BEND_HUE = 4;
const STRETCH_HUE = 3;

/** The scene: the bar's place, pixels a metre, the arcs' radius. */
const SCENE = { width: 360, height: 320, x: 180, y: 156, scale: 64, arc: 146 } as const;
/** The sketch, metres from the hands along the stretched body; the legs' share of the mass times their centre's distance from the hip. */
const BODY = { shoulders: 0.6, head: 0.68, hips: 1.25, legs: 0.92, lever: 0.128 } as const;

const radians = (deg: number) => (deg * Math.PI) / 180;
/** A point `radius` pixels from the bar, `deg` clockwise from straight up. */
const around = (deg: number, radius: number) => ({
  x: SCENE.x + radius * Math.sin(radians(deg)),
  y: SCENE.y - radius * Math.cos(radians(deg)),
});

/** The hip's angle and the trunk's lag behind the centre of mass, °, that put the sketch's centre of mass `arm` metres from the bar. */
function posture(arm: number): { hip: number; lag: number } {
  const trunk = ARM_M - BODY.lever;
  const cos = (arm * arm - trunk * trunk - BODY.lever ** 2) / (2 * trunk * BODY.lever);
  const hip = Math.acos(Math.min(1, Math.max(-1, cos)));
  const lag = Math.atan2(BODY.lever * Math.sin(hip), trunk + BODY.lever * Math.cos(hip));
  return { hip: (hip * 180) / Math.PI, lag: (lag * 180) / Math.PI };
}

/** The gymnast hanging from the bar, the legs ahead in the direction of the swing. */
function Gymnast({ deg, arm }: { deg: number; arm: number }) {
  const hue = useChartHue();
  const { scale } = SCENE;
  const { hip, lag } = posture(arm);
  const [shoulders, head, hips] = [BODY.shoulders, BODY.head, BODY.hips].map((m) => around(deg - lag, m * scale));
  const legs = radians(deg - lag + hip);
  const feet = { x: hips.x + BODY.legs * scale * Math.sin(legs), y: hips.y - BODY.legs * scale * Math.cos(legs) };
  const centre = around(deg, arm * scale);
  return (
    <g stroke="currentColor" strokeLinecap="round" aria-hidden>
      <line x1={SCENE.x} y1={SCENE.y} x2={shoulders.x} y2={shoulders.y} strokeWidth={5} />
      <line x1={shoulders.x} y1={shoulders.y} x2={hips.x} y2={hips.y} strokeWidth={13} />
      <line x1={hips.x} y1={hips.y} x2={feet.x} y2={feet.y} strokeWidth={8} />
      <circle cx={head.x} cy={head.y} r={8} className="fill-current" stroke="none" />
      <circle cx={centre.x} cy={centre.y} r={5} fill={hue(BODY_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
    </g>
  );
}

/** Where a bend or a stretch runs, as an arc outside the swing. */
function MoveArc({ move: [from, to], color }: { move: Move; color: string }) {
  const [a, b] = [around(from, SCENE.arc), around(from + MOVE_DEG, SCENE.arc)];
  return (
    <path
      data-move={to ? "bend" : "stretch"}
      d={`M${a.x.toFixed(1)},${a.y.toFixed(1)} A${SCENE.arc},${SCENE.arc} 0 0 1 ${b.x.toFixed(1)},${b.y.toFixed(1)}`}
      fill="none"
      stroke={color}
      strokeWidth={6}
      strokeLinecap="round"
    />
  );
}

/** The bar from its end, the gymnast on it, the centre of mass' trail, and where bend and stretch run in this turn. */
export function SceneView({
  s,
  now,
  turn,
  moves,
  trail,
}: {
  s: State;
  now: Moment;
  turn: number;
  moves: readonly Move[];
  trail: readonly (readonly [number, number])[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string, values?: Record<string, string>) => t(`experiments.giantswing.scene.${key}`, values);
  const here = moves.filter(([from]) => from + MOVE_DEG > 360 * (turn - 1) && from < 360 * turn);
  const path = trail.map(([deg, arm]) => {
    const { x, y } = around(deg, arm * SCENE.scale);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const foot = SCENE.height - 10;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.giantswing.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={SCENE.x}
        cy={SCENE.y}
        r={ARM_M * SCENE.scale}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeDasharray="4 4"
      />
      {here.map((move) => (
        <MoveArc key={move[0]} move={move} color={hue(move[1] ? BEND_HUE : STRETCH_HUE)} />
      ))}
      {path.length > 1 && <polyline points={path.join(" ")} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2} />}
      <Gymnast deg={s.theta_deg} arm={now.arm_m} />
      <circle cx={SCENE.x} cy={SCENE.y} r={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
      <g fontSize={13} className="fill-current">
        <text x={8} y={20}>
          {words("turn", { n: formatNumber(turn, 0, locale) })}
        </text>
        <text x={SCENE.width - 8} y={20} textAnchor="end">
          {`${formatNumber(now.speed_ms, 1, locale)}\u00a0m/s`}
        </text>
        <text x={8} y={foot}>
          {words("bend")}
        </text>
        <text x={SCENE.width - 8} y={foot} textAnchor="end">
          {words("stretch")}
        </text>
      </g>
      <line
        x1={11}
        y1={foot - 18}
        x2={33}
        y2={foot - 18}
        stroke={hue(BEND_HUE)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <line
        x1={SCENE.width - 33}
        y1={foot - 18}
        x2={SCENE.width - 11}
        y2={foot - 18}
        stroke={hue(STRETCH_HUE)}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 44, right: 328, top: 28, base: 164 } as const;
/** Distances between two lines of a chart, J: the first that leaves six or fewer. */
const EVERY_J = [20, 50, 100, 200, 500, 1000];

/** The levels of a chart from `low` to `high`, J. */
function levelsOf(low: number, high: number): number[] {
  const every = EVERY_J.find((step) => (high - low) / step <= 6) ?? EVERY_J[EVERY_J.length - 1];
  const first = Math.ceil(low / every);
  return Array.from({ length: Math.floor(high / every) - first + 1 }, (_, k) => (first + k) * every);
}

/** The two axes both charts share: energy up, an angle along. */
function Axes({
  low,
  high,
  angles,
  x,
  y,
  up,
  along,
}: {
  low: number;
  high: number;
  angles: readonly number[];
  x: (deg: number) => number;
  y: (joules: number) => number;
  up: string;
  along: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current">
      {levelsOf(low, high).map((level) => (
        <g key={level}>
          <line
            x1={CHART.left}
            y1={y(level)}
            x2={CHART.right}
            y2={y(level)}
            stroke="currentColor"
            strokeOpacity={level === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(level) + 4} textAnchor="end">
            {formatNumber(level, 0, locale)}
          </text>
        </g>
      ))}
      {angles.map((deg) => (
        <text key={deg} x={x(deg)} y={CHART.base + 15} textAnchor="middle">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text x={6} y={14}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const lineOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The energy over this turn, from the handstand it began in: friction takes it, the bend gives it back. */
export function EnergyChart({ samples, loss }: { samples: readonly (readonly [number, number])[]; loss: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const joules = samples.map(([, energy]) => energy);
  const low = Math.min(-loss - 10, ...joules);
  const high = Math.max(60, ...joules);
  const x = (deg: number) => CHART.left + (deg / 360) * (CHART.right - CHART.left);
  const y = (energy: number) => CHART.base - ((energy - low) / (high - low)) * (CHART.base - CHART.top);
  const [deg, energy] = samples[samples.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.giantswing.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        low={low}
        high={high}
        angles={[0, 90, 180, 270, 360]}
        x={x}
        y={y}
        up={t("experiments.giantswing.chart.axis_energy")}
        along={t("experiments.giantswing.chart.axis_angle")}
      />
      <polyline
        points={lineOf(samples.map(([a, e]) => [x(a), y(e)]))}
        fill="none"
        stroke={hue(BODY_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(deg)} cy={y(energy)} r={4.5} fill={hue(BODY_HUE)} />
    </svg>
  );
}

/** The two bends the trick's chart compares, m; its lowest and highest energy, J; its step, °. */
const TRICK = { bends: [0.05, 0.03], low: -60, high: 60, step: 5 } as const;

/** What a turn wins against the moment of the bend, for a deeper and a shallower one: `giant`'s loss, the stretch at the very top. */
export function TrickChart({ giant }: { giant: Giant }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { loss_j, push_ms } = giant;
  const curves = useMemo(
    () =>
      TRICK.bends.map((shorten_m) => ({
        shorten_m,
        points: Array.from({ length: (BEND_DEG[1] - BEND_DEG[0]) / TRICK.step + 1 }, (_, k) => {
          const bend_deg = BEND_DEG[0] + k * TRICK.step;
          return [bend_deg, gainJ({ shorten_m, loss_j, push_ms, bend_deg, stretch_deg: 0 })] as const;
        }),
      })),
    [loss_j, push_ms],
  );
  const x = (deg: number) =>
    CHART.left + 10 + ((deg - BEND_DEG[0]) / (BEND_DEG[1] - BEND_DEG[0])) * (CHART.right - CHART.left - 20);
  const y = (joules: number) =>
    CHART.base - ((joules - TRICK.low) / (TRICK.high - TRICK.low)) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.giantswing.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        low={TRICK.low}
        high={TRICK.high}
        angles={[-60, -30, 0, 30, 60]}
        x={x}
        y={y}
        up={t("experiments.giantswing.trick.axis_gain")}
        along={t("experiments.giantswing.trick.axis_moment")}
      />
      {curves.map(({ shorten_m, points }, k) => (
        <g key={shorten_m}>
          <polyline
            points={lineOf(points.map(([deg, joules]) => [x(deg), y(joules)]))}
            fill="none"
            stroke={hue(k === 0 ? BEND_HUE : BODY_HUE)}
            strokeWidth={2.5}
          />
          <text
            x={x(0)}
            y={y(points[(points.length - 1) / 2][1]) + 17}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {`${formatNumber(100 * shorten_m, 0, locale)}\u00a0cm`}
          </text>
        </g>
      ))}
    </svg>
  );
}
