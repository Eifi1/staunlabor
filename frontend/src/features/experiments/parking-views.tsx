/**
 * The drawings of the page of the car that backs into a gap: `SceneView`, the street from above with the car on its way, and
 * `TrickView`, the circle its front corner runs on.
 *
 * Apart from `parking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `parking-sections.tsx` the text below it. Every place drawn is the port's (`simulate/parking.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BESIDE_M,
  figures,
  KERB_M,
  outline,
  PARKED_LONG_M,
  pose,
  type Drive,
  type Parking,
  type Pose,
} from "./simulate/parking";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 480, height: 290, top: 30, foot: 50 };
/** How much of the parked cars is drawn at least, and the rim round the car, metres. */
const SEEN_M = 1.2;
const RIM_M = 0.3;
const CAR_HUE = 0;
const CORNER_HUE = 1;
const TOUCH_HUE = 3;
/** Places of the corner's trace, and a wheel's size, metres. */
const TRACE = 80;
const WHEEL = { long: 0.6, wide: 0.2 };
const HALO = {
  stroke: "var(--bg-surface-2)",
  strokeWidth: 4,
  paintOrder: "stroke",
  strokeLinejoin: "round",
} as const;

type Point = [number, number];

const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scale that holds the gap, the car at its start and at its end, and its front swinging out. */
function scaleOf(p: Parking, ends: Drive) {
  const shown = figures(p);
  const left = Math.min(-SEEN_M, ends.ends === "through" ? ends.behind_m - RIM_M : 0);
  const right = Math.max(p.gap_m + SEEN_M, p.gap_m + p.ahead_m + shown.long_m + RIM_M);
  const high = KERB_M + p.parked_m + BESIDE_M + p.width_m + shown.swing_m + RIM_M;
  const room = SCENE.height - SCENE.top - SCENE.foot;
  const scale = Math.min(SCENE.width / (right - left), room / high);
  const x0 = SCENE.width / 2 - (scale * (left + right)) / 2;
  const kerb = SCENE.height - SCENE.foot;
  const place = ([x, y]: Point): Point => [x0 + scale * x, kerb - scale * (y + KERB_M)];
  return { scale, kerb, place };
}

/** A parked car from `x` on, its sides along the kerb. */
function Parked({
  x,
  wide,
  place,
  touched,
}: {
  x: number;
  wide: number;
  place: (at: Point) => Point;
  touched: boolean;
}) {
  const hue = useChartHue();
  const [left, top] = place([x, wide]);
  const [right, foot] = place([x + PARKED_LONG_M, 0]);
  return (
    <rect
      x={left}
      y={top}
      width={right - left}
      height={foot - top}
      rx={3}
      className="fill-current"
      fillOpacity={0.3}
      stroke={touched ? hue(TOUCH_HUE) : "currentColor"}
      strokeWidth={touched ? 3.5 : 1.2}
    />
  );
}

/** The car seen from above in its own metres, its wheels as they are turned. `steered` is 1 with the wheel towards the kerb,
 *  -1 away from it. */
function Car({
  p,
  at,
  steered,
  scale,
}: {
  p: Parking;
  at: { point: Point; turn: number };
  steered: 1 | -1;
  scale: number;
}) {
  const fill = useChartHue()(CAR_HUE);
  const reach = p.wheelbase_m + p.front_m;
  const half = p.width_m / 2;
  const { middle_m } = figures(p);
  const track = half - WHEEL.wide / 2;
  // Drawn y runs towards the kerb: the centre of the turn lies `middle_m` to that side, or to the other.
  const steer = (y: number) => (Math.atan(p.wheelbase_m / (middle_m - steered * y)) * steered * 180) / Math.PI;
  const wheels = [-track, track].flatMap((y) => [
    { key: `rear${y}`, x: 0, y, turned: 0 },
    { key: `front${y}`, x: p.wheelbase_m, y, turned: steer(y) },
  ]);
  const [x, y] = at.point;
  const turned = (-at.turn * 180) / Math.PI;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turned.toFixed(2)}) scale(${scale.toFixed(3)})`}>
      <rect
        x={-p.rear_m}
        y={-half}
        width={p.rear_m + reach}
        height={p.width_m}
        rx={0.08}
        fill={fill}
        fillOpacity={0.45}
        stroke={fill}
        strokeWidth={0.05}
      />
      <rect
        x={p.wheelbase_m - 0.75}
        y={-half + 0.2}
        width={0.45}
        height={p.width_m - 0.4}
        rx={0.1}
        fill="var(--bg-surface-2)"
        fillOpacity={0.8}
      />
      {wheels.map(({ key, x: wx, y: wy, turned: angle }) => (
        <rect
          key={key}
          x={-WHEEL.long / 2}
          y={-WHEEL.wide / 2}
          width={WHEEL.long}
          height={WHEEL.wide}
          rx={0.05}
          className="fill-current"
          transform={`translate(${wx} ${wy.toFixed(3)}) rotate(${angle.toFixed(1)})`}
        />
      ))}
    </g>
  );
}

/** The gap's length on the pavement, and the kerb's name. */
function Foot({ from, to, kerb, gap }: { from: number; to: number; kerb: number; gap: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = kerb + 14;
  return (
    <g fontSize={12} className="fill-current">
      <path
        d={`M${from.toFixed(1)},${y - 5} v10 M${to.toFixed(1)},${y - 5} v10 M${from.toFixed(1)},${y} H${to.toFixed(1)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <text x={(from + to) / 2} y={y + 21} textAnchor="middle" fontWeight={600}>
        {`${formatNumber(gap, 2, locale)}\u00a0m`}
      </text>
      <text x={12} y={y + 21}>
        {t("experiments.parking.drawing.kerb")}
      </text>
    </g>
  );
}

/** The street from above: the kerb below, the two parked cars, and the car after `share` of its way. */
export function SceneView({ parking: p, ends, share }: { parking: Parking; ends: Drive; share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { scale, kerb, place } = scaleOf(p, ends);
  const at: Pose = pose(p, share);
  const trace = useMemo(
    () => Array.from({ length: TRACE + 1 }, (_, i) => outline(p, pose(p, (share * i) / TRACE))[1]),
    [p, share],
  );
  const touched = share >= ends.share ? ends.ends : "through";
  const [from] = place([0, 0]);
  const [to] = place([p.gap_m, 0]);
  const steered = share <= 0.5 ? 1 : -1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.parking.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={kerb} width={SCENE.width} height={SCENE.foot} className="fill-current" fillOpacity={0.1} />
      <line
        x1={0}
        y1={kerb}
        x2={SCENE.width}
        y2={kerb}
        stroke={touched === "kerb" ? hue(TOUCH_HUE) : "currentColor"}
        strokeWidth={touched === "kerb" ? 4 : 2}
      />
      <Parked x={-PARKED_LONG_M} wide={p.parked_m} place={place} touched={touched === "behind"} />
      <Parked x={p.gap_m} wide={p.parked_m} place={place} touched={touched === "front"} />
      <Car p={p} at={{ point: place([at[0], at[1]]), turn: at[2] }} steered={steered} scale={scale} />
      <polyline
        points={line(trace.map(place))}
        fill="none"
        stroke={hue(CORNER_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <Foot from={from} to={to} kerb={kerb} gap={p.gap_m} />
      <text x={12} y={19} fontSize={12} className="fill-current">
        {t(`experiments.parking.drawing.${steered === 1 ? "to_kerb" : "to_road"}`)}
      </text>
    </svg>
  );
}

/** The trick's drawing: 44 units a metre, the front of the car behind at 100, the parked cars' line at 236. */
const TRICK = { width: 480, height: 290, scale: 44, left: 100, line: 236 };
/** The corner's circle is drawn between these angles from straight below its centre, degrees. */
const ARC_DEG = { from: 28, to: 85 };

/** A length under the kerb between two places, with its figure. */
function Span({ from, to, metres }: { from: number; to: number; metres: number }) {
  const locale = useLocale();
  const y = 262;
  return (
    <g className="fill-current" fontSize={12} textAnchor="middle">
      <path
        d={`M${from.toFixed(1)},${y - 5} v10 M${to.toFixed(1)},${y - 5} v10 M${from.toFixed(1)},${y} H${to.toFixed(1)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <text x={(from + to) / 2} y={y + 18}>
        {`${formatNumber(metres, 2, locale)}\u00a0m`}
      </text>
    </g>
  );
}

/** The car at the end of its way in the least gap, and the circle on which its front corner just passed the car ahead. */
export function TrickView({ parking: p }: { parking: Parking }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(p);
  const place = ([x, y]: Point): Point => [TRICK.left + TRICK.scale * x, TRICK.line - TRICK.scale * y];
  const round = (deg: number): Point => {
    const angle = (deg * Math.PI) / 180;
    return place([p.rear_m + shown.corner_m * Math.sin(angle), shown.wheel_m - shown.corner_m * Math.cos(angle)]);
  };
  const [cx, cy] = place([p.rear_m, shown.wheel_m]);
  const [ax, ay] = place([shown.long_m, 0]);
  const [gx, gy] = place([shown.least_m, p.parked_m]);
  const arc = Array.from({ length: 41 }, (_, i) => round(ARC_DEG.from + ((ARC_DEG.to - ARC_DEG.from) * i) / 40));
  const kerb = TRICK.line + TRICK.scale * KERB_M;
  const ink = hue(CORNER_HUE);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.parking.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={kerb} x2={TRICK.width} y2={kerb} stroke="currentColor" strokeWidth={2} />
      <Parked x={-PARKED_LONG_M} wide={p.parked_m} place={place} touched={false} />
      <Parked x={shown.least_m} wide={p.parked_m} place={place} touched={false} />
      <Car p={p} at={{ point: place([p.rear_m, p.width_m / 2]), turn: 0 }} steered={-1} scale={TRICK.scale} />
      <g stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 4">
        <line x1={cx} y1={cy} x2={cx} y2={TRICK.line} />
        <line x1={cx} y1={cy} x2={ax} y2={ay} />
        <line x1={cx} y1={cy} x2={gx} y2={gy} />
      </g>
      <polyline points={line(arc)} fill="none" stroke={ink} strokeWidth={2.5} />
      <circle cx={cx} cy={cy} r={4} className="fill-current" />
      <circle cx={ax} cy={ay} r={4.5} fill={ink} />
      <circle cx={gx} cy={gy} r={4.5} fill={ink} />
      <g fontSize={13} className="fill-current" {...HALO}>
        <text x={cx + 12} y={cy - 3} fontSize={12}>
          {t("experiments.parking.drawing.centre")}
        </text>
        <text x={cx - 8} y={(cy + TRICK.line) / 2 - 10} textAnchor="end">
          ρ
        </text>
        <text x={(cx + ax) / 2 - 12} y={(cy + ay) / 2 + 8} textAnchor="end">
          R
        </text>
        <text x={(cx + gx) / 2 + 8} y={(cy + gy) / 2 - 6}>
          R
        </text>
      </g>
      <Span from={TRICK.left} to={ax} metres={shown.long_m} />
      <Span from={ax} to={gx} metres={shown.extra_m} />
    </svg>
  );
}
