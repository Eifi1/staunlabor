/**
 * The drawings of the muscle's page: `SceneView`, `CurvesChart`, `GearChart`.
 *
 * The page (`muscle-page.tsx`) holds the state and the play, `muscle-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/muscle.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bestG,
  GEARS,
  HOLD_G,
  LENGTH_CM,
  powerMw,
  RATIO,
  READINGS,
  SHORTENS_CM,
  spanG,
  speedCmS,
  type MuscleFigures,
  type Setup,
} from "./simulate/muscle";
import { STAGE, VIEW_FRAME } from "./stage";

const MUSCLE_HUE = 3;
const WEIGHT_HUE = 0;
const POWER_HUE = 2;

/** The scene in its own units, 40 to the centimetre for the muscle, the wheel and the lift: the wheel's
 *  middle, the rim the muscle pulls on, the floor, the columns of numbers left and right. */
const SCENE = { width: 560, height: 290, cx: 262, cy: 97, rim: 44, floor: 276, left: 12, right: 392 } as const;
const PER_CM = 40;
/** The muscle's half width at rest: thicker as it gets shorter, its volume kept. */
const HALF_WIDTH = 12;
/** The bar for the power, whole at the greatest this muscle has. */
const BAR = { width: 150, height: 12 } as const;

/** A weight's side: it grows with the cube root of the mass, not to the scene's scale. */
const sideOf = (weight: number) => 12 + 8.5 * Math.cbrt(weight);

/** A number with its word over it. */
function Reading({ x, y, word, value }: { x: number; y: number; word: string; value: string }) {
  return (
    <g className="fill-current">
      <text x={x} y={y} fontSize={13}>
        {word}
      </text>
      <text x={x} y={y + 20} fontSize={18} fontWeight={600}>
        {value}
      </text>
    </g>
  );
}

/** One muscle, spindle-shaped, from the hook in the floor up to its string. */
function Muscle({ x, top }: { x: number; top: number }) {
  const hue = useChartHue();
  const { floor } = SCENE;
  const long = floor - top;
  const w = 1.33 * HALF_WIDTH * Math.sqrt((LENGTH_CM * PER_CM) / long);
  const [upper, lower] = [top + 0.3 * long, top + 0.7 * long];
  return (
    <path
      d={`M${x},${top} C${x + w},${upper} ${x + w},${lower} ${x},${floor} C${x - w},${lower} ${x - w},${upper} ${x},${top} Z`}
      fill={hue(MUSCLE_HUE)}
      stroke="currentColor"
      strokeWidth={1}
    />
  );
}

/** The wheel with its two rims, turned by `turn` degrees: the muscle's and, `gear` times as big, the weight's. */
function Wheel({ gear, turn }: { gear: number; turn: number }) {
  const { cx, cy, rim } = SCENE;
  const rims = [rim, rim * gear].sort((a, b) => b - a);
  return (
    <g>
      {rims.map((r, k) => (
        <circle key={k} cx={cx} cy={cy} r={r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      ))}
      <g transform={`rotate(${(-turn).toFixed(2)} ${cx} ${cy})`}>
        <line x1={cx} y1={cy} x2={cx} y2={cy - rims[0] + 3} stroke="currentColor" strokeWidth={2} />
        <circle cx={cx} cy={cy - rims[0] + 9} r={3} className="fill-current" />
      </g>
      <circle cx={cx} cy={cy} r={3} className="fill-current" />
    </g>
  );
}

/**
 * The muscle on the left, hooked to the floor, pulls a string down over the wheel's rim and with it the
 * weight on the right up, `t` seconds after it began; the time, the pull, the two speeds and the power
 * beside them, the power also as a bar that is full at the greatest this muscle has.
 */
export function SceneView({ setup, shown, t }: { setup: Setup; shown: MuscleFigures; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, rim, floor, left, right } = SCENE;
  const done = shown.moves ? Math.min(1, t / shown.lift_s) : 0;
  const short = done * SHORTENS_CM * PER_CM;
  const top = floor - LENGTH_CM * PER_CM + short;
  const side = sideOf(setup.weight_g);
  const at = cx + rim * setup.gear;
  const weightTop = floor - side - short * setup.gear;
  const word = (key: string) => say(`experiments.muscle.scene.${key}`);
  const n = (v: number, digits: number, unit: string) => `${formatNumber(v, digits, locale)} ${unit}`;
  const bar = 186;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("experiments.muscle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wheel gear={setup.gear} turn={(short / rim) * (180 / Math.PI)} />
      <line x1={cx - 90} y1={floor} x2={cx + 120} y2={floor} stroke="currentColor" strokeWidth={2} />
      <line x1={cx - rim} y1={cy} x2={cx - rim} y2={top} stroke="currentColor" strokeWidth={1.5} />
      <Muscle x={cx - rim} top={top} />
      <line x1={at} y1={cy} x2={at} y2={weightTop} stroke="currentColor" strokeWidth={1.5} />
      <rect
        data-testid="weight"
        x={at - side / 2}
        y={weightTop}
        width={side}
        height={side}
        rx={3}
        fill={hue(WEIGHT_HUE)}
        stroke="currentColor"
      />
      <Reading x={left} y={20} word={word("time")} value={n(Math.min(t, shown.lift_s || t), 2, "s")} />
      <Reading x={left} y={176} word={word("pull")} value={n(shown.pull_g, 1, "g")} />
      <Reading x={left} y={228} word={word("shortens")} value={n(shown.speed_cm_s, 2, "cm/s")} />
      <Reading x={right} y={40} word={word("weight")} value={n(setup.weight_g, 1, "g")} />
      <Reading x={right} y={92} word={word("rises")} value={n(shown.rises_cm_s, 2, "cm/s")} />
      <Reading x={right} y={148} word={word("power")} value={n(shown.power_mw, 1, "mW")} />
      <rect x={right} y={bar} width={BAR.width * shown.share} height={BAR.height} fill={hue(POWER_HUE)} />
      <rect x={right} y={bar} width={BAR.width} height={BAR.height} fill="none" stroke="currentColor" />
    </svg>
  );
}

/** The curves' frame: the pull along the foot, the speed above and the power below it. */
const CURVES = { width: 400, height: 292, left: 34, right: 388 } as const;
const SPEED = { top: 26, base: 130, most: 5.4, ticks: [0, 2, 4] } as const;
const POWER = { top: 160, base: 262, most: 4.4, ticks: [0, 2, 4] } as const;
type Panel = typeof SPEED | typeof POWER;

const pullX = (pull: number) => CURVES.left + (pull / HOLD_G) * (CURVES.right - CURVES.left);
const panelY = (panel: Panel, v: number) => panel.base - (v / panel.most) * (panel.base - panel.top);

/** One of the two panels: its axes, its marks and its curve. */
function PanelCurve({ panel, of, hue }: { panel: Panel; of: (pull: number) => number; hue: string }) {
  const locale = useLocale();
  const points = Array.from({ length: 121 }, (_, k) => (k / 120) * HOLD_G)
    .map((pull) => `${pullX(pull).toFixed(1)},${panelY(panel, of(pull)).toFixed(1)}`)
    .join(" ");
  return (
    <g>
      <line x1={CURVES.left} y1={panel.base} x2={CURVES.right} y2={panel.base} stroke="currentColor" />
      <line x1={CURVES.left} y1={panel.top} x2={CURVES.left} y2={panel.base} stroke="currentColor" />
      {panel.ticks.map((v) => (
        <text key={v} x={CURVES.left - 5} y={panelY(panel, v) + 4} fontSize={11} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <polyline points={points} fill="none" stroke={hue} strokeWidth={2.5} />
    </g>
  );
}

/**
 * Speed and power over the pull, one above the other: Hill's measured circles where the muscle is his, the
 * pulls with at least nine tenths of the greatest power shaded, the best pull dashed, and a dot in both
 * panels for the pull that is set, as long as the muscle can hold it.
 */
export function CurvesChart({ setup, shown }: { setup: Setup; shown: MuscleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { ratio } = setup;
  const [low, high] = spanG(0.9, ratio);
  const best = shown.best_pull_g;
  const c = (key: string) => t(`experiments.muscle.chart.${key}`);
  const his = Math.abs(ratio - RATIO) < 0.005;
  return (
    <svg
      viewBox={`0 0 ${CURVES.width} ${CURVES.height}`}
      role="img"
      aria-label={t("experiments.muscle.view_curves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current">
        <rect
          x={pullX(low)}
          y={POWER.top}
          width={pullX(high) - pullX(low)}
          height={POWER.base - POWER.top}
          fill={hue(POWER_HUE)}
          fillOpacity={0.15}
        />
        <line
          x1={pullX(best)}
          y1={panelY(POWER, shown.top_mw)}
          x2={pullX(best)}
          y2={POWER.base}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
        <PanelCurve panel={SPEED} of={(pull) => speedCmS(pull, ratio)} hue={hue(MUSCLE_HUE)} />
        <PanelCurve panel={POWER} of={(pull) => powerMw(pull, ratio)} hue={hue(POWER_HUE)} />
        {his &&
          READINGS.map(([pull, v]) => (
            <circle key={pull} cx={pullX(pull)} cy={panelY(SPEED, v)} r={4} fill="none" stroke="currentColor" />
          ))}
        {shown.moves && (
          <>
            <circle cx={pullX(shown.pull_g)} cy={panelY(SPEED, shown.speed_cm_s)} r={5} fill={hue(WEIGHT_HUE)} />
            <circle cx={pullX(shown.pull_g)} cy={panelY(POWER, shown.power_mw)} r={5} fill={hue(WEIGHT_HUE)} />
          </>
        )}
        {[0, 20, 40, 60].map((pull) => (
          <text key={pull} x={pullX(pull)} y={POWER.base + 14} fontSize={11} textAnchor="middle">
            {formatNumber(pull, 0, locale)}
          </text>
        ))}
        <text x={8} y={16} fontSize={12}>
          {c("axis_speed")}
        </text>
        <text x={8} y={151} fontSize={12}>
          {c("axis_power")}
        </text>
        <text x={CURVES.right} y={CURVES.height - 3} fontSize={12} textAnchor="end">
          {c("axis_pull")}
        </text>
      </g>
    </svg>
  );
}

/** The gears' chart: the weight along the foot, from mark to mark not equally far but as many times as heavy. */
const GEAR_BOX = { width: 400, height: 206, left: 34, right: 388, top: 34, base: 168, from: 2, to: 400 } as const;

/** The power over the weight in five gears, each half the one before: the same hill, moved along. */
export function GearChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, from, to } = GEAR_BOX;
  const x = (weight: number) => left + (Math.log(weight / from) / Math.log(to / from)) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const most = powerMw(bestG());
  const hill = (gear: number) => {
    const end = Math.min(to, HOLD_G / gear);
    return Array.from({ length: 101 }, (_, k) => from * (end / from) ** (k / 100))
      .map((weight) => `${x(weight).toFixed(1)},${y(powerMw(gear * weight) / most).toFixed(1)}`)
      .join(" ");
  };
  return (
    <svg
      viewBox={`0 0 ${GEAR_BOX.width} ${GEAR_BOX.height}`}
      role="img"
      aria-label={t("experiments.muscle.view_gears")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current">
        <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
        <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
        <line x1={left} y1={y(0.95)} x2={right} y2={y(0.95)} stroke="currentColor" strokeDasharray="4 3" />
        {GEARS.map((gear, k) => (
          <g key={gear}>
            <polyline points={hill(gear)} fill="none" stroke={hue(k)} strokeWidth={2.5} />
            <text x={x(bestG() / gear)} y={top - 6} fontSize={11} fontWeight={600} textAnchor="middle">
              {formatNumber(gear, gear < 0.2 ? 3 : gear < 0.5 ? 2 : gear < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        {[0, 0.5, 0.95].map((share) => (
          <text key={share} x={left - 5} y={y(share) + 4} fontSize={11} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        {[2, 5, 10, 20, 50, 100, 200].map((weight) => (
          <text key={weight} x={x(weight)} y={base + 14} fontSize={11} textAnchor="middle">
            {formatNumber(weight, 0, locale)}
          </text>
        ))}
        <text x={8} y={13} fontSize={12}>
          {t("experiments.muscle.chart.axis_share")}
        </text>
        <text x={right} y={GEAR_BOX.height - 5} fontSize={12} textAnchor="end">
          {t("experiments.muscle.chart.axis_weight")}
        </text>
      </g>
    </svg>
  );
}
