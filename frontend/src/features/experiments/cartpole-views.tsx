/**
 * The drawing of the inverted pendulum's page: `CartPoleView`, the cart on its
 * rail from the side with its links, the top weight held by mouse or finger.
 *
 * Apart from `cartpole-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cartpole-sections.tsx`
 * the text and the charts, this file the drawing.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { RAIL_M, type Chain } from "./simulate/cartpole";
import { VIEW_FRAME } from "./stage";

const LINK_HUE = 2;
/** The cart's width and height, m, drawn to scale with the links. */
const CART_W = 0.12;
const CART_H = 0.045;
/** Room round the drawing, m. */
const MARGIN = 0.06;

/** The weights' places from the cart's pivot, m, up negative as an SVG's y. */
function joints(chain: Chain, y: readonly number[]): [number, number][] {
  const out: [number, number][] = [[y[0], 0]];
  for (let k = 0; k < chain.links; k++) {
    const [px, py] = out[k];
    out.push([px + chain.length_m * Math.sin(y[1 + k]), py - chain.length_m * Math.cos(y[1 + k])]);
  }
  return out;
}

export function CartPoleView({
  chain,
  y,
  onHold,
  onLetGo,
}: {
  chain: Chain;
  /** The state: the cart's place, the angles from upright, then the rates. */
  y: readonly number[];
  /** The top weight taken by mouse or finger, to the point given (m along the
   *  rail, m above it), and let go. */
  onHold?: (point: [number, number]) => void;
  onLetGo?: () => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colour = hue(LINK_HUE);
  const svg = useRef<SVGSVGElement | null>(null);
  const holding = useRef(false);
  const [dragging, setDragging] = useState(false);
  const half = chain.links * chain.length_m + MARGIN;
  const wide = RAIL_M + CART_W / 2 + MARGIN;
  const points = joints(chain, y);
  const [tx, ty] = points[points.length - 1];
  const weight = chain.length_m * 0.09;
  const follow = (clientX: number, clientY: number) => {
    const point = svg.current ? svgPoint(svg.current, clientX, clientY) : null;
    if (point) onHold?.([point[0], -point[1]]);
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    setDragging(false);
    onLetGo?.();
  };
  return (
    <svg
      ref={svg}
      viewBox={`${-wide} ${-half} ${2 * wide} ${2 * half}`}
      role="img"
      aria-label={t("experiments.cartpole.view")}
      className={`${VIEW_FRAME} ${onHold ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (holding.current) follow(e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* Upright, dashed: where the links stand when they stand. */}
      <line
        x1={y[0]}
        y1={0}
        x2={y[0]}
        y2={-chain.links * chain.length_m}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.45}
        vectorEffect="non-scaling-stroke"
      />
      {/* The rail and its two ends. */}
      <line
        x1={-RAIL_M - CART_W / 2}
        y1={0}
        x2={RAIL_M + CART_W / 2}
        y2={0}
        stroke="currentColor"
        strokeWidth={3}
        opacity={0.5}
        vectorEffect="non-scaling-stroke"
      />
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={side * (RAIL_M + CART_W / 2)}
          y1={-CART_H}
          x2={side * (RAIL_M + CART_W / 2)}
          y2={CART_H}
          stroke="currentColor"
          strokeWidth={3}
          opacity={0.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <rect
        x={y[0] - CART_W / 2}
        y={-CART_H / 2}
        width={CART_W}
        height={CART_H}
        rx={CART_H / 4}
        className="fill-current text-secondary"
        opacity={0.7}
      />
      <polyline
        points={points.map(([px, py]) => `${px},${py}`).join(" ")}
        fill="none"
        stroke={colour}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={y[0]} cy={0} r={weight * 0.5} className="fill-current text-primary" />
      {points.slice(1).map(([px, py], k) => (
        <circle key={k} cx={px} cy={py} r={weight} fill={colour} />
      ))}
      {onHold && (
        // A moving weight is hard to catch: the hold is three of its radii round it, unseen.
        <circle
          cx={tx}
          cy={ty}
          r={weight * 3}
          fill="transparent"
          className={dragging ? "cursor-grabbing" : "cursor-grab"}
          ref={holdTouch}
          onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            holding.current = true;
            setDragging(true);
            follow(e.clientX, e.clientY);
          }}
        />
      )}
    </svg>
  );
}
