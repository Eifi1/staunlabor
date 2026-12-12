/**
 * The drawings of the inductor exhibit's page: `SceneView`, `MeterView`, `CrankView`.
 *
 * Apart from `inductor-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `inductor-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIELD_DOWN_T,
  FIELD_EAST_T,
  FIELD_NORTH_T,
  acrossT,
  frame,
  partsT,
  totalT,
  type Axle,
  type Vector,
} from "./simulate/inductor";
import { VIEW_FRAME } from "./stage";

/** The speed slider's range, turns a second, and its step. */
export const MOST_SPEED = 4;
/** The meter's needle at full scale, either side of zero, and where its stop is. */
const NEEDLE_DEG = 55;
export const STOP = 1.08;
/** The coil as drawn, m: its radius, the axle's half length, the stand's foot. */
const DRAWN_RADIUS = 0.5;
const AXLE_HALF = 0.78;
const GROUND = -0.85;
/** The compass rose's radius on the ground, m. */
const ROSE = 0.9;
/** The camera: turned this far east of north, looking down this far. */
const VIEW_TURN_DEG = 35;
const VIEW_DOWN_DEG = 22;

const COPPER = "#b87333";
export const B_HUE = 3;
const ACROSS_HUE = 0;
const ALONG_HUE = 2;

/** A point north, east, down on the screen, in the drawing's units (cm), y down. */
function onScreen([north, east, down]: Vector): [number, number] {
  const a = (VIEW_TURN_DEG * Math.PI) / 180;
  const e = (VIEW_DOWN_DEG * Math.PI) / 180;
  const x = east * Math.cos(a) - north * Math.sin(a);
  const depth = east * Math.sin(a) + north * Math.cos(a);
  const y = -down * Math.cos(e) + depth * Math.sin(e);
  return [x * 100, -y * 100];
}

const scale = (v: Vector, k: number): Vector => [v[0] * k, v[1] * k, v[2] * k];
const add = (p: Vector, q: Vector): Vector => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const pts = (points: Vector[]) => points.map((p) => onScreen(p).join(",")).join(" ");

/** The coil on its axle over a compass rose, seen from the south-west and
 *  above, with the Earth's field and its parts along and across the axle. */
export function SceneView({ axle, theta, label }: { axle: Axle; theta: number; label: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [u, a, b] = frame(axle);
  const normal = add(scale(a, Math.cos(theta)), scale(b, Math.sin(theta)));
  const inPlane = add(scale(a, -Math.sin(theta)), scale(b, Math.cos(theta)));
  const ring = Array.from({ length: 73 }, (_, k) => {
    const phi = (k / 72) * 2 * Math.PI;
    return add(scale(u, DRAWN_RADIUS * Math.cos(phi)), scale(inPlane, DRAWN_RADIUS * Math.sin(phi)));
  });
  const rose = Array.from({ length: 73 }, (_, k): Vector => {
    const phi = (k / 72) * 2 * Math.PI;
    return [ROSE * Math.cos(phi), ROSE * Math.sin(phi), -GROUND];
  });
  const f = totalT();
  const field: Vector = [FIELD_NORTH_T / f, FIELD_EAST_T / f, FIELD_DOWN_T / f];
  const [along] = partsT(axle);
  const alongPart = scale(u, along / f);
  const acrossPart = add(field, scale(alongPart, -1));
  const reach = 0.95;
  // The crank on the axle's upper end (the one ahead, on a level axle), the
  // stand's post to the lower.
  const end = scale(u, u[2] <= 0 ? AXLE_HALF : -AXLE_HALF);
  const low = scale(end, -1);
  const handle = add(end, scale(normal, 0.16));
  const arrow = (to: Vector, color: string, width: number, dashed = false) => {
    const [x2, y2] = onScreen(scale(to, reach));
    const [x1, y1] = onScreen([0, 0, 0]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const long = Math.hypot(x2 - x1, y2 - y1);
    const head = Math.min(9, long * 0.4);
    return (
      <g stroke={color} fill={color}>
        <line
          x1={x1}
          y1={y1}
          x2={x2 - Math.cos(ang) * head * 0.8}
          y2={y2 - Math.sin(ang) * head * 0.8}
          strokeWidth={width}
          strokeDasharray={dashed ? "4 3" : undefined}
        />
        {long > 2 && (
          <polygon
            points={`${x2},${y2} ${x2 - head * Math.cos(ang - 0.4)},${y2 - head * Math.sin(ang - 0.4)} ${
              x2 - head * Math.cos(ang + 0.4)
            },${y2 - head * Math.sin(ang + 0.4)}`}
            stroke="none"
          />
        )}
      </g>
    );
  };
  const labelAt = (v: Vector, text: string, color: string, share = 1.08, side = 0) => {
    const [x, y] = onScreen(scale(v, reach * share));
    const [x0, y0] = onScreen([0, 0, 0]);
    const long = Math.hypot(x - x0, y - y0) || 1;
    // Set off across the arrow by `side` units, so two arrows' labels part.
    const dx = (-(y - y0) / long) * side;
    const dy = ((x - x0) / long) * side;
    return (
      <text x={x + dx + 4} y={y + dy + 4} fontSize={11} fill={color} fontStyle="italic">
        {text}
      </text>
    );
  };
  const roseLabels: [string, Vector][] = [
    [t("experiments.inductor.play.north"), [ROSE + 0.12, 0, -GROUND]],
    [t("experiments.inductor.play.east"), [0, ROSE + 0.12, -GROUND]],
    [t("experiments.inductor.play.south"), [-ROSE - 0.12, 0, -GROUND]],
    [t("experiments.inductor.play.west"), [0, -ROSE - 0.12, -GROUND]],
  ];
  return (
    <svg viewBox="-125 -92 250 220" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[250/220]`}>
      <polyline points={pts(rose)} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeWidth={1} />
      <g stroke="currentColor" strokeWidth={0.6} strokeOpacity={0.5}>
        <polyline
          points={pts([
            [-ROSE, 0, -GROUND],
            [ROSE, 0, -GROUND],
          ])}
        />
        <polyline
          points={pts([
            [0, -ROSE, -GROUND],
            [0, ROSE, -GROUND],
          ])}
        />
      </g>
      <g fontSize={10} fill="currentColor" textAnchor="middle">
        {roseLabels.map(([text, at]) => {
          const [x, y] = onScreen(at);
          return (
            <text key={text} x={x} y={y + 3}>
              {text}
            </text>
          );
        })}
      </g>
      {/* The stand: a post up to the axle's lower bearing. */}
      <polyline
        points={pts([[low[0], low[1], -GROUND], low])}
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.6}
      />
      <polyline points={pts(ring)} fill={COPPER} fillOpacity={0.12} stroke={COPPER} strokeWidth={5} />
      <polyline points={pts([scale(end, -1), end])} stroke="currentColor" strokeWidth={2.5} />
      <polyline points={pts([end, handle])} stroke="currentColor" strokeWidth={3} />
      {(() => {
        const [x, y] = onScreen(handle);
        return <circle cx={x} cy={y} r={4} className="fill-current text-primary" />;
      })()}
      {arrow(alongPart, hue(ALONG_HUE), 2, true)}
      {arrow(acrossPart, hue(ACROSS_HUE), 3)}
      {arrow(field, hue(B_HUE), 2)}
      <polyline
        points={pts([scale(acrossPart, reach), scale(field, reach)])}
        stroke="currentColor"
        strokeWidth={0.8}
        strokeDasharray="2 2"
        fill="none"
      />
      {labelAt(field, "B", hue(B_HUE))}
      {acrossT(axle) / f > 0.08 && labelAt(acrossPart, "B⊥", hue(ACROSS_HUE), 0.55, -14)}
    </svg>
  );
}

/** The meter, its zero in the middle: the needle at `share` of the full scale,
 *  against its stop beyond. */
export function MeterView({ share, label, range }: { share: number; label: string; range: string }) {
  const hue = useChartHue();
  const angle = Math.max(-STOP, Math.min(STOP, share)) * NEEDLE_DEG;
  const ticks = [-1, -0.5, 0, 0.5, 1];
  return (
    <svg viewBox="0 0 120 80" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[3/2]`}>
      <path
        d={`M ${60 - 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)} ${70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180)} A 50 50 0 0 1 ${
          60 + 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)
        } ${70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      {ticks.map((k) => (
        <line
          key={k}
          x1={60}
          y1={20}
          x2={60}
          y2={k === 0 || Math.abs(k) === 1 ? 27 : 24}
          transform={`rotate(${k * NEEDLE_DEG} 60 70)`}
          stroke="currentColor"
        />
      ))}
      <g fontSize={7} fill="currentColor" textAnchor="middle">
        <text
          x={60 - 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)}
          y={70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180) + 11}
        >
          −{range}
        </text>
        <text x={60} y={14}>
          0
        </text>
        <text
          x={60 + 50 * Math.sin((NEEDLE_DEG * Math.PI) / 180)}
          y={70 - 50 * Math.cos((NEEDLE_DEG * Math.PI) / 180) + 11}
        >
          {range}
        </text>
        <text x={60} y={58}>
          mA
        </text>
      </g>
      <line
        x1={60}
        y1={70}
        x2={60}
        y2={24}
        transform={`rotate(${angle} 60 70)`}
        stroke={hue(B_HUE)}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle cx={60} cy={70} r={3} className="fill-current" />
    </svg>
  );
}

/** The crank seen from its end: drag its handle round, or press the arrow keys. */
export function CrankView({
  theta,
  onGrab,
  onTurn,
  onLetGo,
  onKey,
  label,
  valueText,
  speed,
  held,
}: {
  theta: number;
  onGrab: (angle: number) => void;
  onTurn: (angle: number) => void;
  onLetGo: () => void;
  onKey: (delta: number) => void;
  label: string;
  valueText: string;
  speed: number;
  held: boolean;
}) {
  const angleOf = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? Math.atan2(-(p[1] - 50), p[0] - 75) : null;
  };
  const hx = 75 + 34 * Math.cos(theta);
  const hy = 50 - 34 * Math.sin(theta);
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    const move = moves[e.key];
    if (move === undefined) return;
    e.preventDefault();
    onKey(move * (e.shiftKey ? 1 : 0.25));
  };
  return (
    <svg
      viewBox="0 0 150 100"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={valueText}
      aria-valuenow={Math.round(speed * 100) / 100}
      aria-valuemin={0}
      aria-valuemax={MOST_SPEED}
      className={`${VIEW_FRAME} aspect-[3/2] select-none outline-none focus-visible:ring-2 ${held ? "cursor-grabbing" : "cursor-grab"}`}
      onKeyDown={keys}
      onPointerDown={(e: PointerEvent<SVGSVGElement>) => {
        const a = angleOf(e.currentTarget, e.clientX, e.clientY);
        if (a === null) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onGrab(a);
      }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!held) return;
        const a = angleOf(e.currentTarget, e.clientX, e.clientY);
        if (a !== null) onTurn(a);
      }}
      onPointerUp={onLetGo}
      onPointerCancel={onLetGo}
    >
      <circle cx={75} cy={50} r={40} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.6} />
      <circle cx={75} cy={50} r={6} className="fill-current" />
      <line x1={75} y1={50} x2={hx} y2={hy} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <circle ref={holdTouch} cx={hx} cy={hy} r={9} className="fill-current text-primary" />
    </svg>
  );
}
