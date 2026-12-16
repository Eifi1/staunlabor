/**
 * The drawings of the drum exhibit's page: `TopView`, `MeshView`, `LadderView`, `TrickView`.
 *
 * Apart from `drum-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drum-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows.
 *
 * The membrane is drawn as the lamp shows it: a sum of modes, each its shape
 * times a weight the page sets at every flash (`Picture`). A view works its
 * shapes out once on its own grid, for the modes and the axis it is given, and
 * at every frame only adds them up.
 */

import { useMemo, useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LADDER_TOP, STRIKE_MOST, ratio, seenHz, shape, type Mode } from "./simulate/drum";
import { STAGE, VIEW_FRAME } from "./stage";

/** The membrane as the last flash shows it: `Σ weights[k]·shape(modes[k])`,
 *  the shapes' angle counted from `axis` (the strike's diameter); `amps` are
 *  the weights' largest sizes, which scale the drawing so it never runs over. */
export interface Picture {
  modes: readonly Mode[];
  weights: readonly number[];
  amps: readonly number[];
  axis: number;
}

/** The view from above, in its own units: the membrane a disc of radius `R`. */
const TOP = { size: 240, c: 120, r: 104 };
const RINGS = 16;
const SECTORS = 48;
/** Shades of each colour: a cell is drawn in the one nearest its swing. */
const LEVELS = 8;
/** The oblique view: the disc squashed to `TILT` of its depth, the swing drawn `RISE` units at its widest. */
const MESH = { width: 320, height: 200, cx: 160, cy: 100, r: 140, tilt: 0.38, rise: 28 };
const MESH_RINGS = 8;
const MESH_ROUND = 72;
const MESH_SPOKES = 24;
/** The mesh's lift is cut here, in its swing's units, so a peak of a struck
 *  membrane stays inside the drawing. */
const CLIP = 1.6;
const UP_HUE = 4;
const DOWN_HUE = 2;
const CHOSEN_HUE = 4;
const OTHER_HUE = 2;

type Point = readonly [number, number];

/** Each mode's shape at each point, and the largest size of each. */
function basisOn(points: readonly Point[], picture: Pick<Picture, "modes" | "axis">) {
  return picture.modes.map(([m, n]) => {
    const values = points.map(([rho, angle]) => shape(m, n, rho, angle - picture.axis));
    return { values, most: Math.max(...values.map(Math.abs)) };
  });
}

/** The swing at every point, over the modes' largest sizes added as squares:
 *  a mode alone reaches ±1 at its highest point. Struck, the modes seldom peak
 *  together, and scaled to the sum of their sizes the picture was too pale to
 *  read; the rare place past ±1 is drawn at full colour (or at `CLIP` on the mesh). */
function swingOn(basis: ReturnType<typeof basisOn>, picture: Picture, count: number): number[] {
  const scale = Math.sqrt(basis.reduce((sum, b, k) => sum + (picture.amps[k] * b.most) ** 2, 0)) || 1;
  const out = new Array<number>(count).fill(0);
  basis.forEach((b, k) => {
    const w = picture.weights[k] / scale;
    if (w !== 0) for (let i = 0; i < count; i++) out[i] += w * b.values[i];
  });
  return out;
}

const at = (rho: number, angle: number): Point => [
  TOP.c + TOP.r * rho * Math.cos(angle),
  TOP.c - TOP.r * rho * Math.sin(angle),
];

/** The top view's cells, ring by ring, as places for the shapes and paths for the drawing. */
const CELLS = (() => {
  const places: Point[] = [];
  const paths: string[] = [];
  const step = (2 * Math.PI) / SECTORS;
  for (let i = 0; i < RINGS; i++) {
    for (let k = 0; k < SECTORS; k++) {
      places.push([(i + 0.5) / RINGS, (k + 0.5) * step]);
      const corners = [at(i / RINGS, k * step), at((i + 1) / RINGS, k * step)];
      corners.push(at((i + 1) / RINGS, (k + 1) * step), at(i / RINGS, (k + 1) * step));
      paths.push(`M${corners.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("L")}Z`);
    }
  }
  return { places, paths };
})();

/** The cells' paths, joined by colour and shade: a few paths instead of one per cell. */
function shaded(swing: readonly number[]): { up: string[]; down: string[] } {
  const up: string[][] = Array.from({ length: LEVELS + 1 }, () => []);
  const down: string[][] = Array.from({ length: LEVELS + 1 }, () => []);
  swing.forEach((v, i) => {
    const level = Math.min(LEVELS, Math.round(Math.abs(v) * LEVELS));
    if (level > 0) (v > 0 ? up : down)[level].push(CELLS.paths[i]);
  });
  return { up: up.map((p) => p.join("")), down: down.map((p) => p.join("")) };
}

/** The membrane from above: where it is up in one colour, down in the other,
 *  the deeper the further; the nodal lines dashed where the page gives them,
 *  the strike's point; given `onStrike`, a tap strikes the membrane there. */
export function TopView({
  picture,
  nodal,
  strike,
  onStrike,
}: {
  picture: Picture;
  nodal: { circles: readonly number[]; diameters: readonly number[] } | null;
  strike: { rho: number; angle: number } | null;
  onStrike?: (rho: number, angle: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const { modes, axis } = picture;
  const basis = useMemo(() => basisOn(CELLS.places, { modes, axis }), [modes, axis]);
  const { up, down } = shaded(swingOn(basis, picture, CELLS.places.length));
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onStrike) return;
    const dx = (p[0] - TOP.c) / TOP.r;
    const dy = (TOP.c - p[1]) / TOP.r;
    if (Math.hypot(dx, dy) > 1) return;
    onStrike(Math.min(STRIKE_MOST, Math.hypot(dx, dy)), Math.atan2(dy, dx));
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role={onStrike ? "group" : "img"}
      aria-label={t("experiments.drum.view_top")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${onStrike ? "cursor-crosshair select-none" : ""}`}
      onClick={onStrike ? tap : undefined}
    >
      <circle cx={TOP.c} cy={TOP.c} r={TOP.r} className="fill-current" fillOpacity={0.06} />
      {up.map((d, level) => d && <path key={`u${level}`} d={d} fill={hue(UP_HUE)} fillOpacity={level / LEVELS} />)}
      {down.map((d, level) => d && <path key={`d${level}`} d={d} fill={hue(DOWN_HUE)} fillOpacity={level / LEVELS} />)}
      {nodal?.circles.map((rho) => (
        <circle
          key={rho}
          cx={TOP.c}
          cy={TOP.c}
          r={TOP.r * rho}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="4 3"
        />
      ))}
      {nodal?.diameters.map((angle) => {
        const [a, b] = [at(1, angle + axis), at(1, angle + axis + Math.PI)];
        return (
          <line
            key={angle}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            stroke="currentColor"
            strokeWidth={1.2}
            strokeDasharray="4 3"
          />
        );
      })}
      <circle cx={TOP.c} cy={TOP.c} r={TOP.r} fill="none" stroke="currentColor" strokeWidth={3} />
      {strike && <StrikeMark at={at(strike.rho, strike.angle)} />}
    </svg>
  );
}

function StrikeMark({ at: [x, y] }: { at: Point }) {
  return (
    <g stroke="currentColor" strokeWidth={1.6} fill="none" aria-hidden>
      <circle cx={x} cy={y} r={6} />
      <line x1={x - 9} y1={y} x2={x + 9} y2={y} />
      <line x1={x} y1={y - 9} x2={x} y2={y + 9} />
    </g>
  );
}

/** The mesh's lines, as places: rings round the middle, then spokes out to the rim. */
const MESH_LINES = (() => {
  const lines: Point[][] = [];
  for (let i = 1; i <= MESH_RINGS; i++) {
    lines.push(Array.from({ length: MESH_ROUND + 1 }, (_, k) => [i / MESH_RINGS, (2 * Math.PI * k) / MESH_ROUND]));
  }
  for (let k = 0; k < MESH_SPOKES; k++) {
    const angle = (2 * Math.PI * k) / MESH_SPOKES;
    lines.push(Array.from({ length: MESH_RINGS + 1 }, (_, i) => [i / MESH_RINGS, angle]));
  }
  return { lines, points: lines.flat() };
})();

/** The membrane seen at a slant: its mesh of rings and spokes lifted by the
 *  swing, overdrawn as the caption says; the ring it is stretched on. */
export function MeshView({ picture }: { picture: Picture }) {
  const { t } = useTranslation();
  const { modes, axis } = picture;
  const basis = useMemo(() => basisOn(MESH_LINES.points, { modes, axis }), [modes, axis]);
  const swing = swingOn(basis, picture, MESH_LINES.points.length);
  const place = ([rho, angle]: Point, u: number) =>
    `${(MESH.cx + MESH.r * rho * Math.cos(angle)).toFixed(1)},${(MESH.cy + MESH.r * MESH.tilt * rho * Math.sin(angle) - MESH.rise * u).toFixed(1)}`;
  let next = 0;
  const lift = (u: number) => Math.max(-CLIP, Math.min(CLIP, u));
  const lines = MESH_LINES.lines.map((line) => line.map((p) => place(p, lift(swing[next++]))).join(" "));
  return (
    <svg
      viewBox={`0 0 ${MESH.width} ${MESH.height}`}
      role="img"
      aria-label={t("experiments.drum.view_mesh")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        cx={MESH.cx}
        cy={MESH.cy + 6}
        rx={MESH.r}
        ry={MESH.r * MESH.tilt}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeWidth={6}
      />
      {lines.map((points, i) => (
        <polyline
          key={i}
          points={points}
          fill="none"
          stroke="currentColor"
          strokeOpacity={i < MESH_RINGS ? 1 : 0.7}
          strokeWidth={i === MESH_RINGS - 1 ? 2.2 : 1}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 150, left: 22, right: 308, base: 112, top: 14 };
const xOf = (r: number) => CHART.left + ((r - 0.5) / (LADDER_TOP + 0.2 - 0.5)) * (CHART.right - CHART.left);

/** The ladder: every mode's tone over the lowest, a bar each, as tall as the
 *  strike's share where it was struck, the chosen mode marked; above, dashed,
 *  the whole multiples a string's harmonics stand at. */
export function LadderView({
  ladder,
  chosen,
  heights,
}: {
  ladder: readonly Mode[];
  chosen: Mode;
  heights: readonly number[] | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tall = CHART.base - CHART.top - 14;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.drum.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 2, 3, 4, 5].map((k) => (
        <g key={k}>
          <line x1={xOf(k)} y1={CHART.top} x2={xOf(k)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
          <text x={xOf(k)} y={CHART.top - 3} fontSize={9} textAnchor="middle" className="fill-current">
            {`${k}×`}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {ladder.map(([m, n], i) => {
        const own = m === chosen[0] && n === chosen[1];
        const h = heights ? heights[i] * tall : tall * 0.6;
        const x = xOf(ratio(m, n));
        return (
          <line
            key={`${m},${n}`}
            x1={x}
            y1={CHART.base}
            x2={x}
            y2={CHART.base - Math.max(h, 1.5)}
            stroke={hue(own ? CHOSEN_HUE : OTHER_HUE)}
            strokeWidth={own ? 4 : 3}
          />
        );
      })}
      {ladder.slice(0, 4).map(([m, n], i) => (
        <text
          key={`${m},${n}`}
          x={xOf(ratio(m, n))}
          y={CHART.base + 11 + (i % 2) * 10}
          fontSize={8}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(ratio(m, n), 3, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.drum.ladder.axis")}
      </text>
    </svg>
  );
}

/** The trick: how fast each tone seems to swing under a lamp flashing at the
 *  lowest, over the lowest, against the tone over the lowest: the sawtooth
 *  every tone lies on (the port's `seenHz` at one flash a second), a string's whole multiples at its feet
 *  (hollow), the membrane's tones up its teeth. */
export function TrickView({ ladder }: { ladder: readonly Mode[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (share: number) => CHART.base - (share / 0.5) * (CHART.base - CHART.top - 6);
  const saw = Array.from({ length: 95 }, (_, i) => 0.5 + i * 0.05)
    .map((r) => `${xOf(r).toFixed(1)},${y(seenHz(r, 1)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.drum.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={saw} fill="none" stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.7} />
      {[1, 2, 3, 4, 5].map((k) => (
        <g key={k}>
          <circle cx={xOf(k)} cy={y(0)} r={4.5} fill="none" stroke={hue(OTHER_HUE)} strokeWidth={2} />
          <text x={xOf(k)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {`${k}×`}
          </text>
        </g>
      ))}
      {ladder.map(([m, n]) => {
        const r = ratio(m, n);
        return <circle key={`${m},${n}`} cx={xOf(r)} cy={y(seenHz(r, 1))} r={3.5} fill={hue(UP_HUE)} />;
      })}
      <text x={CHART.left} y={CHART.top - 3} fontSize={9} className="fill-current">
        {t("experiments.drum.trick.axis_seen")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.drum.trick.axis_tone")}
      </text>
    </svg>
  );
}
