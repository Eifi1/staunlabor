/**
 * The drawings of the wheels exhibit's page: `RoadView`.
 *
 * Apart from `wheels-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `wheels-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { bumpM, cornerM, corners, pose, roadM, type Road, type Wheel } from "./simulate/wheels";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: 4 m of road from 1.6 m behind the start, the valleys (or flat
 *  ground) `ground` px above the drawing's foot. */
const SCENE = { width: 720, height: 320, ground: 22, left_m: -1.6, length_m: 4.0 } as const;
const PX_PER_M = SCENE.width / SCENE.length_m;
const RIGHT_M = SCENE.left_m + SCENE.length_m;
/**
 * The tricycle in its frame's own metres: x forward from the rear axle along
 * the frame, y up across it. The rider is a grown-up's size whatever the
 * wheels; the wheelbase clears two triangles of the largest size the slider
 * gives (2 × 50 cm). The pedals turn with the front wheel, as on a child's
 * tricycle.
 */
export const TRIKE = {
  base: 1.1,
  head: [0.95, 0.42],
  seat: [0.3, 0.3],
  hip: [0.3, 0.36],
  shoulder: [0.44, 0.86],
  headCentre: [0.5, 1.02],
  headRadius: 0.11,
  bar: [0.86, 0.7],
  grip: [0.78, 0.68],
  crank: 0.09,
  leg: 0.5,
  arm: 0.3,
} as const;
export const WHEEL_HUE = 0;
export const TRACE_HUE = 2;
export const ROAD_HUE = 6;
/** The trace and the trick's chart: points this far apart, m. */
const TRACE_STEP_M = 0.005;

type Point = readonly [number, number];

export interface WheelsBuild {
  wheel: Wheel;
  road: Road;
}

const sx = (x: number) => (x - SCENE.left_m) * PX_PER_M;
const sy = (h: number) => SCENE.height - SCENE.ground - h * PX_PER_M;
const px = ([x, h]: Point) => `${sx(x)},${sy(h)}`;

/** Where the front axle may stand: both wheels on the drawn road. */
export function rangeOf(wheel: Wheel): { lo: number; hi: number; start: number } {
  const reach = cornerM(wheel);
  const lo = SCENE.left_m + TRIKE.base + reach;
  return { lo, hi: RIGHT_M - reach, start: Math.max(0, lo) };
}

/** A point of the frame, `(along, up)` in its own metres, on the road's. */
function framePoint(rear: Point, tilt: number, [u, v]: readonly [number, number]): Point {
  return [rear[0] + u * Math.cos(tilt) - v * Math.sin(tilt), rear[1] + u * Math.sin(tilt) + v * Math.cos(tilt)];
}

/** The joint between two limbs of `length` from `from` to `to`, bent to the side `side` (+1 forward and up). */
function joint(from: Point, to: Point, length: number, side: 1 | -1): Point {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const d = Math.hypot(dx, dy);
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  if (d === 0 || d >= 2 * length) return mid;
  const off = Math.sqrt(length * length - (d / 2) ** 2) * side;
  return [mid[0] - (dy / d) * off, mid[1] + (dx / d) * off];
}

/** The road from one edge of the scene to the other, its valleys exact. */
function roadPoints(wheel: Wheel, road: Road): Point[] {
  if (road === "flat") {
    return [
      [SCENE.left_m, 0],
      [RIGHT_M, 0],
    ];
  }
  const xs = Array.from({ length: 361 }, (_, i) => SCENE.left_m + (SCENE.length_m * i) / 360);
  const bump = bumpM(wheel, road);
  for (let k = Math.floor(SCENE.left_m / bump) - 1; (k - 0.5) * bump <= RIGHT_M; k++) {
    const valley = (k + 0.5) * bump;
    if (valley > SCENE.left_m && valley < RIGHT_M) xs.push(valley);
  }
  return xs.sort((a, b) => a - b).map((x) => [x, roadM(wheel, road, x)]);
}

/** The front axle's path from where the tricycle may first stand to `to`. */
function tracePoints(wheel: Wheel, road: Road, from: number, to: number): Point[] {
  const out: Point[] = [];
  for (let x = from; x < to; x += TRACE_STEP_M) out.push([x, pose(wheel, road, x).axle_m]);
  if (to >= from) out.push([to, pose(wheel, road, to).axle_m]);
  return out;
}

function WheelShape({ wheel, road, x }: { wheel: Wheel; road: Road; x: number }) {
  const hue = useChartHue();
  const p = pose(wheel, road, x);
  const points = corners(wheel, p);
  const axle: Point = [p.x_m, p.axle_m];
  return (
    <g>
      <polygon
        points={points.map(px).join(" ")}
        fill={hue(WHEEL_HUE)}
        fillOpacity={0.18}
        stroke={hue(WHEEL_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {points.map((c, j) => (
        <line key={j} x1={sx(axle[0])} y1={sy(axle[1])} x2={sx(c[0])} y2={sy(c[1])} stroke={hue(WHEEL_HUE)} />
      ))}
      <circle cx={sx(points[0][0])} cy={sy(points[0][1])} r={3.5} fill={hue(WHEEL_HUE)} />
      <circle cx={sx(axle[0])} cy={sy(axle[1])} r={4} className="fill-current" />
    </g>
  );
}

/**
 * The road and the tricycle from the side: both wheels set down where they
 * stand, the frame between their axles, the rider on it. Given `onMove`, the
 * tricycle is taken by mouse or finger and pushed along; a swipe elsewhere
 * scrolls the page.
 */
export function RoadView({
  build,
  x,
  trace,
  onGrab,
  onMove,
}: {
  build: WheelsBuild;
  x: number;
  trace: boolean;
  onGrab?: () => void;
  onMove?: (x: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-ground`;
  const { wheel, road } = build;
  const [holding, setHolding] = useState(false);
  const grab = useRef<number | null>(null);
  const ground = useMemo(() => roadPoints(wheel, road), [wheel, road]);
  const range = rangeOf(wheel);
  const front = pose(wheel, road, x);
  const rear = pose(wheel, road, x - TRIKE.base);
  const rearAxle: Point = [rear.x_m, rear.axle_m];
  const tilt = Math.atan2(front.axle_m - rear.axle_m, TRIKE.base);
  const at = (p: readonly [number, number]) => framePoint(rearAxle, tilt, p);
  const pedal: Point = [
    front.x_m - TRIKE.crank * Math.sin(front.turn_rad),
    front.axle_m - TRIKE.crank * Math.cos(front.turn_rad),
  ];
  const hip = at(TRIKE.hip);
  const shoulder = at(TRIKE.shoulder);
  const grip = at(TRIKE.grip);
  const knee = joint(hip, pedal, TRIKE.leg, 1);
  const elbow = joint(shoulder, grip, TRIKE.arm, -1);
  const solid = `M ${sx(SCENE.left_m)},${SCENE.height} L ${ground.map(px).join(" L ")} L ${sx(RIGHT_M)},${SCENE.height} Z`;
  const cuts = road === "catenary" && wheel.sides === 3;
  const path = trace ? tracePoints(wheel, road, range.lo, x) : [];
  const metres = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? SCENE.left_m + p[0] / PX_PER_M : null;
  };
  const release = () => {
    grab.current = null;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wheels.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (grab.current === null || !onMove) return;
        const m = metres(e.currentTarget, e.clientX, e.clientY);
        if (m !== null) onMove(Math.min(range.hi, Math.max(range.lo, m + grab.current)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <path d={solid} />
      </clipPath>
      <path d={solid} fill={hue(ROAD_HUE)} fillOpacity={0.15} />
      <polyline points={ground.map(px).join(" ")} fill="none" stroke={hue(ROAD_HUE)} strokeWidth={2} />
      {trace && (
        <line
          x1={0}
          x2={SCENE.width}
          y1={sy(cornerM(wheel))}
          y2={sy(cornerM(wheel))}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="6 5"
        />
      )}
      <WheelShape wheel={wheel} road={road} x={x - TRIKE.base} />
      <WheelShape wheel={wheel} road={road} x={x} />
      {cuts && (
        // Where a triangle's corner is in a bump: the wheel's part below the road.
        <g clipPath={`url(#${clip})`} className="text-danger">
          {[x - TRIKE.base, x].map((place) => (
            <polygon
              key={place}
              points={corners(wheel, pose(wheel, road, place))
                .map(px)
                .join(" ")}
              fill="currentColor"
              fillOpacity={0.7}
            />
          ))}
        </g>
      )}
      {path.length > 1 && (
        <polyline points={path.map(px).join(" ")} fill="none" stroke={hue(TRACE_HUE)} strokeWidth={2.5} />
      )}
      <g
        ref={onMove ? holdTouch : undefined}
        className={onMove ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMove || !svg) return;
          const m = metres(svg, e.clientX, e.clientY);
          if (m === null) return;
          svg.setPointerCapture?.(e.pointerId);
          grab.current = x - m;
          setHolding(true);
          onGrab?.();
        }}
      >
        {/* A larger, unseen target round the frame and the rider, for a finger. */}
        <polygon
          points={[at([-0.1, 0]), at([TRIKE.base + 0.05, 0]), at([TRIKE.base, 1.15]), at([0.1, 1.15])]
            .map(px)
            .join(" ")}
          fill="transparent"
        />
        <g stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={[rearAxle, at(TRIKE.head), [front.x_m, front.axle_m] as Point].map(px).join(" ")} />
          <polyline points={[at([TRIKE.seat[0], 0.1]), at(TRIKE.seat)].map(px).join(" ")} />
          <polyline points={[at(TRIKE.head), at(TRIKE.bar), grip].map(px).join(" ")} />
          <line x1={sx(front.x_m)} y1={sy(front.axle_m)} x2={sx(pedal[0])} y2={sy(pedal[1])} strokeWidth={3} />
        </g>
        <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polyline points={[hip, knee, pedal].map(px).join(" ")} />
          <polyline points={[hip, shoulder].map(px).join(" ")} strokeWidth={9} />
          <polyline points={[shoulder, elbow, grip].map(px).join(" ")} strokeWidth={5} />
        </g>
        <circle
          cx={sx(at(TRIKE.headCentre)[0])}
          cy={sy(at(TRIKE.headCentre)[1])}
          r={TRIKE.headRadius * PX_PER_M}
          className="fill-current"
        />
      </g>
    </svg>
  );
}
