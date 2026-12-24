/**
 * The drawings of the page of the triangle that cannot be: `EyeView` (the three beams as
 * the eye sees them, turned by a drag) and `AsideView` (the same beams from one fixed place
 * beside them, with the two lines of sight).
 *
 * Apart from `impossible-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `impossible-sections.tsx` the text
 * below it. Every place drawn is the port's (`simulate/impossible.ts`), and so is the order
 * the faces cover each other in; the drawing's own are the colours, the scale and where
 * the fixed place is.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CORNERS,
  HALF_M,
  MIDDLE,
  TILT_MOST_DEG,
  TURN_MOST_DEG,
  frame,
  project,
  scene,
  type Face,
  type Tone,
  type Vec2,
  type Vec3,
  type View,
} from "./simulate/impossible";
import { STAGE, VIEW_FRAME } from "./stage";

const BEAM_HUE = 0;
const MARK_HUE = 1;
const CUT_HUE = 3;
const BOX = { width: 320, height: 260 } as const;
/** Pixels a metre: the beams at their thickest, tilted furthest from nearest by, still fit the frame. */
const EYE_SCALE = 131;
/** The fixed place: 60° round from the spot, a little above, far away; its picture lies lower for the lines above it. */
const ASIDE = { turn_deg: 60, tilt_deg: 12, distance_m: 60, scale: 92, down: 20, ray_m: 0.7 } as const;
/** How far a drag turns the view, and the step it keeps to (the sliders'). */
const DRAG = { degrees: 0.5, step: 0.5 } as const;
/** The two ends are marked once their pictures are so far apart, px: at the spot the marks would only hide the corner. */
const MARKED_PX = 5;
/** The least length on the picture, px, of a line of sight that carries the words beside it. */
const LABELLED_PX = 45;
/** How much of the hue each of the three ways a face can look keeps; the rest is the page's surface. */
const SHARE: Record<Exclude<Tone, "cut">, number> = { x: 62, y: 30, z: 92 };
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

const fixed = (x: number) => x.toFixed(1);
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The picture laid into the box, the drawing's middle in the box's. */
function placing(faces: Face[], scale: number, down = 0): (p: Vec2) => Vec2 {
  const all = faces.flatMap((f) => f.outline);
  const middle = (k: 0 | 1) => (Math.min(...all.map((p) => p[k])) + Math.max(...all.map((p) => p[k]))) / 2;
  const [mx, my] = [middle(0), middle(1)];
  return ([x, y]) => [BOX.width / 2 + scale * (x - mx), BOX.height / 2 + down - scale * (y - my)];
}

/** The beams' faces one over the other, each way of looking in its own shade, the cut end in another colour. */
function Beams({ faces, at }: { faces: Face[]; at: (p: Vec2) => Vec2 }) {
  const hue = useChartHue();
  const shade = (tone: Tone) =>
    tone === "cut" ? hue(CUT_HUE) : `color-mix(in oklab, ${hue(BEAM_HUE)} ${SHARE[tone]}%, var(--bg-surface))`;
  const path = (points: Vec2[]) =>
    points
      .map(at)
      .map(([x, y]) => `${fixed(x)},${fixed(y)}`)
      .join("L");
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {faces.map((face, i) => (
        <g key={i}>
          {/* A hair of its own colour round it, so no light shows through a seam. */}
          <path d={`M${path(face.outline)}Z`} fill={shade(face.tone)} stroke={shade(face.tone)} strokeWidth={0.6} />
          <path d={face.edges.map((edge) => `M${path(edge)}`).join("")} fill="none" stroke="currentColor" />
        </g>
      ))}
    </g>
  );
}

/** Dragged, the beams turn with the hand: sideways on any pointer, up and down with a mouse (a finger's
 *  vertical drag is left to the page, so a phone still scrolls). */
function useTurning(view: View, onTurn?: (turn: number, tilt: number) => void) {
  const drag = useRef<{ x: number; y: number; turn: number; tilt: number; mouse: boolean } | null>(null);
  if (!onTurn) return {};
  const kept = (v: number) => Math.round(v / DRAG.step) * DRAG.step;
  const up = () => {
    drag.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        turn: view.turn_deg,
        tilt: view.tilt_deg,
        mouse: e.pointerType === "mouse",
      };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      const from = drag.current;
      if (!from) return;
      const turned = kept(from.turn - (e.clientX - from.x) * DRAG.degrees);
      const round = ((((turned + TURN_MOST_DEG) % 360) + 360) % 360) - TURN_MOST_DEG;
      const tilted = from.mouse ? kept(from.tilt + (e.clientY - from.y) * DRAG.degrees) : from.tilt;
      onTurn(round, clamp(tilted, -TILT_MOST_DEG, TILT_MOST_DEG));
    },
    onPointerUp: up,
    onPointerCancel: up,
  };
}

/** What the eye sees, and once they come apart the two ends that shall be one corner, joined by a dashed line. */
export function EyeView({ view, onTurn }: { view: View; onTurn?: (turn: number, tilt: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const faces = scene(view);
  const at = placing(faces, EYE_SCALE);
  const [a, b] = [CORNERS[0], CORNERS[3]].map((p) => at(project(view, p)));
  const apart = Math.hypot(a[0] - b[0], a[1] - b[1]) > MARKED_PX;
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.impossible.view_eye")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTurn ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
      {...useTurning(view, onTurn)}
    >
      <Beams faces={faces} at={at} />
      {apart && (
        <g stroke={hue(MARK_HUE)} strokeWidth={1.8} fill="none">
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeDasharray="4 3" />
          <circle cx={a[0]} cy={a[1]} r={4} fill="var(--bg-surface)" />
          <circle cx={b[0]} cy={b[1]} r={4} fill="var(--bg-surface)" />
        </g>
      )}
    </svg>
  );
}

/** The place `ray` metres on from a point towards the eye. */
function towardsEye(view: View, p: Vec3, ray: number): Vec3 {
  const eye = frame(view)[2];
  const way = eye.map((u, k) => MIDDLE[k] + view.distance_m * u - p[k]);
  const far = Math.hypot(...way);
  const end = (k: 0 | 1 | 2) => p[k] + (ray * way[k]) / far;
  return [end(0), end(1), end(2)];
}

/** The same beams from a fixed place beside them: the two ends, and from each the line of sight to the eye. */
export function AsideView({ view }: { view: View }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const here: View = {
    turn_deg: ASIDE.turn_deg,
    tilt_deg: ASIDE.tilt_deg,
    thick_cm: view.thick_cm,
    distance_m: ASIDE.distance_m,
  };
  const faces = scene(here);
  const at = placing(faces, ASIDE.scale, ASIDE.down);
  // The far end's line is longer by the way to the near end: at the spot it runs right through that end.
  const lines = [
    { end: CORNERS[0], ray: 2 * HALF_M + ASIDE.ray_m },
    { end: CORNERS[3], ray: ASIDE.ray_m },
  ].map(({ end, ray }) => ({
    from: at(project(here, end)),
    to: at(project(here, towardsEye(view, end, ray))),
  }));
  // Beside the near end's line where it leads left, off the beams, or is long; else, where it points
  // at the viewer or away and is hardly a stroke, at the far end's.
  const [far, near] = lines;
  const left = near.to[0] < near.from[0] - 5;
  const long = Math.hypot(near.to[0] - near.from[0], near.to[1] - near.from[1]) >= LABELLED_PX;
  const named = left || long ? near : far;
  const down = named.to[1] > named.from[1] && (left || !long);
  const label = [left ? Math.min(named.to[0], 60) : named.to[0], named.to[1] + (down ? 16 : -8)];
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.impossible.view_aside")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Beams faces={faces} at={at} />
      <g stroke={hue(MARK_HUE)} strokeWidth={1.8}>
        {lines.map(({ from, to }, i) => (
          <g key={i}>
            <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} strokeDasharray="4 3" />
            <circle cx={from[0]} cy={from[1]} r={4} fill="var(--bg-surface)" />
          </g>
        ))}
      </g>
      <text
        x={clamp(label[0], 45, BOX.width - 45)}
        y={clamp(label[1], 14, BOX.height - 8)}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
        {...HALO}
      >
        {t("experiments.impossible.to_eye")}
      </text>
    </svg>
  );
}
