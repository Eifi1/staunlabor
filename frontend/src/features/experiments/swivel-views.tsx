/**
 * The drawings of the swivel exhibit's page: `FrontView`, `TopView`, `Views`.
 *
 * Apart from `swivel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `swivel-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { type Chair, type Wheel } from "./simulate/swivel";
import { STAGE, VIEW_FRAME } from "./stage";

/** The exhibit: the wheel and the chair, the chair's reach the reader's own. */
export interface Build {
  wheel: Wheel;
  chair: Chair;
}

/** The front view, in the chair's frame: 180 px a metre, the floor 285 px down. */
const FRONT = { width: 300, height: 300, x: 150, floor: 285, px: 180 } as const;
/** The top view, the floor's frame: 120 px a metre round the column. */
const TOP = { size: 260, centre: 130, px: 120 } as const;
/** The drawn person, metres: the hub at chest height, the shoulders, the handles. */
const BODY = { hub_z: 0.82, shoulder_z: 0.98, handle_m: 0.17, seat_z: 0.5, seat_r: 0.23 } as const;

const WHEEL_HUE = 0;
const BODY_HUE = 3;
const MARK_HUE = 6;
export const TURN_HUE = 2;
export const TILT_HUE = 4;

/** What the views draw: the axle's tilt, to which side, how far the chair and the wheel have turned. */
export interface Pose {
  tilt: number;
  side: 1 | -1;
  turned: number;
  spun: number;
  rate: number;
}

export const deg = (rad: number) => (rad * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;

/** An arm of two halves from the shoulder to the hand, the elbow bent out when the hand is near. */
function arm(from: [number, number], to: [number, number], half: number, out: 1 | -1): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const reach = Math.hypot(dx, dy);
  const bend = reach < 2 * half ? Math.sqrt(half * half - (reach / 2) ** 2) : 0;
  const elbow: [number, number] = [
    (from[0] + to[0]) / 2 + (out * bend * dy) / (reach || 1),
    (from[1] + to[1]) / 2 - (out * bend * dx) / (reach || 1),
  ];
  return `${from.join(",")} ${elbow.join(",")} ${to.join(",")}`;
}

/** Seen from the front, in the chair's frame: the person, the chair, the wheel edge-on, and its
 *  upper handle to take. */
function FrontView({
  wheel,
  pose,
  onTilt,
}: {
  wheel: Wheel;
  pose: Pose;
  onTilt?: (tilt: number, side: 1 | -1) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [held, setHeld] = useState(false);
  const X = (x: number) => FRONT.x + x * FRONT.px;
  const Y = (z: number) => FRONT.floor - z * FRONT.px;
  const hub: [number, number] = [X(0), Y(BODY.hub_z)];
  const angle = pose.side * pose.tilt;
  const h = BODY.handle_m * FRONT.px;
  const up: [number, number] = [hub[0] + h * Math.sin(angle), hub[1] - h * Math.cos(angle)];
  const down: [number, number] = [hub[0] - h * Math.sin(angle), hub[1] + h * Math.cos(angle)];
  const r = wheel.radius_m * FRONT.px;
  // The coloured spoke's end, seen edge-on: it slides along the rim's line.
  const along = -r * Math.sin(pose.spun);
  const mark: [number, number] = [hub[0] + along * Math.cos(angle), hub[1] + along * Math.sin(angle)];
  const colour = hue(BODY_HUE);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onTilt) return;
    const a = Math.atan2(p[0] - hub[0], hub[1] - p[1]);
    onTilt(Math.abs(a), a < 0 ? -1 : 1);
  };
  const release = () => setHeld(false);
  return (
    <svg
      viewBox={`0 0 ${FRONT.width} ${FRONT.height}`}
      role="img"
      aria-label={t("experiments.swivel.front_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${onTilt ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => held && follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line x1={0} y1={FRONT.floor} x2={FRONT.width} y2={FRONT.floor} stroke="currentColor" strokeOpacity={0.4} />
      {/* The chair: its foot, its column, its seat. */}
      <line
        x1={X(-0.3)}
        y1={Y(0.03)}
        x2={X(0.3)}
        y2={Y(0.03)}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line x1={X(0)} y1={Y(0.03)} x2={X(0)} y2={Y(BODY.seat_z)} stroke="currentColor" strokeWidth={6} />
      <rect
        x={X(-BODY.seat_r)}
        y={Y(BODY.seat_z + 0.05)}
        width={2 * BODY.seat_r * FRONT.px}
        height={0.05 * FRONT.px}
        rx={4}
        fill="currentColor"
        fillOpacity={0.5}
      />
      {/* The person, facing us: the legs down to the foot ring, the trunk, the head. */}
      {[-1, 1].map((s) => (
        <rect
          key={s}
          x={X(s * 0.11 - 0.055)}
          y={Y(0.56)}
          width={0.11 * FRONT.px}
          height={0.46 * FRONT.px}
          rx={8}
          fill={colour}
          fillOpacity={0.35}
        />
      ))}
      <rect
        x={X(-0.17)}
        y={Y(1.02)}
        width={0.34 * FRONT.px}
        height={0.5 * FRONT.px}
        rx={14}
        fill={colour}
        fillOpacity={0.55}
      />
      <circle cx={X(0)} cy={Y(1.14)} r={0.1 * FRONT.px} fill={colour} fillOpacity={0.7} />
      {/* The wheel edge-on, turned with the axle; its axle and handles. */}
      <g transform={`translate(${hub[0]} ${hub[1]}) rotate(${deg(angle)})`}>
        <ellipse rx={r} ry={0.025 * FRONT.px} fill={hue(WHEEL_HUE)} fillOpacity={0.3} stroke={hue(WHEEL_HUE)} />
        <line x1={0} y1={-h} x2={0} y2={h} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      </g>
      <circle cx={mark[0]} cy={mark[1]} r={3.5} fill={hue(MARK_HUE)} />
      {/* The arms, to the two handles. */}
      {(
        [
          [1, up],
          [-1, down],
        ] as const
      ).map(([s, hand]) => (
        <polyline
          key={s}
          points={arm([X(s * 0.2), Y(BODY.shoulder_z)], hand, 0.3 * FRONT.px, s)}
          fill="none"
          stroke={colour}
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.8}
        />
      ))}
      <circle cx={down[0]} cy={down[1]} r={6} fill={colour} />
      {onTilt ? (
        <g
          ref={holdTouch}
          className={held ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            svg.setPointerCapture?.(e.pointerId);
            setHeld(true);
            follow(svg, e.clientX, e.clientY);
          }}
        >
          <circle cx={up[0]} cy={up[1]} r={18} fill="transparent" />
          <circle cx={up[0]} cy={up[1]} r={8} fill="var(--bg-surface)" stroke={hue(TILT_HUE)} strokeWidth={2.5} />
        </g>
      ) : (
        <circle cx={up[0]} cy={up[1]} r={6} fill={colour} />
      )}
    </svg>
  );
}

/** Seen from above, the floor's frame: the chair turned as far as it has turned, the person on
 *  it, the wheel held in front, the floor's marks, and the turn's arrow. */
function TopView({ wheel, reach, pose }: { wheel: Wheel; reach: number; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = TOP.centre;
  const P = (lateral: number, forward: number): [number, number] => [c + lateral * TOP.px, c - forward * TOP.px];
  const colour = hue(BODY_HUE);
  const across = BODY.handle_m * Math.sin(pose.tilt) * pose.side;
  const hub = P(0, reach);
  const [upX, upY] = P(across, reach);
  const [downX, downY] = P(-across, reach);
  const mark = P(
    -wheel.radius_m * Math.sin(pose.spun) * Math.cos(pose.tilt),
    reach + wheel.radius_m * Math.cos(pose.spun),
  );
  // The turn's arrow round the seat, the longer the faster, anticlockwise for a positive turn.
  const sweep = Math.min(Math.abs(pose.rate) / 3, 1) * 1.6 * Math.PI;
  const arrowR = 0.34 * TOP.px;
  const start = Math.PI / 2 + 0.3;
  const end = start + Math.sign(pose.rate) * sweep;
  const at = (a: number): [number, number] => [c + arrowR * Math.cos(a), c - arrowR * Math.sin(a)];
  const [ex, ey] = at(end);
  const tip = Math.sign(pose.rate) * 0.18;
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.swivel.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      {/* The floor's marks, which stay where they are. */}
      {Array.from({ length: 24 }, (_, k) => {
        const a = (k * Math.PI) / 12;
        const long = k % 6 === 0 ? 10 : 5;
        return (
          <line
            key={k}
            x1={c + 124 * Math.cos(a)}
            y1={c - 124 * Math.sin(a)}
            x2={c + (124 - long) * Math.cos(a)}
            y2={c - (124 - long) * Math.sin(a)}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        );
      })}
      <g transform={`rotate(${-deg(pose.turned)} ${c} ${c})`}>
        <circle cx={c} cy={c} r={BODY.seat_r * TOP.px} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
        {[-1, 1].map((s) => (
          <rect
            key={s}
            x={P(s * 0.11 - 0.06, 0)[0]}
            y={P(0, 0.42)[1]}
            width={0.12 * TOP.px}
            height={0.42 * TOP.px}
            rx={6}
            fill={colour}
            fillOpacity={0.35}
          />
        ))}
        <ellipse cx={c} cy={P(0, -0.03)[1]} rx={0.2 * TOP.px} ry={0.11 * TOP.px} fill={colour} fillOpacity={0.55} />
        <circle cx={c} cy={P(0, -0.02)[1]} r={0.09 * TOP.px} fill={colour} fillOpacity={0.75} />
        {(
          [
            [1, [upX, upY]],
            [-1, [downX, downY]],
          ] as const
        ).map(([s, hand]) => (
          <line
            key={s}
            x1={P(s * 0.2, 0)[0]}
            y1={c}
            x2={hand[0]}
            y2={hand[1]}
            stroke={colour}
            strokeWidth={6}
            strokeLinecap="round"
            strokeOpacity={0.8}
          />
        ))}
        <ellipse
          cx={hub[0]}
          cy={hub[1]}
          rx={Math.max(wheel.radius_m * Math.abs(Math.cos(pose.tilt)) * TOP.px, 1.5)}
          ry={wheel.radius_m * TOP.px}
          fill={hue(WHEEL_HUE)}
          fillOpacity={0.2}
          stroke={hue(WHEEL_HUE)}
          strokeWidth={2}
        />
        <line x1={downX} y1={downY} x2={upX} y2={upY} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        <circle cx={mark[0]} cy={mark[1]} r={3.5} fill={hue(MARK_HUE)} />
        {/* A mark on the seat's rim, so its turn shows. */}
        <circle cx={c} cy={c + BODY.seat_r * TOP.px} r={4} fill={hue(TURN_HUE)} />
      </g>
      {sweep > 0.05 && (
        <g stroke={hue(TURN_HUE)} strokeWidth={2.5} fill="none" strokeLinecap="round">
          <path
            d={`M${at(start).join(",")} A${arrowR},${arrowR} 0 ${sweep > Math.PI ? 1 : 0} ${pose.rate > 0 ? 0 : 1} ${ex},${ey}`}
          />
          <polyline points={`${at(end - tip * 1.4).join(",")} ${ex},${ey}`} />
        </g>
      )}
      <circle cx={c} cy={c} r={3} className="fill-current text-primary" />
    </svg>
  );
}

export function Views({
  build,
  reach,
  pose,
  onTilt,
  preview = false,
}: {
  build: Build;
  reach: number;
  pose: Pose;
  onTilt?: (tilt: number, side: 1 | -1) => void;
  preview?: boolean;
}) {
  // The overview's card is narrow: the two side by side there, one under the other on a phone's page.
  return (
    <div
      className={
        preview
          ? "grid grid-cols-2 items-center gap-2"
          : "view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center"
      }
    >
      <FrontView wheel={build.wheel} pose={pose} onTilt={onTilt} />
      <TopView wheel={build.wheel} reach={reach} pose={pose} />
    </div>
  );
}
