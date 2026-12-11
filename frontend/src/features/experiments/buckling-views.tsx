/**
 * The drawings of the buckling exhibit's page: `RulerView`.
 *
 * Apart from `buckling-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `buckling-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { type Ends, type Posture, type Ruler } from "./simulate/buckling";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing, in its own units: the ruler is drawn `LENGTH` long whatever
 *  its size (the caption gives it), its foot at `FOOT`, room above for the
 *  weights and to both sides for the bend. */
const VIEW = { left: -190, top: -24, width: 380, height: 300, length: 200, foot: 250 } as const;
/** The weights' stack at the slider's end, in drawing units, and one disc's height. */
const STACK_TALL = 60;
const DISC = 6;
export const RULER_HUE = 0;

/** The ruler from the side: its foot, its top's fixture, the weights on it,
 *  the line it stands on when straight, and how far it stands out. Given
 *  `onLoad`, the weights are dragged down to add more and up to take some off. */
export function RulerView({
  ruler,
  ends,
  shape,
  loadKg,
  topKg: top,
  onLoad,
}: {
  ruler: Ruler;
  ends: Ends;
  shape: Posture;
  loadKg: number;
  topKg: number;
  onLoad?: (kg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<{ y: number; kg: number } | null>(null);
  const scale = VIEW.length / ruler.length_m;
  const at = ([x, y]: [number, number]) => [x * scale, VIEW.foot - y * scale] as const;
  const line = shape.points.map((p) => at(p).join(",")).join(" ");
  const [tx, ty] = at(shape.top_m);
  const clampedFoot = ends !== "pinned_pinned";
  const topHeld = ends !== "clamped_free";
  const head = topHeld ? 8 : 2;
  const stack = (STACK_TALL * loadKg) / top;
  const discs = Math.ceil(stack / DISC - 1e-9);
  // Where the ruler stands out furthest, for the measure across.
  const far = shape.points.reduce((best, p) => (Math.abs(p[0]) > Math.abs(best[0]) ? p : best), shape.points[0]);
  const [fx, fy] = at(far);
  const pointerY = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    return p ? p[1] : e.clientY;
  };
  return (
    <svg
      ref={svg}
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      role={onLoad ? "group" : "img"}
      aria-label={t("experiments.buckling.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onLoad ? "select-none" : ""}`}
      onPointerMove={(e) => {
        const g = grab.current;
        if (!g || !onLoad) return;
        // Down adds weight: twice the full stack's height spans the slider's
        // whole track, so a finger has room to set it finely.
        onLoad(g.kg + ((pointerY(e) - g.y) * top) / (2 * STACK_TALL));
      }}
      onPointerUp={() => {
        grab.current = null;
      }}
      onPointerCancel={() => {
        grab.current = null;
      }}
    >
      {/* The bench, and the line the ruler stands on while straight. */}
      <rect x={-70} y={VIEW.foot + 12} width={140} height={10} className="fill-current" fillOpacity={0.35} />
      <line
        x1={0}
        y1={VIEW.foot}
        x2={0}
        y2={VIEW.foot - VIEW.length - 12}
        stroke="currentColor"
        strokeDasharray="3 4"
        vectorEffect="non-scaling-stroke"
      />
      {clampedFoot ? (
        <g className="fill-current" fillOpacity={0.55}>
          <rect x={-12} y={VIEW.foot - 14} width={9} height={26} />
          <rect x={3} y={VIEW.foot - 14} width={9} height={26} />
        </g>
      ) : (
        <g className="fill-current" fillOpacity={0.55}>
          <polygon points={`0,${VIEW.foot} -10,${VIEW.foot + 12} 10,${VIEW.foot + 12}`} />
        </g>
      )}
      {topHeld && (
        // The guide the top end slides down in, held sideways.
        <g stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
          <line x1={-11} y1={VIEW.foot - VIEW.length - 22} x2={-11} y2={ty + 10} />
          <line x1={11} y1={VIEW.foot - VIEW.length - 22} x2={11} y2={ty + 10} />
        </g>
      )}
      <polyline
        points={line}
        fill="none"
        stroke={hue(RULER_HUE)}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {!clampedFoot && <circle cx={0} cy={VIEW.foot} r={3.5} className="fill-current text-primary" />}
      {topHeld &&
        (ends === "clamped_clamped" ? (
          <rect x={-9} y={ty - head} width={18} height={head + 8} className="fill-current" fillOpacity={0.55} />
        ) : (
          <>
            <rect x={-9} y={ty - head - 3} width={18} height={head} className="fill-current" fillOpacity={0.55} />
            <circle cx={tx} cy={ty} r={3.5} className="fill-current text-primary" />
          </>
        ))}
      {/* The dish on the top end and the weights on it: the hand takes them here. */}
      <g
        ref={onLoad ? holdTouch : undefined}
        className={onLoad ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onLoad) return;
          e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
          grab.current = { y: pointerY(e), kg: loadKg };
        }}
      >
        <rect x={tx - 16} y={ty - head - 3 - 2} width={32} height={2.5} className="fill-current text-primary" />
        {Array.from({ length: discs }, (_, i) => {
          const bottom = ty - head - 5 - i * DISC;
          const tall = Math.min(DISC, stack - i * DISC);
          return (
            <rect
              key={i}
              x={tx - 13}
              y={bottom - tall + 0.6}
              width={26}
              height={Math.max(0.5, tall - 1.2)}
              rx={1.5}
              className="fill-current text-secondary"
              fillOpacity={0.75}
            />
          );
        })}
        {/* A larger target than the dish, for a finger. */}
        <rect x={tx - 22} y={ty - head - 12 - STACK_TALL} width={44} height={STACK_TALL + 14} fill="transparent" />
      </g>
      <text x={tx + 18} y={ty - head - 8} fontSize={11} className="fill-current text-primary">
        {`${formatNumber(loadKg * 1000, 0, locale)} g`}
      </text>
      {shape.bowed && Math.abs(fx) > 4 && (
        <g className="text-brand">
          <line
            x1={0}
            y1={fy}
            x2={fx}
            y2={fy}
            stroke="currentColor"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={fx / 2}
            y={fy + 14}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >{`${formatNumber(shape.sideways_m * 100, 1, locale)} cm`}</text>
        </g>
      )}
    </svg>
  );
}
