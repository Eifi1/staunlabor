/**
 * The drawing of the page about counting an area: `BoardView`, the board with its nails, the band and what is drawn into the area.
 *
 * Apart from `pegboard-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pegboard-sections.tsx` the text below it, and this file the drawing. What is drawn is the port's (`simulate/pegboard.ts`).
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { halves, LAST_NAIL, nailsInside, pieces, type Bands, type Look, type Nail } from "./simulate/pegboard";
import { STAGE, VIEW_FRAME } from "./stage";

const INSIDE_HUE = 0;
const BAND_HUE = 3;

/** The board in the drawing: the first nail's place, and from one nail to the next. */
const BOARD = { size: 364, margin: 22, pitch: 40 } as const;
const NAILS = Array.from({ length: LAST_NAIL + 1 }, (_, i) => i);
/** A whole disc: two neighbours do not touch. */
const DISC = 18;
/** The circle that the round shape is compared with: round the board's middle, in nail spacings. */
const CIRCLE = { x: 4, y: 4, radius: 4 } as const;

const across = (x: number) => BOARD.margin + BOARD.pitch * x;
const down = (y: number) => BOARD.margin + BOARD.pitch * (LAST_NAIL - y);
const ring = (corners: readonly Nail[]) => corners.map(([x, y]) => `${across(x)},${down(y)}`).join(" ");
const outline = (corners: readonly Nail[]) => `M${corners.map(([x, y]) => `${across(x)} ${down(y)}`).join(" L")} Z`;

/** The nail nearest to a pointer, the board's last one if the pointer is past it. */
function nailUnder(svg: SVGSVGElement, clientX: number, clientY: number): Nail | null {
  const p = svgPoint(svg, clientX, clientY);
  if (!p) return null;
  const onBoard = (v: number) => Math.min(LAST_NAIL, Math.max(0, Math.round((v - BOARD.margin) / BOARD.pitch)));
  return [onBoard(p[0]), LAST_NAIL - onBoard(p[1])];
}

/** A corner of one of the bands, or the side that begins there. */
export interface Place {
  band: number;
  corner: number;
}

/** The reader's hand on the band. `onPull` answers whether the new corner could be put there. */
export interface Hand {
  onHold: (corner: Place) => void;
  onMove: (corner: Place, to: Nail) => void;
  onPull: (side: Place, to: Nail) => boolean;
  onLetGo: () => void;
}

/** Holds a corner or a side from the press until the pointer lets go; a side becomes a corner at the first nail it is pulled to. */
function useHand(hand?: Hand) {
  const held = useRef<(Place & { side: boolean }) | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const grab = (e: PointerEvent<SVGElement>, place: Place, side: boolean) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!hand || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    held.current = { ...place, side };
    setGrabbing(true);
    if (!side) hand.onHold(place);
  };
  const release = () => {
    if (!held.current) return;
    held.current = null;
    setGrabbing(false);
    hand?.onLetGo();
  };
  const onBoard = {
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const now = held.current;
      const to = now && nailUnder(e.currentTarget, e.clientX, e.clientY);
      if (!hand || !now || !to) return;
      if (!now.side) hand.onMove(now, to);
      else if (hand.onPull(now, to)) held.current = { band: now.band, corner: now.corner + 1, side: false };
    },
    onPointerUp: release,
    onPointerCancel: release,
  };
  return { grab, grabbing, onBoard };
}

/** The area cut into its smallest triangles. */
function Triangles({ bands }: { bands: Bands }) {
  const hue = useChartHue();
  const cut = useMemo(() => halves(bands), [bands]);
  return cut.map((corners) => (
    <polygon
      key={ring(corners)}
      points={ring(corners)}
      fill={hue(INSIDE_HUE)}
      fillOpacity={0.15}
      stroke={hue(INSIDE_HUE)}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  ));
}

/** The piece of a disc that a nail on the band has: counterclockwise on the board, whose rows are counted from below. */
function wedge(x: number, y: number, start: number, turn: number): string {
  const [cx, cy] = [across(x), down(y)];
  const at = (angle: number) => `${cx + DISC * Math.cos(angle)} ${cy - DISC * Math.sin(angle)}`;
  return `M${cx} ${cy} L${at(start)} A${DISC} ${DISC} 0 ${turn > 0.5 ? 1 : 0} 0 ${at(start + 2 * Math.PI * turn)} Z`;
}

/** Every nail's share of a disc: a whole one inside, on the band the piece that lies in the area. */
function Discs({ bands }: { bands: Bands }) {
  const hue = useChartHue();
  return (
    <>
      {nailsInside(bands).map(([x, y]) => (
        <circle key={`${x},${y}`} cx={across(x)} cy={down(y)} r={DISC} fill={hue(INSIDE_HUE)} fillOpacity={0.6} />
      ))}
      {pieces(bands).map(({ x, y, start_rad, turn }) => (
        <path key={`${x},${y}`} d={wedge(x, y, start_rad, turn)} fill={hue(BAND_HUE)} fillOpacity={0.75} />
      ))}
    </>
  );
}

/** The nails: small beyond the area, filled inside, rings on the band. */
function Nails({ bands }: { bands: Bands }) {
  const hue = useChartHue();
  return (
    <>
      {NAILS.flatMap((x) =>
        NAILS.map((y) => <circle key={`${x},${y}`} cx={across(x)} cy={down(y)} r={2.5} fill="currentColor" />),
      )}
      {nailsInside(bands).map(([x, y]) => (
        <circle key={`${x},${y}`} cx={across(x)} cy={down(y)} r={6} fill={hue(INSIDE_HUE)} data-testid="inside" />
      ))}
      {pieces(bands).map(({ x, y }) => (
        <circle
          key={`${x},${y}`}
          cx={across(x)}
          cy={down(y)}
          r={6}
          fill="var(--bg-surface-2)"
          stroke={hue(BAND_HUE)}
          strokeWidth={3}
          data-testid="on-band"
        />
      ))}
    </>
  );
}

/** The bands' sides and corners for the hand: wide where they are pressed, the corners with their numbers. */
function Handles({
  bands,
  chosen,
  grab,
}: {
  bands: Bands;
  chosen: number;
  grab: (e: PointerEvent<SVGElement>, place: Place, side: boolean) => void;
}) {
  const hue = useChartHue();
  const places = bands.flatMap((nails, band) =>
    nails.map((nail, corner) => ({ band, corner, nail, next: nails[(corner + 1) % nails.length] })),
  );
  return (
    <>
      {places.map(({ band, corner, nail, next }, i) => (
        <line
          key={i}
          ref={holdTouch}
          x1={across(nail[0])}
          y1={down(nail[1])}
          x2={across(next[0])}
          y2={down(next[1])}
          stroke="transparent"
          strokeWidth={24}
          pointerEvents="stroke"
          className="cursor-grab"
          onPointerDown={(e) => grab(e, { band, corner }, true)}
          data-testid={`side-${i + 1}`}
        />
      ))}
      {places.map(({ band, corner, nail: [x, y] }, i) => (
        <g
          key={i}
          ref={holdTouch}
          className="cursor-grab"
          onPointerDown={(e) => grab(e, { band, corner }, false)}
          data-testid={`corner-${i + 1}`}
        >
          <circle cx={across(x)} cy={down(y)} r={17} fill="transparent" />
          <circle
            cx={across(x)}
            cy={down(y)}
            r={9}
            fill="var(--bg-surface-2)"
            stroke={hue(BAND_HUE)}
            strokeWidth={i === chosen ? 4 : 2}
          />
          <text
            x={across(x)}
            y={down(y) + 4}
            fontSize={11}
            fontWeight={i === chosen ? 700 : 500}
            textAnchor="middle"
            className="fill-current"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </>
  );
}

/** The board: its grid and nails, the bands, and the nails, the triangles or the pieces of discs in the area. */
export function BoardView({
  bands,
  look,
  circle = false,
  chosen = 0,
  hand,
}: {
  bands: Bands;
  look: Look;
  /** Whether the circle of radius 4 is drawn too. */
  circle?: boolean;
  /** The corner that the sliders move, counted over both bands. */
  chosen?: number;
  hand?: Hand;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { grab, grabbing, onBoard } = useHand(hand);
  const [first, last] = [across(0), across(LAST_NAIL)];
  return (
    <svg
      viewBox={`0 0 ${BOARD.size} ${BOARD.size}`}
      role="img"
      aria-label={t(`experiments.pegboard.views.${look}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${grabbing ? "cursor-grabbing" : ""}`}
      {...onBoard}
    >
      {NAILS.map((i) => (
        <path
          key={i}
          d={`M${first},${down(i)} H${last} M${across(i)},${first} V${last}`}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
      ))}
      <path d={bands.map(outline).join(" ")} fillRule="evenodd" fill={hue(BAND_HUE)} fillOpacity={0.18} />
      {circle && (
        <circle
          cx={across(CIRCLE.x)}
          cy={down(CIRCLE.y)}
          r={BOARD.pitch * CIRCLE.radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="6 5"
          data-testid="circle"
        />
      )}
      {look === "halves" && <Triangles bands={bands} />}
      {look === "turns" && <Discs bands={bands} />}
      <path
        d={bands.map(outline).join(" ")}
        fill="none"
        stroke={hue(BAND_HUE)}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {look === "nails" && <Nails bands={bands} />}
      {hand && <Handles bands={bands} chosen={chosen} grab={grab} />}
    </svg>
  );
}
