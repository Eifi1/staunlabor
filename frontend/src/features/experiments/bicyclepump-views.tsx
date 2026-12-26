/**
 * The drawings of the bicycle pump: `PumpView` (the pump cut open, its hose and the tyre), `ForceChart` (the hand's push along the
 * stroke, quick and slow) and `HeatChart` (how hot the air gets over the tyre's pressure).
 *
 * Apart from `bicyclepump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bicyclepump-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bicyclepump.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BAR, BORE_MM, figures, moment, type Manner, type Rig } from "./simulate/bicyclepump";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
type Point = readonly [number, number];

/** Where the piston stands, as a share of its way, and whether it goes down. */
export interface PistonAt {
  way: number;
  down: boolean;
}

/** An amount's digits: two below ten, one below a hundred. */
export const workText = (joules: number, locale: string) =>
  `${formatNumber(joules, joules < 10 ? 2 : joules < 100 ? 1 : 0, locale)}${NBSP}J`;

/** Hot air as it is drawn, the same by day and night, and the span of its tint, °C. */
const GLOW = "#e8730c";
const TINT = { from: 20, span: 315 } as const;
const tintOf = (celsius: number) => 0.1 + 0.75 * Math.min(1, Math.max(0, (celsius - TINT.from) / TINT.span));

/** The scene in its own units: the barrel, the piston's travel in it, the tyre. */
const SCENE = { width: 360, height: 292 } as const;
const BARREL = { x: 85, top: 150, base: 268, piston: 8, rod: 110, handle: 64 } as const;
const TYRE = { x: 255, y: 197, r: 72, thick: 20 } as const;
/** The words beside the pump: their middle and their lines. */
const WORDS = { x: 245, y: [46, 64, 82] } as const;
/** The grains that stand for one stroke's air, as shares of the barrel's width and height, scattered evenly and in no lines. */
const GRAINS = Array.from({ length: 18 }, (_, k): Point => [(k * 0.7549 + 0.3) % 1, (k * 0.5698 + 0.12) % 1]);

/** Half the drawn barrel's width: it grows with the pump's bore, not to scale. */
const halfOf = (rig: Rig) => 11 + 0.4 * (rig.bore_mm - BORE_MM[0]);

/** The barrel cut open: the air with its grains, the piston, its rod and its handle. */
function Barrel({ rig, at, celsius, left }: { rig: Rig; at: PistonAt; celsius: number; left: number }) {
  const half = halfOf(rig);
  const face = BARREL.top + BARREL.piston + at.way * (BARREL.base - BARREL.top - BARREL.piston);
  const deep = BARREL.base - face;
  const grip = face - BARREL.piston - BARREL.rod;
  return (
    <g>
      <rect
        data-testid="air"
        x={BARREL.x - half}
        y={face}
        width={2 * half}
        height={deep}
        fill={GLOW}
        fillOpacity={tintOf(celsius)}
      />
      {deep > 5 &&
        GRAINS.slice(0, Math.round(left * GRAINS.length)).map(([x, y]) => (
          <circle
            key={x}
            cx={BARREL.x + (2 * x - 1) * (half - 3)}
            cy={face + 2 + y * (deep - 4)}
            r={1.7}
            fill="currentColor"
          />
        ))}
      <path
        d={`M${BARREL.x - half},${BARREL.top}V${BARREL.base}H${BARREL.x + half}V${BARREL.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <rect x={BARREL.x - half} y={face - BARREL.piston} width={2 * half} height={BARREL.piston} fill="currentColor" />
      <path d={`M${BARREL.x},${face - BARREL.piston}V${grip}`} stroke="currentColor" strokeWidth={4} />
      <path
        d={`M${BARREL.x - BARREL.handle / 2},${grip}h${BARREL.handle}`}
        stroke="currentColor"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path d={`M${BARREL.x - 44},${BARREL.base + 5}h88`} stroke="currentColor" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

/** The pump cut open beside the tyre it fills; the words name the air's heat, its pressure and the hand's push. */
export function PumpView({ rig, at }: { rig: Rig; at: PistonAt }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.bicyclepump.drawn.${key}`, o);
  // On the way up the barrel fills with the room's air: as at the start of a stroke.
  const air = moment(rig, at.down ? at.way : 0);
  const { opens } = figures(rig);
  const left = !at.down ? 1 - at.way : air.open ? (1 - at.way) / (1 - opens) : 1;
  const valve = d(!at.down ? "draws" : air.open ? "open" : "shut");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bicyclepump.view_pump")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${BARREL.x + halfOf(rig)},${BARREL.base - 6}H140C172,${BARREL.base - 6} 152,${TYRE.y} ${TYRE.x - TYRE.r},${TYRE.y}`}
        fill="none"
        stroke={at.down && air.open ? GLOW : "currentColor"}
        strokeWidth={5}
        strokeOpacity={at.down && air.open ? 1 : 0.5}
      />
      <Barrel rig={rig} at={at} celsius={air.air_c} left={left} />
      <circle
        cx={TYRE.x}
        cy={TYRE.y}
        r={TYRE.r - TYRE.thick / 2}
        fill="none"
        stroke={hue(0)}
        strokeOpacity={0.35}
        strokeWidth={TYRE.thick}
      />
      {[TYRE.r, TYRE.r - TYRE.thick].map((r) => (
        <circle key={r} cx={TYRE.x} cy={TYRE.y} r={r} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={SCENE.width / 2} y={19} fontSize={13} fontWeight={600}>
          {d("air", { celsius: formatNumber(air.air_c, 0, locale) })}
        </text>
        <text x={WORDS.x} y={WORDS.y[0]}>
          {d("pressure", { bar: formatNumber(air.bar, 1, locale) })}
        </text>
        <text x={WORDS.x} y={WORDS.y[1]}>
          {d("push", { force: formatNumber(air.force_n, 0, locale) })}
        </text>
        <text x={WORDS.x} y={WORDS.y[2]}>
          {valve}
        </text>
        <text x={TYRE.x} y={TYRE.y - 3}>
          {d("tyre")}
        </text>
        <text x={TYRE.x} y={TYRE.y + 14}>
          {`${formatNumber(rig.bar, 1, locale)}${NBSP}bar`}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
const DASH = "7 4";
/** A chart's frame in its own units. */
const FRAME = { width: 340, height: 214, left: 42, right: 322, top: 28, base: 168 } as const;

/** What an axis spans and the marks on it. */
interface Axis {
  most: number;
  ticks: readonly number[];
}

/** An axis to a little over `most`, with two to five marks at round steps. */
function axisTo(most: number): Axis {
  const ten = 10 ** Math.floor(Math.log10(most / 4));
  const step = ten * ([1, 2, 5, 10].find((k) => most / (k * ten) <= 4) ?? 10);
  return {
    most: most * 1.06,
    ticks: Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, k) => k * step),
  };
}

const xOf = (axis: Axis, v: number) => FRAME.left + (v / axis.most) * (FRAME.right - FRAME.left);
const yOf = (axis: Axis, v: number) => FRAME.base - (v / axis.most) * (FRAME.base - FRAME.top);
const lineOf = (across: Axis, up: Axis, points: readonly Point[]) =>
  points.map(([x, y]) => `${xOf(across, x).toFixed(1)},${yOf(up, y).toFixed(1)}`).join(" ");

/** A chart with its axes and their names. */
function Chart({
  across,
  up,
  label,
  names,
  children,
}: {
  across: Axis;
  up: Axis;
  label: string;
  names: readonly [string, string];
  children: ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base, width, height } = FRAME;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={12} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        {up.ticks.map((v) => (
          <text key={v} x={left - 5} y={yOf(up, v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {across.ticks.map((v) => (
          <g key={v}>
            <path d={`M${xOf(across, v)},${base}v4`} stroke="currentColor" />
            <text x={xOf(across, v)} y={base + 17} textAnchor="middle">
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={15}>
          {names[1]}
        </text>
        <text x={right} y={height - 9} textAnchor="end">
          {names[0]}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** The hand's push along one stroke: a curve up to the valve's opening, then level. */
function pushOf(rig: Rig): Point[] {
  const { opens } = figures(rig);
  const ways = Array.from({ length: 41 }, (_, k) => (opens * k) / 40);
  return [...ways, 1].map((way): Point => [way * rig.stroke_cm, moment(rig, way).force_n]);
}

/** The push over the piston's way, quick and slow; the area under the chosen one is the work, the dot where the piston stands. */
export function ForceChart({ rig, at }: { rig: Rig; at: PistonAt }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.bicyclepump.chart.${key}`, o);
  const shown = figures(rig);
  const across = axisTo(rig.stroke_cm);
  const up = axisTo(shown.force_n);
  const curves: Record<Manner, Point[]> = {
    quick: pushOf({ ...rig, manner: "quick" }),
    slow: pushOf({ ...rig, manner: "slow" }),
  };
  const area: Point[] = [...curves[rig.manner], [rig.stroke_cm, 0]];
  const colour = rig.manner === "quick" ? hue(0) : hue(1);
  return (
    <>
      <Chart across={across} up={up} label={t("experiments.bicyclepump.view_force")} names={[c("way"), c("force")]}>
        <polygon points={lineOf(across, up, area)} fill={colour} fillOpacity={0.18} />
        <polyline points={lineOf(across, up, curves.quick)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <polyline
          points={lineOf(across, up, curves.slow)}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2.4}
          strokeDasharray={DASH}
        />
        {at.down && (
          <circle
            cx={xOf(across, at.way * rig.stroke_cm)}
            cy={yOf(up, moment(rig, at.way).force_n)}
            r={5}
            fill={colour}
            stroke="currentColor"
          />
        )}
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)}>{c("quick", { work: workText(shown.quick_j, locale) })}</Key>
        <Key stroke={hue(1)} dash={DASH}>
          {c("slow", { work: workText(shown.slow_j, locale) })}
        </Key>
      </p>
    </>
  );
}

/** The heat chart's axes: the tyre's overpressure, bar, and the air's temperature, °C. */
const PRESSURES: Axis = { most: BAR[1], ticks: [0, 2, 4, 6, 8, 10, 12] };
const DEGREES: Axis = { most: 350, ticks: [0, 100, 200, 300] };

/** How hot a stroke's air gets over the tyre's pressure, quick and slow; the dot is the pressure set above. */
export function HeatChart({ rig }: { rig: Rig }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bicyclepump.chart.${key}`);
  const heatAt = (bar: number, manner: Manner) => figures({ ...rig, bar, manner }).hot_c;
  const quick = Array.from({ length: 47 }, (_, k): Point => {
    const bar = BAR[0] + k / 4;
    return [bar, heatAt(bar, "quick")];
  });
  const slow = BAR.map((bar): Point => [bar, heatAt(bar, "slow")]);
  return (
    <>
      <Chart
        across={PRESSURES}
        up={DEGREES}
        label={t("experiments.bicyclepump.view_heat")}
        names={[c("bar"), c("celsius")]}
      >
        <polyline points={lineOf(PRESSURES, DEGREES, quick)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <polyline
          points={lineOf(PRESSURES, DEGREES, slow)}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2.4}
          strokeDasharray={DASH}
        />
        <circle
          cx={xOf(PRESSURES, rig.bar)}
          cy={yOf(DEGREES, figures(rig).hot_c)}
          r={5}
          fill={rig.manner === "quick" ? hue(0) : hue(1)}
          stroke="currentColor"
        />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)}>{c("quick_line")}</Key>
        <Key stroke={hue(1)} dash={DASH}>
          {c("slow_line")}
        </Key>
      </p>
    </>
  );
}
