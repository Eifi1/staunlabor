/**
 * The drawings of the kapitza exhibit's page: `KapitzaView`.
 *
 * Apart from `kapitza-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kapitza-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { type KapitzaPendulum } from "./simulate/kapitza";
import { VIEW_FRAME } from "./stage";

const ROD_HUE = 2;

/** Where the bob is from the pivot, m, y down: hanging at `θ = 0`. */
function bobOf(k: KapitzaPendulum, theta: number): [number, number] {
  return [k.length_m * Math.sin(theta), k.length_m * Math.cos(theta)];
}

export function KapitzaView({
  k,
  theta,
  pivot,
  blurred,
  onHold,
  onLetGo,
}: {
  k: KapitzaPendulum;
  theta: number;
  /** The pivot below its middle, m. */
  pivot: number;
  /** Drawn as the blur of its travel rather than where it is. */
  blurred: boolean;
  /** The bob taken by mouse or finger, to the angle given, and let go. */
  onHold?: (theta: number) => void;
  onLetGo?: () => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colour = hue(ROD_HUE);
  const svg = useRef<SVGSVGElement | null>(null);
  const holding = useRef(false);
  const [dragging, setDragging] = useState(false);
  const l = k.length_m;
  const margin = l * 0.2;
  const base = l * 1.35;
  const shown = blurred ? 0 : pivot;
  const [bx, by] = bobOf(k, theta);
  const bob = l * 0.06;
  const follow = (clientX: number, clientY: number) => {
    const point = svg.current ? svgPoint(svg.current, clientX, clientY) : null;
    if (!point) return;
    onHold?.(Math.atan2(point[0], point[1] - shown));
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
      viewBox={`${-(l + margin)} ${-(l + margin)} ${2 * (l + margin)} ${l + margin + base + margin * 0.5}`}
      role="img"
      aria-label={t("experiments.kapitza.view")}
      className={`${VIEW_FRAME} ${onHold ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (holding.current) follow(e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* Upright, dashed: where the rod stands when it stands. */}
      <line
        x1={0}
        y1={shown}
        x2={0}
        y2={shown - l * 1.1}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.5}
        vectorEffect="non-scaling-stroke"
      />
      {/* The motor's block and the post it shakes, behind the rod. */}
      <rect
        x={-l * 0.25}
        y={base - l * 0.12}
        width={l * 0.5}
        height={l * 0.2}
        rx={l * 0.03}
        className="fill-current text-secondary"
        opacity={0.35}
      />
      <line
        x1={0}
        y1={base - l * 0.12}
        x2={0}
        y2={shown}
        stroke="currentColor"
        strokeWidth={6}
        opacity={0.35}
        vectorEffect="non-scaling-stroke"
      />
      {blurred && k.amplitude_m > 0 && (
        // The pivot's travel, ±a, true to scale.
        <rect
          x={-bob * 0.9}
          y={-k.amplitude_m - bob * 0.6}
          width={bob * 1.8}
          height={2 * k.amplitude_m + bob * 1.2}
          rx={bob * 0.6}
          className="fill-current text-primary"
          opacity={0.25}
        />
      )}
      <line
        x1={0}
        y1={shown}
        x2={bx}
        y2={shown + by}
        stroke={colour}
        strokeWidth={4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={0} cy={shown} r={bob * 0.45} className="fill-current text-primary" />
      <circle cx={bx} cy={shown + by} r={bob} fill={colour} />
      {onHold && (
        // A moving bob is hard to catch: the hold is three of its radii round it, unseen.
        <circle
          cx={bx}
          cy={shown + by}
          r={bob * 3}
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
