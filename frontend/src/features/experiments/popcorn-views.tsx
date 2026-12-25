/**
 * The drawings of the kernel as a boiler: `KernelView`, `PressureChart`, `GrowthView`, `MoistureChart`.
 *
 * `popcorn-page.tsx` holds the state and the play, `popcorn-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/popcorn.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AIR_PA,
  BAR_PA,
  HULL_BAR,
  kernelPa,
  MOISTURE_PCT,
  POPPED,
  popsC,
  waterPa,
  type Kernel,
  type KernelFigures,
} from "./simulate/popcorn";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const HOT_HUE = 4;
const HULL_HUE = 1;
/** Corn's own colour, the same in light and dark. */
const CORN = "#d99a1c";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The scene in its own units: the kernel's middle and its half length, the thermometer and the pressure's column. */
const SCENE = { width: 460, height: 270, cx: 226, cy: 146, r: 34, therm: 48, column: 418, top: 44, foot: 216 };
/** What the thermometer and the column reach, °C and bar. */
const THERM_C = [20, 260] as const;
const TOP_BAR = 16;

/** Drops in a disc of radius 1, by the golden angle, in a scattered order. */
const DROPS = Array.from({ length: 44 }, (_, k) => {
  const at = (k * 17) % 44;
  const r = Math.sqrt((at + 0.5) / 44);
  return [r * Math.cos(at * 2.4), r * Math.sin(at * 2.4)] as const;
});

/** The flake's lobes, places and radii in shares of its own radius: all of it lies in a disc of radius 1. */
const LOBES = [
  [0, 0, 0.5],
  [0.55, 0.05, 0.42],
  [0.3, 0.5, 0.4],
  [-0.25, 0.56, 0.36],
  [-0.58, 0.12, 0.4],
  [-0.36, -0.46, 0.4],
  [0.2, -0.56, 0.38],
  [0.5, -0.42, 0.32],
] as const;

/** The thermometer on the left, its reading over it. */
function Thermometer({ temp, label }: { temp: number; label: string }) {
  const hue = useChartHue();
  const { therm: x, top, foot } = SCENE;
  const share = clamp((temp - THERM_C[0]) / (THERM_C[1] - THERM_C[0]), 0, 1);
  const level = foot - share * (foot - top);
  return (
    <g>
      <rect x={x - 7} y={top} width={14} height={foot - top + 8} rx={7} fill="none" stroke="currentColor" />
      <rect x={x - 3} y={level} width={6} height={foot - level + 6} fill={hue(HOT_HUE)} />
      <circle cx={x} cy={foot + 14} r={12} fill={hue(HOT_HUE)} stroke="currentColor" />
      <text x={x} y={top - 14} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The pressure inside on the right, as a column, with a mark where the hull gives way. */
function PressureColumn({
  inside,
  holds,
  label,
  hull,
}: {
  inside: number;
  holds: number;
  label: string;
  hull: string;
}) {
  const hue = useChartHue();
  const { column: x, top, foot } = SCENE;
  const y = (bar: number) => foot - (clamp(bar, 0, TOP_BAR) / TOP_BAR) * (foot - top);
  return (
    <g>
      <rect x={x - 11} y={top} width={22} height={foot - top} fill="none" stroke="currentColor" />
      <rect x={x - 10} y={y(inside)} width={20} height={foot - y(inside)} fill={hue(WATER_HUE)} />
      <line x1={x - 18} x2={x + 18} y1={y(holds)} y2={y(holds)} stroke={hue(HULL_HUE)} strokeWidth={3} />
      <text x={x - 23} y={y(holds) + 4} fontSize={12} textAnchor="end" className="fill-current">
        {hull}
      </text>
      <text x={x} y={top - 14} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The whole or cracked kernel, cut open: hull, starch and the drops of water in it, the push on the hull as arrows. */
function ShutKernel({ kernel, load, steaming }: { kernel: Kernel; load: number; steaming: boolean }) {
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const shell = `M${cx},${cy + r + 6} C${cx - r * 0.7},${cy + r} ${cx - r - 8},${cy - r * 0.2} ${cx - r * 0.7},${cy - r * 0.8} C${cx - r * 0.3},${cy - r - 5} ${cx + r * 0.3},${cy - r - 5} ${cx + r * 0.7},${cy - r * 0.8} C${cx + r + 8},${cy - r * 0.2} ${cx + r * 0.7},${cy + r} ${cx},${cy + r + 6} Z`;
  const long = 24 * (load / TOP_BAR);
  return (
    <g>
      <path d={shell} fill={CORN} fillOpacity={0.35} stroke={CORN} strokeWidth={5} />
      {DROPS.slice(0, Math.round(2 * kernel.moisture_pct)).map(([x, y], k) => (
        <circle key={k} cx={cx + 0.62 * r * x} cy={cy - 3 + 0.72 * r * y} r={1.9} fill={hue(WATER_HUE)} />
      ))}
      {long > 0.5 &&
        Array.from({ length: 8 }, (_, k) => {
          const a = ((k + 0.5) * Math.PI) / 4;
          const [ux, uy] = [Math.cos(a), Math.sin(a)];
          const from = r + 9;
          const to = from + 5 + long;
          const tip = `${cx + to * ux},${cy + to * uy}`;
          const side = (s: number) => `${cx + (to - 6) * ux - s * 4 * uy},${cy + (to - 6) * uy + s * 4 * ux}`;
          return (
            <g key={k} stroke={hue(WATER_HUE)} strokeWidth={2.4} fill="none">
              <line x1={cx + from * ux} y1={cy + from * uy} x2={cx + to * ux} y2={cy + to * uy} />
              <polyline points={`${side(1)} ${tip} ${side(-1)}`} />
            </g>
          );
        })}
      {kernel.hull === "cracked" && (
        <polyline
          points={`${cx + 12},${cy - r - 5} ${cx + 17},${cy - r + 8} ${cx + 9},${cy - r + 15} ${cx + 16},${cy - r + 26}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
        />
      )}
      {steaming && <Steam x={cx + 14} y={cy - r - 10} spread={9} />}
    </g>
  );
}

/** Three wisps of steam rising from a place. */
function Steam({ x, y, spread }: { x: number; y: number; spread: number }) {
  const hue = useChartHue();
  return (
    <g fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} strokeLinecap="round">
      {[-1, 0, 1].map((k) => (
        <path key={k} d={`M${x + k * spread},${y} q5,-8 0,-16 q-5,-8 0,-16`} />
      ))}
    </g>
  );
}

/** The flake, grown `share` of the way from the kernel's size to its own, the hull's shards in its middle. */
function Flake({ times, share }: { times: number; share: number }) {
  const { cx, cy, r } = SCENE;
  const size = r * Math.cbrt(1 + (times - 1) * share);
  const lobe = ([x, y, s]: readonly [number, number, number]) => ({
    cx: cx + x * size,
    cy: cy + y * size,
    r: s * size,
  });
  return (
    <g>
      {LOBES.map((at, k) => (
        <circle key={k} {...lobe(at)} fill="#fff8e6" stroke="#b98a3a" strokeWidth={2} />
      ))}
      {LOBES.map((at, k) => {
        const place = lobe(at);
        return <circle key={k} {...place} r={place.r - 2} fill="#fff8e6" />;
      })}
      <path
        d={`M${cx - 0.2 * size},${cy + 0.12 * size} q${0.12 * size},${0.2 * size} ${0.34 * size},${0.06 * size} q${-0.14 * size},${0.02 * size} ${-0.34 * size},${-0.06 * size} Z`}
        fill={CORN}
        stroke={CORN}
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The kernel cut open in the hot air, with its thermometer and the pressure inside; once it has popped, the flake in
 * the same scale. `share` is how far the flake has opened, from 0 to 1.
 */
export function KernelView({ kernel, shown, share }: { kernel: Kernel; shown: KernelFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string) => t(`experiments.popcorn.view.${key}`);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.popcorn.view_kernel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Thermometer temp={shown.temp_c} label={`${n(shown.temp_c, 0)} °C`} />
      <PressureColumn
        inside={shown.inside_pa / BAR_PA}
        holds={AIR_PA / BAR_PA + (kernel.hull === "whole" ? kernel.hull_bar : 0)}
        label={`${n(shown.inside_pa / BAR_PA, 1)} bar`}
        hull={v("hull")}
      />
      {shown.popped ? (
        <Flake times={shown.flake_growth} share={share} />
      ) : (
        <ShutKernel kernel={kernel} load={shown.load_bar} steaming={kernel.hull === "cracked" && shown.temp_c >= 100} />
      )}
      <text x={SCENE.therm} y={SCENE.height - 12} fontSize={12} textAnchor="middle" className="fill-current">
        {v("kernel")}
      </text>
      <text x={SCENE.column} y={SCENE.height - 12} fontSize={12} textAnchor="middle" className="fill-current">
        {v("inside")}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 340, height: 200, left: 34, right: 326, base: 166, top: 26 };

/** A chart's axes with its marks, what goes up over the left one and what goes along under the other. */
function Axes({
  x,
  y,
  along,
  up,
  marksX,
  marksY,
}: {
  x: (v: number) => number;
  y: (v: number) => number;
  along: string;
  up: string;
  marksX: readonly number[];
  marksY: readonly number[];
}) {
  return (
    <g fontSize={10} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {marksX.map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={CHART.base} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(v)} y={CHART.base + 15} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      {marksY.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 4} x2={CHART.left} y1={y(v)} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 6} y={y(v) + 3} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
      <text x={6} y={13}>
        {up}
      </text>
    </g>
  );
}

const TEMPS = Array.from({ length: 121 }, (_, k) => 20 + 2 * k);

/**
 * The steam's pressure over the temperature: over free water (dashed) and in this kernel, the hull's line, and where the
 * kernel is now. In an open or cracked kernel the pressure stays the air's.
 */
export function PressureChart({ kernel, shown }: { kernel: Kernel; shown: KernelFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (c: number) => CHART.left + ((c - 20) / 240) * (CHART.right - CHART.left);
  const y = (bar: number) => CHART.base - (bar / TOP_BAR) * (CHART.base - CHART.top);
  const path = (pa: (c: number) => number) =>
    TEMPS.map((c) => [c, Math.max(AIR_PA, pa(c)) / BAR_PA] as const)
      .filter(([, bar]) => bar <= TOP_BAR)
      .map(([c, bar]) => `${x(c).toFixed(1)},${y(bar).toFixed(1)}`)
      .join(" ");
  const cracked = kernel.hull === "cracked";
  const hull = y(AIR_PA / BAR_PA + kernel.hull_bar);
  const now = { cx: x(Math.max(20, shown.temp_c)), cy: y(shown.inside_pa / BAR_PA) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.popcorn.view_pressure")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={x}
        y={y}
        along={t("experiments.popcorn.chart.along")}
        up={t("experiments.popcorn.chart.up")}
        marksX={[20, 100, 180, 260]}
        marksY={[1, 5, 10, 15]}
      />
      <polyline points={path(waterPa)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <polyline
        points={path((c) => (cracked ? AIR_PA : kernelPa(kernel.moisture_pct, c)))}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
      />
      {!cracked && (
        <>
          <line x1={CHART.left} x2={CHART.right} y1={hull} y2={hull} stroke={hue(HULL_HUE)} strokeWidth={2} />
          <text x={CHART.left + 6} y={hull - 8} fontSize={10} className="fill-current">
            {t("experiments.popcorn.chart.hull")}
          </text>
        </>
      )}
      {shown.popped && (
        <line
          x1={now.cx}
          x2={now.cx}
          y1={hull}
          y2={now.cy}
          stroke={hue(HOT_HUE)}
          strokeWidth={2}
          strokeDasharray="2 3"
        />
      )}
      <circle {...now} r={5} fill={hue(HOT_HUE)} />
    </svg>
  );
}

/** The trick's bars in their own units. */
const BARS = { width: 340, height: 176, left: 10, long: 260, first: 24, step: 40, thick: 13 };

/** How many kernels each would fill: the steam already there, the flake as measured, all the water made to steam. */
export function GrowthView({ shown }: { shown: KernelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "one", times: 1, colour: CORN },
    { key: "steam", times: shown.steam_growth, colour: hue(HOT_HUE) },
    { key: "flake", times: shown.flake_growth, colour: hue(HULL_HUE) },
    { key: "water", times: shown.water_growth, colour: hue(WATER_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.popcorn.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, times, colour }, k) => {
        const y = BARS.first + k * BARS.step;
        const long = (BARS.long * times) / shown.water_growth;
        return (
          <g key={key} fontSize={11} className="fill-current">
            <text x={BARS.left} y={y - 6}>
              {t(`experiments.popcorn.growth.${key}`)}
            </text>
            <rect x={BARS.left} y={y} width={long} height={BARS.thick} fill={colour} />
            <text x={BARS.left + long + 5} y={y + 10.5} fontWeight={600}>
              {formatNumber(times, times < 10 && times !== 1 ? 1 : 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const MOISTURES = Array.from(
  { length: 81 },
  (_, k) => MOISTURE_PCT[0] + (k * (MOISTURE_PCT[1] - MOISTURE_PCT[0])) / 80,
);

/** Where kernels with the page's hull pop over their water, and where they popped when measured, with the scatter. */
export function MoistureChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [low, high] = [165, 265];
  const x = (pct: number) => CHART.left + (pct / 24) * (CHART.right - CHART.left);
  const y = (c: number) => CHART.base - ((c - low) / (high - low)) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.popcorn.view_moisture")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={x}
        y={y}
        along={t("experiments.popcorn.moisture.along")}
        up={t("experiments.popcorn.moisture.up")}
        marksX={[0, 5, 10, 15, 20]}
        marksY={[180, 200, 220, 240, 260]}
      />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(200)}
        y2={y(200)}
        stroke={hue(HOT_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <text x={CHART.right} y={y(200) - 4} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.popcorn.moisture.air")}
      </text>
      <polyline
        points={MOISTURES.map((m) => `${x(m).toFixed(1)},${y(popsC(m, HULL_BAR)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
      />
      {POPPED.map(([dry, c, scatter]) => {
        const at = x((100 * dry) / (100 + dry));
        return (
          <g key={dry} stroke="currentColor">
            <line x1={at} x2={at} y1={y(c - scatter)} y2={y(c + scatter)} strokeWidth={1.5} />
            <circle cx={at} cy={y(c)} r={3.5} className="fill-current" />
          </g>
        );
      })}
    </svg>
  );
}
