/**
 * The drawings of the page of the seam of liquid steel: `SceneView`, `PaceChart`.
 *
 * Apart from `welding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `welding-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/welding.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import { screen } from "./simulate/glow";
import {
  ALTERS_C,
  figures,
  LEAST_A,
  MELTS_C,
  MOST_A,
  paces,
  pool,
  section,
  THICKEST_MM,
  THINNEST_MM,
  type Setup,
  type WeldingFigures,
} from "./simulate/welding";
import { STAGE, VIEW_FRAME } from "./stage";

/** The piece of joint that is welded, mm. */
export const SEAM_MM = 60;

/** The band of good paces and the reader's own wear these hues. */
const BAND_HUE = 2;
const NOW_HUE = 3;
/** The colour steel glows in as it melts. */
const HOT = css(screen({ temperature_k: MELTS_C + 273.15, law: "planck" }));

/** The scene in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 322, left: 10, wide: 340 };
/** From above: where the view stands, its scale and where the seam begins in it. */
const ABOVE = { y: 24, height: 88, perMm: 5, start: 20 };
/** The cut: where it stands, and how tall the plate may be drawn. */
const CUT = { y: 146, plate: 140, foot: 30 };
/** A plate thinner than this is drawn to the same scale as one of so many mm: the seam still fits across. */
const SCALED_MM = 6;
const STEPS = 12;

type Points = readonly (readonly [number, number])[];
const line = (points: Points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** An outline from its breadths: down one side and up the other. */
const mirrored = (halves: Points, at: (along: number, aside: number) => [number, number]) =>
  line([
    ...halves.map(([along, breadth]) => at(along, breadth / 2)),
    ...[...halves].reverse().map(([along, breadth]) => at(along, -breadth / 2)),
  ]);

/** The two plates from above: the joint, the pool under the arc, and the seam (or the gap) it leaves. */
function FromAbove({
  setup,
  shown,
  mm,
  done,
}: {
  setup: Setup;
  shown: WeldingFigures;
  mm: number | null;
  done: boolean;
}) {
  const { y, height, perMm, start } = ABOVE;
  // Finely, or the round front of a very long pool becomes a gable.
  const liquid = useMemo(() => pool(setup, 8 * STEPS), [setup]);
  const middle = height / 2;
  const at = start + (mm ?? 0) * perMm;
  const strip = (breadth: number) => ({ y: middle - (breadth * perMm) / 2, height: breadth * perMm });
  const fell = shown.outcome === "falls";
  // The strip has its full breadth from where the pool is broadest, a little behind the arc.
  const [broadest] = liquid.reduce((most, each) => (each[1] > most[1] ? each : most));
  const length = done ? at - start : Math.max(0, at + broadest * perMm - start);
  return (
    <svg x={SCENE.left} y={y} width={SCENE.wide} height={height} data-testid="above">
      <rect width={SCENE.wide} height={height} className="fill-current" fillOpacity={0.12} />
      <line x1={0} y1={middle} x2={SCENE.wide} y2={middle} stroke="currentColor" strokeWidth={1.5} />
      {mm !== null && (
        <>
          <rect
            x={start}
            width={length}
            {...strip(shown.top_mm + 2 * shown.altered_mm)}
            className="fill-current"
            fillOpacity={0.16}
          />
          <rect x={start} width={length} {...strip(shown.top_mm)} fill="var(--bg-surface-2)" />
          <rect x={start} width={length} {...strip(shown.top_mm)} className="fill-current" fillOpacity={0.45} />
          {!done && (
            <polygon
              points={mirrored(liquid, (ahead, aside) => [Math.max(start, at + ahead * perMm), middle + aside * perMm])}
              fill={HOT}
            />
          )}
          {fell && (
            <rect
              data-testid="gap"
              x={start}
              width={length}
              {...strip(shown.root_mm)}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
            />
          )}
          {!done && <circle cx={at} cy={middle} r={5} fill="#fff" stroke="currentColor" strokeWidth={1.5} />}
        </>
      )}
      <rect width={SCENE.wide} height={height} fill="none" stroke="currentColor" />
    </svg>
  );
}

/** The cut across the joint: what melted, what the heat altered, and how broad the liquid's skin holds at the foot. */
function Across({
  setup,
  shown,
  on,
  done,
  perMm,
}: {
  setup: Setup;
  shown: WeldingFigures;
  on: boolean;
  done: boolean;
  perMm: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const melted = useMemo(() => section(setup, MELTS_C, STEPS), [setup]);
  const altered = useMemo(() => section(setup, ALTERS_C, STEPS), [setup]);
  const middle = SCENE.wide / 2;
  const foot = setup.plate_mm * perMm;
  const across = (points: Points) => mirrored(points, (z, aside) => [middle + aside * perMm, z * perMm]);
  const fell = shown.outcome === "falls";
  const half = (shown.bears_mm / 2) * perMm;
  return (
    <svg x={SCENE.left} y={CUT.y} width={SCENE.wide} height={CUT.plate + CUT.foot}>
      <rect width={SCENE.wide} height={foot} className="fill-current" fillOpacity={0.12} />
      {on && <polygon points={across(altered)} className="fill-current" fillOpacity={0.16} />}
      <rect x={0.5} y={0.5} width={SCENE.wide - 1} height={foot - 0.5} fill="none" stroke="currentColor" />
      <line x1={middle} y1={0} x2={middle} y2={foot} stroke="currentColor" strokeWidth={1.5} />
      {on && (
        <g data-testid="seam" data-outcome={shown.outcome}>
          <polygon points={across(melted)} fill="var(--bg-surface-2)" stroke="currentColor" />
          {!fell && (
            <polygon
              points={across(melted)}
              fill={done ? "currentColor" : HOT}
              fillOpacity={done ? 0.45 : 1}
              stroke="currentColor"
            />
          )}
        </g>
      )}
      <path
        d={`M ${middle - half} ${foot + 5} v 6 h ${2 * half} v -6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={middle} y={foot + 25} textAnchor="middle" fontSize={12} className="fill-current">
        {t("experiments.welding.scene.bears", { mm: formatNumber(shown.bears_mm, 1, locale) })}
      </text>
    </svg>
  );
}

/** The joint from above with the arc on its way, and below it the cut across the seam behind the arc. */
export function SceneView({
  setup,
  mm,
  done,
}: {
  setup: Setup;
  /** How far the arc has come, mm; `null` before it is struck. */
  mm: number | null;
  done: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(setup), [setup]);
  const right = SCENE.left + SCENE.wide;
  const perMm = CUT.plate / Math.max(SCALED_MM, setup.plate_mm);
  const bar = 5 * perMm;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.welding.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12.5}>
        <text x={SCENE.left} y={16}>
          {t("experiments.welding.scene.above")}
        </text>
        <text x={right} y={16} textAnchor="end" fontWeight={600}>
          {`${formatNumber(setup.speed_mm_s, 2, locale)}\u00a0mm/s`}
        </text>
        <text x={SCENE.left} y={137}>
          {t("experiments.welding.scene.across")}
        </text>
        <text x={right - bar - 6} y={137} textAnchor="end">
          {"5\u00a0mm"}
        </text>
      </g>
      <path d={`M ${right - bar} 129 v 8 M ${right - bar} 133 H ${right} M ${right} 129 v 8`} stroke="currentColor" />
      <FromAbove setup={setup} shown={shown} mm={mm} done={done} />
      <Across setup={setup} shown={shown} on={mm !== null} done={done} perMm={perMm} />
    </svg>
  );
}

const CHART = { width: 340, height: 250, left: 40, right: 328, top: 26, base: 206 };
/** The paces the chart runs over and the ones it names, mm/s: each step of the axis is a multiple. */
const PACES = { least: 0.5, most: 100, named: [1, 3, 10, 30, 100] } as const;
/** What the chart runs along: its ends, the step of its curves and the values it names. */
interface Along {
  from: number;
  to: number;
  step: number;
  named: readonly number[];
}
const ALONG: Record<"current_a" | "plate_mm", Along> = {
  current_a: { from: LEAST_A, to: MOST_A, step: 25, named: [100, 150, 200, 250, 300, 350] },
  plate_mm: { from: THINNEST_MM, to: THICKEST_MM, step: 0.5, named: [2, 4, 6, 8, 10, 12] },
};

const up = (pace: number) =>
  CHART.base - (Math.log(pace / PACES.least) / Math.log(PACES.most / PACES.least)) * (CHART.base - CHART.top);

/** Between which two paces the seam goes through and stays in place, along the current or the plate's thickness. */
export function PaceChart({
  setup,
  along,
  label,
  marked = false,
}: {
  setup: Setup;
  along: keyof typeof ALONG;
  label: string;
  /** Whether the setup's own place is marked. */
  marked?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, step, named } = ALONG[along];
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - from) / (to - from)) * (right - left);
  // The curves hang on what the chart does not run along; the pace is one of its axes.
  const held = along === "current_a" ? setup.plate_mm : setup.current_a;
  const found = useMemo(() => {
    const values = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
    return values.map((v): [number, [number, number]] => {
      const [current_a, plate_mm] = along === "current_a" ? [v, held] : [held, v];
      return [v, paces({ current_a, plate_mm, speed_mm_s: 1 })];
    });
  }, [along, from, held, step, to]);
  const curve = (side: 0 | 1): [number, number][] => found.map(([v, both]) => [x(v) - left, up(both[side]) - top]);
  const c = (key: string) => t(`experiments.welding.chart.${key}`);
  // Along the current the free corners are above on the left and below on the right, along the thickness the others.
  const falling = along === "plate_mm";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {PACES.named.map((pace) => (
          <g key={pace}>
            <line x1={left} y1={up(pace)} x2={right} y2={up(pace)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={up(pace) + 4} textAnchor="end">
              {formatNumber(pace, 0, locale)}
            </text>
          </g>
        ))}
        {named.map((v) => (
          <g key={v}>
            <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
            <text x={x(v)} y={base + 16} textAnchor="middle">
              {formatSig(v, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {c("axis_pace")}
        </text>
        <text x={right} y={CHART.height - 7} textAnchor="end">
          {c(`axis_${along}`)}
        </text>
      </g>
      <svg x={left} y={top} width={right - left} height={base - top}>
        <polygon points={line([...curve(1), ...curve(0).reverse()])} fill={hue(BAND_HUE)} fillOpacity={0.3} />
        <polyline points={line(curve(1))} fill="none" stroke={hue(BAND_HUE)} strokeWidth={2.4} />
        <polyline points={line(curve(0))} fill="none" stroke={hue(BAND_HUE)} strokeWidth={2.4} strokeDasharray="6 4" />
      </svg>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <g fontSize={11.5} className="fill-current">
        <text x={falling ? right - 4 : left + 6} y={top + 13} textAnchor={falling ? "end" : "start"}>
          {c("shallow")}
        </text>
        <text x={falling ? left + 6 : right - 4} y={base - 7} textAnchor={falling ? "start" : "end"}>
          {c("falls")}
        </text>
      </g>
      {marked && (
        <circle
          data-testid="now"
          cx={x(setup[along])}
          cy={up(setup.speed_mm_s)}
          r={5}
          fill={hue(NOW_HUE)}
          stroke="currentColor"
        />
      )}
    </svg>
  );
}
