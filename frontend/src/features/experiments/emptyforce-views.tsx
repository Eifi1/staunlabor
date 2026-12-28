/**
 * The drawings of the two mirrors in empty space: `MirrorView`, `ForceChart`, `TrickView`, and how a pressure and a gap are written.
 *
 * The page (`emptyforce-page.tsx`) holds the state and the play, `emptyforce-sections.tsx` the text below it, and this file the drawings.
 * Forces, weights and shares are the port's (`simulate/emptyforce.ts`); the waves are drawn as they would fit, at a pace of our own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AIR_PA,
  GAP_NM,
  kept,
  OPTICAL,
  perfectPa,
  THICK_UM,
  type ForceFigures,
  type Setup,
} from "./simulate/emptyforce";
import { STAGE, VIEW_FRAME } from "./stage";

const FORCE_HUE = 0;
const WEIGHT_HUE = 4;
const WAVE_HUES = [1, 2, 3] as const;
const METAL_HUES = { aluminium: 2, gold: 1 } as const;

const PREFIXES = [
  ["k", 1e3],
  ["", 1],
  ["m", 1e-3],
  ["µ", 1e-6],
  ["n", 1e-9],
] as const;

/** A value in the unit that leaves it between 1 and 1000, with the digits that make it three figures. */
export function scaled(value: number, unit: string): { value: number; unit: string; digits: number } {
  const [prefix, size] = PREFIXES.find(([, s]) => value >= s) ?? PREFIXES[PREFIXES.length - 1];
  const shown = value / size;
  return { value: shown, unit: `${prefix}${unit}`, digits: shown < 10 ? 2 : shown < 100 ? 1 : 0 };
}

export function pressureText(pa: number, locale: string): string {
  const { value, unit, digits } = scaled(pa, "Pa");
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

export function gapText(nm: number, locale: string): string {
  return nm < 1000 ? `${formatSig(nm, locale)}\u00a0nm` : `${formatSig(nm / 1000, locale)}\u00a0µm`;
}

/** Whether the force carries the lower mirror; within half a per cent the two are as good as equal. */
export type Carried = "falls" | "just" | "holds";
export function carried(times: number): Carried {
  if (Math.abs(times - 1) < 0.005) return "just";
  return times > 1 ? "holds" : "falls";
}

/** The scene in its own units: the mirrors from `left` to `right`, the upper one's underside at `under`. */
const SCENE = { width: 400, height: 300, left: 62, right: 318, under: 64, floor: 292 };
/** The gap and the lower mirror's thickness as drawn, both on a logarithmic scale. */
const GAP_PX = [24, 120] as const;
const THICK_PX = [8, 32] as const;
/** The three longest waves that fit, where they stand and how far they swing. */
const WAVES = [
  { halves: 1, x: 122, swing: 20 },
  { halves: 2, x: 190, swing: 15 },
  { halves: 3, x: 256, swing: 11 },
] as const;
/** The wave outside, half as long again as the longest that fits. */
const OUTSIDE = { x: 34, swing: 15, gaps: 3 };
/** Turns a second of the longest wave that fits, as drawn. */
const TURNS_S = 0.35;

const between = (value: number, [low, high]: readonly [number, number], [from, to]: readonly [number, number]) =>
  from + (Math.log(value / low) / Math.log(high / low)) * (to - from);

const pathOf = (row: readonly (readonly [number, number])[]) =>
  `M${row.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")}`;

/** The waves in the gap, and beside the mirrors one too long for it. */
function Waves({ gap, clock }: { gap: number; clock: number }) {
  const hue = useChartHue();
  const { under, height } = SCENE;
  const turn = 2 * Math.PI * TURNS_S * clock;
  const outside = Array.from({ length: 95 }, (_, i) => {
    const y = 8 + (i / 94) * (height - 16);
    const phase = (2 * Math.PI * (y - under)) / (OUTSIDE.gaps * gap) - (2 / OUTSIDE.gaps) * turn;
    return [OUTSIDE.x + OUTSIDE.swing * Math.sin(phase), y] as const;
  });
  return (
    <g fill="none" strokeWidth={2} aria-hidden="true">
      <path d={pathOf(outside)} stroke="currentColor" strokeOpacity={0.6} />
      {WAVES.map(({ halves, x, swing }, k) => {
        const now = swing * Math.cos(halves * turn);
        const row = Array.from({ length: 41 }, (_, i) => {
          const share = i / 40;
          return [x + now * Math.sin(halves * Math.PI * share), under + share * gap] as const;
        });
        return <path key={halves} d={pathOf(row)} stroke={hue(WAVE_HUES[k])} />;
      })}
    </g>
  );
}

/** An arrow under the lower mirror, up or down, a step longer for every tenfold, with its name and its value. */
function Arrow({
  x,
  bottom,
  up,
  pa,
  colour,
  name,
}: {
  x: number;
  bottom: number;
  up: boolean;
  pa: number;
  colour: string;
  name: string;
}) {
  const locale = useLocale();
  const near = bottom + 6;
  const far = near + 10 + 7 * (Math.log10(pa) + 4.9);
  const [tip, tail, back] = up ? [near, far, 1] : [far, near, -1];
  return (
    <g>
      <line x1={x} y1={tail} x2={x} y2={tip + back * 4} stroke={colour} strokeWidth={3} />
      <path d={`M${x},${tip} L${x - 6},${tip + back * 8} L${x + 6},${tip + back * 8} Z`} fill={colour} />
      <text x={x + 12} y={bottom + 17} fontSize={12} className="fill-current">
        {name}
      </text>
      <text x={x + 12} y={bottom + 32} fontSize={12} className="fill-current">
        {pressureText(pa, locale)}
      </text>
    </g>
  );
}

/**
 * The two mirrors from the side: the upper one fixed, the lower one under it, between them the three longest waves that fit and beside
 * them one that does not; under the lower mirror the force that draws it up and its weight, and two props where the force is too weak.
 */
export function MirrorView({ setup, shown, clock }: { setup: Setup; shown: ForceFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, under, floor } = SCENE;
  const gap = between(setup.gap_nm, GAP_NM, GAP_PX);
  const thick = between(setup.thick_um, THICK_UM, THICK_PX);
  const bottom = under + gap + thick;
  const w = (key: string) => t(`experiments.emptyforce.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.emptyforce.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Waves gap={gap} clock={clock} />
      <g className="fill-current">
        <rect x={left} y={36} width={right - left} height={under - 36} />
        <rect x={left} y={under + gap} width={right - left} height={thick} />
        <rect x={(left + right) / 2 - 7} y={0} width={14} height={36} />
      </g>
      {carried(shown.times) === "falls" && (
        <path
          d={`M${left + 10},${bottom} V${floor} M${right - 10},${bottom} V${floor} M${left - 6},${floor} H${right + 6}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
        />
      )}
      <path
        d={`M${right + 6},${under} h10 M${right + 6},${under + gap} h10 M${right + 11},${under} v${gap}`}
        stroke="currentColor"
        fill="none"
      />
      <text x={right + 20} y={under + gap / 2 + 4} fontSize={12} className="fill-current">
        {gapText(setup.gap_nm, locale)}
      </text>
      <Arrow x={96} bottom={bottom} up pa={shown.pressure_pa} colour={hue(FORCE_HUE)} name={w("force")} />
      <Arrow x={204} bottom={bottom} up={false} pa={shown.weight_pa} colour={hue(WEIGHT_HUE)} name={w("weight")} />
    </svg>
  );
}

/** The charts' frame, in their own units; both run over the page's gaps, logarithmically. */
const CHART = { width: 320, height: 216, left: 58, right: 308, top: 24, base: 174 };
const across = (nm: number) => between(nm, GAP_NM, [CHART.left, CHART.right]);
const GAPS = Array.from({ length: 73 }, (_, i) => GAP_NM[0] * (GAP_NM[1] / GAP_NM[0]) ** (i / 72));
/** The force chart's height, as powers of ten of a pascal. */
const POWERS = [-5, 5.5] as const;
const upPa = (pa: number) =>
  CHART.base - ((Math.log10(pa) - POWERS[0]) / (POWERS[1] - POWERS[0])) * (CHART.base - CHART.top);
/** Where the force between parallel plates has been measured, nm (Bressi and others). */
const MEASURED_NM = [500, 3000] as const;

/** A chart's axes with their marks, and what they count. */
function Axes({ marksY, axisY }: { marksY: readonly (readonly [number, string])[]; axisY: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[10, 100, 1000].map((nm) => (
        <g key={nm}>
          <line x1={across(nm)} y1={CHART.base} x2={across(nm)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={across(nm)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(nm, 0, locale)}
          </text>
        </g>
      ))}
      {marksY.map(([y, says]) => (
        <g key={says}>
          <line x1={CHART.left - 4} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 7} y={y + 4} textAnchor="end">
            {says}
          </text>
        </g>
      ))}
      <text x={6} y={13}>
        {axisY}
      </text>
      <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
        {t("experiments.emptyforce.chart.axis_gap")}
      </text>
    </g>
  );
}

/** The force by the gap, both logarithmic: perfect mirrors dashed, the chosen ones drawn through, the air's pressure and the lower
 *  mirror's weight as level lines, and tinted where plates have been measured. */
export function ForceChart({ setup, shown }: { setup: Setup; shown: ForceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.emptyforce.chart.${key}`);
  const [from, to] = MEASURED_NM.map(across);
  const perfect = GAPS.map((nm) => [across(nm), upPa(perfectPa(nm))] as const);
  const chosen = GAPS.map((nm) => [across(nm), upPa(perfectPa(nm) * kept(setup.mirror, nm))] as const);
  const [air, weight] = [upPa(AIR_PA), upPa(shown.weight_pa)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.emptyforce.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={from}
        y={CHART.top}
        width={to - from}
        height={CHART.base - CHART.top}
        fill={hue(FORCE_HUE)}
        opacity={0.12}
      />
      <Axes
        marksY={(
          [
            [1e5, "100\u00a0kPa"],
            [1e2, "100\u00a0Pa"],
            [1e-1, "100\u00a0mPa"],
            [1e-4, "100\u00a0µPa"],
          ] as const
        ).map(([pa, says]) => [upPa(pa), says] as const)}
        axisY={w("axis_force")}
      />
      <line x1={CHART.left} y1={air} x2={CHART.right} y2={air} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={CHART.left} y1={weight} x2={CHART.right} y2={weight} stroke={hue(WEIGHT_HUE)} strokeWidth={1.5} />
      <path d={pathOf(perfect)} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="4 3" />
      <path d={pathOf(chosen)} fill="none" stroke={hue(FORCE_HUE)} strokeWidth={2} />
      <circle cx={across(setup.gap_nm)} cy={upPa(shown.pressure_pa)} r={4.5} fill={hue(FORCE_HUE)} />
      <g fontSize={11} textAnchor="end" className="fill-current">
        <text x={CHART.right} y={air + 13}>
          {w("air")}
        </text>
        <text x={CHART.right} y={weight - 5}>
          {w("weight")}
        </text>
      </g>
    </svg>
  );
}

/** The share of the perfect mirrors' force that two metals keep, by the gap: the model's curves, and as dots what measured optical data
 *  give at three gaps. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const up = (share: number) => CHART.base - share * (CHART.base - CHART.top - 8);
  const metals = [
    { metal: "aluminium", at: 90, dx: -4, dy: -10, anchor: "end" },
    { metal: "gold", at: 210, dx: 4, dy: 18, anchor: "start" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.emptyforce.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        marksY={[0, 0.5, 1].map((share) => [up(share), `${formatNumber(100 * share, 0, locale)}\u00a0%`] as const)}
        axisY={t("experiments.emptyforce.trick.axis_kept")}
      />
      <line x1={CHART.left} y1={up(1)} x2={CHART.right} y2={up(1)} stroke="currentColor" strokeDasharray="4 3" />
      {metals.map(({ metal, at, dx, dy, anchor }) => (
        <g key={metal}>
          <path
            d={pathOf(GAPS.map((nm) => [across(nm), up(kept(metal, nm))] as const))}
            fill="none"
            stroke={hue(METAL_HUES[metal])}
            strokeWidth={2}
          />
          {OPTICAL[metal].map(([nm, share]) => (
            <circle key={nm} cx={across(nm)} cy={up(share)} r={3.5} fill={hue(METAL_HUES[metal])} />
          ))}
          <text
            x={across(at) + dx}
            y={up(kept(metal, at)) + dy}
            fontSize={11}
            textAnchor={anchor}
            className="fill-current"
          >
            {t(`experiments.emptyforce.mirrors.${metal}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
