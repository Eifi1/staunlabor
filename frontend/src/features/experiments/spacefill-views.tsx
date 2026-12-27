/**
 * The drawings of the page "Solids that fill space": `PiecesView` (the pieces in space, round one edge or as a block), `EdgeView`
 * (the same ring looked at along the edge, every angle written in) and `WallsView` (what a cell costs in walls).
 *
 * Apart from `spacefill-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every corner and angle drawn is the
 * port's (`simulate/spacefill.ts`); here are only the viewer's place, the scale and what covers what.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, KITS, pieces, PULL, SOLIDS, walls, type Piece, type Point, type Setup } from "./simulate/spacefill";
import { STAGE, VIEW_FRAME } from "./stage";

/** A word on the drawing keeps a ground of the frame's colour round it. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

const radians = (deg: number) => (deg * Math.PI) / 180;
const FULL = 360;
/** An angle brought to 0 up to 360 degrees. */
const wrapped = (deg: number) => ((deg % FULL) + FULL) % FULL;

/** The square picture, the room round the pieces, the viewer's height in degrees, and how far the shared edge sticks out, in edges. */
const SOLID = { size: 400, margin: 14, pitch: 40, axis: 0.8 } as const;
/** Where the light on the faces comes from, seen by the viewer: across, up, towards him. */
const LIGHT = [-0.45, 0.65, 0.61] as const;

/** A place as the viewer has it: across, up and towards him, in edges. */
function look([x, y, z]: Point, yaw: number): Point {
  const [round, tip] = [radians(yaw), radians(SOLID.pitch)];
  const across = x * Math.cos(round) + y * Math.sin(round);
  const near = x * Math.sin(round) - y * Math.cos(round);
  return [across, z * Math.cos(tip) - near * Math.sin(tip), near * Math.cos(tip) + z * Math.sin(tip)];
}

/** How far round the edge a piece of the ring stands from the viewer, degrees: 0 if he looks into it, 180 if it is right behind.
 *  Of two pieces side by side the one with the smaller number covers the other. */
function turnedAway(piece: Piece, viewer: number): number {
  const wide = piece.to_deg - piece.from_deg;
  if (wrapped(viewer - piece.from_deg) <= wide) return 0;
  if (wrapped(viewer + FULL / 2 - piece.from_deg) <= wide) return FULL / 2;
  const middle = wrapped((piece.from_deg + piece.to_deg) / 2 - viewer);
  return Math.min(middle, FULL - middle);
}

/** One piece: the faces that look at the viewer, the brighter the more they face the light. A `faint` one is seen through. */
function PieceFaces({
  piece,
  yaw,
  k,
  hue,
  faint,
}: {
  piece: Piece;
  yaw: number;
  k: number;
  hue: string;
  faint: boolean;
}) {
  const seen = piece.corners.map((corner) => look(corner, yaw));
  const place = ([across, up]: Point) =>
    `${(SOLID.size / 2 + k * across).toFixed(2)} ${(SOLID.size / 2 - k * up).toFixed(2)}`;
  return (
    <g data-testid="piece" strokeLinejoin="round">
      {SOLIDS[piece.solid].faces.map((face) => {
        const [a, b, c] = face.map((n) => seen[n]);
        const [u, v] = [b, c].map((p) => [p[0] - a[0], p[1] - a[1], p[2] - a[2]]);
        const out = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        // Its outer side looks away from the viewer.
        if (out[2] <= 0) return null;
        const bright = out.reduce((sum, part, i) => sum + part * LIGHT[i], 0) / Math.hypot(...out);
        const d = `M${face.map((n) => place(seen[n])).join("L")}Z`;
        return (
          <g key={face.join()}>
            {!faint && <path d={d} fill="var(--bg-surface)" />}
            <path
              d={d}
              fill={hue}
              fillOpacity={faint ? 0.08 : 0.8 - 0.5 * Math.max(0, bright)}
              stroke="currentColor"
              strokeOpacity={faint ? 0.45 : 0.9}
              strokeWidth={faint ? 1 : 1.5}
            />
          </g>
        );
      })}
    </g>
  );
}

/** The pieces in space, seen from `yaw` degrees round the edge. */
export function PiecesView({ setup, yaw }: { setup: Setup; yaw: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { kit, build } = setup;
  // The whole ring sets the scale, so nothing jumps when a piece is taken away; a block opens within a fixed one.
  const pull = build === "block" ? PULL[1] : setup.pull;
  const k = useMemo(() => {
    const largest = pieces({ kit, build, count: KITS[kit].ring.length, pull });
    const reach = Math.max(...largest.flatMap((piece) => piece.corners.map((corner) => Math.hypot(...corner))));
    return (SOLID.size / 2 - SOLID.margin) / reach;
  }, [kit, build, pull]);
  const viewer = yaw - 90;
  const placed = pieces(setup).map((piece, n) => {
    const near = look(piece.away, yaw)[2];
    return { piece, n, behind: build === "block" ? -near : turnedAway(piece, viewer) - 90 };
  });
  placed.sort((one, other) => other.behind - one.behind);
  const draw = (some: typeof placed) =>
    some.map(({ piece, n, behind }) => (
      <PieceFaces
        key={n}
        piece={piece}
        yaw={yaw}
        k={k}
        hue={hue(build === "block" ? Math.min(n, 1) : n)}
        faint={build === "block" && n > 0 && behind <= 0}
      />
    ));
  const [low, high] = [-SOLID.axis, SOLID.axis].map((z) => SOLID.size / 2 - k * look([0, 0, z], yaw)[1]);
  return (
    <svg
      viewBox={`0 0 ${SOLID.size} ${SOLID.size}`}
      role="img"
      aria-label={t(`experiments.spacefill.view_${build}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {draw(placed.filter(({ behind }) => behind > 0))}
      {build === "ring" && (
        <line
          data-testid="axis"
          x1={SOLID.size / 2}
          x2={SOLID.size / 2}
          y1={low}
          y2={high}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {draw(placed.filter(({ behind }) => behind <= 0))}
    </svg>
  );
}

/** The ring from above: its picture, the middle, the pieces' radius, where the angles stand, and from which angle on one fits inside. */
const EDGE = { width: 400, height: 250, x: 200, y: 125, r: 105, words: 0.64, inside: 40 } as const;
const onRing = (deg: number, r: number) =>
  [EDGE.x + r * Math.cos(radians(deg)), EDGE.y - r * Math.sin(radians(deg))] as const;

/** A slice from one angle to another, below a full turn. */
function slice(from: number, to: number): string {
  const [a, b] = [onRing(from, EDGE.r), onRing(to, EDGE.r)];
  const large = to - from > FULL / 2 ? 1 : 0;
  return `M${EDGE.x} ${EDGE.y}L${a[0].toFixed(2)} ${a[1].toFixed(2)}A${EDGE.r} ${EDGE.r} 0 ${large} 0 ${b[0].toFixed(2)} ${b[1].toFixed(2)}Z`;
}

/** The same ring looked at along the edge: each piece's angle, and what is left open. */
export function EdgeView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ring = pieces({ ...setup, build: "ring", pull: 0 });
  const { left_deg } = figures(setup);
  const angle = (deg: number) => `${formatNumber(deg, 2, locale)}°`;
  const [from, to] = [ring[ring.length - 1].to_deg, ring[0].from_deg + FULL];
  const fits = left_deg >= EDGE.inside;
  const [x, y] = onRing((from + to) / 2, fits ? EDGE.words * EDGE.r : EDGE.r + 10);
  return (
    <svg
      viewBox={`0 0 ${EDGE.width} ${EDGE.height}`}
      role="img"
      aria-label={t("experiments.spacefill.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {left_deg > 0 && (
        <path
          data-testid="open"
          d={slice(from, to)}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      {ring.map((piece, n) => (
        <path
          key={piece.from_deg}
          data-testid="slice"
          d={slice(piece.from_deg, piece.to_deg)}
          fill={hue(n)}
          fillOpacity={0.4}
          stroke={hue(n)}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
      <g fontSize={15} className="fill-current" {...HALO}>
        {ring.map((piece) => {
          const [px, py] = onRing((piece.from_deg + piece.to_deg) / 2, EDGE.words * EDGE.r);
          return (
            <text key={piece.from_deg} x={px} y={py + 5} textAnchor="middle">
              {angle(piece.to_deg - piece.from_deg)}
            </text>
          );
        })}
        {left_deg > 0 && (
          <text data-testid="left" x={x} y={y + 5} textAnchor={fits ? "middle" : "start"} fontWeight={700}>
            {angle(left_deg)}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The chart of the walls: its rows, and the ends of its axis, which does not begin at naught. */
const ROWS = { width: 400, left: 12, right: 388, top: 48, step: 42, low: 4.7, high: 6.1, ticks: [5, 5.5, 6] } as const;
const alongRow = (size: number) => ROWS.left + ((size - ROWS.low) / (ROWS.high - ROWS.low)) * (ROWS.right - ROWS.left);

/** The surface of a cell of volume 1: three solids that fill space, two foams, and the ball, which leaves gaps. */
export function WallsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.spacefill.walls.${key}`);
  const rows = useMemo(() => walls(), []);
  const foot = ROWS.top + rows.length * ROWS.step - 8;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${foot + 26}`}
      role="img"
      aria-label={t("experiments.spacefill.view_walls")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={14} className="fill-current">
        <text x={ROWS.left} y={20}>
          {s("axis")}
        </text>
        {ROWS.ticks.map((size) => (
          <g key={size}>
            <line x1={alongRow(size)} x2={alongRow(size)} y1={foot - 4} y2={foot + 4} stroke="currentColor" />
            <text x={alongRow(size)} y={foot + 19} textAnchor="middle">
              {formatNumber(size, 1, locale)}
            </text>
          </g>
        ))}
        <line x1={ROWS.left} x2={ROWS.right} y1={foot} y2={foot} stroke="currentColor" />
        {rows.map(([name, size], n) => {
          const y = ROWS.top + n * ROWS.step;
          return (
            <g key={name} data-testid="wall">
              <text x={ROWS.left} y={y}>
                {s(name)}
              </text>
              <text x={ROWS.right} y={y} textAnchor="end">
                {formatNumber(size, 3, locale)}
              </text>
              <line x1={ROWS.left} x2={ROWS.right} y1={y + 12} y2={y + 12} stroke="currentColor" opacity={0.25} />
              <circle cx={alongRow(size)} cy={y + 12} r={6} fill={hue(name === "ball" ? 1 : 0)} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
