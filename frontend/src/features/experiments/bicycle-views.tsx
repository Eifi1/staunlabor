/**
 * The drawings of the bicycle exhibit's page: `BicycleView`, the bicycle seen
 * from behind and to its left, a little above, on the ground it rolls over.
 *
 * Apart from `bicycle-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bicycle-sections.tsx`
 * the text and the charts below it, and this file the drawing.
 *
 * Drawn from the bicycle's own parameters, so the two bicycles of the page and
 * a trail moved by the slider are each drawn as they are computed: the wheels
 * at their radii (a skate as a blade), the steer axis through the ground at the
 * trail's point and tilted by its angle, the rear frame and the front frame as
 * lines between the rear axle, the frames' centres of mass and the steer axis,
 * and each frame's mass as a ball at its centre, its size by its mass. The
 * benchmark's rider is part of its rear frame, so it is that ball. Orthographic
 * and true to scale; the lean and the steer are the time loop's, not enlarged.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { type Bicycle } from "./simulate/bicycle";
import { STAGE, VIEW_FRAME } from "./stage";

type Vec = [number, number, number];
type Pt = [number, number];

const FRAME_HUE = 2;
const FORK_HUE = 4;
const TRACK_HUE = 0;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const n = Math.hypot(...a);
  return [a[0] / n, a[1] / n, a[2] / n];
};

/** The camera, in the bicycle's frame (x forward, y right, z down): behind it
 *  and 35° to its left, 15° above, looking along `VIEW`. */
const AZIMUTH = (35 * Math.PI) / 180;
const ELEVATION = (15 * Math.PI) / 180;
const VIEW: Vec = [
  Math.cos(ELEVATION) * Math.cos(AZIMUTH),
  Math.cos(ELEVATION) * Math.sin(AZIMUTH),
  Math.sin(ELEVATION),
];
const RIGHT = unit(cross(VIEW, [0, 0, -1]));
const UP = cross(RIGHT, VIEW);

/** A point of the bicycle's frame on the screen, m, y down as SVG has it. */
const project = (p: Vec): Pt => [dot(p, RIGHT), -dot(p, UP)];

/** The ground drawn round the bicycle, m, in its heading's frame. */
const GROUND = { back: -2, ahead: 1.8, side: 0.9 };
/** The ground's grid, m: fixed to the ground, so it runs past as the bicycle rolls and turns. */
const GRID_M = 1;
/** Points on a wheel's rim. */
const RIM_POINTS = 36;

/** Where the bicycle is and how it stands: the time loop's state. */
export interface Pose {
  lean: number;
  steer: number;
  heading: number;
  x: number;
  y: number;
  /** How far it has rolled, m: the wheels' turn. */
  rolled: number;
  /** The rear wheel's track on the ground, oldest first, m. */
  track: readonly Pt[];
}

/** `p` turned by `angle` about the line through `at` along the unit vector `axis` (Rodrigues). */
function turned(p: Vec, at: Vec, axis: Vec, angle: number): Vec {
  const v: Vec = [p[0] - at[0], p[1] - at[1], p[2] - at[2]];
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const k = cross(axis, v);
  const along = dot(axis, v) * (1 - c);
  return [0, 1, 2].map((i) => at[i] + v[i] * c + k[i] * s + axis[i] * along) as Vec;
}

/** `p` leaned by `lean` about the line of the contacts (x), right lean positive. */
const leaned = (p: Vec, lean: number): Vec => [
  p[0],
  p[1] * Math.cos(lean) - p[2] * Math.sin(lean),
  p[1] * Math.sin(lean) + p[2] * Math.cos(lean),
];

/** The steer axis: through the ground at the trail's point, pointing down. */
function steerAxis(b: Bicycle): { at: Vec; axis: Vec } {
  return { at: [b.wheelbase_m + b.trail_m, 0, 0], axis: [Math.sin(b.steer_tilt_rad), 0, Math.cos(b.steer_tilt_rad)] };
}

/** A point on the steer axis `height` above the ground. */
function onAxis(b: Bicycle, height: number): Vec {
  return [b.wheelbase_m + b.trail_m - height * Math.tan(b.steer_tilt_rad), 0, -height];
}

/** The head tube's ends: low enough to reach the fork, high enough for the bar. */
function head(b: Bicycle): { low: number; top: number } {
  const low = Math.max(b.front.radius_m + 0.12, 0.08);
  return { low, top: Math.max(-b.fork.z_m + 0.25, 2 * b.front.radius_m + 0.15, low + 0.25) };
}

/** A wheel's rim and two spokes, or a skate's blade, in the bicycle's frame. */
function wheel(centre: Vec, radius: number, turn: number): { rim: Vec[]; spokes: [Vec, Vec][] } {
  if (radius === 0)
    return {
      rim: [
        [centre[0] - 0.15, 0, 0],
        [centre[0] + 0.15, 0, 0],
      ],
      spokes: [],
    };
  const at = (a: number): Vec => [centre[0] + radius * Math.sin(a), 0, centre[2] - radius * Math.cos(a)];
  const rim = Array.from({ length: RIM_POINTS + 1 }, (_, i) => at((2 * Math.PI * i) / RIM_POINTS));
  const spokes = [0, Math.PI / 2].map((a): [Vec, Vec] => [at(a + turn), at(a + turn + Math.PI)]);
  return { rim, spokes };
}

/** A ball's radius for a mass, m: by its cube root, the benchmark's 85 kg some 22 cm. */
const ballOf = (mass: number) => 0.05 * Math.cbrt(mass);

interface Shapes {
  rear: { rim: Pt[]; spokes: [Pt, Pt][] };
  front: { rim: Pt[]; spokes: [Pt, Pt][] };
  frame: [Pt, Pt][];
  fork: [Pt, Pt][];
  balls: { at: Pt; r: number; front: boolean }[];
}

/** Everything of the bicycle on the screen: the front frame and wheel turned
 *  about the steer axis, then the whole leaned. */
function shapes(b: Bicycle, lean: number, steer: number, rolled: number): Shapes {
  const { at, axis } = steerAxis(b);
  const steered = (p: Vec) => turned(p, at, axis, steer);
  const screen = (p: Vec) => project(leaned(p, lean));
  const front = (p: Vec) => screen(steered(p));
  const { low, top } = head(b);
  const [axle, frontAxle] = [[0, 0, -b.rear.radius_m] as Vec, [b.wheelbase_m, 0, -b.front.radius_m] as Vec];
  const [low3, top3] = [onAxis(b, low), onAxis(b, top)];
  const frame3: Vec = [b.frame.x_m, 0, b.frame.z_m];
  const fork3: Vec = [b.fork.x_m, 0, b.fork.z_m];
  const r = wheel(axle, b.rear.radius_m, b.rear.radius_m > 0 ? rolled / b.rear.radius_m : 0);
  const f = wheel(frontAxle, b.front.radius_m, b.front.radius_m > 0 ? rolled / b.front.radius_m : 0);
  const bar = (side: number): Vec => [top3[0] - 0.05, side * 0.28, top3[2]];
  return {
    rear: { rim: r.rim.map(screen), spokes: r.spokes.map(([p, q]) => [screen(p), screen(q)]) },
    front: { rim: f.rim.map(front), spokes: f.spokes.map(([p, q]) => [front(p), front(q)]) },
    frame: [
      [screen(axle), screen(frame3)],
      [screen(frame3), screen(top3)],
      [screen(axle), screen(low3)],
    ],
    fork: [
      [front(low3), front(top3)],
      [front(low3), front(frontAxle)],
      [front(bar(-1)), front(bar(1))],
      [front(onAxis(b, -b.fork.z_m)), front(fork3)],
    ],
    balls: [
      { at: screen(frame3), r: ballOf(b.frame.mass_kg), front: false },
      { at: front(fork3), r: ballOf(b.fork.mass_kg), front: true },
    ],
  };
}

/** A point of the ground into the bicycle's heading frame, from where it stands. */
function onGround(pose: Pose, xw: number, yw: number): Pt {
  const [dx, dy] = [xw - pose.x, yw - pose.y];
  const [c, s] = [Math.cos(pose.heading), Math.sin(pose.heading)];
  return project([dx * c + dy * s, -dx * s + dy * c, 0]);
}

/** The ground's grid lines near the bicycle, fixed to the ground. */
function grid(pose: Pose): [Pt, Pt][] {
  const reach = 9;
  const lines: [Pt, Pt][] = [];
  for (let k = Math.floor((pose.x - reach) / GRID_M); k <= Math.ceil((pose.x + reach) / GRID_M); k++)
    lines.push([onGround(pose, k * GRID_M, pose.y - reach), onGround(pose, k * GRID_M, pose.y + reach)]);
  for (let k = Math.floor((pose.y - reach) / GRID_M); k <= Math.ceil((pose.y + reach) / GRID_M); k++)
    lines.push([onGround(pose, pose.x - reach, k * GRID_M), onGround(pose, pose.x + reach, k * GRID_M)]);
  return lines;
}

const WINDOW: Pt[] = [
  project([GROUND.back, -GROUND.side, 0]),
  project([GROUND.ahead, -GROUND.side, 0]),
  project([GROUND.ahead, GROUND.side, 0]),
  project([GROUND.back, GROUND.side, 0]),
];

/** The drawing's box, m: the ground's window and the bicycle's top. */
function box(b: Bicycle): { x: number; y: number; w: number; h: number } {
  const top = project([b.wheelbase_m / 2, 0, -(head(b).top + 0.3)])[1];
  const xs = WINDOW.map((p) => p[0]);
  const ys = [...WINDOW.map((p) => p[1]), top];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const path = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

function Segments({ lines, stroke, width }: { lines: [Pt, Pt][]; stroke: string; width: number }) {
  return (
    <path
      d={lines.map(([p, q]) => `M${p[0]},${p[1]}L${q[0]},${q[1]}`).join("")}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      fill="none"
      vectorEffect="non-scaling-stroke"
    />
  );
}

/** The ground: its grid running past, the rear wheel's track on it, the upright dashed. */
function Ground({ pose, clip, track }: { pose: Pose; clip: string; track: string }) {
  const upright = [project([0, 0, 0]), project([0, 0, -1.25])];
  return (
    <>
      <clipPath id={clip}>
        <path d={`${path(WINDOW)}Z`} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <g opacity={0.3}>
          <Segments lines={grid(pose)} stroke="currentColor" width={1} />
        </g>
        <path
          d={path(pose.track.map(([xw, yw]) => onGround(pose, xw, yw)))}
          stroke={track}
          strokeWidth={2.5}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <line
        x1={upright[0][0]}
        y1={upright[0][1]}
        x2={upright[1][0]}
        y2={upright[1][1]}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.6}
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

export function BicycleView({ b, pose }: { b: Bicycle; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const frame = useMemo(() => box(b), [b]);
  const s = shapes(b, pose.lean, pose.steer, pose.rolled);
  const wheelLines = (w: Shapes["rear"]) => (
    <>
      <path
        d={path(w.rim)}
        stroke="currentColor"
        strokeWidth={2.5}
        fill="none"
        className="text-primary"
        vectorEffect="non-scaling-stroke"
      />
      <Segments lines={w.spokes} stroke="currentColor" width={1} />
    </>
  );
  return (
    <svg
      viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
      role="img"
      aria-label={t("experiments.bicycle.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground pose={pose} clip={`ground${clip}`} track={hue(TRACK_HUE)} />
      {wheelLines(s.rear)}
      <Segments lines={s.frame} stroke={hue(FRAME_HUE)} width={3} />
      {s.balls
        .filter((ball) => !ball.front)
        .map((ball) => (
          <circle key="frame" cx={ball.at[0]} cy={ball.at[1]} r={ball.r} fill={hue(FRAME_HUE)} opacity={0.75} />
        ))}
      {wheelLines(s.front)}
      <Segments lines={s.fork} stroke={hue(FORK_HUE)} width={3} />
      {s.balls
        .filter((ball) => ball.front)
        .map((ball) => (
          <circle key="fork" cx={ball.at[0]} cy={ball.at[1]} r={ball.r} fill={hue(FORK_HUE)} opacity={0.85} />
        ))}
    </svg>
  );
}
