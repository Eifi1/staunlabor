/**
 * The drawings of the page of the soap bubbles as metal: `RaftView`, `PushChart`, `CopperChart`.
 *
 * Apart from `bubbleraft-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `bubbleraft-sections.tsx` the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/bubbleraft.ts`), but the measured band.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DENSEST,
  FEWEST,
  FOREIGN,
  SOFTEST,
  STIFFEST,
  copper,
  crossing,
  figures,
  type Raft,
  type RaftFigures,
} from "./simulate/bubbleraft";
import { STAGE, VIEW_FRAME } from "./stage";

const BUBBLE_HUE = 2;
const CLIMB_HUE = 4;
const FOREIGN_HUE = 1;
/** Dislocations are told a square micrometre: 10¹² a square metre is one. */
export const PER_UM2 = 1e12;

/** Words on a line stay readable: the ground behind them, drawn first. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The raft in its own units: the lower rows' first bubble, a bubble's width and radius, the rows' distance. */
const SCENE = { width: 560, height: 236, x: 22, y: 146, wide: 20, r: 9.3, row: 17.32 } as const;
const LOWER = 26;
const LOWER_ROWS = 3;
const UPPER_ROWS = 4;
/** Every second row stands half a bubble aside. */
const aside = (row: number) => (row % 2 === 1 ? SCENE.wide / 2 : 0);

/** How far a bubble is out of the next valley: 0 in it, 1 on the hill between two. */
const climbed = (u: number) => 2 * Math.abs(u - Math.round(u));
/** How much higher a bubble sits when it climbs over the row below, touching it: naught in a valley. */
const lifted = (u: number) => SCENE.wide * Math.sqrt(1 - (0.5 - climbed(u) / 2) ** 2) - SCENE.row;

/** The rows that stay: `LOWER` bubbles each; with a foreign one, the one the gap comes to is drawn dark. */
function LowerRows({ foreign }: { foreign: boolean }) {
  const hue = useChartHue();
  return (
    <g stroke={hue(BUBBLE_HUE)}>
      {Array.from({ length: LOWER_ROWS * LOWER }, (_, n) => {
        const [row, i] = [Math.floor(n / LOWER), n % LOWER];
        const dark = foreign && row === 0 && i === FOREIGN;
        return (
          <circle
            key={n}
            cx={SCENE.x + aside(row) + i * SCENE.wide}
            cy={SCENE.y + row * SCENE.row}
            r={SCENE.r}
            fill={hue(dark ? FOREIGN_HUE : BUBBLE_HUE)}
            fillOpacity={dark ? 0.9 : 0.08}
            strokeOpacity={0.6}
          />
        );
      })}
    </g>
  );
}

/** The rows that are pushed: the lowest is the model's, the ones above it move with it. */
function UpperRows({ row }: { row: readonly number[] }) {
  const hue = useChartHue();
  return (
    <g stroke={hue(BUBBLE_HUE)}>
      {row.flatMap((u, i) =>
        Array.from({ length: UPPER_ROWS }, (_, up) => (
          <circle
            key={`${i}-${up}`}
            cx={(SCENE.x + SCENE.wide / 2 - aside(up) + (i + u) * SCENE.wide).toFixed(2)}
            cy={(SCENE.y - (up + 1) * SCENE.row - lifted(u)).toFixed(2)}
            r={SCENE.r}
            fill={hue(up === 0 && climbed(u) > 0.1 ? CLIMB_HUE : BUBBLE_HUE)}
            fillOpacity={up === 0 ? 0.2 + 0.7 * climbed(u) : 0.2}
          />
        )),
      )}
    </g>
  );
}

/**
 * The raft from above: three rows that stay, four that are pushed to the right, the bubbles on their way over the row
 * below coloured; where the gap is (below, a triangle), the push as an arrow, and the foreign bubble dark.
 */
export function RaftView({ raft, row }: { raft: Raft; row: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bubbleraft.scene.${key}`, o);
  const gap = row[0] < 0.5 && row[row.length - 1] >= 0.5 ? crossing(row, 0.5) : null;
  const gapX = gap === null ? 0 : SCENE.x + (gap + 1) * SCENE.wide;
  const foot = SCENE.y + (LOWER_ROWS - 1) * SCENE.row + SCENE.r;
  const tip = 34 + raft.push_percent * 1.2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bubbleraft.view_raft")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={22} fontSize={14} className="fill-current">
        {p("push", { push: formatNumber(raft.push_percent, 1, locale) })}
      </text>
      {raft.push_percent > 0 && (
        <path
          d={`M14,38 H${tip.toFixed(1)} m-8,-6 l8,6 l-8,6`}
          stroke={hue(CLIMB_HUE)}
          strokeWidth={3}
          strokeLinejoin="round"
          fill="none"
        />
      )}
      <LowerRows foreign={raft.row === "foreign"} />
      <UpperRows row={row} />
      {gap !== null && (
        <g>
          <path d={`M${gapX.toFixed(1)},${foot + 4} l6,10 h-12 Z`} fill={hue(CLIMB_HUE)} />
          <text
            x={Math.min(SCENE.width - 50, Math.max(50, gapX)).toFixed(1)}
            y={foot + 28}
            fontSize={14}
            textAnchor="middle"
            className="fill-current"
          >
            {p("gap")}
          </text>
        </g>
      )}
      {raft.row === "foreign" && (
        <g>
          <circle cx={SCENE.width - 20} cy={18} r={6} fill={hue(FOREIGN_HUE)} fillOpacity={0.9} />
          <text x={SCENE.width - 32} y={23} fontSize={14} textAnchor="end" className="fill-current">
            {p("foreign")}
          </text>
        </g>
      )}
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 320, height: 176, left: 48, right: 302, top: 28, base: 138 } as const;

/** A chart's axes with their ticks and names; the grid's lines are the ticks' of the upright axis. */
function Axes({
  across,
  up,
  nameAcross,
  nameUp,
}: {
  across: { at: number; label: string }[];
  up: { at: number; label: string }[];
  nameAcross: string;
  nameUp: string;
}) {
  const { left, right, top, base, height } = CHART;
  return (
    <g fontSize={9}>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {across.map(({ at, label }) => (
        <g key={label}>
          <line x1={at} y1={base} x2={at} y2={base + 3} stroke="currentColor" />
          <text x={at} y={base + 13} textAnchor="middle" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      {up.map(({ at, label }) => (
        <g key={label}>
          <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={0.15} />
          <text x={left - 4} y={at + 3} textAnchor="end" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      <text x={right} y={height - 7} textAnchor="end" className="fill-current">
        {nameAcross}
      </text>
      <text x={4} y={12} className="fill-current">
        {nameUp}
      </text>
    </g>
  );
}

/** The push chart's upright axis, percent by powers of ten. */
const LEAST = 0.1;
const MARKS = [0.1, 1, 10, 100] as const;
const CURVE_POINTS = 57;

/**
 * The push at which a row with a gap slips, over how firmly the bubbles hold together, by powers of ten: the curve, a
 * dot for the raft on the page (with a foreign bubble right above the curve), and the perfect row's 100 % dashed.
 */
export function PushChart({ raft, shown }: { raft: Raft; shown: RaftFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bubbleraft.chart.${key}`);
  const { left, right, top, base } = CHART;
  const x = (k: number) => left + ((k - SOFTEST) / (STIFFEST - SOFTEST)) * (right - left);
  const y = (percent: number) => base - (Math.log10(percent / LEAST) / Math.log10(100 / LEAST)) * (base - top);
  const curve = useMemo(
    () =>
      Array.from({ length: CURVE_POINTS }, (_, n) => {
        const stiffness = SOFTEST + ((STIFFEST - SOFTEST) * n) / (CURVE_POINTS - 1);
        const free: Raft = { row: "gap", stiffness, push_percent: 0, foreign_percent: 50, per_m2: PER_UM2 };
        return { stiffness, percent: figures(free).needed_percent };
      }),
    [],
  );
  const dot = { x: x(raft.stiffness), y: y(shown.needed_percent) };
  const late = raft.stiffness > 6;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bubbleraft.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[1, 2, 4, 6, 8].map((k) => ({ at: x(k), label: String(k) }))}
        up={MARKS.map((m) => ({ at: y(m), label: `${formatNumber(m, m < 1 ? 1 : 0, locale)}\u00a0%` }))}
        nameAcross={c("axis_stiffness")}
        nameUp={c("axis_push")}
      />
      <line x1={left} y1={y(100)} x2={right} y2={y(100)} stroke={hue(FOREIGN_HUE)} strokeDasharray="4 3" />
      <text x={right} y={y(100) + 11} fontSize={9} textAnchor="end" className="fill-current">
        {c("perfect")}
      </text>
      <polyline
        points={curve.map((q) => `${x(q.stiffness).toFixed(1)},${y(q.percent).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BUBBLE_HUE)}
        strokeWidth={2}
      />
      <circle cx={dot.x} cy={dot.y} r={4.5} fill={hue(CLIMB_HUE)} />
      {raft.row !== "perfect" && (
        <text
          x={dot.x + (late ? -7 : 7)}
          y={dot.y + (late ? 12 : -5)}
          fontSize={10}
          fontWeight={600}
          textAnchor={late ? "end" : "start"}
          className="fill-current"
          {...HALO}
        >
          {`${formatNumber(shown.needed_percent, 2, locale)}\u00a0%`}
        </text>
      )}
    </svg>
  );
}

/** What metals were measured to begin to slip at (Wikipedia, "Dislocation": "in the range of 0.5 to 10 MPa"). */
const MEASURED_PA = { least: 0.5e6, most: 10e6 } as const;
/** The copper chart's upright axis, Pa by powers of ten, and its marks. */
const PRESSURE = { least: 1e5, most: 1e11 } as const;

/** A shear stress in GPa from one GPa on, below it in MPa. */
export const stressUnit = (pa: number) =>
  pa >= 1e9
    ? ({ unit: "GPa", value: pa / 1e9, digits: 2 } as const)
    : ({ unit: "MPa", value: pa / 1e6, digits: pa < 1e7 ? 1 : 0 } as const);

/**
 * Copper's resistance to slipping over how many dislocations it holds, both by powers of ten: Taylor's line, a dot for
 * the number set, the perfect crystal's strength dashed, and the band in which metals were measured to begin to slip.
 */
export function CopperChart({ perM2 }: { perM2: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bubbleraft.copper.${key}`);
  const { left, right, top, base } = CHART;
  const x = (density: number) => left + (Math.log10(density / FEWEST) / Math.log10(DENSEST / FEWEST)) * (right - left);
  const y = (pa: number) =>
    base - (Math.log10(pa / PRESSURE.least) / Math.log10(PRESSURE.most / PRESSURE.least)) * (base - top);
  const now = copper(perM2);
  const { unit, value, digits } = stressUnit(now.strength_pa);
  const dot = { x: x(perM2), y: y(now.strength_pa) };
  const early = dot.x < left + 60;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bubbleraft.view_copper")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={y(MEASURED_PA.most)}
        width={right - left}
        height={y(MEASURED_PA.least) - y(MEASURED_PA.most)}
        fill={hue(BUBBLE_HUE)}
        fillOpacity={0.15}
      />
      <Axes
        across={[0.01, 1, 100, 10_000].map((n) => ({
          at: x(n * PER_UM2),
          label: formatNumber(n, n < 1 ? 2 : 0, locale),
        }))}
        up={[
          { at: y(1e6), label: "1\u00a0MPa" },
          { at: y(1e8), label: "100\u00a0MPa" },
          { at: y(1e10), label: "10\u00a0GPa" },
        ]}
        nameAcross={c("axis_density")}
        nameUp={c("axis_strength")}
      />
      <text x={right - 3} y={y(1e6) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("measured")}
      </text>
      <line
        x1={left}
        y1={y(now.ideal_pa)}
        x2={right}
        y2={y(now.ideal_pa)}
        stroke={hue(FOREIGN_HUE)}
        strokeDasharray="4 3"
      />
      <text x={left + 4} y={y(now.ideal_pa) + 12} fontSize={9} className="fill-current">
        {c("perfect")}
      </text>
      <line
        x1={x(FEWEST)}
        y1={y(copper(FEWEST).strength_pa)}
        x2={x(DENSEST)}
        y2={y(copper(DENSEST).strength_pa)}
        stroke={hue(CLIMB_HUE)}
        strokeWidth={2}
      />
      <circle cx={dot.x} cy={dot.y} r={4.5} fill={hue(CLIMB_HUE)} />
      <text
        x={dot.x + (early ? 2 : -5)}
        y={dot.y - (early ? 14 : 8)}
        fontSize={10}
        fontWeight={600}
        textAnchor={early ? "start" : "end"}
        className="fill-current"
        {...HALO}
      >
        {`${formatNumber(value, digits, locale)}\u00a0${unit}`}
      </text>
    </svg>
  );
}
