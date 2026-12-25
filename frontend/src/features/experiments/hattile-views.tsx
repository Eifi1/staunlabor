/**
 * The drawing of the page of the hat that never repeats: `FloorView`, the floor of hats from above with the copy on
 * foil over it and the arrow that moves it, and `FloorLegend`.
 *
 * Apart from `hattile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hattile-sections.tsx` the text below it. Every hat's place is the port's (`simulate/hattile.ts`), in whole
 * numbers of the kite grid; the paths are written in them too, and one matrix (`GRID`) lays the grid into the drawing,
 * so 7921 hats stay a short path.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, holdTouch, seriesLegendEntries, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_COLUMNS,
  MOST_ROWS,
  OUTLINE,
  matches,
  moved,
  patch,
  shift,
  type Floor,
  type Place,
} from "./simulate/hattile";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the plain hats, the mirrored ones, the foil's hats that fit, and the foil. */
const PLAIN_HUE = 2;
const MIRRORED_HUE = 1;
const FITS_HUE = 4;
const FOIL_HUE = 3;

/** What the hats' colours tell: which are mirrored, or which way each lies. */
export type Colours = "hands" | "turns";

/** The good places for the foil, nearest first: each fits better than every shorter move, on the largest floor
 *  (`test_experiment_hattile.py` holds them to it). In columns and rows. */
export const GOOD: readonly (readonly [number, number])[] = [
  [1, 0],
  [-3, 0],
  [-4, 1],
  [-2, 6],
  [-11, 2],
  [-5, 15],
  [-29, 6],
  [-13, 40],
];

/** A column's width and a row's height, in the hat's short sides. */
const COLUMN = 3;
const ROW = 2 * Math.sqrt(3);
/** The grid's `x + y·ζ` in the drawing: `ζ` half to the right and √3/2 up. */
const HIGH = Math.sqrt(3) / 2;
const GRID = `matrix(1 0 0.5 ${-HIGH} 0 0)`;
const drawn = ([x, y]: readonly [number, number]): [number, number] => [x + y / 2, -HIGH * y];

/** The rim of a hat as it lies, from its first corner on, for every turn and hand. */
const RIMS: readonly string[] = Array.from({ length: 12 }, (_, i) => {
  const corners = OUTLINE.map((p) => moved([Math.floor(i / 2), i % 2, 0, 0], p));
  return `${corners
    .slice(1)
    .map(([x, y], k) => `l${x - corners[k][0]} ${y - corners[k][1]}`)
    .join("")}z`;
});
/** The hat's first corner is its own naught, so it starts where it lies. */
const hat = ([turns, mirrored, x, y]: Place) => `M${x} ${y}${RIMS[2 * turns + mirrored]}`;

interface Frame {
  x: number;
  y: number;
  /** Half the drawing's side. */
  half: number;
}

const frames = new Map<number, Frame>();

/** The square round the floor, a little wider. */
export function frameOf(steps: number): Frame {
  const known = frames.get(steps);
  if (known) return known;
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const place of patch(steps))
    for (const p of OUTLINE) {
      const [x, y] = drawn(moved(place, p));
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  const half = 0.52 * Math.max(right - left, bottom - top);
  const frame = { x: (left + right) / 2, y: (top + bottom) / 2, half };
  frames.set(steps, frame);
  return frame;
}

/** The farthest columns and rows whose arrow still ends inside the drawing. */
export function reachOf(steps: number): { columns: number; rows: number } {
  const { half } = frameOf(steps);
  return {
    columns: Math.min(MOST_COLUMNS, Math.floor((0.9 * half) / COLUMN)),
    rows: Math.min(MOST_ROWS, Math.floor((0.9 * half) / ROW)),
  };
}

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** The place on the grid nearest to an arrow of `dx` to the right and `dy` up. */
function nearest(steps: number, dx: number, dy: number): { columns: number; rows: number } {
  const reach = reachOf(steps);
  const columns = within(Math.round(dx / COLUMN), reach.columns);
  const odd = columns % 2 === 0 ? 0 : 0.5;
  return { columns, rows: within(Math.round(dy / ROW - odd), reach.rows) };
}

/** The arrow from the floor's middle to where the foil's middle lies now; its tip is the grip. */
function Grip({ frame, floor, zoom, onMove }: { frame: Frame; floor: Floor; zoom: number; onMove: Mover }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const from = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const [held, setHeld] = useState(false);
  const [dx, dy] = drawn(shift(floor.columns, floor.rows));
  const size = (0.055 * frame.half) / zoom;
  const at = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    return svg ? svgPoint(svg, e.clientX, e.clientY) : null;
  };
  const release = () => {
    from.current = null;
    setHeld(false);
  };
  return (
    <>
      <line
        x1={frame.x}
        y1={frame.y}
        x2={frame.x + dx}
        y2={frame.y + dy}
        stroke={hue(FOIL_HUE)}
        strokeWidth={3}
        vectorEffect="non-scaling-stroke"
      />
      <g
        ref={holdTouch}
        data-testid="hattile-grip"
        className={held ? "cursor-grabbing" : "cursor-grab"}
        onPointerDown={(e) => {
          const p = at(e);
          if (!p) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          from.current = { x: p[0], y: p[1], dx, dy };
          setHeld(true);
        }}
        onPointerMove={(e) => {
          const start = from.current;
          const p = start && at(e);
          if (!start || !p) return;
          onMove(nearest(floor.steps, start.dx + p[0] - start.x, -(start.dy + p[1] - start.y)));
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <title>{t("experiments.hattile.play.grip")}</title>
        <circle
          cx={frame.x + dx}
          cy={frame.y + dy}
          r={size}
          fill="var(--bg-surface-2)"
          fillOpacity={0.9}
          stroke={hue(FOIL_HUE)}
          strokeWidth={3}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={`M${frame.x + dx - size / 2} ${frame.y + dy}h${size}m${-size / 2} ${-size / 2}v${size}`}
          stroke={hue(FOIL_HUE)}
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </>
  );
}

type Mover = (to: { columns: number; rows: number }) => void;

/** The floor from above, its hats coloured, and once it is moved the foil over it: its hats' rims, and filled those that
 *  fall on a hat. Without `onMove` there is no grip (the preview). */
export function FloorView({
  floor,
  colours = "hands",
  zoom = 1,
  onMove,
}: {
  floor: Floor;
  colours?: Colours;
  zoom?: number;
  onMove?: Mover;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { steps, columns, rows } = floor;
  const frame = frameOf(steps);
  const hats = useMemo(() => patch(steps).map(hat), [steps]);
  const groups = useMemo(() => {
    const paths: string[] = Array.from({ length: 7 }, () => "");
    patch(steps).forEach(([turns, mirrored], i) => {
      paths[mirrored ? 6 : colours === "turns" ? turns : 0] += hats[i];
    });
    return paths;
  }, [steps, colours, hats]);
  const all = useMemo(() => hats.join(""), [hats]);
  const moving = columns !== 0 || rows !== 0;
  const fits = useMemo(() => {
    if (!moving) return "";
    const found = matches({ steps, columns, rows });
    return hats.filter((_, i) => found[i]).join("");
  }, [moving, steps, columns, rows, hats]);
  const [dx, dy] = shift(columns, rows);
  const half = frame.half / zoom;
  const colour = (group: number) =>
    group === 6 ? hue(MIRRORED_HUE) : hue(colours === "turns" ? [0, 2, 3, 4, 5, 6][group] : PLAIN_HUE);
  const thin = steps > 3 && zoom < 3 ? 0.4 : 1;
  return (
    <svg
      viewBox={`${frame.x - half} ${frame.y - half} ${2 * half} ${2 * half}`}
      role="img"
      aria-label={t("experiments.hattile.view_floor")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <g transform={GRID} strokeLinejoin="round">
        {groups.map((d, group) => (
          <path
            key={group}
            d={d}
            fill={colour(group)}
            fillOpacity={moving ? 0.18 : group === 6 ? 0.85 : 0.45}
            stroke="currentColor"
            strokeWidth={thin}
            strokeOpacity={moving ? 0.5 : 1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {moving && (
          <g transform={`translate(${dx} ${dy})`}>
            <path d={fits} fill={hue(FITS_HUE)} fillOpacity={0.75} />
            <path
              d={all}
              fill="none"
              stroke={hue(FOIL_HUE)}
              strokeWidth={1.2 * thin}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
      </g>
      {onMove && <Grip frame={frame} floor={floor} zoom={zoom} onMove={onMove} />}
    </svg>
  );
}

/** Which colour is which hat, under the floor. */
export function FloorLegend({ colours, moving }: { colours: Colours; moving: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.hattile.play.${key}`);
  const plain = colours === "hands" ? [{ key: "plain", label: p("plain"), color: hue(PLAIN_HUE) }] : [];
  const foil = moving
    ? [
        { key: "foil", label: p("foil"), color: hue(FOIL_HUE) },
        { key: "fits", label: p("fits"), color: hue(FITS_HUE) },
      ]
    : [];
  return (
    <StaticLegend
      entries={seriesLegendEntries([
        ...plain,
        { key: "mirrored", label: p("mirrored"), color: hue(MIRRORED_HUE) },
        ...foil,
      ])}
    />
  );
}
