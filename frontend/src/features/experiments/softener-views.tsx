/**
 * The drawings of the page of lime swapped for salt: `ColumnView`, `RunChart`, `TrickView`.
 *
 * Apart from `softener-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `softener-sections.tsx` the text below it. Every share drawn is the port's (`simulate/softener.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELLS, FULL, PARTS, brineRun, heldBy, type Course, type Softener } from "./simulate/softener";
import { STAGE, VIEW_FRAME } from "./stage";

export type Phase = "water" | "brine";

const LIME_HUE = 4;
const SODIUM_HUE = 1;

/** The column in its own units: the glass, the beads' grid, the pipes, and where the words stand. */
const TUBE = { width: 400, height: 300, left: 28, right: 152, top: 48, bottom: 242, words: 172 } as const;
const GRID = { columns: 12, rows: 18, pitch: 10, radius: 4.3, x: 35, y: 59 } as const;
const PIPE = { left: 80, right: 100, drops: 5, pitch: 10 } as const;

/** Every bead with its slice and the share of lime from which it is drawn as holding lime, scattered over its row. */
const BEADS = Array.from({ length: GRID.columns * GRID.rows }, (_, k) => {
  const column = k % GRID.columns;
  const row = Math.floor(k / GRID.columns);
  return {
    x: GRID.x + column * GRID.pitch,
    y: GRID.y + row * GRID.pitch,
    slice: Math.floor(((row + 0.5) / GRID.rows) * CELLS),
    turnsAt: (((column * 7 + row * 5) % GRID.columns) + 0.5) / GRID.columns,
  };
});

/** Drops running down a pipe from `top`, the first `lime` share of them carrying lime. */
function Drops({ top, lime, part }: { top: number; lime: number; part: number }) {
  const hue = useChartHue();
  const length = PIPE.drops * PIPE.pitch;
  return (
    <g aria-hidden>
      {Array.from({ length: PIPE.drops }, (_, k) => (
        <circle
          key={k}
          cx={(PIPE.left + PIPE.right) / 2}
          cy={top + ((k * PIPE.pitch + part * 4) % length)}
          r={3}
          fill={hue((k + 0.5) / PIPE.drops < lime ? LIME_HUE : SODIUM_HUE)}
        />
      ))}
    </g>
  );
}

/**
 * The column from the side: water or brine comes in at the top and leaves below; every bead is drawn in the colour of what
 * it holds, lime or sodium, as many of each in a row as its slice's share says.
 */
export function ColumnView({
  softener,
  phase,
  beads,
  out,
  part,
}: {
  softener: Softener;
  phase: Phase;
  beads: readonly number[];
  out: number;
  part: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.softener.play.${key}`, o);
  const water = phase === "water";
  const inside = water
    ? p("in_water", { hard: formatNumber(softener.hardness_fh, 0, locale) })
    : p("in_brine", { strong: formatNumber(softener.brine_g_l, 0, locale) });
  const below = water ? p("out_water", { hard: formatNumber(out * softener.hardness_fh, 1, locale) }) : p("out_brine");
  const line = { x: TUBE.words, fontSize: 13, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${TUBE.width} ${TUBE.height}`}
      role="img"
      aria-label={t("experiments.softener.view_column")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[PIPE.left, PIPE.right].map((x) => (
        <g key={x} stroke="currentColor" strokeWidth={2}>
          <line x1={x} y1={0} x2={x} y2={TUBE.top} />
          <line x1={x} y1={TUBE.bottom} x2={x} y2={TUBE.height} />
        </g>
      ))}
      <rect
        x={TUBE.left}
        y={TUBE.top}
        width={TUBE.right - TUBE.left}
        height={TUBE.bottom - TUBE.top}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <Drops top={-4} lime={water ? 1 : 0} part={part} />
      {BEADS.map(({ x, y, slice, turnsAt }) => (
        <circle
          key={`${x},${y}`}
          cx={x}
          cy={y}
          r={GRID.radius}
          fill={hue(beads[slice] > turnsAt ? LIME_HUE : SODIUM_HUE)}
        />
      ))}
      <Drops top={TUBE.bottom + 6} lime={out} part={part} />
      <text {...line} y={24}>
        {inside}
      </text>
      <circle cx={TUBE.words + 6} cy={92} r={6} fill={hue(LIME_HUE)} />
      <text {...line} x={TUBE.words + 20} y={97}>
        {p("holds_lime")}
      </text>
      <circle cx={TUBE.words + 6} cy={118} r={6} fill={hue(SODIUM_HUE)} />
      <text {...line} x={TUBE.words + 20} y={123}>
        {p("holds_sodium")}
      </text>
      <text {...line} y={168}>
        {p(water ? "swap_water_in" : "swap_brine_in")}
      </text>
      <text {...line} y={186}>
        {p(water ? "swap_water_out" : "swap_brine_out")}
      </text>
      <text {...line} y={280}>
        {below}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 180, left: 38, right: 308, top: 30, base: 146 } as const;

/**
 * One run as a curve: with water the hardness that leaves over the litres (the breakthrough), with brine the places that
 * still hold lime over the grams of salt. The way so far is drawn strong, the rest of the run faint.
 */
export function RunChart({
  softener,
  phase,
  course,
  part,
}: {
  softener: Softener;
  phase: Phase;
  course: Course;
  part: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.softener.chart.${key}`, o);
  const water = phase === "water";
  const highest = water ? softener.hardness_fh : 100;
  const values = water ? course.out.map((x) => x * highest) : course.beads.map((row) => 100 * heldBy(row));
  const x = (k: number) => CHART.left + (k / PARTS) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / (1.12 * highest)) * (CHART.base - CHART.top);
  const line = (from: number, to: number) =>
    values
      .slice(from, to + 1)
      .map((v, k) => `${x(from + k).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
  const color = hue(LIME_HUE);
  const end = water
    ? c("axis_litres", { end: formatNumber(course.litres, 0, locale) })
    : c("axis_salt", { end: formatNumber(softener.salt_g, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.softener.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(highest)}
        x2={CHART.right}
        y2={y(highest)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <polyline points={line(part, PARTS)} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={2} />
      <polyline points={line(0, part)} fill="none" stroke={color} strokeWidth={2.5} />
      <circle cx={x(part)} cy={y(values[part])} r={4.5} fill={color} />
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c(water ? "axis_hardness" : "axis_held")}
      </text>
      <text x={CHART.left - 5} y={y(highest) + 4} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(highest, 0, locale)}
      </text>
      <text x={CHART.left - 5} y={CHART.base + 4} fontSize={11} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.base + 20} fontSize={11} textAnchor="end" className="fill-current">
        {end}
      </text>
    </svg>
  );
}

/** The trick's chart: the strengths it is worked out at, evenly spaced on a logarithmic track, and the three it names. */
const TRICK = { weakest: 2, strongest: 300, points: 24 } as const;
const NAMED = [2, 10, 100] as const;

const freedBy = (softener: Softener, brine_g_l: number) => {
  const run = brineRun({ ...softener, brine_g_l }, FULL).beads;
  return 100 * (1 - heldBy(run[run.length - 1]));
};

/** What the same salt frees of full beads, dissolved in much water (left) or in little (right). */
export function TrickView({ softener }: { softener: Softener }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { curve, named } = useMemo(() => {
    const strengths = Array.from(
      { length: TRICK.points + 1 },
      (_, k) => TRICK.weakest * (TRICK.strongest / TRICK.weakest) ** (k / TRICK.points),
    ).map((g) => Math.min(TRICK.strongest, g));
    const at = (g: number) => ({ g, freed: freedBy(softener, g) });
    return { curve: strengths.map(at), named: NAMED.map(at) };
  }, [softener]);
  const x = (g: number) =>
    CHART.left + (Math.log(g / TRICK.weakest) / Math.log(TRICK.strongest / TRICK.weakest)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (share / 112) * (CHART.base - CHART.top);
  const color = hue(SODIUM_HUE);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height + 14}`}
      role="img"
      aria-label={t("experiments.softener.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline
        points={curve.map(({ g, freed }) => `${x(g).toFixed(1)},${y(freed).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
      />
      {named.map(({ g, freed }) => (
        <g key={g}>
          <circle cx={x(g)} cy={y(freed)} r={4.5} fill={color} />
          <text x={x(g) + 8} y={y(freed) + 15} fontSize={11} className="fill-current">
            {`${formatNumber(freed, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[...NAMED, TRICK.strongest].map((g) => (
        <text key={g} x={x(g)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(g, 0, locale)}
        </text>
      ))}
      <text x={6} y={14} fontSize={11} className="fill-current">
        {t("experiments.softener.trick.axis_freed")}
      </text>
      {[0, 100].map((share) => (
        <text key={share} x={CHART.left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {share}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.softener.trick.axis_strength")}
      </text>
    </svg>
  );
}
