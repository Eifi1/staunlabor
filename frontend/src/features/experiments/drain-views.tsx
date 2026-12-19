/**
 * The drawings of the bathtub vortex's page: `SceneView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `drain-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drain-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/drain.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { dipM, figures, speedMS, VESSEL_M, type Drain, type DrainFigures } from "./simulate/drain";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the axis, the floor, the room for the water's depth and the vessel's half width. */
const SCENE = { width: 320, height: 360, cx: 160, floor: 296, room: 250, half: 104, pipe: 34 };
const WATER_HUE = 0;
const LINE_HUE = 2;
const BUCKET_HUE = 4;
const AIR_HUE = 1;
/** The surface's radii, crowded towards the axis where the funnel is, in shares of the wall's. */
const SURFACE = Array.from({ length: 81 }, (_, j) => (j / 80) ** 3);
/** The dots riding the surface, in shares of the wall's radius, each twice, half a turn apart. */
const DOTS = [0.07, 0.12, 0.19, 0.29, 0.43, 0.62, 0.86];

/** How many pixels a metre is, so that both the vessel's width and the water's depth fit. */
const scaleOf = (drain: Drain) => Math.min(SCENE.half / VESSEL_M, SCENE.room / drain.depth_m);

/** The water's surface `rM` from the axis, in the scene's units, the floor at most. */
function surfaceY(drain: Drain, rM: number, k: number): number {
  return SCENE.floor - Math.max(0, drain.depth_m - dipM(drain, rM)) * k;
}

/** The dots on the surface, each going round at `v(r)/r` for `clock` seconds; behind the axis fainter. */
function Dots({ drain, k, clock }: { drain: Drain; k: number; clock: number }) {
  const hue = useChartHue();
  return (
    <g>
      {DOTS.flatMap((share, i) =>
        [0, Math.PI].map((phase) => {
          const r = share * VESSEL_M;
          const angle = phase + i * 0.9 + (speedMS(drain, r) / r) * clock;
          const front = Math.sin(angle) >= 0;
          return (
            <circle
              key={`${i}-${phase}`}
              cx={SCENE.cx + r * k * Math.cos(angle)}
              cy={surfaceY(drain, r, k) + (front ? 1.5 : -1.5)}
              r={2.6}
              fill={hue(AIR_HUE)}
              opacity={front ? 1 : 0.35}
            />
          );
        }),
      )}
    </g>
  );
}

/** The drain in the floor and the pipe below it, the outflow written under it; air drawn down it if the funnel reaches it. */
function Outlet({ drain, k, air }: { drain: Drain; k: number; air: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const { cx, floor, pipe } = SCENE;
  const half = Math.max(3, (drain.drain_m * k) / 2);
  return (
    <g>
      <rect x={cx - half} y={floor} width={2 * half} height={pipe} fill={hue(WATER_HUE)} opacity={0.45} />
      <path
        d={`M${cx - half},${floor} v${pipe} M${cx + half},${floor} v${pipe}`}
        stroke="currentColor"
        strokeWidth={2}
        fill="none"
      />
      {air && (
        <g fill="white" stroke={hue(AIR_HUE)} strokeWidth={0.8}>
          <rect x={cx - 0.8} y={floor} width={1.6} height={pipe * 0.6} />
          <circle cx={cx - half * 0.3} cy={floor + pipe * 0.75} r={1.8} />
          <circle cx={cx + half * 0.35} cy={floor + pipe * 0.9} r={1.4} />
        </g>
      )}
      <text x={cx} y={floor + pipe + 16} fontSize={11} textAnchor="middle" className="fill-current">
        {`${formatNumber(drain.outflow_l_min, 1, locale)} L/min`}
      </text>
    </g>
  );
}

/**
 * The vessel from the side, cut through the axis and drawn to scale: the water,
 * its surface sinking to the funnel over the drain (Burgers' vortex, the port's
 * dip at every radius), the level far out, dots riding the surface at the speed
 * the water goes round there, the drain and its pipe with the outflow, the
 * funnel's depth as a dimension; air drawn down the pipe once the funnel
 * reaches the floor.
 */
export function SceneView({ drain, shown, clock }: { drain: Drain; shown: DrainFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = scaleOf(drain);
  const { cx, floor } = SCENE;
  const wall = VESSEL_M * k;
  const level = floor - drain.depth_m * k;
  const right = SURFACE.map((share) => [cx + share * wall, surfaceY(drain, share * VESSEL_M, k)] as const);
  const left = [...right].reverse().map(([x, y]) => [2 * cx - x, y] as const);
  const line = [...left, ...right].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const tip = surfaceY(drain, 0, k);
  const dimX = cx + Math.max(16, 0.2 * wall);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.drain.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="drain-head" viewBox="0 0 8 8" refX={4} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <polygon points={`${cx - wall},${floor} ${line} ${cx + wall},${floor}`} fill={hue(WATER_HUE)} opacity={0.35} />
      <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <line x1={cx - wall} y1={level} x2={cx + wall} y2={level} stroke="currentColor" strokeDasharray="3 3" />
      <path
        d={`M${cx - wall},${level - 16} V${floor} H${cx + wall} V${level - 16}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <Outlet drain={drain} k={k} air={shown.reaches_drain} />
      <Dots drain={drain} k={k} clock={clock} />
      {tip - level > 6 && (
        <g>
          <line
            x1={dimX}
            y1={level + 1}
            x2={dimX}
            y2={tip - 1}
            stroke="currentColor"
            markerStart="url(#drain-head)"
            markerEnd="url(#drain-head)"
          />
          <text x={dimX + 5} y={(level + tip) / 2 + 4} fontSize={11} className="fill-current">
            {`${formatNumber(100 * Math.min(shown.funnel_m, drain.depth_m), 1, locale)} cm`}
          </text>
        </g>
      )}
      {shown.reaches_drain && (
        <text x={cx + 12} y={floor + SCENE.pipe - 4} fontSize={11} fontWeight={600} fill={hue(AIR_HUE)}>
          {t("experiments.drain.play.air")}
        </text>
      )}
      <text x={8} y={16} fontSize={11} className="fill-current">
        {t("experiments.drain.play.level", { cm: formatNumber(100 * drain.depth_m, 0, locale) })}
      </text>
    </svg>
  );
}

/** The charts' frame in their own units, and the radii they span, m. */
const CHART = { width: 320, height: 184, left: 38, right: 306, top: 18, base: 152 };
const NEAREST_M = 1e-3;
const RADII = Array.from({ length: 121 }, (_, i) => NEAREST_M * (VESSEL_M / NEAREST_M) ** (i / 120));
const TICKS: readonly [number, string][] = [
  [0.001, "1 mm"],
  [0.01, "1 cm"],
  [0.1, "10 cm"],
];

const xOf = (r: number) =>
  CHART.left + (Math.log(r / NEAREST_M) / Math.log(VESSEL_M / NEAREST_M)) * (CHART.right - CHART.left);

/** The speed axes, the radius logarithmic: the frame, its ticks and its top speed. */
function SpeedAxes({ top, label, children }: { top: number; label: string; children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {TICKS.map(([r, text]) => (
        <g key={text}>
          <line x1={xOf(r)} y1={CHART.base} x2={xOf(r)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={xOf(r)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.drain.chart.axis_r")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 2, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.drain.chart.axis_v")}
      </text>
      {children}
    </svg>
  );
}

/** A curve of speeds over the chart's radii, cut at the top. */
function curve(speedOf: (r: number) => number, top: number): string {
  const y = (v: number) => CHART.base - (v / top) * (CHART.base - CHART.top);
  // Only the part under the top: the line vortex, cut there, ran along the frame's edge.
  return RADII.filter((r) => speedOf(r) <= top)
    .map((r) => `${xOf(r).toFixed(1)},${y(speedOf(r)).toFixed(1)}`)
    .join(" ");
}

/** The top of the speeds' axis: a quarter over the fastest water, and never below the wall's speed. */
const topOf = (fastest: number, wall: number) => Math.max(1.25 * fastest, 2 * wall, 0.01);

/**
 * How fast the water goes round at every distance from the axis, the distance
 * logarithmic from 1 mm to the wall: Burgers' vortex (the port's), the line
 * vortex it follows outside its core (dashed), the bucket turning as one body
 * at the same speed along the wall (thin), the core's radius (dotted) and the
 * fastest water as a dot.
 */
export function SpeedChart({ drain, shown }: { drain: Drain; shown: DrainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = topOf(shown.fastest_m_s, drain.swirl_m_s);
  const y = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const line = (r: number) => shown.circulation_m2_s / (2 * Math.PI * r);
  const core = Math.max(NEAREST_M, Math.min(VESSEL_M, shown.core_m));
  const dot = Math.max(NEAREST_M, Math.min(VESSEL_M, shown.fastest_r_m));
  return (
    <SpeedAxes top={top} label={t("experiments.drain.view_chart")}>
      <line x1={xOf(core)} y1={CHART.top} x2={xOf(core)} y2={CHART.base} stroke="currentColor" strokeDasharray="1 3" />
      <text x={xOf(core) - 3} y={CHART.base - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.drain.chart.core")}
      </text>
      <polyline points={curve(line, top)} fill="none" stroke={hue(LINE_HUE)} strokeDasharray="4 3" />
      <polyline points={curve((r) => (drain.swirl_m_s * r) / VESSEL_M, top)} fill="none" stroke={hue(BUCKET_HUE)} />
      <polyline points={curve((r) => speedMS(drain, r), top)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      {shown.fastest_m_s > 0 && (
        <g>
          <circle cx={xOf(dot)} cy={y(shown.fastest_m_s)} r={4} fill={hue(WATER_HUE)} />
          <text x={xOf(dot) - 7} y={y(shown.fastest_m_s) - 4} fontSize={9} textAnchor="end" className="fill-current">
            {`${formatNumber(shown.fastest_m_s, 2, locale)} m/s`}
          </text>
        </g>
      )}
      <text x={xOf(0.03)} y={CHART.base - 6} fontSize={9} textAnchor="middle" fill={hue(BUCKET_HUE)}>
        {t("experiments.drain.chart.bucket")}
      </text>
    </SpeedAxes>
  );
}

/**
 * The trick: one swirl, three outflows (half, the page's start, twice). Each
 * outflow's speeds over the distance from the axis, its fastest water a dot,
 * and in the corner its funnel's depth:
 * more outflow stretches the core thinner, the fastest water goes faster, the
 * funnel twice as deep. The numbers are the port's for the page's start.
 */
export function TrickView({ drain }: { drain: Drain }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const outflows = [0.5, 1, 2].map((share) => ({ ...drain, outflow_l_min: share * drain.outflow_l_min }));
  const shown = outflows.map((d) => figures(d));
  const top = topOf(shown[2].fastest_m_s, drain.swirl_m_s);
  const y = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  return (
    <SpeedAxes top={top} label={t("experiments.drain.view_trick")}>
      {outflows.map((d, i) => (
        <g key={d.outflow_l_min}>
          <polyline points={curve((r) => speedMS(d, r), top)} fill="none" stroke={hue(i + 1)} strokeWidth={2} />
          <circle cx={xOf(shown[i].fastest_r_m)} cy={y(shown[i].fastest_m_s)} r={3} fill={hue(i + 1)} />
          <text x={CHART.right - 4} y={CHART.top + 14 + 13 * (2 - i)} fontSize={10} textAnchor="end" fill={hue(i + 1)}>
            {t("experiments.drain.trick.curve", {
              q: formatNumber(d.outflow_l_min, 0, locale),
              s: formatNumber(100 * shown[i].funnel_m, 1, locale),
            })}
          </text>
        </g>
      ))}
    </SpeedAxes>
  );
}
