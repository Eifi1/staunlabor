/**
 * The drawings of the page of the strip with one side: `StripView`, the strip
 * in space with the ant or the scissors on it, and `FlatView`, the same strip
 * before it is glued.
 *
 * Apart from `mobius-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mobius-sections.tsx` the text below it, and
 * `mobius-scene.ts` the arithmetic from the surface to the picture.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { BOX, scene, type Facet, type Traveller, type Vec2 } from "./mobius-scene";
import { LENGTH_CM, WIDTH_CM, cutLines, figures, type Strip, type StripFigures } from "./simulate/mobius";
import { STAGE, VIEW_FRAME } from "./stage";

const PAINT_HUE = 0;
const PIECE_HUES = [0, 1] as const;
const CUT_HUE = 3;
/** How much of its hue a face keeps, the rest the page's surface: a two-sided piece's faces differ. */
const SHARE = { front: 92, back: 48, paper: 36 } as const;
/** Of a turn of the view, degrees for each pixel dragged. */
const DRAG_DEG = 0.6;
/** The strip laid flat: its left end, its top, pixels a centimetre. */
const FLAT = { width: 480, height: 96, left: 40, top: 23, scale: 10 } as const;

const path = (points: readonly Vec2[]) => `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}`;

/** A facet's colour: the paper, the ant's paint, or its piece, a little darker where it faces the eye. */
function useShade(strip: Strip, shown: StripFigures): (f: Facet) => string {
  const hue = useChartHue();
  const cut = shown.closed && strip.cut !== "none";
  return (f) => {
    const mixed = (colour: string, share: number) =>
      `color-mix(in oklab, ${colour} ${Math.round(share * (0.7 + 0.3 * f.square))}%, var(--bg-surface))`;
    if (cut) {
      const back = !f.front && shown.pieces[f.piece].sides === 2;
      return mixed(hue(PIECE_HUES[f.piece]), back ? SHARE.back : SHARE.front);
    }
    return f.painted ? mixed(hue(PAINT_HUE), SHARE.front) : mixed("currentColor", SHARE.paper);
  };
}

function Facets({ facets, shade }: { facets: Facet[]; shade: (f: Facet) => string }) {
  const hue = useChartHue();
  return (
    <>
      {facets.map((f, i) => (
        <g key={i}>
          {/* A hair of its own colour round it, so no light shows through a seam. */}
          <path d={`${path(f.outline)}Z`} fill={shade(f)} stroke={shade(f)} strokeWidth={0.6} />
          <path d={f.edges.map(path).join("")} fill="none" stroke="currentColor" strokeWidth={1.2} />
          {f.join && <path d={path(f.join)} fill="none" stroke="currentColor" strokeDasharray="4 3" />}
          {f.cuts.length > 0 && (
            <path d={f.cuts.map(path).join("")} fill="none" stroke={hue(CUT_HUE)} strokeWidth={2.4} />
          )}
        </g>
      ))}
    </>
  );
}

/** The ant, dark, or the scissors, in the cut's colour. */
function Goer({ goer, ant }: { goer: Traveller; ant: boolean }) {
  const hue = useChartHue();
  const [body, ...legs] = goer.lines;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
      {ant ? (
        <>
          <path d={legs.map(path).join("")} stroke="currentColor" strokeWidth={1.6} />
          <path d={path(body)} stroke="currentColor" strokeWidth={3} />
          {body.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 1 ? 3 : 4.2} fill="currentColor" />
          ))}
        </>
      ) : (
        <>
          <path d={goer.lines.map(path).join("")} stroke="currentColor" strokeWidth={3} />
          {goer.lines.map(([[x, y]], i) => (
            <circle key={i} cx={x} cy={y} r={4.5} stroke="currentColor" strokeWidth={2.4} />
          ))}
          <circle cx={goer.spot[0]} cy={goer.spot[1]} r={2.6} fill={hue(CUT_HUE)} />
        </>
      )}
    </g>
  );
}

/** Dragged sideways, the ring turns with the hand; up and down is left to the page, so a phone still scrolls. */
function useTurning(turn: number, onTurn?: (turn: number) => void) {
  const drag = useRef<{ x: number; turn: number } | null>(null);
  if (!onTurn) return {};
  const up = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, turn };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const from = drag.current;
      if (!from) return;
      const turned = Math.round(from.turn + (e.clientX - from.x) * DRAG_DEG);
      onTurn(((turned % 360) + 360) % 360);
    },
    onPointerUp: up,
    onPointerCancel: up,
  };
}

/** The strip in space: whole, being cut, or in its pieces. */
export function StripView({
  strip,
  shown,
  turn,
  onTurn,
}: {
  strip: Strip;
  shown: StripFigures;
  turn: number;
  onTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shade = useShade(strip, shown);
  const { facets, traveller } = scene(strip, shown, turn);
  // What lies further off than the goer is drawn before it, the rest over it.
  const over = traveller ? facets.findIndex((f) => f.depth > traveller.depth) : -1;
  const split = over < 0 ? facets.length : over;
  const ant = strip.cut === "none";
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.mobius.view_strip")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      {...useTurning(turn, onTurn)}
    >
      <Facets facets={facets.slice(0, split)} shade={shade} />
      {traveller && <Goer goer={traveller} ant={ant} />}
      <Facets facets={facets.slice(split)} shade={shade} />
      {/* Behind the paper the ant is not to be seen: a ring says where she is. */}
      {traveller?.behind && (
        <circle
          cx={traveller.spot[0]}
          cy={traveller.spot[1]}
          r={11}
          fill="none"
          stroke={hue(CUT_HUE)}
          strokeWidth={1.8}
          strokeDasharray="4 3"
        />
      )}
    </svg>
  );
}

/** The strip's lanes between the cuts, from the edge B up to the edge A, each with its piece. */
function lanesOf(strip: Strip, shown: StripFigures) {
  const cuts = shown.closed ? cutLines(strip.twists, strip.cut) : [];
  const bounds = [-WIDTH_CM / 2, ...cuts, WIDTH_CM / 2];
  return bounds.slice(1).map((high, i) => {
    const middle = (bounds[i] + high) / 2;
    const near = (lane: number) => Math.abs(lane - middle) < 1e-9;
    const piece = shown.pieces.findIndex((p) => near(p.lane_cm) || (p.rounds === 2 && near(-p.lane_cm)));
    return { high, wide: high - bounds[i], piece };
  });
}

/** How far the goer has come, on the strip laid flat: along it, across it, and in which round. */
function flatGoer(strip: Strip, goal: number) {
  const second = strip.way > 1 || (strip.way === 1 && goal === 2);
  const v = cutLines(strip.twists, strip.cut).at(-1) ?? 0;
  const odd = strip.twists % 2 === 1;
  return { along: second ? strip.way - 1 : strip.way, v: second && odd ? -v : v, begun: v, second };
}

/**
 * The strip before it is glued. The letters say which corner meets which: A
 * comes to A and B to B, so an odd number of half-twists has them swapped on
 * the right. Once cut, a piece's lanes share its colour.
 */
export function FlatView({ strip, label }: { strip: Strip; label: string }) {
  const hue = useChartHue();
  const shown = figures(strip);
  const { along, v, begun, second } = flatGoer(strip, shown.goal);
  const cut = strip.cut !== "none";
  const [right, bottom] = [FLAT.left + LENGTH_CM * FLAT.scale, FLAT.top + WIDTH_CM * FLAT.scale];
  const yOf = (at: number) => (FLAT.top + bottom) / 2 - at * FLAT.scale;
  const x = FLAT.left + along * LENGTH_CM * FLAT.scale;
  const painted = cut ? 0 : (second ? 1 : along) * LENGTH_CM * FLAT.scale;
  const ends = strip.twists % 2 ? ["B", "A"] : ["A", "B"];
  return (
    <svg
      viewBox={`0 0 ${FLAT.width} ${FLAT.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lanesOf(strip, shown).map((lane) => (
        <rect
          key={lane.high}
          x={FLAT.left}
          y={yOf(lane.high)}
          width={LENGTH_CM * FLAT.scale}
          height={lane.wide * FLAT.scale}
          fill={cut && shown.closed ? hue(PIECE_HUES[lane.piece]) : "var(--bg-surface)"}
          fillOpacity={cut && shown.closed ? 0.75 : 1}
          stroke="currentColor"
        />
      ))}
      <rect
        x={FLAT.left}
        y={FLAT.top}
        width={painted}
        height={bottom - FLAT.top}
        fill={hue(PAINT_HUE)}
        fillOpacity={0.6}
      />
      {cut && (
        <g stroke={hue(CUT_HUE)} strokeWidth={2.4}>
          <line x1={FLAT.left} x2={second ? right : x} y1={yOf(begun)} y2={yOf(begun)} />
          {second && <line x1={FLAT.left} x2={x} y1={yOf(v)} y2={yOf(v)} />}
        </g>
      )}
      <g fontSize={16} textAnchor="middle" className="fill-current">
        <text x={FLAT.left - 18} y={FLAT.top + 15}>
          A
        </text>
        <text x={FLAT.left - 18} y={bottom - 4}>
          B
        </text>
        <text x={right + 18} y={FLAT.top + 15}>
          {ends[0]}
        </text>
        <text x={right + 18} y={bottom - 4}>
          {ends[1]}
        </text>
      </g>
      {/* Hollow: on the back, seen through the paper. */}
      {!(cut && shown.closed) && (
        <circle
          cx={x}
          cy={yOf(v)}
          r={6}
          className="text-primary"
          fill={second && !cut ? "var(--bg-surface)" : "currentColor"}
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
