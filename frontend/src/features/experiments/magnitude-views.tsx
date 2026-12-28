/**
 * The drawings of the page of the magnitudes: `QuakeView`, `OftenChart` and `StepView`.
 *
 * Apart from `magnitude-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `magnitude-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/magnitude.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { asEnergy, times, words } from "./magnitude-units";
import { COUNTED, COUNTED_YEARS, figures, quake, type Setup } from "./simulate/magnitude";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the drawing compares: the energies as areas, or the swings of a seismograph. */
export type Shown = "energy" | "swing";

const FIRST_HUE = 1;
const SECOND_HUE = 0;

/** The two quakes side by side: their columns' middles, the ground the squares stand on, the largest square, the smallest one still seen, and the
 *  smallest that is ruled into the other: 4.74 at two steps apart, as the caption says. */
const VIEW = { width: 360, height: 250, x: [95, 265], base: 188, side: 150, least: 2, cell: 4.7 } as const;
/** The seismograph's traces: their middle line, the largest swing, half their width. */
const TRACE = { y: 110, swing: 76, half: 76, steps: 240 } as const;

/** One quake's square, its area its energy; the weaker one's squares ruled into it where they are large enough to count. */
function EnergySquare({ x, side, cell, hue }: { x: number; side: number; cell: number; hue: string }) {
  const drawn = Math.max(VIEW.least, side);
  const left = x - drawn / 2;
  const lines =
    cell >= VIEW.cell && cell < side ? Array.from({ length: Math.floor(side / cell) }, (_, i) => (i + 1) * cell) : [];
  return (
    <>
      <rect x={left} y={VIEW.base - drawn} width={drawn} height={drawn} fill={hue} fillOpacity={0.35} stroke={hue} />
      <path
        d={lines
          .filter((at) => at < side)
          .map(
            (at) => `M${(left + at).toFixed(2)} ${VIEW.base}v${-drawn}M${left} ${(VIEW.base - at).toFixed(2)}h${drawn}`,
          )
          .join("")}
        stroke={hue}
        strokeWidth={0.8}
      />
    </>
  );
}

/** A seismograph's trace: one shape for every quake, only as high as its swing. */
function trace(x: number, swing: number): string {
  return Array.from({ length: TRACE.steps + 1 }, (_, i) => {
    const s = i / TRACE.steps;
    const height = Math.sin(12.5 * Math.PI * s) * (s / 0.2) * Math.exp(1 - s / 0.2);
    return `${(x + (2 * s - 1) * TRACE.half).toFixed(2)},${(TRACE.y - swing * height).toFixed(2)}`;
  }).join(" ");
}

/** The two quakes side by side, to one scale: as squares whose areas are the energies, or as a seismograph's swings. */
export function QuakeView({ setup, shown }: { setup: Setup; shown: Shown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = figures(setup);
  const strongest = Math.max(setup.first, setup.second);
  const weaker = Math.min(now.first.energy_j, now.second.energy_j);
  const most = Math.max(now.first.energy_j, now.second.energy_j);
  const side = (energy: number) => VIEW.side * Math.sqrt(energy / most);
  const quakes = [
    { name: "first", magnitude: setup.first, energy: now.first.energy_j, x: VIEW.x[0], colour: hue(FIRST_HUE) },
    { name: "second", magnitude: setup.second, energy: now.second.energy_j, x: VIEW.x[1], colour: hue(SECOND_HUE) },
  ];
  const p = (key: string, values?: Record<string, string>) => t(`experiments.magnitude.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={p(`view_${shown}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown === "energy" && (
        <line x1={12} y1={VIEW.base} x2={VIEW.width - 12} y2={VIEW.base} stroke="currentColor" strokeOpacity={0.5} />
      )}
      {quakes.map(({ name, magnitude, energy, x, colour }) => (
        <g key={name}>
          {shown === "energy" ? (
            <EnergySquare x={x} side={side(energy)} cell={side(weaker)} hue={colour} />
          ) : (
            <polyline
              points={trace(x, TRACE.swing * (magnitude === strongest ? 1 : 1 / now.swing_ratio))}
              fill="none"
              stroke={colour}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          )}
          <g textAnchor="middle" className="fill-current">
            <text x={x} y={VIEW.base + 22} fontSize={14} fontWeight={700}>
              {p(`quake.${name}`, { magnitude: formatNumber(magnitude, 1, locale) })}
            </text>
            <text x={x} y={VIEW.base + 42} fontSize={13}>
              {shown === "energy"
                ? words(asEnergy(energy), locale)
                : p("quake.swing", { times: times(magnitude === strongest ? now.swing_ratio : 1, locale) })}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame in its own units, its magnitudes, and its quakes a year as powers of ten. */
const CHART = { width: 360, height: 214, left: 56, right: 348, top: 30, base: 168, x: [3.7, 9.7], y: [-3, 5] } as const;

/** How many quakes a year are at least so strong: the law as a line, the USGS's counts as dots, the two quakes marked. */
export function OftenChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (m: number) => CHART.left + ((m - CHART.x[0]) / (CHART.x[1] - CHART.x[0])) * (CHART.right - CHART.left);
  const y = (count: number) =>
    CHART.base - ((Math.log10(count) - CHART.y[0]) / (CHART.y[1] - CHART.y[0])) * (CHART.base - CHART.top);
  const law = (m: number) => y(quake(m).per_year);
  const marks = [
    { name: "A", magnitude: setup.first, colour: hue(FIRST_HUE), dx: 10, dy: -7 },
    { name: "B", magnitude: setup.second, colour: hue(SECOND_HUE), dx: -10, dy: 17 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.magnitude.view_often")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[10_000, 100, 1, 0.01].map((count) => (
        <g key={count}>
          <line
            x1={CHART.left}
            y1={y(count)}
            x2={CHART.right}
            y2={y(count)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 6} y={y(count) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatSig(count, locale)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[
        { from: 4, to: 5, dash: "4 4" },
        { from: 5, to: 8, dash: undefined },
        { from: 8, to: 9.5, dash: "4 4" },
      ].map(({ from, to, dash }) => (
        <line
          key={from}
          x1={x(from)}
          y1={law(from)}
          x2={x(to)}
          y2={law(to)}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray={dash}
        />
      ))}
      {COUNTED.map(([magnitude, count]) => (
        <circle key={magnitude} cx={x(magnitude)} cy={y(count / COUNTED_YEARS)} r={3.5} className="fill-current" />
      ))}
      {marks.map(({ name, magnitude, colour, dx, dy }) => (
        <g key={name}>
          <circle cx={x(magnitude)} cy={law(magnitude)} r={6.5} fill="none" stroke={colour} strokeWidth={3} />
          <text
            x={x(magnitude) + dx}
            y={law(magnitude) + dy}
            fontSize={13}
            fontWeight={700}
            textAnchor={dx > 0 ? "start" : "end"}
            className="fill-current"
          >
            {name}
          </text>
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        <text x={8} y={17}>
          {t("experiments.magnitude.chart.axis_often")}
        </text>
        {[4, 5, 6, 7, 8, 9].map((magnitude) => (
          <text key={magnitude} x={x(magnitude)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(magnitude, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {t("experiments.magnitude.chart.axis_magnitude")}
        </text>
      </g>
    </svg>
  );
}

/** The two faults as slabs: the smaller one's width and slip, how far back it is drawn, and where both stand. */
const SLABS = {
  width: 360,
  height: 196,
  wide: 40,
  slip: 12,
  back: 0.35,
  base: 112,
  x: [40, 176],
  text: [68, 256],
} as const;

/** One step up as slabs: length, width and slip each grow by the root of ten, so the fault's area tenfold and the slab 31.6-fold. */
export function StepView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const steps = [
    { magnitude: 7, scale: 1, x: SLABS.x[0], text: SLABS.text[0], colour: hue(SECOND_HUE) },
    {
      magnitude: 8,
      scale: figures({ first: 8, second: 7 }).slip_ratio,
      x: SLABS.x[1],
      text: SLABS.text[1],
      colour: hue(FIRST_HUE),
    },
  ];
  const w = (key: string, values: Record<string, string>) => t(`experiments.magnitude.step.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SLABS.width} ${SLABS.height}`}
      role="img"
      aria-label={t("experiments.magnitude.view_step")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {steps.map(({ magnitude, scale, x, text, colour }) => {
        const [wide, high, back] = [SLABS.wide * scale, SLABS.slip * scale, SLABS.wide * SLABS.back * scale];
        const { area_m2, slip_m } = quake(magnitude);
        return (
          <g key={magnitude}>
            <g fill={colour} stroke={colour} strokeLinejoin="round">
              <rect x={x} y={SLABS.base - high} width={wide} height={high} fillOpacity={0.6} />
              <path d={`M${x} ${SLABS.base - high}l${back} ${-back}h${wide}l${-back} ${back}Z`} fillOpacity={0.25} />
              <path d={`M${x + wide} ${SLABS.base}v${-high}l${back} ${-back}v${high}Z`} fillOpacity={0.45} />
            </g>
            <g fontSize={13} textAnchor="middle" className="fill-current">
              <text x={text} y={SLABS.base + 24} fontSize={14} fontWeight={700}>
                {w("magnitude", { magnitude: formatNumber(magnitude, 0, locale) })}
              </text>
              <text x={text} y={SLABS.base + 46}>
                {w("area", { area: formatSig(area_m2 / 1e6, locale, 2) })}
              </text>
              <text x={text} y={SLABS.base + 66}>
                {w("slip", { slip: formatSig(slip_m, locale, 2) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
