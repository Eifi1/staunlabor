/**
 * The drawings of the mill exhibit's page: `TopView`, `ProfileView`, `Views`.
 *
 * Apart from `mill-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mill-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { type Mill, type MillFigures } from "./simulate/mill";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wheel as drawn, a share of its radius across: the model's wheel is thin,
 *  the drawing's thick enough to be seen. */
const WIDTH = 0.3;

/** From above: 280 px square round the shaft. */
const TOP = { size: 280, c: 140, reach: 128 } as const;
/** From the side: the shaft at 36 px, the track's top 172 px down, the floor at 250. */
const PROFILE = { width: 320, height: 260, shaft: 36, track: 172, floor: 250 } as const;
/** The longest force arrow, px: the largest force at the time is drawn this long. */
const ARROW_MAX = 90;

export const WHEEL_HUE = 0;
export const EXTRA_HUE = 3;
const SPIN_HUE = 6;
const PULL_HUE = 2;
const CRANK_HUE = 4;

export const TAU = 2 * Math.PI;
const deg = (rad: number) => (rad * 180) / Math.PI;

/** How far the shaft and the wheel have turned. */
export interface Pose {
  phi: number;
  psi: number;
}

/** The crank's hand: taken at an angle round the shaft, moved, let go. */
export interface Hand {
  grab: (angle: number) => void;
  move: (angle: number) => void;
  release: () => void;
}

/** An arrow from `from` to `to`, its head 8 px long at most. */
function Arrow({
  from,
  to,
  color,
  width = 3,
}: {
  from: [number, number];
  to: [number, number];
  color: string;
  width?: number;
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return null;
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const head = Math.min(8, length * 0.6);
  const [bx, by] = [x2 - ux * head, y2 - uy * head];
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon
        points={`${x2},${y2} ${bx - uy * head * 0.55},${by + ux * head * 0.55} ${bx + uy * head * 0.55},${by - ux * head * 0.55}`}
        fill={color}
      />
    </g>
  );
}

/** The mill from above: the track, the shaft, two wheels on their axles with
 *  their tread rolling, each wheel's spin as an arrow along its axle, and the
 *  crank to take. */
function TopView({ build, shown, pose, hand }: { build: Mill; shown: MillFigures; pose: Pose; hand?: Hand }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [grabbed, setGrabbed] = useState(false);
  const { radius_m: a, track_m: r } = build;
  const k = TOP.reach / (r + a + 0.15);
  const c = TOP.c;
  const w = WIDTH * a;
  const colour = hue(WHEEL_HUE);
  // The spin's arrow: inward as the shaft turns one way, outward the other,
  // full length from a turn a second of the shaft.
  const reachIn = 0.62 * r * k;
  const reachOut = (a + 0.12) * k;
  const share = Math.min(1, Math.abs(shown.turn_rad_s) / TAU);
  const spinArrow = shown.turn_rad_s > 0 ? -reachIn * share : reachOut * share;
  const crank = Math.max(0.55 * r, 0.25) * k;
  const handle: [number, number] = [c - crank * Math.sin(pose.phi), c - crank * Math.cos(pose.phi)];
  const angleAt = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? Math.atan2(c - p[1], p[0] - c) : null;
  };
  const release = () => {
    if (!grabbed) return;
    setGrabbed(false);
    hand?.release();
  };
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.mill.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${hand ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grabbed) return;
        const angle = angleAt(e.currentTarget, e.clientX, e.clientY);
        if (angle !== null) hand?.move(angle);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle
        cx={c}
        cy={c}
        r={r * k}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={Math.max(6, 1.8 * w * k)}
      />
      {[0, 1].map((j) => {
        const theta = pose.phi + j * Math.PI;
        const marks = Array.from({ length: 8 }, (_, m) => pose.psi + (m * Math.PI) / 4).filter((x) => Math.cos(x) > 0);
        return (
          <g key={j} transform={`translate(${c} ${c}) rotate(${-deg(theta)})`}>
            <line x1={0} y1={0} x2={(r + w / 2 + 0.04) * k} y2={0} stroke="currentColor" strokeWidth={2.5} />
            <rect
              x={(r - w / 2) * k}
              y={-a * k}
              width={w * k}
              height={2 * a * k}
              rx={Math.min(4, (w * k) / 3)}
              fill={colour}
              fillOpacity={build.shape === "disc" ? 0.35 : 0.08}
              stroke={colour}
              strokeWidth={build.shape === "disc" ? 1.5 : 3}
            />
            {/* The tread on the wheel's upper half, moving as it rolls. */}
            {marks.map((x) => (
              <line
                key={x}
                x1={(r - w / 2) * k}
                y1={-a * Math.sin(x) * k}
                x2={(r + w / 2) * k}
                y2={-a * Math.sin(x) * k}
                stroke={colour}
                strokeWidth={1.5}
                strokeOpacity={0.5 + 0.5 * Math.cos(x)}
              />
            ))}
            {share > 0.02 && <Arrow from={[r * k, 0]} to={[r * k + spinArrow, 0]} color={hue(SPIN_HUE)} width={3.5} />}
          </g>
        );
      })}
      <line x1={c} y1={c} x2={handle[0]} y2={handle[1]} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={c} cy={c} r={8} className="fill-current text-primary" />
      {hand ? (
        <g
          ref={holdTouch}
          className={grabbed ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGGElement>) => {
            const svg = e.currentTarget.ownerSVGElement;
            if (!svg) return;
            svg.setPointerCapture?.(e.pointerId);
            const angle = angleAt(svg, e.clientX, e.clientY);
            if (angle === null) return;
            setGrabbed(true);
            hand.grab(angle);
          }}
        >
          <circle cx={handle[0]} cy={handle[1]} r={20} fill="transparent" />
          <circle
            cx={handle[0]}
            cy={handle[1]}
            r={9}
            fill="var(--bg-surface)"
            stroke={hue(CRANK_HUE)}
            strokeWidth={2.5}
          />
        </g>
      ) : (
        <circle cx={handle[0]} cy={handle[1]} r={6} fill={hue(CRANK_HUE)} />
      )}
    </svg>
  );
}

/** One wheel from the side, square to its axle and a little from in front: the
 *  shaft, the hinge, the axle, the wheel on its piece of track, the scale under
 *  it, and the forces the wheel and its axle put on the track and the shaft. */
function ProfileView({ build, shown, pose }: { build: Mill; shown: MillFigures; pose: Pose }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { radius_m: a, track_m: r } = build;
  const k = Math.min(78 / a, 236 / (r + 0.7 * a));
  const X = (x: number) => PROFILE.shaft + x * k;
  const Y = (z: number) => PROFILE.track - z * k;
  const hub: [number, number] = [X(r), Y(a)];
  const rx = 0.22 * a * k;
  const ry = a * k;
  const colour = hue(WHEEL_HUE);
  const extra = hue(EXTRA_HUE);
  const perN = ARROW_MAX / Math.max(shown.press_n, shown.pull_n);
  const [weight, more, pull] = [shown.weight_n * perN, shown.extra_n * perN, shown.pull_n * perN];
  const press = X(r) + rx + 12;
  const rim = (x: number): [number, number] => [hub[0] + rx * Math.sin(x), hub[1] - ry * Math.cos(x)];
  const slab = Math.max(40, rx + 26);
  return (
    <svg
      viewBox={`0 0 ${PROFILE.width} ${PROFILE.height}`}
      role="img"
      aria-label={t("experiments.mill.side_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={PROFILE.floor} x2={PROFILE.width} y2={PROFILE.floor} stroke="currentColor" strokeOpacity={0.4} />
      {/* The scale on the floor, the piece of track on it, its reading. */}
      <rect
        x={hub[0] - 36}
        y={PROFILE.track + 12}
        width={72}
        height={PROFILE.floor - PROFILE.track - 12}
        rx={4}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <rect
        x={hub[0] - 28}
        y={PROFILE.track + 30}
        width={56}
        height={22}
        rx={3}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text
        x={hub[0]}
        y={PROFILE.track + 45}
        textAnchor="middle"
        fontSize={11}
        className="fill-current text-primary tabular-nums"
      >
        {`${formatNumber(shown.scale_kg, 0, locale)} kg`}
      </text>
      <text x={hub[0]} y={PROFILE.track + 66} textAnchor="middle" fontSize={9} className="fill-current">
        {t("experiments.mill.play.scale")}
      </text>
      <rect x={hub[0] - slab} y={PROFILE.track} width={2 * slab} height={12} fill="currentColor" fillOpacity={0.3} />
      {/* The shaft, from the floor up past the hinge. */}
      <rect x={X(0) - 5} y={6} width={10} height={PROFILE.floor - 6} fill="currentColor" fillOpacity={0.45} />
      <line
        x1={X(0) + 5}
        y1={hub[1]}
        x2={hub[0] + rx + 6}
        y2={hub[1]}
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={X(0) + 5} cy={hub[1]} r={4.5} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      {/* The wheel, a disc or a ring, and a mark on its rim to show it spin. */}
      <ellipse
        cx={hub[0]}
        cy={hub[1]}
        rx={rx}
        ry={ry}
        fill={colour}
        fillOpacity={build.shape === "disc" ? 0.3 : 0}
        stroke={colour}
        strokeWidth={build.shape === "disc" ? 1.5 : 5}
      />
      {build.shape === "ring" &&
        [0, 1, 2, 3].map((j) => {
          const [sx, sy] = rim(pose.psi + (j * Math.PI) / 2);
          return (
            <line key={j} x1={hub[0]} y1={hub[1]} x2={sx} y2={sy} stroke={colour} strokeWidth={1} strokeOpacity={0.6} />
          );
        })}
      <circle cx={rim(pose.psi)[0]} cy={rim(pose.psi)[1]} r={3.5} fill={hue(SPIN_HUE)} />
      {/* What the wheel puts on the track: its weight, grey, and the more, coloured. */}
      <line
        x1={press}
        y1={Y(0) - weight - more}
        x2={press}
        y2={Y(0) - weight}
        stroke={extra}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Arrow from={[press, Y(0) - weight]} to={[press, Y(0)]} color="currentColor" />
      <text x={press + 6} y={Y(0) - weight / 2 + 4} fontSize={11} className="fill-current">
        m·g
      </text>
      {more > 10 && (
        <text x={press + 6} y={Y(0) - weight - more / 2 + 4} fontSize={11} fill={extra}>
          ΔN
        </text>
      )}
      {/* What the axle puts on the shaft at the hinge: the more, up; the pull, out. */}
      <Arrow from={[X(0) + 14, hub[1]]} to={[X(0) + 14, hub[1] - more]} color={extra} />
      {more > 10 && (
        <text x={X(0) + 20} y={hub[1] - more / 2 + 4} fontSize={11} fill={extra}>
          ΔN
        </text>
      )}
      <Arrow from={[X(0) + 10, hub[1] + 9]} to={[X(0) + 10 + pull, hub[1] + 9]} color={hue(PULL_HUE)} />
      {pull > 14 && (
        <text x={X(0) + 10 + pull / 2} y={hub[1] + 24} textAnchor="middle" fontSize={11} fill={hue(PULL_HUE)}>
          F
        </text>
      )}
    </svg>
  );
}

export function Views({
  build,
  shown,
  pose,
  hand,
  preview = false,
}: {
  build: Mill;
  shown: MillFigures;
  pose: Pose;
  hand?: Hand;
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
      <TopView build={build} shown={shown} pose={pose} hand={hand} />
      <ProfileView build={build} shown={shown} pose={pose} />
    </div>
  );
}
