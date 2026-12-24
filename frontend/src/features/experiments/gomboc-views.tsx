/**
 * The drawings of the body that always gets up: `TableView` (the slice or the solid on
 * its table), `MapView` (the solid's skin unrolled, coloured by its distance from the
 * centre of mass), `RimView` (the slice's distance round its rim) and `TrickView` (the
 * pushes laid end to end).
 *
 * Apart from `gomboc-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `gomboc-sections.tsx` the text. Every distance is
 * the port's (`simulate/gomboc.ts`).
 */

import { useMemo, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { centreFrom, pointOf, type Stance } from "./gomboc-stance";
import {
  RADIUS_MM,
  cross,
  distanceMm,
  dot,
  place,
  skin,
  type GombocFigures,
  type Rest,
  type Shape,
  type Vec,
} from "./simulate/gomboc";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: nearer to the centre of mass than the ball's skin, further than it, the way rolled. */
const LOW_HUE = 0;
const HIGH_HUE = 1;
const WAY_HUE = 2;

/** The page's drawing of the table: mm to pixels, where the shape stands, how much one looks down on it. */
const TABLE = { width: 720, height: 330, px: 2.2, x: 360, y: 285, tick: 25 } as const;
const PITCH = (14 * Math.PI) / 180;
const COS = Math.cos(PITCH);
const SIN = Math.sin(PITCH);
/** The solid's skin in patches: round it and from top to bottom. */
const ROUND = 48;
const DOWN = 24;
/** Every so many patches down a level is drawn as a line: the slices the solid is made of. */
const LEVEL = 3;

const f1 = (v: number) => v.toFixed(1);

/** From −1 at the lowest rest over 0 at the ball's own distance to 1 at the highest. */
function toneOf(mm: number, shown: GombocFigures): number {
  const most = Math.max(shown.highest_mm - RADIUS_MM, RADIUS_MM - shown.lowest_mm, 1e-9);
  return Math.max(-1, Math.min(1, (mm - RADIUS_MM) / most));
}

interface Patch {
  corners: readonly Vec[];
  normal: Vec;
  tone: number;
  level: boolean;
}

/** The solid's skin once for a shape: its patches in the body's own frame. */
function patchesOf(s: Shape, off: number, shown: GombocFigures): Patch[] {
  const z = (i: number) => Math.cos((Math.PI * i) / DOWN);
  const grid = Array.from({ length: DOWN + 1 }, (_, i) =>
    Array.from({ length: ROUND }, (_, j) =>
      pointOf(s, place((2 * Math.PI * j) / ROUND, Math.max(-1, Math.min(1, z(i))))),
    ),
  );
  return Array.from({ length: DOWN * ROUND }, (_, k): Patch => {
    const i = Math.floor(k / ROUND);
    const j = k % ROUND;
    const u = place((2 * Math.PI * (j + 0.5)) / ROUND, Math.cos((Math.PI * (i + 0.5)) / DOWN));
    const next = (j + 1) % ROUND;
    return {
      corners: [grid[i][j], grid[i][next], grid[i + 1][next], grid[i + 1][j]],
      normal: skin(s, u).n,
      tone: toneOf(distanceMm(s, u, off), shown),
      level: i % LEVEL === 0 && i > 0,
    };
  });
}

/** The solid as one sees it: the patches that face the reader, the levels as lines. */
function Solid({ shape, off, shown, seen }: ShapeProps & { seen: (p: Vec) => readonly [number, number] }) {
  const hue = useChartHue();
  const patches = useMemo(() => patchesOf(shape, off, shown), [shape, off, shown]);
  // The way to the eye, in the body's frame, read off the projection itself.
  const [ox, oy] = seen([0, 0, 0]);
  const across = ([0, 1, 2] as const).map((i) => {
    const [x, y] = seen([i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0]);
    return [x - ox, y - oy] as const;
  });
  const eye = cross([across[0][1], across[1][1], across[2][1]], [across[0][0], across[1][0], across[2][0]]);
  const facing = patches.filter((p) => dot(p.normal, eye) > 0);
  const at = (p: Vec) => seen(p).map(f1).join(" ");
  const outlines = facing.map((p) => `M${p.corners.map(at).join("L")}Z`);
  const lines = facing.filter((p) => p.level).map((p) => `M${at(p.corners[0])}L${at(p.corners[1])}`);
  return (
    <g>
      {/* The ground under all of them first: patch by patch it would leave a light seam on the last one. */}
      <path d={outlines.join("")} fill="var(--bg-surface)" stroke="var(--bg-surface)" strokeWidth={1} />
      {facing.map((p, k) => (
        <path
          key={k}
          d={outlines[k]}
          fill={hue(p.tone < 0 ? LOW_HUE : HIGH_HUE)}
          fillOpacity={0.08 + 0.72 * Math.abs(p.tone)}
        />
      ))}
      <path d={lines.join("")} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.8} />
    </g>
  );
}

/** The slice's rim, its waves drawn as they are, and the weight on it. */
function Plate({ shape, seen }: { shape: Shape; seen: (p: Vec) => readonly [number, number] }) {
  const hue = useChartHue();
  const rim = Array.from({ length: 180 }, (_, i) =>
    seen(pointOf(shape, place((Math.PI * i) / 90, 0)))
      .map(f1)
      .join(" "),
  );
  const [wx, wy] = seen(pointOf(shape, place(0, 0)));
  return (
    <g>
      <path
        d={`M${rim.join("L")}Z`}
        fill={hue(LOW_HUE)}
        fillOpacity={0.22}
        stroke={hue(LOW_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {shape.weight > 0 && <circle cx={wx} cy={wy} r={5 + 12 * Math.sqrt(shape.weight)} fill={hue(WAY_HUE)} />}
    </g>
  );
}

interface ShapeProps {
  shape: Shape;
  /** The centre of mass from the middle, in radii, and the shape's figures. */
  off: number;
  shown: GombocFigures;
}

/** The centre of mass: a ring with a cross, on a light ground so that it stands out from the body. */
function CentreMark({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="var(--text-primary)" strokeWidth={1.6}>
      <circle cx={x} cy={y} r={6} fill="var(--bg-surface)" />
      <path d={`M${x - 6} ${y}h12M${x} ${y - 6}v12`} />
    </g>
  );
}

/**
 * The shape on its table, seen from the front and a little from above: the centre of mass
 * with its plumb line, the point of contact under or beside it, and the table's marks,
 * which run past as the shape rolls.
 */
export function TableView({ shape, off, shown, stance }: ShapeProps & { stance: Stance }) {
  const { t } = useTranslation();
  const body = shape.figure === "body";
  const [sin, cos] = body ? [SIN, COS] : [0, 1];
  const { n } = skin(shape, stance.at);
  const back = cross(stance.right, n);
  const [cx, cy, height] = centreFrom(shape, stance, off);
  const centre: Vec = [off * RADIUS_MM, 0, 0];
  const middle = TABLE.y - height * TABLE.px * cos;
  const seen = (p: Vec) => {
    const d: Vec = [p[0] - centre[0], p[1], p[2]];
    const [x, y, z] = [dot(d, stance.right), dot(d, back), -dot(d, n)];
    return [TABLE.x + x * TABLE.px, middle - (z * cos + y * sin) * TABLE.px] as const;
  };
  const touch = [TABLE.x - cx * TABLE.px, TABLE.y + cy * TABLE.px * sin] as const;
  const [near, far] = body ? [TABLE.y + 34, TABLE.y - 34] : [TABLE.y + 10, TABLE.y];
  // The table's marks stand still while the centre of mass, held in the middle, goes along.
  const shift = (((stance.gone + cx) % TABLE.tick) + TABLE.tick) % TABLE.tick;
  const marks = Array.from({ length: 15 }, (_, i) => TABLE.x + ((i - 7) * TABLE.tick - shift) * TABLE.px);
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t(`experiments.gomboc.view_${shape.figure}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={far} width={TABLE.width} height={near - far} fill="currentColor" fillOpacity={0.12} />
      <path d={marks.map((x) => `M${f1(x)} ${far}V${near}`).join("")} stroke="currentColor" strokeOpacity={0.35} />
      {body && (
        <ellipse cx={TABLE.x} cy={TABLE.y} rx={62} ry={14} fill="currentColor" fillOpacity={0.22} stroke="none" />
      )}
      {body ? <Solid shape={shape} off={off} shown={shown} seen={seen} /> : <Plate shape={shape} seen={seen} />}
      <line
        x1={TABLE.x}
        y1={middle}
        x2={TABLE.x}
        y2={TABLE.y}
        stroke="var(--text-primary)"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      <CentreMark x={TABLE.x} y={middle} />
      <circle cx={touch[0]} cy={touch[1]} r={4.5} fill="var(--text-primary)" stroke="var(--bg-surface)" />
    </svg>
  );
}

/** A low, a high and a saddle, told apart by their shape and not by a colour alone. */
function RestMark({ kind, x, y }: { kind: Rest["kind"]; x: number; y: number }) {
  const line = { stroke: "var(--text-primary)", strokeWidth: 2, fill: "var(--bg-surface)" } as const;
  if (kind === "low") return <path d={`M${x - 8} ${y - 6}h16l-8 13z`} {...line} />;
  if (kind === "high") return <path d={`M${x - 8} ${y + 6}h16l-8 -13z`} {...line} />;
  return <path d={`M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`} {...line} fill="none" />;
}

/** The map: a quarter turn before `φ = 0` on the left, so that neither the high nor the low is cut. */
const MAP = { width: 720, height: 290, left: 12, top: 12, w: 696, h: 266, round: 72, down: 28 } as const;
const FROM = -Math.PI / 2;
/** How far round the map a place lies, 0 to 1. */
const round = (angle: number) => {
  const turns = (angle - FROM) / (2 * Math.PI);
  return turns - Math.floor(turns);
};
const mapX = (angle: number) => MAP.left + MAP.w * round(angle);
const mapY = (z: number) => MAP.top + (MAP.h * (1 - z)) / 2;
const angleOf = (u: Vec) => Math.atan2(u[1], u[0]);

/** The way of the contact, broken where it leaves the map on one side and comes in on the other. */
function wayOf(way: readonly Vec[]): string {
  let last = Number.NaN;
  return way
    .map((u) => {
      const x = mapX(angleOf(u));
      const joined = Math.abs(x - last) < MAP.w / 2;
      last = x;
      return `${joined ? "L" : "M"}${f1(x)} ${f1(mapY(u[2]))}`;
    })
    .join("");
}

interface ChartProps extends ShapeProps {
  rests: readonly Rest[];
  way: readonly Vec[];
  onLay?: (at: Vec) => void;
}

/** The solid's skin unrolled, every part as large as on the ball: near the centre of mass, far from it, the rests. */
export function MapView({ shape, off, shown, rests, way, onLay }: ChartProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cells = useMemo(
    () =>
      Array.from({ length: MAP.round * MAP.down }, (_, k) => {
        const i = Math.floor(k / MAP.round);
        const j = k % MAP.round;
        const u = place(FROM + (2 * Math.PI * (j + 0.5)) / MAP.round, 1 - (2 * i + 1) / MAP.down);
        return { i, j, tone: toneOf(distanceMm(shape, u, off), shown) };
      }),
    [shape, off, shown],
  );
  const [w, h] = [MAP.w / MAP.round, MAP.h / MAP.down];
  const here = way[way.length - 1];
  const press = (e: PointerEvent<SVGSVGElement>) => {
    const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!at || !onLay) return;
    const z = 1 - (2 * (at[1] - MAP.top)) / MAP.h;
    onLay(place(FROM + (2 * Math.PI * (at[0] - MAP.left)) / MAP.w, Math.max(-0.99, Math.min(0.99, z))));
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.gomboc.view_map")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide} ${onLay ? "cursor-pointer" : ""}`}
      onClick={press}
    >
      {cells.map(({ i, j, tone }) => (
        <rect
          key={`${i}-${j}`}
          x={MAP.left + j * w}
          y={MAP.top + i * h}
          width={w}
          height={h}
          shapeRendering="crispEdges"
          fill={hue(tone < 0 ? LOW_HUE : HIGH_HUE)}
          fillOpacity={0.08 + 0.72 * Math.abs(tone)}
        />
      ))}
      <path d={wayOf(way)} fill="none" stroke="var(--bg-surface)" strokeWidth={5} strokeLinejoin="round" />
      <path d={wayOf(way)} fill="none" stroke="var(--text-primary)" strokeWidth={2.2} strokeLinejoin="round" />
      {rests.map((r, k) => (
        <RestMark key={k} kind={r.kind} x={mapX(r.angle)} y={mapY(r.z)} />
      ))}
      {here && (
        <circle
          cx={mapX(angleOf(here))}
          cy={mapY(here[2])}
          r={5}
          fill="var(--text-primary)"
          stroke="var(--bg-surface)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

const RIM = { width: 520, height: 200, left: 48, right: 12, top: 22, bottom: 32, points: 240 } as const;

/** The slice's distance from the centre of mass, once round the rim: its dips are the ways it can lie. */
export function RimView({ shape, off, shown, rests, way, onLay }: ChartProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [inner, tall] = [RIM.width - RIM.left - RIM.right, RIM.height - RIM.top - RIM.bottom];
  const [low, high] = shown.drop_mm < 1 ? [RADIUS_MM - 1, RADIUS_MM + 1] : [shown.lowest_mm, shown.highest_mm];
  const x = (angle: number) => RIM.left + inner * round(angle);
  const y = (mm: number) => RIM.top + (tall * (high - mm)) / (high - low);
  const curve = Array.from({ length: RIM.points }, (_, i) => {
    const share = (i + 0.5) / RIM.points;
    const mm = distanceMm(shape, place(FROM + 2 * Math.PI * share, 0), off);
    return `${f1(RIM.left + inner * share)} ${f1(y(mm))}`;
  });
  const here = way[way.length - 1];
  const press = (e: PointerEvent<SVGSVGElement>) => {
    const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (at && onLay) onLay(place(FROM + (2 * Math.PI * (at[0] - RIM.left)) / inner, 0));
  };
  return (
    <svg
      viewBox={`0 0 ${RIM.width} ${RIM.height}`}
      role="img"
      aria-label={t("experiments.gomboc.view_rim")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide} ${onLay ? "cursor-pointer" : ""}`}
      onClick={press}
    >
      {[low, high].map((mm) => (
        <g key={mm}>
          <line
            x1={RIM.left}
            x2={RIM.width - RIM.right}
            y1={y(mm)}
            y2={y(mm)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text x={RIM.left - 8} y={y(mm) + 5} textAnchor="end" fontSize={16} fill="currentColor">
            {formatNumber(mm, 1, locale)}
          </text>
        </g>
      ))}
      <text x={RIM.left - 8} y={RIM.top + tall / 2 + 5} textAnchor="end" fontSize={16} fill="currentColor">
        mm
      </text>
      <text x={RIM.left + inner / 2} y={RIM.height - 9} textAnchor="middle" fontSize={16} fill="currentColor">
        {t("experiments.gomboc.chart.round")}
      </text>
      <path d={`M${curve.join("L")}`} fill="none" stroke={hue(LOW_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      {rests.map((r, k) => (
        <RestMark key={k} kind={r.kind} x={x(r.angle)} y={y(r.height_mm)} />
      ))}
      {here && (
        <circle
          cx={x(angleOf(here))}
          cy={y(distanceMm(shape, here, off))}
          r={6}
          fill="var(--text-primary)"
          stroke="var(--bg-surface)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** The turns shown side by side in the trick's drawing. */
const TURNS = [0, 0.5, 1] as const;
const ARC = { width: 600, height: 230, each: 200, y: 90, long: 155, parts: 48 } as const;

/** The pushes of all the slices laid end to end, bottom to top: straight, half round, all the way round. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const turned = (turn: number) => {
    let [x, y] = [0, 0];
    const points = [[0, 0]];
    for (let i = 0; i < ARC.parts; i++) {
      const angle = 2 * Math.PI * turn * ((i + 0.5) / ARC.parts - 0.5);
      x += (ARC.long / ARC.parts) * Math.cos(angle);
      y -= (ARC.long / ARC.parts) * Math.sin(angle);
      points.push([x, y]);
    }
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
    const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    return points.map(([a, b]) => [a - mx, b - my] as const);
  };
  return (
    <svg
      viewBox={`0 0 ${ARC.width} ${ARC.height}`}
      role="img"
      aria-label={t("experiments.gomboc.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {[HIGH_HUE, LOW_HUE].map((h) => (
          <marker
            key={h}
            id={`gomboc-tip-${h}`}
            viewBox="0 0 8 8"
            refX={7}
            refY={4}
            markerWidth={5}
            markerHeight={5}
            orient="auto"
          >
            <path d="M0,0L8,4L0,8Z" fill={hue(h)} />
          </marker>
        ))}
      </defs>
      {TURNS.map((turn, k) => {
        const points = turned(turn);
        const [first, last] = [points[0], points[points.length - 1]];
        // Straight, the sum lies on the pushes: drawn a little below them.
        const below = turn === 0 ? 16 : 0;
        return (
          <g key={turn} transform={`translate(${ARC.each * (k + 0.5)} ${ARC.y})`}>
            {Array.from({ length: ARC.parts / 4 }, (_, i) => {
              const [a, b] = [points[4 * i], points[4 * i + 4]];
              return (
                <line
                  key={i}
                  x1={a[0]}
                  y1={a[1]}
                  x2={b[0]}
                  y2={b[1]}
                  stroke={hue(HIGH_HUE)}
                  strokeWidth={2}
                  markerEnd={`url(#gomboc-tip-${HIGH_HUE})`}
                />
              );
            })}
            {turn < 1 ? (
              <line
                x1={first[0]}
                y1={first[1] + below}
                x2={last[0]}
                y2={last[1] + below}
                stroke={hue(LOW_HUE)}
                strokeWidth={3.5}
                markerEnd={`url(#gomboc-tip-${LOW_HUE})`}
              />
            ) : (
              <circle cx={first[0]} cy={first[1]} r={5} fill={hue(LOW_HUE)} />
            )}
            <text
              y={ARC.height - ARC.y - 44}
              textAnchor="middle"
              fontSize={19}
              fontWeight={600}
              fill="var(--text-primary)"
            >
              {t(`experiments.gomboc.trick.turn_${k}`)}
            </text>
            <text y={ARC.height - ARC.y - 22} textAnchor="middle" fontSize={17} fill="currentColor">
              {t(`experiments.gomboc.trick.left_${k}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
