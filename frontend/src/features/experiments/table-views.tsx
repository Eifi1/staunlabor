/**
 * The drawings of the wobbling table's page: `SceneView`, `WobbleChart`, `TrickChart`.
 *
 * Apart from `table-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `table-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/table.ts`).
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  halfDiagonalM,
  stance,
  surface,
  turning,
  type Ground,
  type Point,
  type Stance,
  type Table,
  type Turning,
} from "./simulate/table";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units, and the view: from the front right, 28° from above. */
const SCENE = { width: 360, height: 300, cx: 180, base: 205 };
const AZIMUTH = (-35 * Math.PI) / 180;
const ELEVATION = (28 * Math.PI) / 180;
/** The ground's cells a side, and how far round the table it reaches, m. */
const CELLS = 20;
const MARGIN_M = 0.25;
/** The relief is drawn this high at most, m, and never more than twelve times. */
const RELIEF_M = 0.1;
const MOST_TIMES = 12;
/** The hues: the ground, the table, the hanging leg's gap. */
const GROUND_HUE = 2;
const TABLE_HUE = 3;
const GAP_HUE = 0;

interface Placed {
  x: number;
  y: number;
  depth: number;
}

/** A point of the scene on the screen, and how far back it lies. */
function place([x, y, z]: Point, scale: number): Placed {
  const across = x * Math.cos(AZIMUTH) - y * Math.sin(AZIMUTH);
  const back = x * Math.sin(AZIMUTH) + y * Math.cos(AZIMUTH);
  const up = z * Math.cos(ELEVATION) + back * Math.sin(ELEVATION);
  return { x: SCENE.cx + across * scale, y: SCENE.base - up * scale, depth: back - z };
}

const pointsOf = (ps: Placed[]) => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** The ground round the table, cell by cell, and how much its heights are drawn larger. */
function useGroundCells(ground: Ground, table: Table) {
  return useMemo(() => {
    const g = surface(ground);
    const reach = halfDiagonalM(table) + MARGIN_M;
    const step = (2 * reach) / CELLS;
    const heights = Array.from({ length: CELLS + 1 }, (_, i) =>
      Array.from({ length: CELLS + 1 }, (_, j) => g(-reach + i * step, -reach + j * step)),
    );
    const flat = heights.flat();
    const lo = Math.min(...flat);
    const hi = Math.max(...flat);
    const most = Math.max(Math.abs(lo), Math.abs(hi));
    const times = most > 0 ? Math.max(1, Math.min(MOST_TIMES, Math.floor(RELIEF_M / most))) : MOST_TIMES;
    return { reach, step, heights, lo, hi, times, g };
  }, [ground, table]);
}

/** One foot's leg up to the top, the foot's number beside it. */
function Leg({ foot, top, n }: { foot: Placed; top: Placed; n: number }) {
  const hue = useChartHue();
  return (
    <g>
      <line
        x1={foot.x}
        y1={foot.y}
        x2={top.x}
        y2={top.y}
        stroke={hue(TABLE_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <text x={foot.x + 6} y={foot.y + 12} fontSize={11} className="fill-current">
        {n}
      </text>
    </g>
  );
}

/**
 * The table on its ground, from the front right and a little from above: the
 * ground's cells shaded by their height (drawn the more times higher, the
 * flatter it is, as written in the corner), the four legs numbered, the top,
 * and under the hanging leg its gap in the gap's hue with its millimetres. A
 * drag sideways turns the table.
 */
export function SceneView({
  ground,
  table,
  now,
  onTurn,
}: {
  ground: Ground;
  table: Table;
  now: Stance;
  onTurn?: (turnDeg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const grab = useRef<{ x: number; turn: number } | null>(null);
  const [holding, setHolding] = useState(false);
  const cells = useGroundCells(ground, table);
  const scale = (SCENE.width / 2 - 14) / (cells.reach * (Math.cos(AZIMUTH) - Math.sin(AZIMUTH)));
  const lift = (p: Point): Point => [p[0], p[1], p[2] * cells.times];
  const quads = useMemo(() => {
    const out: { points: string; depth: number; shade: number }[] = [];
    const at = (i: number, j: number): Point => [
      -cells.reach + i * cells.step,
      -cells.reach + j * cells.step,
      cells.heights[i][j] * cells.times,
    ];
    for (let i = 0; i < CELLS; i++) {
      for (let j = 0; j < CELLS; j++) {
        const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)].map((p) => place(p, scale));
        const mean = (cells.heights[i][j] + cells.heights[i + 1][j + 1]) / 2;
        const shade = cells.hi > cells.lo ? (mean - cells.lo) / (cells.hi - cells.lo) : 0.5;
        out.push({ points: pointsOf(corners), depth: corners.reduce((s, c) => s + c.depth, 0), shade });
      }
    }
    return out.sort((a, b) => b.depth - a.depth);
  }, [cells, scale]);
  const feet = now.feet.map((f) => place(lift(f), scale));
  const tops = now.feet.map((f) => place([f[0], f[1], f[2] * cells.times + table.leg_m], scale));
  const order = [0, 1, 2, 3].sort((a, b) => feet[b].depth - feet[a].depth);
  const hanging = now.hanging > 0 ? now.feet[now.hanging - 1] : null;
  const under = hanging ? place([hanging[0], hanging[1], cells.g(hanging[0], hanging[1]) * cells.times], scale) : null;
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.table.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (!grab.current || !onTurn || !at) return;
        onTurn(grab.current.turn - (at[0] - grab.current.x) * 0.5);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {quads.map((q, k) => (
        <polygon
          key={k}
          points={q.points}
          fill={hue(GROUND_HUE)}
          fillOpacity={0.12 + 0.5 * q.shade}
          stroke={hue(GROUND_HUE)}
          strokeOpacity={0.25}
          strokeWidth={0.5}
        />
      ))}
      {order.map((k) => (
        <Leg key={k} foot={feet[k]} top={tops[k]} n={k + 1} />
      ))}
      <polygon points={pointsOf(tops)} fill={hue(TABLE_HUE)} fillOpacity={0.85} stroke="currentColor" />
      {hanging && under && (
        <g>
          <line
            x1={feet[now.hanging - 1].x}
            y1={feet[now.hanging - 1].y}
            x2={under.x}
            y2={under.y}
            stroke={hue(GAP_HUE)}
            strokeWidth={3}
          />
          {/* Left of the stroke: the leg's number stands to its right. */}
          <text x={under.x - 8} y={under.y + 4} fontSize={12} textAnchor="end" fill={hue(GAP_HUE)}>
            {`${formatNumber(now.gap_m * 1000, 1, locale)} mm`}
          </text>
        </g>
      )}
      {onTurn && (
        // The top, wide enough for a finger, is the handle a drag turns.
        <polygon
          ref={holdTouch}
          points={pointsOf(tops)}
          fill="transparent"
          stroke="transparent"
          strokeWidth={30}
          strokeLinejoin="round"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGPolygonElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            const at = svg ? svgPoint(svg, e.clientX, e.clientY) : null;
            if (!svg || !at) return;
            svg.setPointerCapture?.(e.pointerId);
            grab.current = { x: at[0], turn: now.turn_deg };
            setHolding(true);
          }}
        />
      )}
      <text x={8} y={18} fontSize={13} className="fill-current">
        {t("experiments.table.scene.turn", { deg: formatNumber(now.turn_deg, 1, locale) })}
      </text>
      <text x={SCENE.width - 8} y={18} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.table.scene.times", { n: String(cells.times) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 42, right: 308, top: 16, base: 146 };
/** The wobble is sampled every 2° round a whole turn. */
const SAMPLE_DEG = 2;

/** The wobble round a whole turn, the half turn twice, in mm. */
function useWobbles(ground: Ground, table: Table): number[] {
  return useMemo(() => {
    const half = Array.from({ length: 180 / SAMPLE_DEG }, (_, k) => stance(ground, table, k * SAMPLE_DEG).wobble_m);
    return [...half, ...half, half[0]].map((w) => w * 1000);
  }, [ground, table]);
}

/** The curve as runs of points, broken where it jumps across naught (the tiles' step). */
function runs(values: number[], turns: number[], jumps: number[], x: (d: number) => number, y: (v: number) => number) {
  const out: string[][] = [[]];
  values.forEach((v, k) => {
    if (k > 0 && jumps.some((j) => turns[k - 1] < j && j <= turns[k])) out.push([]);
    out[out.length - 1].push(`${x(turns[k]).toFixed(1)},${y(v).toFixed(1)}`);
  });
  return out.map((pts) => pts.join(" "));
}

/** Every place over a half turn, and the same a half turn on. */
const twice = (places: number[]) => [...places, ...places.map((d) => d + 180)];

/**
 * The hanging leg's gap over a whole turn: above the line while legs 1 and 3
 * stand (leg 4 hangs), below it while 2 and 4 stand (leg 3 hangs); where the
 * curve crosses the line all four stand (dots). The turn now as a dot, a
 * quarter turn on (where leg 2 points) as a ring. Broken where it jumps.
 */
export function WobbleChart({
  ground,
  table,
  now,
  turning,
  partner,
}: {
  ground: Ground;
  table: Table;
  now: Stance;
  turning: Turning;
  partner: Stance;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const values = useWobbles(ground, table);
  const turns = values.map((_, k) => k * SAMPLE_DEG);
  const most = Math.max(1, ...values.map(Math.abs)) * 1.15;
  const x = (d: number) => CHART.left + (d / 360) * (CHART.right - CHART.left);
  const mid = (CHART.top + CHART.base) / 2;
  const y = (v: number) => mid - (v / most) * (mid - CHART.top);
  const wrap = (d: number) => ((d % 360) + 360) % 360;
  const lines = runs(values, turns, twice(turning.jumps_deg), x, y);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.table.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {lines.map((pts, k) => (
        <polyline key={k} points={pts} fill="none" stroke={hue(GROUND_HUE)} strokeWidth={2} />
      ))}
      {twice(turning.standing_deg).map((d, k) => (
        <circle key={k} cx={x(d)} cy={mid} r={3.5} fill={hue(TABLE_HUE)} />
      ))}
      <circle
        cx={x(wrap(partner.turn_deg))}
        cy={y(partner.wobble_m * 1000)}
        r={4.5}
        fill="none"
        stroke={hue(GAP_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(wrap(now.turn_deg))} cy={y(now.wobble_m * 1000)} r={4.5} fill={hue(GAP_HUE)} />
      <text x={CHART.left - 4} y={CHART.top + 8} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(most, 1, locale)}
      </text>
      <text x={CHART.left - 4} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-most, 1, locale)}
      </text>
      {[0, 90, 180, 270, 360].map((d) => (
        <text key={d} x={x(d)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(d, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.left + 4} y={CHART.top + 8} fontSize={9} className="fill-current">
        {t("experiments.table.chart.legs13")}
      </text>
      <text x={CHART.left + 4} y={CHART.base - 3} fontSize={9} className="fill-current">
        {t("experiments.table.chart.legs24")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.table.chart.axis_turn")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.table.chart.axis_gap")}
      </text>
    </svg>
  );
}

/** The trick's turns: from the start to a third past a quarter. */
const TRICK_DEG = 120;

/**
 * The trick: the hanging leg's gap from the start over a third more than a
 * quarter turn, on the page's terrace (a line) and on the tiles (dashed);
 * the quarter turn on, where leg 2 pointed, dashed upright. The terrace's
 * gap starts above the line and is the same below it there, so on the way it
 * crosses; the tiles' jumps across without touching it.
 */
export function TrickChart({
  ground,
  table,
  tiles,
  quarterDeg,
}: {
  ground: Ground;
  table: Table;
  tiles: Ground;
  quarterDeg: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [terrace, steps, jumps] = useMemo(() => {
    const at = (g: Ground) =>
      Array.from({ length: TRICK_DEG + 1 }, (_, d) => stance(g, table, d + 0.25).wobble_m * 1000);
    return [at(ground), at(tiles), turning(tiles, table).jumps_deg];
  }, [ground, table, tiles]);
  const turns = terrace.map((_, d) => d + 0.25);
  const most = Math.max(1, ...terrace.map(Math.abs), ...steps.map(Math.abs)) * 1.15;
  const x = (d: number) => CHART.left + (d / TRICK_DEG) * (CHART.right - CHART.left);
  const mid = (CHART.top + CHART.base) / 2;
  const y = (v: number) => mid - (v / most) * (mid - CHART.top);
  const line = (vs: number[]) => runs(vs, turns, jumps, x, y);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.table.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(quarterDeg)}
        y1={CHART.top}
        x2={x(quarterDeg)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      {line(steps).map((pts, k) => (
        <polyline key={`s${k}`} points={pts} fill="none" stroke={hue(GAP_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      ))}
      {runs(terrace, turns, [], x, y).map((pts, k) => (
        <polyline key={`t${k}`} points={pts} fill="none" stroke={hue(GROUND_HUE)} strokeWidth={2} />
      ))}
      {/* Just above the line, between the tiles' upper run and the terrace's dip below it. */}
      <text x={x(quarterDeg) + 4} y={mid - 6} fontSize={9} className="fill-current">
        {t("experiments.table.trick.quarter", { deg: formatNumber(quarterDeg, 1, locale) })}
      </text>
      <text x={CHART.left + 4} y={y(terrace[0]) - 5} fontSize={9} fill={hue(GROUND_HUE)}>
        {t("experiments.table.trick.terrace")}
      </text>
      <text x={CHART.left + 4} y={y(steps[0]) - 5} fontSize={9} fill={hue(GAP_HUE)}>
        {t("experiments.table.trick.tiles")}
      </text>
      {[0, 30, 60, 90, 120].map((d) => (
        <text key={d} x={x(d)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(d, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.table.chart.axis_turn")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.table.chart.axis_gap")}
      </text>
    </svg>
  );
}
