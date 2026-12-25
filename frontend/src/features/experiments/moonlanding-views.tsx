/**
 * The drawings of the page of the lander that brakes until its tank is empty: `DescentView`, `BrakeChart`, `CostChart`.
 *
 * Apart from `moonlanding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `moonlanding-sections.tsx` the text below it, `moonlanding-film.ts` what is seen when, and this file the
 * drawings. Every number drawn is the port's (`simulate/moonlanding.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LEGS_M_S, brakingM, planned, type Engine, type Lander, type State } from "./simulate/moonlanding";
import { STAGE, VIEW_FRAME } from "./stage";

const FUEL_HUE = 2;
const FLAME_HUE = 4;

/** The scene in its own units: the ground, the highest the feet stand, the lander's place, the gauges. */
const SCENE = { width: 560, height: 330, ground: 292, top: 84, right: 344, lander: 236 } as const;
const GAUGE = { fuel: 398, speed: 484, top: 58, foot: 284, half: 13 } as const;
/** How long the flame is, in the scene's units, for full thrust and for holding the speed. */
const FLAME = { full: 28, hold: 11 } as const;

/** The largest round step that marks `reach` at most `most` times. */
function niceStep(reach: number, most: number): number {
  const power = 10 ** Math.floor(Math.log10(reach / most));
  return power * ([1, 2, 5].find((n) => reach / (n * power) <= most) ?? 10);
}

const marks = (reach: number, most: number) => {
  const step = niceStep(reach, most);
  return Array.from({ length: Math.floor(reach / step + 1e-9) + 1 }, (_, k) => k * step);
};

/** The lander from the side, its feet at the origin: four legs seen as two, the lower stage, the cabin, the flame. */
function LanderDrawing({ engine, crashed, room }: { engine: Engine; crashed: boolean; room: number }) {
  const hue = useChartHue();
  const flame = engine === "off" ? 0 : Math.min(FLAME[engine], room + 7);
  return (
    <g transform={crashed ? "translate(0 5) rotate(24)" : undefined}>
      {flame > 0 && <path d={`M-4,-7 L4,-7 L0,${(flame - 7).toFixed(1)} Z`} fill={hue(FLAME_HUE)} />}
      <g stroke="currentColor" strokeWidth={1.8} fill="none" strokeLinecap="round">
        <path d="M-10,-15 L-17,0 M10,-15 L17,0 M-20,0 H-14 M14,0 H20" />
      </g>
      <g fill="currentColor">
        <path d="M-3,-11 L3,-11 L5,-6 L-5,-6 Z" />
        <rect x={-12} y={-21} width={24} height={10} />
        <path d="M-9,-23 V-30 L-5,-35 H5 L9,-30 V-23 Z" />
      </g>
      <rect x={-3} y={-31} width={6} height={4} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** An upright gauge: its name above, its value below, filled from the foot. */
function Gauge({
  x,
  name,
  value,
  share,
  fill,
}: {
  x: number;
  name: string;
  value: string;
  share: number;
  fill: string;
}) {
  const tall = GAUGE.foot - GAUGE.top;
  const filled = Math.min(1, Math.max(0, share)) * tall;
  return (
    <g>
      <rect x={x - GAUGE.half} y={GAUGE.foot - filled} width={2 * GAUGE.half} height={filled} fill={fill} />
      <rect
        x={x - GAUGE.half}
        y={GAUGE.top}
        width={2 * GAUGE.half}
        height={tall}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={x} y={GAUGE.top - 10}>
          {name}
        </text>
        <text x={x} y={GAUGE.foot + 20}>
          {value}
        </text>
      </g>
    </g>
  );
}

/** The heights beside the way down, and the line at which the plan lights the engine. */
function Heights({ reach, y, ignition }: { reach: number; y: (m: number) => number; ignition: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <>
      <g fontSize={11} className="fill-current">
        {marks(reach, 6).map((m) => (
          <g key={m}>
            <line x1={42} y1={y(m)} x2={48} y2={y(m)} stroke="currentColor" />
            <text x={38} y={y(m) + 4} textAnchor="end">
              {formatNumber(m, 0, locale)}
            </text>
          </g>
        ))}
        <text x={8} y={SCENE.top - 14}>
          m
        </text>
      </g>
      <line x1={48} y1={SCENE.top} x2={48} y2={SCENE.ground} stroke="currentColor" />
      {ignition !== null && (
        <g>
          <line
            x1={48}
            y1={y(ignition)}
            x2={SCENE.right - 16}
            y2={y(ignition)}
            stroke={hue(FLAME_HUE)}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text x={54} y={y(ignition) - 5} fontSize={12} className="fill-current">
            {t("experiments.moonlanding.scene.lit", { at: formatNumber(ignition, 1, locale) })}
          </text>
        </g>
      )}
    </>
  );
}

/**
 * The way down from the side: the lander at its height over the ground, its flame, the line where the plan lights the
 * engine, and beside it the tank and the speed with what the legs were made for. By hand it can rise above its start; the
 * heights then draw together.
 */
export function DescentView({
  lander,
  now,
  engine,
  ignition,
  rate,
  fastest,
}: {
  lander: Lander;
  now: State;
  engine: Engine;
  /** Where the plan lights the engine, m; none by hand or where it stays off. */
  ignition: number | null;
  /** How many times faster than real this moment runs. */
  rate: number;
  /** The speed gauge's top, m/s. */
  fastest: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = Math.max(lander.height_m, now.height_m);
  const y = (m: number) => SCENE.ground - (m / reach) * (SCENE.ground - SCENE.top);
  const down = now.height_m <= 0;
  const crashed = down && now.speed_m_s > LEGS_M_S;
  const legs = GAUGE.foot - (LEGS_M_S / fastest) * (GAUGE.foot - GAUGE.top);
  const feet = y(now.height_m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moonlanding.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={8}
        y={SCENE.ground}
        width={SCENE.right - 8}
        height={SCENE.height - SCENE.ground - 8}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <Heights reach={reach} y={y} ignition={ignition} />
      {crashed && <ellipse cx={SCENE.lander} cy={SCENE.ground} rx={40} ry={9} fill="var(--bg-surface-2)" />}
      <g transform={`translate(${SCENE.lander} ${feet.toFixed(1)})`}>
        <LanderDrawing
          engine={down || now.fuel_kg <= 0 ? "off" : engine}
          crashed={crashed}
          room={SCENE.ground - feet}
        />
      </g>
      <Gauge
        x={GAUGE.fuel}
        name={t("experiments.moonlanding.scene.tank")}
        value={`${formatNumber(now.fuel_kg, 0, locale)} kg`}
        share={now.fuel_kg / lander.fuel_kg}
        fill={hue(FUEL_HUE)}
      />
      <Gauge
        x={GAUGE.speed}
        name={t("experiments.moonlanding.scene.speed")}
        value={`${formatNumber(now.speed_m_s, 1, locale)} m/s`}
        share={now.speed_m_s / fastest}
        fill={hue(FLAME_HUE)}
      />
      <line x1={GAUGE.speed - 19} y1={legs} x2={GAUGE.speed + 19} y2={legs} stroke="currentColor" strokeWidth={2} />
      <text x={GAUGE.speed + 23} y={legs + 4} fontSize={11} className="fill-current">
        {`${formatNumber(LEGS_M_S, 0, locale)} m/s`}
      </text>
      {rate > 1 && (
        <text x={8} y={20} fontSize={13} className="fill-current">
          {t("experiments.moonlanding.scene.faster", { rate: formatNumber(rate, 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 360, height: 200, left: 38, right: 346, top: 28, base: 158 } as const;

/** A chart's frame: the axes with their words and figures, shared by both charts. */
function Chart({
  label,
  upright,
  level,
  heights,
  places,
  x,
  y,
  children,
}: {
  label: string;
  upright: string;
  level: string;
  heights: readonly number[];
  places: readonly number[];
  x: (value: number) => number;
  y: (value: number) => number;
  children: ReactNode;
}) {
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {children}
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {upright}
        </text>
        <text x={CHART.right} y={CHART.base + 32} textAnchor="end">
          {level}
        </text>
        {heights.map((value) => (
          <text key={value} x={CHART.left - 5} y={y(value) + 3} textAnchor="end">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
        {places.map((value) => (
          <text key={value} x={x(value)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** How many speeds the brake's limit is worked out at. */
const LIMITS = 40;

/**
 * Speed and height as one place: the shaded ground is where even full thrust no longer brakes down to 1 m/s in time, and
 * the line is the way flown so far. A rise is not drawn; the line then runs up the edge.
 */
export function BrakeChart({
  lander,
  way,
  now,
  fastest,
}: {
  lander: Lander;
  way: readonly State[];
  now: State;
  fastest: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonlanding.chart.${key}`);
  const reach = lander.height_m;
  const x = (speed: number) =>
    CHART.left + (Math.min(fastest, Math.max(0, speed)) / fastest) * (CHART.right - CHART.left);
  const y = (height: number) => CHART.base - (Math.min(reach, height) / reach) * (CHART.base - CHART.top);
  const limit = useMemo(
    () =>
      Array.from({ length: LIMITS + 1 }, (_, k) => {
        const speed = 1 + (k / LIMITS) * (fastest - 1);
        return [speed, brakingM(lander, speed) ?? Number.POSITIVE_INFINITY] as const;
      }),
    [lander, fastest],
  );
  const edge = limit.map(([speed, height]) => point(x(speed), y(height))).join(" ");
  return (
    <Chart
      label={t("experiments.moonlanding.view_chart")}
      upright={c("axis_height")}
      level={c("axis_speed")}
      heights={marks(reach, 5)}
      places={marks(fastest, 6)}
      x={x}
      y={y}
    >
      <polygon points={`${edge} ${CHART.right},${CHART.base}`} fill={hue(FLAME_HUE)} fillOpacity={0.25} />
      <polyline points={edge} fill="none" stroke={hue(FLAME_HUE)} strokeWidth={1.5} />
      <text x={CHART.right - 5} y={CHART.base - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("too_late")}
      </text>
      <polyline
        points={way.map((s) => point(x(s.speed_m_s), y(s.height_m))).join(" ")}
        fill="none"
        stroke={hue(FUEL_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(now.speed_m_s)} cy={y(now.height_m)} r={4.5} fill={hue(FUEL_HUE)} stroke="var(--bg-surface-2)" />
    </Chart>
  );
}

/** What the flight burns over the height at which its engine is lit, and where it ends in a crash: too late, or dry. */
export function CostChart({ lander }: { lander: Lander }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.moonlanding.trick.${key}`);
  const flown = useMemo(
    () =>
      Array.from({ length: Math.floor(lander.height_m) + 1 }, (_, at) => {
        const { soft, used_kg } = planned(lander, at);
        return { at, soft, used: used_kg };
      }),
    [lander],
  );
  const x = (at: number) => CHART.left + (at / lander.height_m) * (CHART.right - CHART.left);
  const y = (kg: number) => CHART.base - (kg / lander.fuel_kg) * (CHART.base - CHART.top - 14);
  const soft = flown.filter((f) => f.soft).map((f) => f.at);
  const [first, last] = [soft[0] ?? 0, soft[soft.length - 1] ?? 0];
  const lands = [
    { key: "late", from: 0, to: first, crash: true },
    { key: "lands", from: first, to: last, crash: false },
    { key: "dry", from: last, to: lander.height_m, crash: true },
  ].filter(({ from, to }) => to > from);
  return (
    <Chart
      label={t("experiments.moonlanding.view_cost")}
      upright={c("axis_fuel")}
      level={c("axis_height")}
      heights={marks(lander.fuel_kg, 4)}
      places={marks(lander.height_m, 6)}
      x={x}
      y={y}
    >
      {lands.map(({ key, from, to, crash }) => (
        <g key={key}>
          {crash && (
            <rect
              x={x(from)}
              y={CHART.top - 6}
              width={x(to) - x(from)}
              height={CHART.base - CHART.top + 6}
              fill={hue(FLAME_HUE)}
              fillOpacity={0.25}
            />
          )}
          <text x={x((from + to) / 2)} y={CHART.top + 5} fontSize={10} textAnchor="middle" className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <polyline
        points={flown.map((f) => point(x(f.at), y(f.used))).join(" ")}
        fill="none"
        stroke={hue(FUEL_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Chart>
  );
}
