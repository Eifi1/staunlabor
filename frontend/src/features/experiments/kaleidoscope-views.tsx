/**
 * The drawings of the kaleidoscope exhibit's page: `KaleidoscopeView`.
 *
 * Apart from `kaleidoscope-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kaleidoscope-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { TO_DEG, TO_RAD } from "./simulate/python";
import { MIRROR_M, eyeXy, sights, type Hinge, type Image } from "./simulate/kaleidoscope";
import { VIEW_FRAME } from "./stage";

/** The drawing: its size, the hinge in its middle, and a metre in it, so the
 *  mirrors' 40 cm reach 140 px and the labels round the images stay inside. */
const VIEW = { size: 340, c: 170, px_per_m: 350 } as const;
/** The angles the page offers, °: the engine goes down to 10°, some 35 images,
 *  too close together to tell apart in the drawing. */
export const ANGLE = { min: 20, max: 180 } as const;
/** How near a mirror the block and the eye may come, °, and their steps: the
 *  block's half degrees reach the middle line of every whole-degree angle. */
export const BLOCK_EDGE_DEG = 0.5;
export const BLOCK_STEP_DEG = 0.5;
export const EYE_EDGE_DEG = 1;
/** How near the hinge and the mirrors' front edges the block may be dragged, m. */
const BLOCK_REACH_M = { min: 0.06, max: 0.36 } as const;
/** The block's two halves, side by side round the hinge, px: each image shows
 *  them in its own order, turned over after an odd number of reflections. */
const HALF_PX = 5;
/** The labels stand this far outside an image, px. */
const LABEL_PX = 15;
/** The protractor's radius and its ticks, px and °. */
const PROTRACTOR_PX = 34;
const TICK_DEG = 10;
export const BLOCK_HUES = [3, 0] as const;
export const LIGHT_HUE = 1;
const MIRROR_HUE = 6;

type Point = readonly [number, number];

/** Where a point of the floor (the engine's x along the left mirror, y
 *  round towards the right one) stands in the drawing: turned so the middle
 *  line between the mirrors points down, to the reader standing in front. */
function placer(angleDeg: number) {
  const turn = (-90 - angleDeg / 2) * TO_RAD;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return ([x, y]: Point): Point => [VIEW.c + VIEW.px_per_m * (x * c - y * s), VIEW.c - VIEW.px_per_m * (x * s + y * c)];
}

/** The drawing's point back on the floor, as an angle round the hinge from the
 *  left mirror (−180° to 180°) and a distance from it, m. */
function onFloor(angleDeg: number, [px, py]: Point): { deg: number; m: number } {
  const x = (px - VIEW.c) / VIEW.px_per_m;
  const y = (VIEW.c - py) / VIEW.px_per_m;
  const deg = Math.atan2(y, x) * TO_DEG + 90 + angleDeg / 2;
  return { deg: ((((deg + 180) % 360) + 360) % 360) - 180, m: Math.hypot(x, y) };
}

const polar = (deg: number, m: number): Point => [m * Math.cos(deg * TO_RAD), m * Math.sin(deg * TO_RAD)];
const snap = (value: number, step: number) => Math.round(value / step) * step;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The block's place kept between the mirrors, on its half-degree steps. */
export const blockAt = (angleDeg: number, deg: number) =>
  clamp(snap(deg, BLOCK_STEP_DEG), BLOCK_EDGE_DEG, angleDeg - BLOCK_EDGE_DEG);
/** The eye's place kept at the front, on whole degrees. */
export const eyeAt = (angleDeg: number, deg: number) => clamp(Math.round(deg), EYE_EDGE_DEG, angleDeg - EYE_EDGE_DEG);

/** The mirrors at a new angle: the block and the eye keep their share of it. */
export function opened(h: Hinge, angleDeg: number): Hinge {
  const angle = clamp(Math.round(angleDeg), ANGLE.min, ANGLE.max);
  return {
    ...h,
    angle_deg: angle,
    block_deg: blockAt(angle, (h.block_deg / h.angle_deg) * angle),
    eye_deg: eyeAt(angle, (h.eye_deg / h.angle_deg) * angle),
  };
}

/** The block's two halves at a place round the hinge, in the order the
 *  reflections leave them: turned over after an odd number. */
function BlockGlyph({
  at,
  deg,
  m,
  turned,
  opacity = 1,
}: {
  at: (p: Point) => Point;
  deg: number;
  m: number;
  turned: boolean;
  opacity?: number;
}) {
  const hue = useChartHue();
  const [cx, cy] = at(polar(deg, m));
  // One step round the hinge, anticlockwise on the floor, in the drawing.
  const [ax, ay] = at(polar(deg + 1, m));
  const len = Math.hypot(ax - cx, ay - cy) || 1;
  const ux = (ax - cx) / len;
  const uy = (ay - cy) / len;
  const turn = (Math.atan2(uy, ux) * TO_DEG).toFixed(2);
  const sides = turned ? [-1, 1] : [1, -1];
  return (
    <g opacity={opacity}>
      {sides.map((side, i) => {
        const x = cx + side * HALF_PX * ux;
        const y = cy + side * HALF_PX * uy;
        return (
          <rect
            key={i}
            x={x - HALF_PX}
            y={y - HALF_PX}
            width={2 * HALF_PX}
            height={2 * HALF_PX}
            transform={`rotate(${turn} ${x.toFixed(2)} ${y.toFixed(2)})`}
            fill={hue(BLOCK_HUES[i])}
            stroke="var(--bg-surface)"
            strokeWidth={1}
          />
        );
      })}
    </g>
  );
}

type Grab = "mirror" | "block" | "eye";

/**
 * The mirrors from above: the wedge between them and the copies of their
 * lines round the hinge, the protractor, the circle the images stand on, the
 * images numbered by their reflections, the eye's sight lines (dashed) and,
 * asked for, the light's ways folded between the mirrors. Given `onHinge`, a
 * mirror's end, the block and the eye are taken by mouse or finger.
 */
export function KaleidoscopeView({
  hinge: h,
  found,
  paths,
  onHinge,
}: {
  hinge: Hinge;
  found: Image[];
  paths: boolean;
  onHinge?: (next: Hinge) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [held, setHeld] = useState<Grab | null>(null);
  const grabbing = useRef<Grab | null>(null);
  const at = useMemo(() => placer(h.angle_deg), [h.angle_deg]);
  const seen = useMemo(() => sights(h, found), [h, found]);
  const seenIndex = new Set(seen.map((s) => s.image));
  const hingePx = at([0, 0]);
  const reach = at(polar(0, MIRROR_M));
  const reach2 = at(polar(h.angle_deg, MIRROR_M));
  const eye = at(eyeXy(h));
  // The mirrors' images: copies of their lines, up to half a turn past each.
  const copies: number[] = [];
  for (let k = 1; k * h.angle_deg < 180 - 1e-9; k++) copies.push(-k * h.angle_deg, h.angle_deg + k * h.angle_deg);
  const arc = (r: number, from: number, to: number) => {
    const [x0, y0] = at(polar(from, r / VIEW.px_per_m));
    const [x1, y1] = at(polar(to, r / VIEW.px_per_m));
    return `M${x0},${y0} A${r},${r} 0 ${to - from > 180 ? 1 : 0} 0 ${x1},${y1}`;
  };
  const wedge = `M${hingePx[0]},${hingePx[1]} L${reach[0]},${reach[1]} ${arc(MIRROR_M * VIEW.px_per_m, 0, h.angle_deg).replace(/^M[^A]*/, "")} Z`;
  const ticks = Array.from({ length: Math.floor(h.angle_deg / TICK_DEG) + 1 }, (_, i) => i * TICK_DEG);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onHinge) return;
    const { deg, m } = onFloor(h.angle_deg, p);
    if (grabbing.current === "mirror") {
      // Either mirror's end: the angle is twice the pointer's from the middle line.
      const fromMiddle = Math.abs(deg - h.angle_deg / 2);
      onHinge(opened(h, 2 * fromMiddle));
    } else if (grabbing.current === "block") {
      const r = clamp(snap(m, 0.005), BLOCK_REACH_M.min, BLOCK_REACH_M.max);
      onHinge({ ...h, block_deg: blockAt(h.angle_deg, deg), block_m: r });
    } else onHinge({ ...h, eye_deg: eyeAt(h.angle_deg, deg) });
  };
  const release = () => {
    grabbing.current = null;
    setHeld(null);
  };
  const start = (what: Grab, e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onHinge || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = what;
    setHeld(what);
    follow(svg, e.clientX, e.clientY);
  };
  const cursor = (what: Grab) => (onHinge ? (held === what ? "cursor-grabbing" : "cursor-grab") : undefined);
  const [blockX, blockY] = at(polar(h.block_deg, h.block_m));
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t("experiments.kaleidoscope.view")}
      className={`${VIEW_FRAME} ${onHinge ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {/* The world in the mirrors, and the wedge of the real one between them. */}
      <circle cx={hingePx[0]} cy={hingePx[1]} r={MIRROR_M * VIEW.px_per_m} fill="currentColor" fillOpacity={0.06} />
      <path d={wedge} fill="var(--bg-surface)" />
      {copies.map((deg) => {
        const [x, y] = at(polar(deg, MIRROR_M));
        return (
          <line
            key={deg}
            x1={hingePx[0]}
            y1={hingePx[1]}
            x2={x}
            y2={y}
            stroke={hue(MIRROR_HUE)}
            strokeOpacity={0.35}
            strokeDasharray="2 4"
          />
        );
      })}
      <circle
        cx={hingePx[0]}
        cy={hingePx[1]}
        r={h.block_m * VIEW.px_per_m}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      {/* The protractor at the hinge, and the angle read off it. */}
      <path d={arc(PROTRACTOR_PX, 0, h.angle_deg)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      {ticks.map((deg) => {
        const [x0, y0] = at(polar(deg, PROTRACTOR_PX / VIEW.px_per_m));
        const long = deg % 30 === 0 ? 7 : 4;
        const [x1, y1] = at(polar(deg, (PROTRACTOR_PX - long) / VIEW.px_per_m));
        return <line key={deg} x1={x0} y1={y0} x2={x1} y2={y1} stroke="currentColor" strokeOpacity={0.6} />;
      })}
      {/* Where the eye looks for each image it sees, and the light's way to it. */}
      {seen.map((s) => {
        const image = found[s.image];
        const [ix, iy] = at([image.x_m, image.y_m]);
        return (
          <g key={s.image} stroke={hue(LIGHT_HUE)} fill="none">
            <line x1={eye[0]} y1={eye[1]} x2={ix} y2={iy} strokeOpacity={0.55} strokeDasharray="4 3" />
            {paths && (
              <polyline
                points={s.xs_m.map((x, i) => at([x, s.ys_m[i]]).join(",")).join(" ")}
                strokeOpacity={0.8}
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      })}
      {/* The mirrors, and their ends to take. */}
      {[reach, reach2].map(([x, y], i) => (
        <line
          key={i}
          x1={hingePx[0]}
          y1={hingePx[1]}
          x2={x}
          y2={y}
          stroke={hue(MIRROR_HUE)}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      {onHinge &&
        [reach, reach2].map(([x, y], i) => (
          <g
            key={i}
            ref={holdTouch}
            className={cursor("mirror")}
            onPointerDown={(e: PointerEvent<SVGGElement>) => start("mirror", e)}
          >
            <circle cx={x} cy={y} r={16} fill="transparent" />
            <circle cx={x} cy={y} r={6} fill="var(--bg-surface)" stroke={hue(MIRROR_HUE)} strokeWidth={2} />
          </g>
        ))}
      {/* The angle read off the protractor, over the light's ways. */}
      <text
        x={at(polar(h.angle_deg / 2, (PROTRACTOR_PX + 14) / VIEW.px_per_m))[0]}
        y={at(polar(h.angle_deg / 2, (PROTRACTOR_PX + 14) / VIEW.px_per_m))[1] + 4}
        fontSize={12}
        textAnchor="middle"
        fill="currentColor"
        stroke="var(--bg-surface)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {`${formatNumber(h.angle_deg, 0, locale)}°`}
      </text>
      {/* The images, each with the reflections its light took. */}
      {found.map((image, i) => {
        const m = Math.hypot(image.x_m, image.y_m);
        const [lx, ly] = at(polar(image.at_deg, m + LABEL_PX / VIEW.px_per_m));
        const visible = seenIndex.has(i);
        return (
          <g key={i}>
            <BlockGlyph at={at} deg={image.at_deg} m={m} turned={image.turned} opacity={visible ? 0.85 : 0.3} />
            <text
              x={lx}
              y={ly + 4}
              fontSize={12}
              textAnchor="middle"
              fill="currentColor"
              fillOpacity={visible ? 1 : 0.5}
            >
              {image.reflections}
            </text>
          </g>
        );
      })}
      <g
        ref={onHinge ? holdTouch : undefined}
        className={cursor("block")}
        onPointerDown={(e: PointerEvent<SVGGElement>) => start("block", e)}
      >
        <circle cx={blockX} cy={blockY} r={16} fill="transparent" />
        <BlockGlyph at={at} deg={h.block_deg} m={h.block_m} turned={false} />
      </g>
      <g
        ref={onHinge ? holdTouch : undefined}
        className={cursor("eye")}
        onPointerDown={(e: PointerEvent<SVGGElement>) => start("eye", e)}
      >
        <circle cx={eye[0]} cy={eye[1]} r={16} fill="transparent" />
        <ellipse cx={eye[0]} cy={eye[1]} rx={8} ry={5} fill="var(--bg-surface)" stroke="currentColor" />
        <circle cx={eye[0]} cy={eye[1]} r={2.5} fill="currentColor" />
      </g>
    </svg>
  );
}
