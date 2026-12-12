/**
 * The drawings of the room exhibit's page: `PeepholeView`, `PlanView`.
 *
 * Apart from `room-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `room-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { TILE_M, corners, picture, realPoint, seen, windows, type AmesRoom, type Person } from "./simulate/room";
import { VIEW_FRAME } from "./stage";

/** The peephole's view: the pane's picture from −1 to 1 m across and −0.75 to
 *  0.75 m up, this many px a metre of the pane; the rectangular room's back wall
 *  fills two thirds of its width, its edges running out to the frame's corners. */
const PEEP = { w: 320, h: 240, k: 160 } as const;
/** How near the peephole the walls, the floor and the ceiling are drawn from,
 *  m: well outside the frame, which clips them. */
const NEAR_M = 0.8;
/** The floor's tiles are drawn from this deep on, m: nearer ones fall outside the frame. */
const TILES_FROM_M = 1.0;
/** The plan's size, px wide, and its margin round the largest room, m. */
const PLAN_W = 320;
const PLAN_MARGIN_M = 0.45;
/** The slider's range for the far corner's distance over the near one's. */
export const RATIO = { min: 1, max: 3, step: 0.05 } as const;
/** Places along the back wall snap to centimetres. */
const SNAP_M = 0.01;
export const ADULT_HUE = 0;
export const CHILD_HUE = 2;
const WALL_HUE = 6;

export type Who = "adult" | "child";

/** The page's room as built: the room, whether it is distorted, and its two people. */
export interface Build {
  room: AmesRoom;
  distorted: boolean;
  adult: Person;
  child: Person;
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number) => Math.round(v / SNAP_M) * SNAP_M;

/** The room the people stand in: the build's, or the rectangular one when it is not distorted. */
export const realRoom = (b: Build): AmesRoom => (b.distorted ? b.room : { ...b.room, ratio: 1 });

/** A place along the back wall, kept inside the room. */
export const along = (room: AmesRoom, x: number) => clamp(snap(x), -room.width_m / 2, room.width_m / 2);

/** The pane's point in the peephole's view, px. */
const peepPx = ([u, v]: [number, number]): [number, number] => [PEEP.w / 2 + PEEP.k * u, PEEP.h / 2 - PEEP.k * v];

/** A point of the rectangular room, `[x, y above the floor, z]`, as the eye
 *  sees the real room's point on its line of sight. */
function seenAt(room: AmesRoom, x: number, up: number, z: number): [number, number] {
  return peepPx(picture(realPoint(room, [x, up - room.eye_m, z])));
}

const polygon = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** A person in the picture: head, body, arms and legs, `h` px tall, feet at
 *  `(x, y)`; a child's head is a larger share of their height. */
function Figure({ x, y, h, hue, child }: { x: number; y: number; h: number; hue: string; child: boolean }) {
  const r = child ? h / 11 : h / 15;
  const top = y - h;
  const shoulder = top + 2 * r + h * 0.03;
  const hip = top + h * 0.55;
  const half = h * (child ? 0.12 : 0.11);
  const leg = h * 0.045;
  return (
    <g fill={hue} stroke="var(--bg-surface-2)" strokeWidth={0.8}>
      <circle cx={x} cy={top + r} r={r} />
      <path
        d={`M${x - half},${shoulder + half * 0.4} Q${x - half},${shoulder} ${x - half * 0.5},${shoulder} L${x + half * 0.5},${shoulder} Q${x + half},${shoulder} ${x + half},${shoulder + half * 0.4} L${x + half * 0.8},${hip} L${x - half * 0.8},${hip} Z`}
      />
      <rect x={x - half * 0.75} y={hip - 1} width={leg * 1.6} height={y - hip + 1} rx={leg * 0.5} />
      <rect x={x + half * 0.75 - leg * 1.6} y={hip - 1} width={leg * 1.6} height={y - hip + 1} rx={leg * 0.5} />
      <rect x={x - half * 1.35} y={shoulder + 1} width={leg * 1.2} height={h * 0.33} rx={leg * 0.5} />
      <rect x={x + half * 1.35 - leg * 1.2} y={shoulder + 1} width={leg * 1.2} height={h * 0.33} rx={leg * 0.5} />
    </g>
  );
}

/**
 * What one eye sees through the peephole: the real room's floor, walls,
 * ceiling, windows and tiles, each point projected onto the pane, and the two
 * people at the back wall. Given `onMove`, a person is taken by mouse or finger
 * and moved along the back wall.
 */
export function PeepholeView({ b, onMove }: { b: Build; onMove?: (who: Who, alongM: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const grabbing = useRef<Who | null>(null);
  const [held, setHeld] = useState<Who | null>(null);
  const room = realRoom(b);
  const half = room.width_m / 2;
  const d = room.depth_m;
  const top = room.height_m;
  const quad = (pts: [number, number, number][]) => polygon(pts.map(([x, up, z]) => seenAt(room, x, up, z)));
  const floorQuad = quad([
    [-half, 0, d],
    [half, 0, d],
    [half, 0, NEAR_M],
    [-half, 0, NEAR_M],
  ]);
  const ceilingQuad = quad([
    [-half, top, d],
    [half, top, d],
    [half, top, NEAR_M],
    [-half, top, NEAR_M],
  ]);
  const sideQuad = (x: number) =>
    quad([
      [x, 0, d],
      [x, top, d],
      [x, top, NEAR_M],
      [x, 0, NEAR_M],
    ]);
  const back = quad([
    [-half, 0, d],
    [half, 0, d],
    [half, top, d],
    [-half, top, d],
  ]);
  const tiles: { key: string; points: string }[] = [];
  const across = Math.round(room.width_m / TILE_M);
  for (let i = 0; i < across; i++) {
    for (let j = Math.round(TILES_FROM_M / TILE_M); j < Math.round(d / TILE_M); j++) {
      if ((i + j) % 2) continue;
      const x0 = -half + i * TILE_M;
      const z0 = j * TILE_M;
      tiles.push({
        key: `${i}-${j}`,
        points: quad([
          [x0, 0, z0],
          [x0 + TILE_M, 0, z0],
          [x0 + TILE_M, 0, z0 + TILE_M],
          [x0, 0, z0 + TILE_M],
        ]),
      });
    }
  }
  const people = (["adult", "child"] as const).map((who) => {
    const person = b[who];
    const s = seen(room, person);
    const [x, y] = peepPx([s.u_m, s.feet_m]);
    return { who, x, y, h: PEEP.k * s.picture_m };
  });
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onMove) return;
    // A place in the picture is a place along the back wall: u = f·x/D.
    onMove(grabbing.current, along(room, ((p[0] - PEEP.w / 2) / PEEP.k) * d));
  };
  const release = () => {
    grabbing.current = null;
    setHeld(null);
  };
  const start = (who: Who, e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onMove || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = who;
    setHeld(who);
    follow(svg, e.clientX, e.clientY);
  };
  return (
    <svg
      viewBox={`0 0 ${PEEP.w} ${PEEP.h}`}
      role="img"
      aria-label={t("experiments.room.view_peep")}
      className={`${VIEW_FRAME} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={0} width={PEEP.w} height={PEEP.h} rx={8} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.8}>
        <polygon points={ceilingQuad} fill="currentColor" fillOpacity={0.05} />
        <polygon points={sideQuad(-half)} fill="currentColor" fillOpacity={0.12} />
        <polygon points={sideQuad(half)} fill="currentColor" fillOpacity={0.12} />
        <polygon points={floorQuad} fill="currentColor" fillOpacity={0.16} />
        {tiles.map((tile) => (
          <polygon key={tile.key} points={tile.points} fill="currentColor" fillOpacity={0.22} stroke="none" />
        ))}
        <polygon points={back} fill="var(--bg-surface)" />
        {windows(room).map(([left, right, sill, high], i) => {
          const [x0, y0] = seenAt(room, left, sill, d);
          const [x1, y1] = seenAt(room, right, high, d);
          return (
            <g key={i}>
              <rect
                x={Math.min(x0, x1)}
                y={Math.min(y0, y1)}
                width={Math.abs(x1 - x0)}
                height={Math.abs(y1 - y0)}
                fill={hue(WALL_HUE)}
                fillOpacity={0.25}
                strokeOpacity={0.7}
                strokeWidth={1.5}
              />
              <line x1={(x0 + x1) / 2} y1={y0} x2={(x0 + x1) / 2} y2={y1} strokeOpacity={0.7} />
              <line x1={x0} y1={(y0 + y1) / 2} x2={x1} y2={(y0 + y1) / 2} strokeOpacity={0.7} />
            </g>
          );
        })}
      </g>
      {people.map(({ who, x, y, h }) => (
        <g
          key={who}
          ref={onMove ? holdTouch : undefined}
          className={onMove ? (held === who ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={(e: PointerEvent<SVGGElement>) => start(who, e)}
        >
          <rect
            x={x - Math.max(16, h * 0.2)}
            y={y - h - 4}
            width={2 * Math.max(16, h * 0.2)}
            height={h + 8}
            fill="transparent"
          />
          <Figure x={x} y={y} h={h} hue={hue(who === "adult" ? ADULT_HUE : CHILD_HUE)} child={who === "child"} />
          <text
            x={x}
            y={y - h - 6}
            fontSize={10}
            textAnchor="middle"
            fill="currentColor"
            stroke="var(--bg-surface)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {t(`experiments.room.peep.${who}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The plan's frame: the largest room the slider builds and the rectangular
 *  one, with a margin; and where a place `(x, z)` from the peephole is drawn. */
function planScale(room: AmesRoom) {
  const steep = corners({ ...room, ratio: RATIO.max });
  const flat = corners({ ...room, ratio: 1 });
  const xs = [...steep, ...flat].map((c) => c.real_x_m);
  const zs = [...steep, ...flat].map((c) => c.real_z_m);
  const x0 = Math.min(...xs) - PLAN_MARGIN_M;
  const x1 = Math.max(...xs) + PLAN_MARGIN_M;
  const z0 = Math.min(...zs) - 2 * PLAN_MARGIN_M;
  const z1 = Math.max(...zs) + PLAN_MARGIN_M;
  const k = PLAN_W / (x1 - x0);
  return {
    height: Math.round(k * (z1 - z0)),
    px: (x: number) => k * (x - x0),
    py: (z: number) => k * (z1 - z),
    back: (px: number, py: number): [number, number] => [px / k + x0, z1 - py / k],
  };
}

/**
 * The room from above: the rectangular room the eye sees (dashed), the real
 * room with its floor's tiles, its back wall and windows, the peephole, the
 * lines of sight to the corners and to the two people, and where the eye
 * takes each to stand. Given `onMove`, a person is moved along the back wall.
 */
export function PlanView({ b, onMove }: { b: Build; onMove?: (who: Who, alongM: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const grabbing = useRef<Who | null>(null);
  const [held, setHeld] = useState<Who | null>(null);
  const room = realRoom(b);
  const s = useMemo(() => planScale(b.room), [b.room]);
  const half = room.width_m / 2;
  const d = room.depth_m;
  const at = (x: number, z: number): [number, number] => {
    const [rx, , rz] = realPoint(room, [x, 0, z]);
    return [s.px(rx), s.py(rz)];
  };
  const line = (a: [number, number], c: [number, number]) => ({ x1: a[0], y1: a[1], x2: c[0], y2: c[1] });
  const [frontLeft, far, near, frontRight] = corners(room);
  const outline = polygon([frontLeft, far, near, frontRight].map((c) => [s.px(c.real_x_m), s.py(c.real_z_m)]));
  const believed = polygon([
    [s.px(-half), s.py(0)],
    [s.px(-half), s.py(d)],
    [s.px(half), s.py(d)],
    [s.px(half), s.py(0)],
  ]);
  const eye: [number, number] = [s.px(0), s.py(0)];
  const across = Math.round(room.width_m / TILE_M);
  const deep = Math.round(d / TILE_M);
  const people = (["adult", "child"] as const).map((who) => {
    const seenNow = seen(room, b[who]);
    return {
      who,
      at: [s.px(seenNow.x_m), s.py(seenNow.z_m)] as [number, number],
      believed: [s.px(b[who].along_m), s.py(d)] as [number, number],
      color: hue(who === "adult" ? ADULT_HUE : CHILD_HUE),
    };
  });
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onMove) return;
    // The nearest point of the real back wall, and the line of sight through it.
    const [px, pz] = s.back(p[0], p[1]);
    const fx = far.real_x_m;
    const fz = far.real_z_m;
    const dx = near.real_x_m - fx;
    const dz = near.real_z_m - fz;
    const share = clamp(((px - fx) * dx + (pz - fz) * dz) / (dx * dx + dz * dz), 0, 1);
    const qx = fx + share * dx;
    const qz = fz + share * dz;
    onMove(grabbing.current, along(room, (d * qx) / qz));
  };
  const release = () => {
    grabbing.current = null;
    setHeld(null);
  };
  const start = (who: Who, e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onMove || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = who;
    setHeld(who);
    follow(svg, e.clientX, e.clientY);
  };
  return (
    <svg
      viewBox={`0 0 ${PLAN_W} ${s.height}`}
      role="img"
      aria-label={t("experiments.room.view_plan")}
      className={`${VIEW_FRAME} ${onMove ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <polygon points={outline} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.5} />
      <g stroke="currentColor" strokeOpacity={0.2} strokeWidth={0.7}>
        {Array.from({ length: across + 1 }, (_, i) => (
          <line key={`x${i}`} {...line(at(-half + i * TILE_M, 0), at(-half + i * TILE_M, d))} />
        ))}
        {Array.from({ length: deep + 1 }, (_, j) => (
          <line key={`z${j}`} {...line(at(-half, j * TILE_M), at(half, j * TILE_M))} />
        ))}
      </g>
      <polygon points={believed} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeDasharray="5 4" />
      {/* The lines of sight through the corners: the real and the believed corner on each. */}
      {[far, near].map((c, i) => (
        <line
          key={i}
          {...line(eye, [s.px(c.real_x_m), s.py(c.real_z_m)])}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="2 3"
        />
      ))}
      <line {...line(at(-half, d), at(half, d))} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      {windows(room).map(([left, right], i) => (
        <line key={i} {...line(at(left, d), at(right, d))} stroke={hue(WALL_HUE)} strokeWidth={5} />
      ))}
      {people.map((p) => (
        <g key={p.who}>
          <line {...line(eye, p.at)} stroke={p.color} strokeOpacity={0.8} strokeWidth={1.2} strokeDasharray="4 3" />
          <circle cx={p.believed[0]} cy={p.believed[1]} r={5} fill="none" stroke={p.color} strokeWidth={1.5} />
        </g>
      ))}
      {people.map((p) => (
        <g
          key={p.who}
          ref={onMove ? holdTouch : undefined}
          className={onMove ? (held === p.who ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={(e: PointerEvent<SVGGElement>) => start(p.who, e)}
        >
          <circle cx={p.at[0]} cy={p.at[1]} r={16} fill="transparent" />
          <circle cx={p.at[0]} cy={p.at[1]} r={7} fill={p.color} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
        </g>
      ))}
      <ellipse
        cx={eye[0]}
        cy={eye[1]}
        rx={7}
        ry={4}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={eye[0]} cy={eye[1]} r={2} fill="currentColor" />
      <text x={eye[0]} y={eye[1] + 16} fontSize={10} textAnchor="middle" fill="currentColor">
        {t("experiments.room.plan.peephole")}
      </text>
    </svg>
  );
}
