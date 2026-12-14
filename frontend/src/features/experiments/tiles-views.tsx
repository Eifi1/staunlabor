/**
 * The drawings of the slanting mortar lines' page: `WallView`, `ZoomView`.
 *
 * Apart from `tiles-page.tsx` from the first line, as every page since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `tiles-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows.
 *
 * The wall is drawn in its own colours in either appearance: black and white
 * tiles, and the mortar's grey as the screen shows a luminance (sRGB's curve),
 * so mid-grey mortar, half the white's light, looks light grey.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PERIOD,
  ZOOM_ALONG,
  ZOOM_HALF,
  ZOOM_UP,
  mortarSpan,
  rowOffset,
  rowSpan,
  zoom,
  type Wall,
} from "./simulate/tiles";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wall: a tile this many units, the view this wide and tall, and the
 *  tiles it shows from this one on (the close view's period, tiles 0 to 2,
 *  in its middle). */
const TILE = 40;
const WALL = { width: 320, height: 230, from: -3 } as const;
/** How far the wall runs on beyond the view either side, units: where a short,
 *  wide screen caps the drawing's height, the frame shows more of the wall
 *  rather than tiles hanging into an empty margin. */
const BEYOND = 200;
/** The wall's rows drawn, the lowest and the highest, and the mortar lines a
 *  ruler can lie along. */
const ROWS = { low: -3, high: 2 } as const;
export const RULER_LINES = [-2, -1, 0, 1, 2] as const;
/** The close view: one period, two tiles, across its width, `ZOOM_HALF` above
 *  and below the mortar's middle across its height: drawn four times taller
 *  than wide. */
const ZOOM = { width: 320, height: 160 } as const;
export const STRETCH = ZOOM.height / (2 * ZOOM_HALF) / (ZOOM.width / PERIOD);
/** The filtered picture drawn white at this much and above, black at its
 *  negative: what the filter gives near a black–white edge. */
const SHADE = 0.15;
export const LEAN_HUE = 2;
const RULER_HUE = 0;

/** The screen's value for a luminance share: sRGB's curve, 0 to 255. */
export function srgb(luminance: number): number {
  const l = Math.min(1, Math.max(0, luminance));
  const v = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055;
  return Math.round(255 * v);
}

const greyColour = (luminance: number) => {
  const v = srgb(luminance);
  return `rgb(${v} ${v} ${v})`;
};

/** A height on the wall, tile heights up from the mortar read, in the view's units. */
const wallY = (y: number) => WALL.height / 2 - TILE * y;
const wallX = (x: number) => TILE * (x - WALL.from);

/** One row's dark tiles across the view, as rectangles. */
function darkTiles(wall: Wall, k: number): { x: number; key: number }[] {
  const offset = rowOffset(wall, k);
  const out: { x: number; key: number }[] = [];
  const first = WALL.from - BEYOND / TILE;
  const last = WALL.from + (WALL.width + BEYOND) / TILE;
  for (let j = Math.floor((first - offset) / PERIOD) - 1; offset + PERIOD * j < last; j++) {
    out.push({ x: wallX(offset + PERIOD * j), key: j });
  }
  return out;
}

/** The ruler: a translucent straight edge along mortar line `line`, its edge
 *  on the line's middle. Given `onGrab`, it is the handle that takes the
 *  pointer (`holdTouch`, so a finger elsewhere on the wall scrolls the page). */
function Ruler({
  wall,
  line,
  colour,
  held,
  onGrab,
}: {
  wall: Wall;
  line: number;
  colour: string;
  held: boolean;
  onGrab?: (e: PointerEvent<SVGGElement>) => void;
}) {
  const [a, b] = mortarSpan(wall, line);
  const y = wallY((a + b) / 2);
  const ticks = Array.from({ length: (WALL.width + 2 * BEYOND) / (TILE / 2) + 1 }, (_, i) => (i * TILE) / 2 - BEYOND);
  return (
    <g
      ref={onGrab ? holdTouch : undefined}
      className={onGrab ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
      onPointerDown={onGrab}
    >
      <rect x={-BEYOND} y={y - 6} width={WALL.width + 2 * BEYOND} height={26} fill="transparent" />
      <rect x={-BEYOND} y={y} width={WALL.width + 2 * BEYOND} height={14} fill={colour} fillOpacity={0.35} />
      <line x1={-BEYOND} y1={y} x2={WALL.width + BEYOND} y2={y} stroke={colour} strokeWidth={1.5} />
      {ticks.map((x) => (
        <line key={x} x1={x} y1={y} x2={x} y2={y + (x % TILE === 0 ? 8 : 5)} stroke={colour} strokeWidth={1} />
      ))}
    </g>
  );
}

/**
 * The wall as it hangs: rows of black and white tiles, each shifted against
 * the one below, the grey mortar between, the stretch the close view shows
 * framed, and a ruler along one mortar line. Given `onRuler`, the ruler is
 * taken by mouse or finger and moved to the line nearest it.
 */
export function WallView({
  wall,
  ruler,
  onRuler,
}: {
  wall: Wall;
  ruler: number | null;
  onRuler?: (line: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const grabbing = useRef(false);
  const [held, setHeld] = useState(false);
  const rows = Array.from({ length: ROWS.high - ROWS.low + 1 }, (_, i) => ROWS.low + i);
  const mortar = greyColour(wall.grey);
  const [z0, z1] = mortarSpan(wall, 0);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onRuler) return;
    const y = (WALL.height / 2 - p[1]) / TILE;
    const nearest = RULER_LINES.reduce((best, k) =>
      Math.abs(k * (1 + wall.mortar) - y) < Math.abs(best * (1 + wall.mortar) - y) ? k : best,
    );
    onRuler(nearest);
  };
  const release = () => {
    grabbing.current = false;
    setHeld(false);
  };
  const start = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onRuler || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = true;
    setHeld(true);
    follow(svg, e.clientX, e.clientY);
  };
  return (
    <svg
      viewBox={`0 0 ${WALL.width} ${WALL.height}`}
      role="img"
      aria-label={t("experiments.tiles.view_wall")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <rect x={-BEYOND} y={0} width={WALL.width + 2 * BEYOND} height={WALL.height} fill={mortar} />
      {rows.map((k) => {
        const top = rowSpan(wall, k)[1];
        return (
          <g key={k}>
            <rect x={-BEYOND} y={wallY(top)} width={WALL.width + 2 * BEYOND} height={TILE} fill="#fff" />
            {darkTiles(wall, k).map((tile) => (
              <rect key={tile.key} x={tile.x} y={wallY(top)} width={TILE} height={TILE} fill="#000" />
            ))}
          </g>
        );
      })}
      <rect
        x={wallX(0)}
        y={wallY(z1) - 6}
        width={TILE * PERIOD}
        height={wallY(z0) - wallY(z1) + 12}
        fill="none"
        stroke={hue(LEAN_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {ruler !== null && (
        <Ruler wall={wall} line={ruler} colour={hue(RULER_HUE)} held={held} onGrab={onRuler ? start : undefined} />
      )}
    </svg>
  );
}

/** A greyscale picture as a 24-bit BMP data URL: no canvas, so it is drawn the
 *  same in every browser and in the page's tests. `value(i, j)` is 0 to 255,
 *  `j` from the top. */
export function bmpUrl(width: number, height: number, value: (i: number, j: number) => number): string {
  const row = Math.ceil((3 * width) / 4) * 4;
  const size = 54 + row * height;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  bytes[0] = 0x42;
  bytes[1] = 0x4d;
  view.setUint32(2, size, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  for (let j = 0; j < height; j++) {
    const base = 54 + (height - 1 - j) * row;
    for (let i = 0; i < width; i++) {
      const v = value(i, j);
      bytes[base + 3 * i] = v;
      bytes[base + 3 * i + 1] = v;
      bytes[base + 3 * i + 2] = v;
    }
  }
  let text = "";
  for (let k = 0; k < size; k += 0x8000) text += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
  return `data:image/bmp;base64,${btoa(text)}`;
}

/** The close view's units for a place on the wall, tiles along and up. */
const zoomX = (x: number) => (ZOOM.width / PERIOD) * x;
const zoomY = (y: number) => ZOOM.height / 2 - (ZOOM.height / (2 * ZOOM_HALF)) * y;

/** The mortar read and the tiles beside it as they are, stretched. */
function ZoomPicture({ wall }: { wall: Wall }) {
  const [a, b] = mortarSpan(wall, 0);
  const shift = rowOffset(wall, -1);
  return (
    <g>
      <rect x={0} y={0} width={ZOOM.width} height={ZOOM.height} fill="#fff" />
      <rect x={zoomX(0)} y={0} width={zoomX(1)} height={zoomY(b)} fill="#000" />
      {[-2, 0, 2].map((x) => (
        <rect key={x} x={zoomX(shift + x)} y={zoomY(a)} width={zoomX(1)} height={ZOOM.height - zoomY(a)} fill="#000" />
      ))}
      <rect x={0} y={zoomY(b)} width={ZOOM.width} height={zoomY(a) - zoomY(b)} fill={greyColour(wall.grey)} />
    </g>
  );
}

/** The filtered picture of the close view, as an image. */
function useFiltered(wall: Wall): string {
  return useMemo(() => {
    const [, , values] = zoom(wall);
    return bmpUrl(ZOOM_ALONG, ZOOM_UP, (i, j) =>
      Math.round(255 * Math.min(1, Math.max(0, 0.5 + values[j][i] / (2 * SHADE)))),
    );
  }, [wall]);
}

/**
 * The mortar read up close: one period, two tiles long, drawn four times
 * taller than wide so the mortar's pieces show. As it is, or filtered as the
 * eye's first cells answer: bright where the picture is lighter than its
 * surroundings, dark where darker; the mortar's edges dashed, and the model's
 * lean through its middle, as steep as the stretched view makes it.
 */
export function ZoomView({ wall, filtered, tiltDeg }: { wall: Wall; filtered: boolean; tiltDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const image = useFiltered(wall);
  const [a, b] = mortarSpan(wall, 0);
  const rise = STRETCH * Math.tan((tiltDeg * Math.PI) / 180) * (ZOOM.width / 2);
  return (
    <svg
      viewBox={`0 0 ${ZOOM.width} ${ZOOM.height}`}
      role="img"
      aria-label={t(filtered ? "experiments.tiles.view_filtered" : "experiments.tiles.view_close")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {filtered ? (
        <image href={image} x={0} y={0} width={ZOOM.width} height={ZOOM.height} preserveAspectRatio="none" />
      ) : (
        <ZoomPicture wall={wall} />
      )}
      {[a, b].map((y) => (
        <line
          key={y}
          x1={0}
          y1={zoomY(y)}
          x2={ZOOM.width}
          y2={zoomY(y)}
          stroke={hue(LEAN_HUE)}
          strokeOpacity={0.8}
          strokeDasharray="4 3"
        />
      ))}
      {filtered && (
        <line
          x1={0}
          y1={ZOOM.height / 2 + rise}
          x2={ZOOM.width}
          y2={ZOOM.height / 2 - rise}
          stroke={hue(LEAN_HUE)}
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
