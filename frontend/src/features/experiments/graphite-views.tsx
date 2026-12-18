/**
 * The drawings and the play's charts of the floating-over-graphite page:
 * `ExhibitView`, the ring over the box to scale; `BoxView`, the box eight times
 * larger, the cube where it rests, its image in the floor and the three forces
 * beside it; `ForcesChart`, the forces against the cube's height over the floor;
 * `RestsChart`, where the cube can rest against the ring's height (the
 * window, held back until tried).
 *
 * Apart from `graphite-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `graphite-sections.tsx`
 * the text and the trick's chart, and this file the drawings.
 *
 * Poles: the ring's bottom face is north, so far below it its field points
 * down; the cube turns along it, north down, and is pulled up. Its image in a
 * diamagnet stands reversed, north up, and pushes.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOX_M,
  FLOORS,
  RING_HIGH_M,
  RING_INNER_M,
  RING_LOW_M,
  RING_OUTER_M,
  RING_THICK_M,
  floorPushN,
  humpM,
  massKg,
  momentAM2,
  pullN,
  rest,
  type GraphiteFigures,
  type Levitator,
  type State,
} from "./simulate/graphite";
import { G } from "./simulate/constants";
import { VIEW_FRAME } from "./stage";

const NORTH = "#dc2626";
const SOUTH = "#2563eb";
const GRAPHITE = "#3f4650";
const CUBE_EDGE = "#1f2937";

/** What the drawings show: the cube, the floor, the ring's height, m, the rest and the forces. */
export interface Scene {
  lev: Levitator;
  ringM: number;
  f: GraphiteFigures;
}

/** A magnet's block from `top` to `bottom` px, north at the bottom or the top. */
function Block({
  x,
  top,
  bottom,
  width,
  northDown,
  ghost = false,
}: {
  x: number;
  top: number;
  bottom: number;
  width: number;
  northDown: boolean;
  ghost?: boolean;
}) {
  const middle = (top + bottom) / 2;
  const style = ghost ? { fillOpacity: 0.16, strokeDasharray: "4 3" } : { fillOpacity: 0.85 };
  const big = bottom - top >= 22;
  return (
    <g stroke={CUBE_EDGE} strokeWidth={1} {...style}>
      <rect x={x} y={top} width={width} height={middle - top} fill={northDown ? SOUTH : NORTH} />
      <rect x={x} y={middle} width={width} height={bottom - middle} fill={northDown ? NORTH : SOUTH} />
      {big && (
        <g fill="#ffffff" stroke="none" fontSize={10} textAnchor="middle" fillOpacity={ghost ? 0.6 : 1}>
          <text x={x + width / 2} y={(top + middle) / 2 + 3.5}>
            {northDown ? "S" : "N"}
          </text>
          <text x={x + width / 2} y={(middle + bottom) / 2 + 3.5}>
            {northDown ? "N" : "S"}
          </text>
        </g>
      )}
    </g>
  );
}

// ── the whole exhibit ───────────────────────────────────────────────────────

const WHOLE = { width: 220, height: 300, floor: 276, axis: 120, mm: 1.25, box: 40 } as const;

/** The ring over the box to scale, the ring's height marked at the left. */
export function ExhibitView({ scene, label }: { scene: Scene; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { mm, floor, axis } = WHOLE;
  const face = floor - scene.ringM * 1000 * mm;
  const top = face - RING_THICK_M * 1000 * mm;
  const [outer, inner] = [RING_OUTER_M * 1000 * mm, RING_INNER_M * 1000 * mm];
  const lid = floor - BOX_M * 1000 * mm;
  const edge = scene.lev.edge_m * 1000 * mm;
  const cube = floor - scene.f.height_m * 1000 * mm - edge / 2;
  const dimension = axis - outer - 14;
  return (
    <svg
      viewBox={`0 0 ${WHOLE.width} ${WHOLE.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      <Block x={axis - outer} top={top} bottom={face} width={outer - inner} northDown />
      <Block x={axis + inner} top={top} bottom={face} width={outer - inner} northDown />
      <line
        x1={axis}
        y1={top - 4}
        x2={axis}
        y2={floor}
        stroke="currentColor"
        strokeDasharray="2 4"
        strokeOpacity={0.5}
      />
      <rect x={axis - WHOLE.box / 2} y={lid} width={WHOLE.box} height={floor - lid} fill="none" stroke="currentColor" />
      <rect x={axis - WHOLE.box / 2 - 4} y={floor} width={WHOLE.box + 8} height={6} fill={GRAPHITE} />
      <Block x={axis - edge / 2} top={cube} bottom={cube + edge} width={edge} northDown />
      <g stroke="currentColor" strokeWidth={1}>
        <line x1={dimension} y1={face} x2={dimension} y2={floor} />
        <line x1={dimension - 4} y1={face} x2={dimension + 4} y2={face} />
        <line x1={dimension - 4} y1={floor} x2={dimension + 4} y2={floor} />
      </g>
      <text
        x={dimension - 4}
        y={(face + floor) / 2}
        fontSize={11}
        fill="currentColor"
        textAnchor="middle"
        transform={`rotate(-90 ${dimension - 4} ${(face + floor) / 2})`}
      >
        {`h = ${formatNumber(scene.ringM * 1000, 1, locale)} mm`}
      </text>
      <g fill="currentColor" fontSize={11}>
        <text x={axis} y={top - 8} textAnchor="middle">
          {t("experiments.graphite.view.ring")}
        </text>
        <text x={axis + WHOLE.box / 2 + 6} y={lid + 12}>
          {t("experiments.graphite.view.box")}
        </text>
      </g>
    </svg>
  );
}

// ── the box, eight times larger ─────────────────────────────────────────────

/** The box 8 px a millimetre, its floor at `floor`; beside it the forces'
 *  panel, the weight `weight` px long and the other two to its scale. */
const BOX = { width: 280, height: 262, floor: 214, left: 16, right: 196, mm: 8, weight: 36, panel: 206 } as const;
/** The panel's arrows: where they stand, and their foot. */
const ARROWS = { x: [218, 238, 258], y: 150 } as const;

/** An arrow from `y` along the axis `x`, `length` px up (positive) or down. */
function Arrow({ x, y, length, color }: { x: number; y: number; length: number; color: string }) {
  if (Math.abs(length) < 3) return null;
  const end = y - length;
  const head = length > 0 ? 5 : -5;
  return (
    <g stroke={color} fill={color} strokeWidth={2}>
      <line x1={x} y1={y} x2={x} y2={end + head} />
      <path d={`M ${x - 4} ${end + head} L ${x + 4} ${end + head} L ${x} ${end} Z`} stroke="none" />
    </g>
  );
}

/** The pull, the floor's push and the weight beside the box, to one scale,
 *  each named in its colour under them; the gap over the floor at the top. */
function ForcePanel({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = (key: string) => t(`experiments.graphite.view.${key}`);
  const per = BOX.weight / scene.f.weight_n;
  const forces = [
    { key: "pull", length: scene.f.pull_n * per, color: hue(0) },
    { key: "push", length: scene.f.push_n * per, color: hue(2) },
    { key: "weight", length: -BOX.weight, color: hue(4) },
  ];
  return (
    <g fontSize={10}>
      <text x={BOX.panel} y={20} fill="currentColor">
        {a("gap")}
      </text>
      <text x={BOX.panel} y={33} fill="currentColor" fontSize={11}>
        {`${formatNumber(scene.f.gap_m * 1000, 2, locale)} mm`}
      </text>
      {forces.map((force, i) => (
        <Arrow key={force.key} x={ARROWS.x[i]} y={ARROWS.y} length={force.length} color={force.color} />
      ))}
      {forces.map((force, i) => (
        <text key={force.key} x={BOX.panel} y={170 + 12 * i} fill={force.color} fontSize={9}>
          {a(force.key)}
        </text>
      ))}
    </g>
  );
}

/** The box eight times larger: the lid, the floor, the cube at its rest and,
 *  under a diamagnetic floor, its image; beside it the three forces. */
export function BoxView({ scene, label }: { scene: Scene; label: string }) {
  const { t } = useTranslation();
  const { mm, floor } = BOX;
  const middle = (BOX.left + BOX.right) / 2;
  const edge = scene.lev.edge_m * 1000 * mm;
  const centre = floor - scene.f.height_m * 1000 * mm;
  const image = floor + scene.f.height_m * 1000 * mm;
  const lid = floor - BOX_M * 1000 * mm;
  const diamagnet = FLOORS[scene.lev.floor] > 0;
  const id = useId();
  const clip = `${id}-below`;
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={floor} width={BOX.width} height={BOX.height - floor} />
        </clipPath>
      </defs>
      <rect x={BOX.left} y={lid} width={BOX.right - BOX.left} height={floor - lid} fill="none" stroke="currentColor" />
      <rect
        x={0}
        y={floor}
        width={BOX.width}
        height={BOX.height - floor}
        fill={diamagnet ? GRAPHITE : "currentColor"}
        fillOpacity={diamagnet ? 0.9 : 0.12}
      />
      {diamagnet && (
        <g clipPath={`url(#${clip})`}>
          <Block
            x={middle - edge / 2}
            top={image - edge / 2}
            bottom={image + edge / 2}
            width={edge}
            northDown={false}
            ghost
          />
        </g>
      )}
      <Block x={middle - edge / 2} top={centre - edge / 2} bottom={centre + edge / 2} width={edge} northDown />
      <ForcePanel scene={scene} />
      <g fontSize={10} fill={diamagnet ? "#ffffff" : "currentColor"}>
        <text x={BOX.left + 4} y={lid + 13} fill="currentColor">
          {t("experiments.graphite.view.lid")}
        </text>
        <text x={4} y={BOX.height - 6}>
          {t(`experiments.graphite.play.floors.${scene.lev.floor}`)}
        </text>
        {diamagnet && (
          <text x={BOX.width - 4} y={BOX.height - 6} textAnchor="end">
            {t("experiments.graphite.view.image")}
          </text>
        )}
      </g>
    </svg>
  );
}

// ── the forces against the cube's height ────────────────────────────────────

const FORCE_ROWS = 300;
/** The force axis reaches this many weights. */
const FORCE_REACH = 2.2;

/** The ring's pull, the floor's push and their sum against the cube's height
 *  over the floor, up to the lid; the weight across; the rest and the hump. */
export function ForcesChart({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.graphite.forces.${key}`);
  const { lev, ringM, f } = scene;
  const rows = useMemo(() => {
    const moment = momentAM2(lev.edge_m);
    const half = lev.edge_m / 2;
    const reach = FORCE_REACH * massKg(lev.edge_m) * G;
    const within = (n: number) => (n <= reach ? n * 1000 : null);
    return Array.from({ length: FORCE_ROWS + 1 }, (_, i) => {
      const gap = ((BOX_M - lev.edge_m) * i) / FORCE_ROWS;
      const pull = pullN(moment, ringM - half - gap);
      const push = floorPushN(moment, half + gap, FLOORS[lev.floor]);
      return { gap: gap * 1000, pull: within(pull), push: within(push), sum: within(pull + push) };
    });
  }, [lev, ringM]);
  const hump = humpM(lev, ringM);
  const series = [
    { key: "sum", label: c("sum"), color: hue(1) },
    { key: "pull", label: c("pull"), color: hue(0), dashed: true },
    { key: "push", label: c("push"), color: hue(2), dashed: true },
  ];
  const weight = f.weight_n * 1000;
  const markers = [
    ...(f.state === "floats" ? [{ x: f.gap_m * 1000, y: weight, label: c("rest"), tone: "brand" as const }] : []),
    ...(hump === null
      ? []
      : [{ x: (hump - lev.edge_m / 2) * 1000, y: weight, label: c("hump"), tone: "danger" as const }]),
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${c("force")} (mN)`,
            domain: [0, FORCE_REACH * weight],
            format: (v) => formatNumber(v, 1, locale),
          },
        ]}
        x={{ key: "gap", title: `${c("gap")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "y", value: weight, label: c("weight"), tone: "danger" }]}
        markers={markers}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

// ── where the cube can rest, against the ring's height ──────────────────────

const REST_STEP_M = 0.0005;

/** Every ring height's rest above the floor and the hump over it: the window
 *  where the first exists, the cube's place marked. */
export function RestsChart({ scene, state }: { scene: Scene; state: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.graphite.rests.${key}`);
  const { lev, ringM, f } = scene;
  const rows = useMemo(() => {
    const count = Math.round((RING_HIGH_M - RING_LOW_M) / REST_STEP_M);
    const half = lev.edge_m / 2;
    return Array.from({ length: count + 1 }, (_, i) => {
      const ring = Math.min(RING_HIGH_M, RING_LOW_M + i * REST_STEP_M);
      const r = rest(lev, ring);
      const hump = humpM(lev, ring);
      return {
        ring: ring * 1000,
        floats: r.state === "floats" ? (r.height_m - half) * 1000 : null,
        hump: hump === null ? null : (hump - half) * 1000,
      };
    });
  }, [lev]);
  const series = [
    { key: "floats", label: c("floats"), color: hue(1) },
    { key: "hump", label: c("hump"), color: hue(4), dashed: true },
  ];
  const lidGap = (BOX_M - lev.edge_m) * 1000;
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: `${c("gap")} (mm)`, domain: [0, lidGap], format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "ring", title: `${c("ring")} (mm)`, format: (v) => formatNumber(v, 0, locale) }}
        references={[
          { axis: "x", value: ringM * 1000, label: c("yours") },
          { axis: "y", value: lidGap, label: c("lid") },
        ]}
        markers={[{ x: ringM * 1000, y: f.gap_m * 1000, label: c(`cube_${state}`), tone: "brand" as const }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
