/**
 * The drawings of the oloid exhibit's page: `OloidView`.
 *
 * Apart from `oloid-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `oloid-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ROUND,
  placed,
  pose,
  type EdgePoint,
  type OloidFigures,
  type Pose,
  type Track,
  type Vec,
} from "./simulate/oloid";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * The floor in an oblique view, the way running level to the right and the
 * depth drawn askew, up and to the right (`DEPTH`): a turned camera that kept
 * the way level would tip the plumb lines, and one looking straight along the
 * depth shows a circle standing across the way edge on, as each does at the
 * start of a quarter. 1.31 m across, from 28 cm behind the start; the floor 27
 * cm towards the eye and 33 cm away from it. Room for the largest body the
 * slider makes, the two-circle roller of 15 cm, over a whole round (scanned in
 * the scratchpad: 30 cm up, 23 cm towards the eye, 30 cm away, 84 cm on).
 */
const SCENE = {
  width: 720,
  height: 285,
  left_m: -0.28,
  length_m: 1.31,
  floor_from_m: -0.18,
  floor_to_m: 0.92,
  near_m: -0.27,
  far_m: 0.33,
  floor_px: 228,
} as const;
/** How far a step into the depth is drawn across and up: 0.46 of its length, at 41°. */
const DEPTH = { across: 0.35, up: 0.3 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
/** Towards the eye: the skin is seen where its outward normal points this way,
 *  against the direction the drawing flattens along, (−across, 1, −up). */
const EYE: Vec = [DEPTH.across, -1, DEPTH.up];
/** Lines of the skin drawn on the body, and segments drawn in the trace: 32 a round. */
export const RULINGS = 32;
export const BODY_HUE = 0;
const A_HUE = 2;
export const B_HUE = 4;
const LIT_HUE = 6;

/** A point of the room in the drawing. */
const flat = ([x, y, z]: Vec): [number, number] => [
  (x + DEPTH.across * y - SCENE.left_m) * PX_PER_M,
  SCENE.floor_px - (z + DEPTH.up * y) * PX_PER_M,
];
const px = (p: Vec) => flat(p).join(",");
const onFloor = (x: number, y: number) => px([x, y, 0]);
/** Two points as a line's ends. */
const ends = (a: Vec, b: Vec) => {
  const [x1, y1] = flat(a);
  const [x2, y2] = flat(b);
  return { x1, y1, x2, y2 };
};

/** The body's arcs and the lines of its skin, in its own frame. */
export interface Outline {
  arcs: [EdgePoint[], EdgePoint[]];
  rulings: [Vec, Vec, Vec][];
}

/** The body's rolling: its track and its pose at every node, for the traces, the hand and the chart. */
export interface Rolled {
  track: Track;
  nodes: Pose[];
  shown: OloidFigures;
}

/** The progress at which the centre stands at `x` along the way: it only ever goes on, so between two nodes. */
function progressAt(nodes: Pose[], x: number): number {
  if (x <= nodes[0].centre_x_m) return 0;
  const last = nodes[nodes.length - 1];
  if (x >= last.centre_x_m) return ROUND;
  let lo = 0;
  let hi = nodes.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (nodes[mid].centre_x_m <= x) lo = mid;
    else hi = mid;
  }
  const a = nodes[lo];
  const b = nodes[hi];
  return a.progress + ((x - a.centre_x_m) / (b.centre_x_m - a.centre_x_m)) * (b.progress - a.progress);
}

/** A normal of the body's own frame, turned as the body stands. */
function turned(p: Pose, [x, y, z]: Vec): Vec {
  const m = p.rotation;
  return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}

const seen = (p: Pose, n: Vec) => {
  const [x, y, z] = turned(p, n);
  return x * EYE[0] + y * EYE[1] + z * EYE[2] > 0;
};

/** The convex hull of points on the screen (Andrew's monotone chain): the body's outline, as it is the hull of its arcs. */
function hull(points: [number, number][]): [number, number][] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of list) {
      while (out.length >= 2 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** An arc split into the runs the eye sees and the runs behind the body. */
function arcRuns(p: Pose, arc: EdgePoint[]): { front: boolean; points: Vec[] }[] {
  const room = placed(
    p,
    arc.map((e) => e.point),
  );
  const facing = arc.map((e) => seen(p, e.normals[0]) || seen(p, e.normals[1]));
  const runs: { front: boolean; points: Vec[] }[] = [];
  for (let i = 0; i + 1 < arc.length; i++) {
    const front = facing[i] && facing[i + 1];
    const last = runs[runs.length - 1];
    if (last && last.front === front) last.points.push(room[i + 1]);
    else runs.push({ front, points: [room[i], room[i + 1]] });
  }
  return runs;
}

/** The floor, the traces laid on it so far, and the body on its segment. Given
 *  `onMove`, the body is taken by mouse or finger and rolled along the way; a
 *  swipe elsewhere scrolls the page. */
export function OloidView({
  rolled,
  outline,
  progress,
  trace,
  onGrab,
  onMove,
}: {
  rolled: Rolled;
  outline: Outline;
  progress: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (progress: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const p = pose(rolled.track, progress);
  const laid = rolled.nodes.filter((n) => n.progress < progress);
  const along = [...laid, p];
  const every = rolled.nodes.length / RULINGS;
  const segments = laid.filter((_, k) => k % every === 0);
  const [arcA, arcB] = outline.arcs;
  const runs = [
    ...arcRuns(p, arcA).map((r) => ({ ...r, hue: A_HUE })),
    ...arcRuns(p, arcB).map((r) => ({ ...r, hue: B_HUE })),
  ];
  const silhouette = hull(
    placed(
      p,
      [...arcA, ...arcB].map((e) => e.point),
    ).map(flat),
  );
  const lines = outline.rulings.filter(([, , n]) => seen(p, n)).map(([a, b]) => placed(p, [a, b]));
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const at = svgPoint(svg, clientX, clientY);
    return at ? SCENE.left_m + at[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  const ground = (x: number, y: number): Vec => [x, y, 0];
  const corners: Vec[] = [
    ground(SCENE.floor_from_m, SCENE.near_m),
    ground(SCENE.floor_to_m, SCENE.near_m),
    ground(SCENE.floor_to_m, SCENE.far_m),
    ground(SCENE.floor_from_m, SCENE.far_m),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.oloid.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(progressAt(rolled.nodes, m + grab.current));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <polygon points={corners.map(px).join(" ")} fill="currentColor" fillOpacity={0.08} />
      {[0, 0.2, 0.4, 0.6, 0.8].map((x) => (
        <line
          key={x}
          {...ends(ground(x, SCENE.near_m), ground(x, SCENE.far_m))}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
      ))}
      {trace && along.length > 1 && (
        <g>
          <polygon
            points={[
              ...along.map((n) => onFloor(n.a_x_m, n.a_y_m)),
              ...[...along].reverse().map((n) => onFloor(n.b_x_m, n.b_y_m)),
            ].join(" ")}
            fill={hue(LIT_HUE)}
            fillOpacity={0.16}
          />
          {segments.map((n) => (
            <line
              key={n.progress}
              {...ends(ground(n.a_x_m, n.a_y_m), ground(n.b_x_m, n.b_y_m))}
              stroke={hue(LIT_HUE)}
              strokeOpacity={0.45}
            />
          ))}
          <polyline
            points={along.map((n) => onFloor(n.a_x_m, n.a_y_m)).join(" ")}
            fill="none"
            stroke={hue(A_HUE)}
            strokeWidth={2}
          />
          <polyline
            points={along.map((n) => onFloor(n.b_x_m, n.b_y_m)).join(" ")}
            fill="none"
            stroke={hue(B_HUE)}
            strokeWidth={2}
          />
          <polyline
            points={along.map((n) => onFloor(n.centre_x_m, n.centre_y_m)).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
        </g>
      )}
      {runs
        .filter((r) => !r.front)
        .map((r, i) => (
          <polyline
            key={`back${i}`}
            points={r.points.map(px).join(" ")}
            fill="none"
            stroke={hue(r.hue)}
            strokeOpacity={0.45}
            strokeDasharray="3 4"
          />
        ))}
      <g
        ref={onMove ? holdTouch : undefined}
        className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMove || !svg) return;
          const m = metres(svg, e.clientX, e.clientY);
          if (m === null) return;
          svg.setPointerCapture?.(e.pointerId);
          grab.current = p.centre_x_m - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A wider, unseen rim round the body, for a finger. */}
        <polygon
          points={silhouette.map((q) => q.join(",")).join(" ")}
          fill={hue(BODY_HUE)}
          fillOpacity={0.2}
          stroke="transparent"
          strokeWidth={24}
          strokeLinejoin="round"
        />
        <polygon
          points={silhouette.map((q) => q.join(",")).join(" ")}
          fill="none"
          stroke={hue(BODY_HUE)}
          strokeOpacity={0.7}
          strokeLinejoin="round"
        />
        {lines.map(([a, b], i) => (
          <line key={i} {...ends(a, b)} stroke={hue(BODY_HUE)} strokeOpacity={0.45} />
        ))}
        {runs
          .filter((r) => r.front)
          .map((r, i) => (
            <polyline
              key={`front${i}`}
              points={r.points.map(px).join(" ")}
              fill="none"
              stroke={hue(r.hue)}
              strokeWidth={2.5}
            />
          ))}
      </g>
      {/* The segment the body lies on, lit. */}
      <line
        {...ends(ground(p.a_x_m, p.a_y_m), ground(p.b_x_m, p.b_y_m))}
        stroke={hue(LIT_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* The centre of mass, and straight down from it to the floor. */}
      <line
        {...ends([p.centre_x_m, p.centre_y_m, p.centre_m], ground(p.centre_x_m, p.centre_y_m))}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="3 3"
      />
      <circle
        cx={flat([p.centre_x_m, p.centre_y_m, p.centre_m])[0]}
        cy={flat([p.centre_x_m, p.centre_y_m, p.centre_m])[1]}
        r={4}
        className="fill-current"
      />
    </svg>
  );
}
