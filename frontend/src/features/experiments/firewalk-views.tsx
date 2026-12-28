/**
 * The drawings of the page on embers underfoot: `BedsView`, `ProfileChart` and `HeatChart`.
 *
 * Apart from `firewalk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `firewalk-sections.tsx` the text below it, and this file the drawings. Every number and every colour of the cuts is the port's
 * (`simulate/firewalk.ts`); the feet and the beds above them only say what lies on what.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bedOf, figures, profileC, SKIN_C, type FirewalkFigures, type Setup, type Touch } from "./simulate/firewalk";
import { STAGE, VIEW_FRAME } from "./stage";

const EMBER_HUE = 1;
const BLOCK_HUE = 0;
const BLOCK_DASH = "7 4";
const NBSP = "\u00a0";

type Rgb = readonly [number, number, number];
/** The cuts' colours, °C, as a thermal camera shows them: the darker, the cooler. */
const COLOURS: readonly (readonly [number, Rgb])[] = [
  [SKIN_C, [38, 44, 96]],
  [100, [116, 36, 118]],
  [250, [204, 62, 72]],
  [420, [244, 142, 40]],
  [600, [255, 226, 130]],
];

function colourOf(celsius: number): string {
  const c = Math.min(COLOURS[COLOURS.length - 1][0], Math.max(SKIN_C, celsius));
  const k = Math.max(
    1,
    COLOURS.findIndex(([at]) => c <= at),
  );
  const [low, from] = COLOURS[k - 1];
  const [high, to] = COLOURS[k];
  const mixed = from.map((part, i) => Math.round(part + ((to[i] - part) * (c - low)) / (high - low)));
  return `rgb(${mixed.join(", ")})`;
}

const VIEW = { width: 360, height: 372 } as const;
/** The columns' middles; the ground the feet stand on; the cut's top, its half width and how many units a millimetre takes. */
const COLUMN = { ember: 90, block: 270 } as const;
const GROUND = 100;
const CUT = { top: 134, half: 62, per_mm: 32, skin_mm: 1.5, bed_mm: 3, layers_a_mm: 10 } as const;
const SURFACE = CUT.top + CUT.skin_mm * CUT.per_mm;
const CUT_FOOT = SURFACE + CUT.bed_mm * CUT.per_mm;
/** The layers a cut is drawn in, each by the depth of its middle, mm: the skin's from 1.5 down to naught, then the bed's. */
const LAYERS = Array.from(
  { length: (CUT.skin_mm + CUT.bed_mm) * CUT.layers_a_mm },
  (_, k) => CUT.skin_mm - (k + 0.5) / CUT.layers_a_mm,
);
/** The lumps of the ember bed: their middles from the column's and the ground's, and their radii. */
const LUMPS = [
  [-52, 9, 9],
  [-35, 8, 8],
  [-19, 9, 9],
  [-2, 8, 8],
  [15, 9, 9],
  [32, 8, 8],
  [49, 9, 9],
] as const;
/** A foot from the side, heel left, its sole's middle at naught. */
const FOOT = "M-34,0 C-41,-4 -40,-17 -32,-21 L-32,-45 H-11 L-9,-25 C4,-19 20,-14 33,-11 C43,-9 43,0 35,0 Z";

const degrees = (value: number, locale: string) => `${formatNumber(value, 0, locale)}${NBSP}°C`;

/** One bed with the foot over it, and below it the cut through skin and bed where they touch, in the colours of their temperatures. */
function Column({
  setup,
  touch,
  embers,
  now_s,
}: {
  setup: Setup;
  touch: Touch;
  embers: boolean;
  /** The time since the foot came down; naught while it still hangs over the bed. */
  now_s: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.firewalk.${key}`);
  const middle = embers ? COLUMN.ember : COLUMN.block;
  const bed = bedOf(setup, embers);
  const down = now_s > 0;
  const glow = colourOf(setup.bed_c);
  const left = middle - CUT.half;
  return (
    <g textAnchor="middle">
      <text x={middle} y={18} fontSize={15} fontWeight={700} className="fill-current">
        {w(embers ? "play.embers" : `play.blocks.${setup.block}`)}
      </text>
      <text x={middle} y={36} fontSize={13} className="fill-current">
        {degrees(setup.bed_c, locale)}
      </text>
      <path
        d={FOOT}
        transform={`translate(${middle} ${down ? GROUND : GROUND - 7})`}
        fill="rgb(222,170,138)"
        stroke="currentColor"
      />
      {embers ? (
        LUMPS.map(([x, y, r]) => (
          <circle key={x} cx={middle + x} cy={GROUND + y} r={r} fill={glow} stroke="currentColor" strokeWidth={0.75} />
        ))
      ) : (
        <rect x={middle - 61} y={GROUND} width={122} height={18} fill={glow} stroke="currentColor" />
      )}
      <path
        d={`M${middle - 4},${GROUND + 4} L${left},${CUT.top} M${middle + 4},${GROUND + 4} L${left + 2 * CUT.half},${CUT.top}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {LAYERS.map((depth_mm, k) => (
        <rect
          key={depth_mm}
          x={left}
          y={CUT.top + (k * CUT.per_mm) / CUT.layers_a_mm}
          width={2 * CUT.half}
          // A little over the next one, or hairlines show between them.
          height={CUT.per_mm / CUT.layers_a_mm + (k < LAYERS.length - 1 ? 0.6 : 0)}
          fill={colourOf(profileC(bed, setup.bed_c, depth_mm / 1000, now_s))}
        />
      ))}
      <line x1={left} y1={SURFACE} x2={left + 2 * CUT.half} y2={SURFACE} stroke="white" strokeWidth={1.5} />
      <rect
        x={left}
        y={CUT.top}
        width={2 * CUT.half}
        height={CUT_FOOT - CUT.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <text x={middle} y={297} fontSize={13} className="fill-current">
        {w("scene.surface")}
      </text>
      <text x={middle} y={316} fontSize={17} fontWeight={700} className="fill-current">
        {down ? degrees(touch.contact_c, locale) : degrees(SKIN_C, locale)}
      </text>
    </g>
  );
}

/** Between the cuts: which part is skin, and how long a millimetre is. */
function Between() {
  const { t } = useTranslation();
  const middle = VIEW.width / 2;
  const top = SURFACE + CUT.per_mm;
  return (
    <g textAnchor="middle">
      <text x={middle} y={(CUT.top + SURFACE) / 2 + 4} fontSize={13} className="fill-current">
        {t("experiments.firewalk.scene.skin")}
      </text>
      <path
        d={`M${middle - 5},${top} h10 M${middle},${top} v${CUT.per_mm} M${middle - 5},${top + CUT.per_mm} h10`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={middle} y={top + CUT.per_mm + 16} fontSize={12} className="fill-current">
        {`1${NBSP}mm`}
      </text>
    </g>
  );
}

const SCALE = { left: 60, right: 300, y: 330, high: 11, steps: 60 } as const;
const scaleX = (c: number) => SCALE.left + ((SCALE.right - SCALE.left) * (c - SKIN_C)) / (600 - SKIN_C);

/** What the colours mean, °C. */
function ColourScale() {
  const locale = useLocale();
  const wide = (SCALE.right - SCALE.left) / SCALE.steps;
  return (
    <g textAnchor="middle">
      {Array.from({ length: SCALE.steps }, (_, k) => (
        <rect
          key={k}
          x={SCALE.left + k * wide}
          y={SCALE.y}
          width={wide + (k < SCALE.steps - 1 ? 0.6 : 0)}
          height={SCALE.high}
          fill={colourOf(SKIN_C + ((k + 0.5) * (600 - SKIN_C)) / SCALE.steps)}
        />
      ))}
      {[SKIN_C, 200, 400, 600].map((c) => (
        <text key={c} x={scaleX(c)} y={SCALE.y + SCALE.high + 16} fontSize={12} className="fill-current">
          {degrees(c, locale)}
        </text>
      ))}
    </g>
  );
}

/** A foot on embers and one on a block as hot, with a cut through skin and bed where they touch. */
export function BedsView({ setup, now_s, shown }: { setup: Setup; now_s: number; shown: FirewalkFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.firewalk.view_beds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column setup={setup} touch={shown.ember} embers now_s={now_s} />
      <Column setup={setup} touch={shown.block} embers={false} now_s={now_s} />
      <Between />
      <ColourScale />
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 46, right: 344, top: 44, foot: 212 } as const;

interface Axis {
  ends: readonly [number, number];
  ticks: readonly number[];
  text: (value: number) => string;
}

const chartX = ([low, high]: readonly [number, number], v: number) =>
  CHART.left + ((CHART.right - CHART.left) * (v - low)) / (high - low);
const chartY = (most: number, v: number) => CHART.foot - ((CHART.foot - CHART.top) * v) / most;

/** A chart of both beds: its axes with their ticks, the two names, and what is drawn in it. */
function Chart({
  label,
  block,
  across,
  up,
  axis,
  children,
}: {
  label: string;
  block: string;
  across: Axis;
  up: Axis;
  axis: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const names = [
    { x: 14, text: t("experiments.firewalk.play.embers"), colour: hue(EMBER_HUE), dash: undefined },
    { x: 190, text: block, colour: hue(BLOCK_HUE), dash: BLOCK_DASH },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {names.map(({ x, text, colour, dash }) => (
        <g key={x}>
          <line x1={x} y1={18} x2={x + 26} y2={18} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
          <text x={x + 33} y={22} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {up.ticks.map((value) => (
        <g key={value}>
          <line
            x1={CHART.left}
            y1={chartY(up.ends[1], value)}
            x2={CHART.right}
            y2={chartY(up.ends[1], value)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text
            x={CHART.left - 6}
            y={chartY(up.ends[1], value) + 4}
            fontSize={13}
            textAnchor="end"
            className="fill-current"
          >
            {up.text(value)}
          </text>
        </g>
      ))}
      {across.ticks.map((value) => (
        <g key={value}>
          <line
            x1={chartX(across.ends, value)}
            y1={CHART.foot}
            x2={chartX(across.ends, value)}
            y2={CHART.foot + 5}
            stroke="currentColor"
          />
          <text
            x={chartX(across.ends, value)}
            y={CHART.foot + 19}
            fontSize={13}
            textAnchor="middle"
            className="fill-current"
          >
            {across.text(value)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={12.5}
        textAnchor="middle"
        className="fill-current"
      >
        {axis}
      </text>
      {children}
    </svg>
  );
}

const DEPTHS_MM: readonly [number, number] = [-CUT.bed_mm, CUT.skin_mm];
const MOST_C = 600;
/** Every fiftieth of a millimetre, the surface among them. */
const DEPTH_GRID = Array.from({ length: 226 }, (_, k) => (k - 150) / 50);

/** The temperature on both sides of where they touch: left in the bed, right in the skin. */
export function ProfileChart({ setup, now_s }: { setup: Setup; now_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.firewalk.${key}`);
  const line = (embers: boolean) => {
    const bed = bedOf(setup, embers);
    return DEPTH_GRID.map((mm) => {
      const c = profileC(bed, setup.bed_c, mm / 1000, now_s);
      return `${chartX(DEPTHS_MM, mm).toFixed(1)},${chartY(MOST_C, c).toFixed(1)}`;
    }).join(" ");
  };
  const surface = chartX(DEPTHS_MM, 0);
  return (
    <Chart
      label={w("view_profile")}
      block={w(`play.blocks.${setup.block}`)}
      across={{ ends: DEPTHS_MM, ticks: [-3, -2, -1, 0, 1], text: (v) => formatNumber(Math.abs(v), 0, locale) }}
      up={{ ends: [0, MOST_C], ticks: [0, 200, 400, 600], text: (v) => formatNumber(v, 0, locale) }}
      axis={w("scene.axis_depth")}
    >
      <line x1={surface} y1={CHART.top} x2={surface} y2={CHART.foot} stroke="currentColor" strokeOpacity={0.6} />
      <polyline
        points={line(false)}
        fill="none"
        stroke={hue(BLOCK_HUE)}
        strokeWidth={3}
        strokeDasharray={BLOCK_DASH}
        strokeLinejoin="round"
      />
      <polyline points={line(true)} fill="none" stroke={hue(EMBER_HUE)} strokeWidth={3} strokeLinejoin="round" />
    </Chart>
  );
}

/** The steps between two ticks of the heat's axis, J/cm²: the finest that divides it into five at most. */
const TICK_STEPS = [2, 5, 10, 20, 50] as const;
/** The step in shares, closer together at its start, where the curves are steepest. */
const SHARES = Array.from({ length: 41 }, (_, k) => (k / 40) ** 2);

/** The heat that has gone into the skin over the step, and when the block has given as much as the embers in all of it. */
export function HeatChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.firewalk.${key}`);
  const course = SHARES.map((share) => ({ share, at: figures(setup, share * setup.step_s) }));
  const end = course[course.length - 1].at;
  const most = (1.05 * end.block.heat_j_m2) / 1e4;
  const between = TICK_STEPS.find((s) => most / s <= 5) ?? 50;
  const line = (which: "ember" | "block") =>
    course
      .map(({ share, at }) => {
        const y = chartY(most, at[which].heat_j_m2 / 1e4);
        return `${chartX([0, 1], share).toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  const level = chartY(most, end.ember.heat_j_m2 / 1e4);
  return (
    <Chart
      label={w("view_heat")}
      block={w(`play.blocks.${setup.block}`)}
      across={{
        ends: [0, 1],
        ticks: [0, 0.5, 1],
        text: (v) => formatNumber(v * 1000 * setup.step_s, 0, locale),
      }}
      up={{
        ends: [0, most],
        ticks: Array.from({ length: Math.floor(most / between) + 1 }, (_, k) => k * between),
        text: (v) => formatNumber(v, 0, locale),
      }}
      axis={w("scene.axis_time")}
    >
      <polyline
        points={line("block")}
        fill="none"
        stroke={hue(BLOCK_HUE)}
        strokeWidth={3}
        strokeDasharray={BLOCK_DASH}
      />
      <polyline points={line("ember")} fill="none" stroke={hue(EMBER_HUE)} strokeWidth={3} />
      <line
        x1={CHART.left}
        y1={level}
        x2={CHART.right}
        y2={level}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="2 3"
      />
      <circle cx={chartX([0, 1], end.same_s / setup.step_s)} cy={level} r={4.5} fill={hue(BLOCK_HUE)} stroke="white" />
    </Chart>
  );
}
