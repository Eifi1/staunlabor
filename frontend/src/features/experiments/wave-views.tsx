/**
 * The pendulum wave, drawn twice at true scale: from above, where the row's
 * bobs make the wave and the snakes, and from the end of the row, where every
 * pendulum hangs from the same bar and their lengths fan out.
 *
 * Neither frame changes with the swing, so no picture changes its size,
 * its proportions or its scale while the row is pulled aside or the swing's
 * slider moves (Marcel, 2026-12-08: from 16° on both did, under the finger,
 * and zooming out instead left them mostly empty):
 * - the end view's frame holds the widest swing the page lets go at (45°):
 *   the pendulums keep their full height, and a full pull fills the frame;
 * - the view from above keeps the frame of a 15° swing; a wider swing's
 *   offsets across the row are squeezed into it, the row itself still at
 *   its true length.
 * The angles are the caller's (`angleDeg`, the exact pendulum), one per
 * pendulum, longest first.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { STAGE, VIEW_FRAME } from "./stage";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";

/** The bobs' hue: the palette's hue for what moves by itself. */
const BOB_HUE = 2;

/** The swing the view from above is framed for, true to scale up to it. */
const TOP_FRAME_DEG = 15;
/** The widest swing the page lets go at (its slider's end, the pull's cap):
 *  the end view's frame. */
export const WIDEST_SWING_DEG = 45;

const sinDeg = (deg: number) => Math.sin((deg * Math.PI) / 180);
const cosDeg = (deg: number) => Math.cos((deg * Math.PI) / 180);

export function WaveTopView({
  lengthsM,
  anglesDeg,
  spacingM,
  reachDeg,
}: {
  lengthsM: number[];
  anglesDeg: number[];
  spacingM: number;
  /** The swing the row is let go at: wider than the frame's, it is squeezed in. */
  reachDeg: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colour = hue(BOB_HUE);
  const bob = spacingM * 0.3;
  const row = (lengthsM.length - 1) * spacingM;
  const room = Math.max(lengthsM[0] * sinDeg(TOP_FRAME_DEG), spacingM);
  const reach = room + bob * 1.5;
  // The offsets across the row, squeezed for a swing wider than the frame's.
  const widest = lengthsM[0] * sinDeg(reachDeg);
  const squeeze = widest > room ? room / widest : 1;
  const margin = spacingM;
  const points = anglesDeg.map((a, i) => [i * spacingM, lengthsM[i] * sinDeg(a) * squeeze] as const);
  return (
    <svg
      viewBox={`${-margin} ${-reach} ${row + 2 * margin} ${2 * reach}`}
      role="img"
      aria-label={t("experiments.wave.views.top")}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      {/* The bar the pendulums hang from, seen from above: a line along the row. */}
      <line
        x1={-margin / 2}
        y1={0}
        x2={row + margin / 2}
        y2={0}
        stroke="currentColor"
        strokeWidth={3}
        vectorEffect="non-scaling-stroke"
      />
      <polyline
        points={points.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke={colour}
        opacity={0.35}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {points.map(([x, y], i) => (
        <g key={i}>
          <line
            x1={x}
            y1={0}
            x2={x}
            y2={y}
            stroke="currentColor"
            opacity={0.5}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={x} cy={y} r={bob} fill={colour} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Given `onPull`, any bob can be taken by mouse or finger and the whole row
 * pulled aside with it, as at the exhibit, where a board lifts them all at
 * once (Marcel, 2026-11-20: "ähnlich interaktiv"): the angle the pointer makes
 * with the bar, in whole degrees within the slider's 1–45°; letting go lets
 * the row go.
 */
export function WaveSideView({
  lengthsM,
  anglesDeg,
  onPull,
  onLetGo,
}: {
  lengthsM: number[];
  anglesDeg: number[];
  onPull?: (deg: number) => void;
  onLetGo?: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  // Whether the pointer holds the row: a ref for the handlers, which a move
  // can reach before React has drawn the hold; the state for the cursor.
  const [holding, setHolding] = useState(false);
  const grabbed = useRef(false);
  const last = useRef<number | null>(null);
  const colour = hue(BOB_HUE);
  const longest = lengthsM[0];
  const bob = longest * 0.035;
  const half = longest * sinDeg(WIDEST_SWING_DEG) + bob * 2;
  const top = -bob * 2;
  const bottom = longest + bob * 2;
  // The pointer's angle from the bar. The box may be narrower than the view
  // box (its height is capped), so the browser's own matrix maps it
  // (`svgPoint`); a page without one (a test) has the box stand for the view box.
  const pull = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p) return;
    const [x, y] = p;
    const deg = Math.round(
      Math.min(WIDEST_SWING_DEG, Math.max(1, Math.abs(Math.atan2(x, Math.max(y, bob))) * (180 / Math.PI))),
    );
    last.current = deg;
    onPull?.(deg);
  };
  const release = () => {
    if (!grabbed.current) return;
    grabbed.current = false;
    setHolding(false);
    if (last.current !== null) onLetGo?.(last.current);
  };
  return (
    <svg
      viewBox={`${-half} ${top} ${2 * half} ${bottom - top}`}
      role="img"
      aria-label={t("experiments.wave.views.side")}
      className={`${STAGE.wide} ${VIEW_FRAME} ${onPull ? "select-none" : ""} ${holding ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grabbed.current) pull(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* The bar, end on, and the floor of the swing's lowest point. */}
      <circle cx={0} cy={0} r={bob * 0.8} className="fill-current text-primary" />
      {lengthsM.map((length, i) => {
        const x = length * sinDeg(anglesDeg[i]);
        const y = length * cosDeg(anglesDeg[i]);
        // The longest is drawn first and faintest, the shortest last and
        // strongest: from the end of the row, the near ones are the short ones.
        const share = lengthsM.length > 1 ? i / (lengthsM.length - 1) : 1;
        return (
          <g key={i} opacity={0.35 + 0.65 * share}>
            <line x1={0} y1={0} x2={x} y2={y} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <circle cx={x} cy={y} r={bob} fill={colour} />
            {onPull && (
              // A swinging ball is hard to catch: the hold is four of its radii
              // round it, unseen.
              <circle
                cx={x}
                cy={y}
                r={bob * 4}
                fill="transparent"
                className={holding ? undefined : "cursor-grab"}
                ref={holdTouch}
                onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
                  const svg = e.currentTarget.ownerSVGElement;
                  if (!svg) return;
                  svg.setPointerCapture?.(e.pointerId);
                  grabbed.current = true;
                  setHolding(true);
                  pull(svg, e.clientX, e.clientY);
                }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
