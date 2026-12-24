/**
 * The drawings of the flywheel's page: `SceneView`, `LimitChart`, `MaterialsChart`.
 *
 * Apart from `flywheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `flywheel-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/flywheel.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BRAKE_M_S2,
  burstPerKg,
  MATERIALS,
  rimSpeed,
  rpm,
  type FlywheelFigures,
  type Material,
  type Moment,
  type Setup,
} from "./simulate/flywheel";
import { STAGE, VIEW_FRAME } from "./stage";

const WHEEL_HUE = 0;
const TRAIN_HUE = 1;
const HEAT_HUE = 4;

/** The scene in its own units: the train's nose, the rail, how many units a metre is, the sleepers. */
const SCENE = { width: 580, height: 336, nose: 330, rail: 112, metre: 4, sleeper: 40 };
/** The wheel's housing, and the ring in it: a radius of one metre is drawn `per_m` more than nothing. */
const WHEEL = { x: 466, y: 228, housing: 82, least: 26, per_m: 44 };
/** The bar that says where the energy is, and its legend's rows. */
const BAR = { x: 20, y: 148, width: 330, height: 22, row: 24 };

/** The track and the platform sliding by under the train, which stays in the picture. */
function Track({ way, stop }: { way: number; stop: number }) {
  const { width, nose, rail, metre, sleeper } = SCENE;
  const first = sleeper - ((way * metre) % sleeper);
  const platform = nose + (stop - way) * metre;
  return (
    <g stroke="currentColor">
      <rect
        data-testid="platform"
        x={platform - 300}
        y={rail - 14}
        width={330}
        height={14}
        className="fill-current"
        fillOpacity={0.3}
        stroke="none"
      />
      <line x1={platform + 14} y1={34} x2={platform + 14} y2={rail - 14} strokeWidth={3} />
      <rect x={platform + 2} y={34} width={24} height={16} className="fill-current" />
      <line x1={0} y1={rail} x2={width} y2={rail} strokeWidth={3} />
      {Array.from({ length: Math.ceil(width / sleeper) + 1 }, (_, i) => first + (i - 1) * sleeper).map((x, i) => (
        <line key={i} x1={x} y1={rail + 5} x2={x + 14} y2={rail + 5} strokeWidth={5} strokeOpacity={0.5} />
      ))}
    </g>
  );
}

/** Two coaches, their nose at `SCENE.nose`. */
function Train() {
  const hue = useChartHue();
  const { nose, rail } = SCENE;
  return (
    <g stroke="currentColor" strokeWidth={2}>
      {[nose - 262, nose - 128].map((x, i) => (
        <g key={x}>
          <path
            d={
              i === 1
                ? `M${x},${rail - 12} V${rail - 60} H${x + 108} L${x + 128},${rail - 30} V${rail - 12} Z`
                : `M${x},${rail - 12} V${rail - 60} H${x + 128} V${rail - 12} Z`
            }
            fill={hue(TRAIN_HUE)}
          />
          {[12, 42, 72].map((dx) => (
            <rect key={dx} x={x + dx} y={rail - 52} width={22} height={16} fill="var(--bg-surface-2)" />
          ))}
          {[20, 40, 88, 108].map((dx) => (
            <circle key={dx} cx={x + dx} cy={rail - 8} r={7} fill="var(--bg-surface-2)" />
          ))}
        </g>
      ))}
    </g>
  );
}

/** The ring in its housing, turned by `turned`, and the cable to the rail with the current's way. */
function Wheel({ radius, turned, flow }: { radius: number; turned: number; flow: "in" | "out" | null }) {
  const hue = useChartHue();
  const { x, y, housing, least, per_m } = WHEEL;
  const r = least + per_m * radius;
  const top = y - housing;
  const [tip, foot] = flow === "in" ? [top - 3, top - 15] : [top - 17, top - 5];
  return (
    <g stroke="currentColor">
      <line x1={x} y1={SCENE.rail} x2={x} y2={top} strokeWidth={3} strokeOpacity={flow ? 1 : 0.4} />
      {flow && (
        <path d={`M${x},${tip} L${x - 9},${foot} H${x + 9} Z`} fill={hue(WHEEL_HUE)} data-testid={`flow-${flow}`} />
      )}
      <circle cx={x} cy={y} r={housing} fill="none" strokeWidth={2.5} strokeOpacity={0.6} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line
          key={i}
          x1={x}
          y1={y}
          x2={x + r * Math.cos(turned + (i * Math.PI) / 3)}
          y2={y + r * Math.sin(turned + (i * Math.PI) / 3)}
          strokeWidth={i === 0 ? 6 : 2.5}
        />
      ))}
      <circle cx={x} cy={y} r={r} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={13} />
      <circle cx={x} cy={y} r={7} className="fill-current" />
    </g>
  );
}

/** Where the train's energy is: one bar in four parts, and what each of them holds. */
function EnergyBar({ now, whole }: { now: Moment; whole: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values: Record<string, string>) => t(`experiments.flywheel.scene.${key}`, values);
  const mj = (joules: number) => ({ n: formatNumber(joules / 1e6, whole < 1e6 ? 3 : 1, locale) });
  const parts = [
    { key: "moving", joules: now.moving_j, fill: hue(TRAIN_HUE), opacity: 1 },
    { key: "wheel", joules: now.wheel_j, fill: hue(WHEEL_HUE), opacity: 1 },
    { key: "brakes", joules: now.brakes_j, fill: hue(HEAT_HUE), opacity: 1 },
    { key: "lost", joules: now.lost_j, fill: "currentColor", opacity: 0.45 },
  ].map((part, i, all) => ({
    ...part,
    from: all.slice(0, i).reduce((sum, { joules }) => sum + Math.max(0, joules), 0) / whole,
  }));
  return (
    <g>
      <text x={BAR.x} y={BAR.y - 8} fontSize={16} className="fill-current">
        {s("energy", mj(whole))}
      </text>
      {parts.map(({ key, joules, fill, opacity, from }, i) => (
        <g key={key}>
          <rect
            data-testid={`part-${key}`}
            x={BAR.x + BAR.width * from}
            y={BAR.y}
            width={BAR.width * Math.max(0, joules / whole)}
            height={BAR.height}
            fill={fill}
            fillOpacity={opacity}
          />
          <rect
            x={BAR.x}
            y={BAR.y + BAR.height + 14 + i * BAR.row}
            width={12}
            height={12}
            fill={fill}
            fillOpacity={opacity}
          />
          <text x={BAR.x + 20} y={BAR.y + BAR.height + 25 + i * BAR.row} fontSize={16} className="fill-current">
            {s(key, mj(Math.max(0, joules)))}
          </text>
        </g>
      ))}
      <rect
        x={BAR.x}
        y={BAR.y}
        width={BAR.width}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </g>
  );
}

/**
 * The train above, held in the picture while track and platform slide by; below it where its energy
 * is, and the ring in its housing, drawn turning much slower than it does.
 */
export function SceneView({
  setup,
  shown,
  now,
  turned,
}: {
  setup: Setup;
  shown: FlywheelFigures;
  now: Moment;
  turned: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.flywheel.scene.${key}`, values);
  const stop = (setup.speed_kmh / 3.6) ** 2 / (2 * BRAKE_M_S2);
  const rolling = now.speed_m_s > 0;
  const filling = rolling && now.way_m < stop && now.wheel_j < shown.stored_j * (1 - 1e-9);
  const giving = rolling && now.way_m > stop && now.wheel_j > 0;
  const turns = rpm(rimSpeed(now.wheel_j, setup.ring_kg), setup.radius_m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flywheel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Track way={now.way_m} stop={stop} />
      <Train />
      <Wheel radius={setup.radius_m} turned={turned} flow={filling ? "in" : giving ? "out" : null} />
      <EnergyBar now={now} whole={shown.train_j} />
      <text x={20} y={27} fontSize={18} className="fill-current">
        {s("train", {
          v: formatNumber(3.6 * now.speed_m_s, 0, locale),
          m: formatNumber(setup.train_t, 0, locale),
        })}
      </text>
      <text x={WHEEL.x} y={SCENE.height - 7} fontSize={16} textAnchor="middle" className="fill-current">
        {s("turns", { n: formatNumber(turns, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 176, left: 34, right: 330, top: 26, base: 146 };

/** Words on a chart, small and in its ink. */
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

/** Round numbers from naught to `most`, five steps at most. */
function ticksTo(most: number): number[] {
  const every = [5, 10, 20, 50, 100, 200, 500].find((step) => most / step <= 5) ?? 1000;
  return Array.from({ length: Math.floor(most / every) + 1 }, (_, i) => i * every);
}

/** The rim speed at which a ring of `material` tears, m/s. */
const burstSpeed = (material: Material) => rimSpeed(burstPerKg(material), 1);

/** Where a rim speed, m/s, stands on the curve `v²/2` of a chart that ends at `most_v` and `most_kj`. */
const placer = (most_v: number, most_kj: number) => {
  const x = (v: number) => CHART.left + (v / most_v) * (CHART.right - CHART.left);
  const y = (kj: number) => CHART.base - (kj / most_kj) * (CHART.base - CHART.top);
  return { x, y, on: (v: number) => [x(v), y(v ** 2 / 2000)] as const };
};

/** The energy of a kilogram of ring over the rim's speed, up to `end` m/s: axes, ticks and the curve. */
function CurveChart({
  label,
  most_v,
  most_kj,
  end,
  children,
}: {
  label: string;
  most_v: number;
  most_kj: number;
  end: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y, on } = placer(most_v, most_kj);
  const curve = Array.from({ length: 61 }, (_, i) => on((end * i) / 60));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {ticksTo(most_kj).map((kj) => (
        <g key={kj}>
          <line x1={CHART.left - 3} y1={y(kj)} x2={CHART.left} y2={y(kj)} stroke="currentColor" />
          <Words x={CHART.left - 5} y={y(kj) + 3.5} anchor="end">
            {formatNumber(kj, 0, locale)}
          </Words>
        </g>
      ))}
      {ticksTo(most_v).map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 3} stroke="currentColor" />
          <Words x={x(v)} y={CHART.base + 13} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={12}>
        kJ/kg
      </Words>
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {t("experiments.flywheel.chart.axis_rim")}
      </Words>
      <polyline
        points={curve.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {children}
    </svg>
  );
}

/** Where a ring tears: a cross. */
function Cross({ at: [x, y] }: { at: readonly [number, number] }) {
  const hue = useChartHue();
  return (
    <path
      d={`M${x - 5},${y - 5} l10,10 M${x - 5},${y + 5} l10,-10`}
      stroke={hue(HEAT_HUE)}
      strokeWidth={2.5}
      fill="none"
    />
  );
}

/** This ring on the curve: now (the dot), as far as it is allowed (the circle), where it tears (the cross). */
export function LimitChart({ setup, wheel_j }: { setup: Setup; wheel_j: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const burst = burstSpeed(setup.material);
  const [most_v, most_kj] = [1.08 * burst, (1.12 * burst ** 2) / 2000];
  const { on } = placer(most_v, most_kj);
  const allowed = on(Math.sqrt(setup.tension) * burst);
  const here = on(rimSpeed(wheel_j, setup.ring_kg));
  const torn = on(burst);
  return (
    <CurveChart label={t("experiments.flywheel.view_limit")} most_v={most_v} most_kj={most_kj} end={burst}>
      <Cross at={torn} />
      <circle cx={allowed[0]} cy={allowed[1]} r={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle data-testid="ring-now" cx={here[0]} cy={here[1]} r={4} fill={hue(WHEEL_HUE)} stroke="currentColor" />
      <Words x={torn[0] - 8} y={torn[1] - 11} anchor="end">
        {t("experiments.flywheel.chart.tears", { v: formatNumber(burst, 0, locale) })}
      </Words>
    </CurveChart>
  );
}

const ALL = { most_v: 950, most_kj: 420 };

/** The four materials on the one curve, each as far up as it holds. */
export const MaterialsChart = memo(function MaterialsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { on } = placer(ALL.most_v, ALL.most_kj);
  return (
    <CurveChart label={t("experiments.flywheel.view_materials")} {...ALL} end={burstSpeed("carbon")}>
      {(Object.keys(MATERIALS) as Material[]).map((name) => {
        const at = on(burstSpeed(name));
        // The lowest one's words have no room between the axis and the curve.
        const beside = name === "steel";
        return (
          <g key={name}>
            <Cross at={at} />
            <Words x={at[0] + (beside ? 14 : -9)} y={at[1] + (beside ? 5.5 : -5)} anchor={beside ? "start" : "end"}>
              {`${t(`experiments.flywheel.play.materials.${name}`)}: ${formatNumber(burstPerKg(name) / 1000, 0, locale)}`}
            </Words>
          </g>
        );
      })}
    </CurveChart>
  );
});
