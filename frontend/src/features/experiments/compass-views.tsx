/**
 * The drawings of the compass needles' page: `DiscView`, the disc from above
 * with its needles and the hand magnet to drag.
 *
 * Apart from `compass-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `compass-sections.tsx`
 * the text and the charts below it, and this file the drawing.
 */

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { DISC_RADIUS, NEEDLE_LENGTH_M, sites, type Disc, type Magnet } from "./simulate/compass";
import { VIEW_FRAME } from "./stage";

/** The drawing, in spacings from the disc's centre, y up. */
const HALF = 10;
/** The disc's rim, a little beyond its outermost pivots. */
const RIM = DISC_RADIUS + 0.6;
/** Where the magnet waits while nobody holds it: the corner, off the disc. */
const PARKED: [number, number] = [8.4, -8.4];
/** The drawn magnet's radius, spacings. */
const MAGNET_R = 0.75;
/** A needle's drawn width against its length. */
const WIDTH = 0.3;
/** The keys move the magnet a centimetre, with Shift four. */
const KEY_STEP_M = 0.01;

/** The north halves red (the palette's), the south halves in the ink. */
export const NORTH_HUE = 4;
const MAGNET_HUE = 2;

/** Every needle as two triangles meeting at its pivot: the north halves in one
 *  path, the south halves in another (two elements, not 482, each frame). */
function needlePaths(
  points: readonly [number, number][],
  east: ArrayLike<number>,
  north: ArrayLike<number>,
  half: number,
): [string, string] {
  const w = WIDTH * half;
  const tips: string[] = [];
  const tails: string[] = [];
  const f = (v: number) => v.toFixed(3);
  points.forEach(([x, y], i) => {
    const dx = east[i];
    const dy = -north[i];
    const cx = x;
    const cy = -y;
    const side = `L ${f(cx - w * dy)} ${f(cy + w * dx)} L ${f(cx + w * dy)} ${f(cy - w * dx)} Z`;
    tips.push(`M ${f(cx + half * dx)} ${f(cy + half * dy)} ${side}`);
    tails.push(`M ${f(cx - half * dx)} ${f(cy - half * dy)} ${side}`);
  });
  return [tips.join(" "), tails.join(" ")];
}

/** The hand magnet: where it is, in spacings on the drawing, and its handle. */
function MagnetHandle({
  at,
  held,
  label,
  valueText,
  onGrab,
  onKeyDown,
}: {
  at: [number, number];
  held: boolean;
  label: string;
  valueText: string;
  onGrab: (e: PointerEvent<SVGGElement>) => void;
  onKeyDown: (e: KeyboardEvent<SVGGElement>) => void;
}) {
  const hue = useChartHue();
  return (
    <g
      transform={`translate(${at[0]} ${-at[1]})`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={valueText}
      className={held ? "cursor-grabbing outline-none" : "cursor-grab outline-none"}
      ref={holdTouch}
      onPointerDown={onGrab}
      onKeyDown={onKeyDown}
    >
      <circle r={MAGNET_R * 1.8} fill="transparent" />
      <circle r={MAGNET_R} fill={hue(MAGNET_HUE)} fillOpacity={held ? 0.95 : 0.75} />
      <text y={0.32} fontSize={0.9} fontWeight={700} textAnchor="middle" fill="#ffffff">
        N
      </text>
    </g>
  );
}

/**
 * The disc from above, north up: every needle, its north half red; the
 * magnet in the corner, to be dragged over the disc. Held there, it acts;
 * let go, it is lifted off and goes back. The arrow keys bring it on and move
 * it, Escape lifts it.
 */
export function DiscView({
  disc,
  east,
  north,
  magnet,
  onMagnet,
  label,
}: {
  disc: Disc;
  east: ArrayLike<number>;
  north: ArrayLike<number>;
  magnet: Magnet | null;
  onMagnet?: (next: Magnet | null) => void;
  label: string;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const points = useMemo(() => sites(disc.lattice), [disc.lattice]);
  const pivots = useMemo(
    () => points.map(([x, y]) => `M ${x.toFixed(3)} ${(-y).toFixed(3)} h 0.001`).join(" "),
    [points],
  );
  const holding = useRef(false);
  const [held, setHeld] = useState(false);
  const half = NEEDLE_LENGTH_M / disc.spacing_m / 2;
  const [tips, tails] = needlePaths(points, east, north, half);
  const at: [number, number] = magnet ? [magnet.x_m / disc.spacing_m, magnet.y_m / disc.spacing_m] : PARKED;
  const inside = (x: number, y: number): Magnet | null => {
    const r = Math.hypot(x, y);
    const k = r > RIM ? RIM / r : 1;
    return { x_m: x * k * disc.spacing_m, y_m: y * k * disc.spacing_m };
  };
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (p) onMagnet?.(inside(p[0], -p[1]));
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    setHeld(false);
    onMagnet?.(null);
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onMagnet || !svg) return;
    e.stopPropagation();
    svg.setPointerCapture?.(e.pointerId);
    holding.current = true;
    setHeld(true);
    place(svg, e.clientX, e.clientY);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    if (!onMagnet) return;
    if (e.key === "Escape") {
      e.preventDefault();
      onMagnet(null);
      return;
    }
    const step = (e.shiftKey ? 4 * KEY_STEP_M : KEY_STEP_M) / disc.spacing_m;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const from: [number, number] = magnet ? at : [0, 0];
    onMagnet(inside(from[0] + (magnet ? move[0] : 0), from[1] + (magnet ? move[1] : 0)));
  };
  const cm = (m: number) => (m * 100).toFixed(1);
  const valueText = magnet
    ? t("experiments.compass.play.magnet_at", { east: cm(magnet.x_m), north: cm(magnet.y_m) })
    : t("experiments.compass.play.magnet_off");
  return (
    <svg
      viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
      role={onMagnet ? "group" : "img"}
      aria-label={label}
      className={`${VIEW_FRAME} aspect-square select-none`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle
        r={RIM}
        className="fill-current"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={0.08}
      />
      <path d="M 0 -9.9 l -0.45 0.9 h 0.9 Z" className="fill-current" fillOpacity={0.6} />
      <text x={0.7} y={-9.05} fontSize={0.8} className="fill-current" fillOpacity={0.7}>
        {t("experiments.compass.play.north_mark")}
      </text>
      <path d={pivots} stroke="currentColor" strokeOpacity={0.5} strokeWidth={0.12} strokeLinecap="round" />
      <path d={tails} className="fill-current" fillOpacity={0.7} />
      <path d={tips} fill={hue(NORTH_HUE)} />
      {magnet && (
        <circle
          cx={at[0]}
          cy={-at[1]}
          r={1.5 / (disc.spacing_m * 100)}
          fill="none"
          stroke={hue(MAGNET_HUE)}
          strokeOpacity={0.5}
          strokeWidth={0.06}
          strokeDasharray="0.2 0.15"
        />
      )}
      {onMagnet ? (
        <MagnetHandle
          at={at}
          held={held}
          label={t("experiments.compass.play.magnet")}
          valueText={valueText}
          onGrab={grab}
          onKeyDown={keys}
        />
      ) : null}
    </svg>
  );
}
