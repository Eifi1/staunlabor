import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { AmesRoomRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  TILE_M,
  corners,
  figures,
  makeRoom,
  picture,
  realPoint,
  seen,
  windows,
  type AmesRoom,
  type Person,
} from "./simulate/room";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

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
const RATIO = { min: 1, max: 3, step: 0.05 } as const;
/** Places along the back wall snap to centimetres. */
const SNAP_M = 0.01;
const ADULT_HUE = 0;
const CHILD_HUE = 2;
const WALL_HUE = 6;
/** The preview: the adult walks from the far corner towards the child and back
 *  in this long, s, and stops this far short of the near corner, m, so the two
 *  stay apart. */
const PREVIEW_WALK_S = 8;
const PREVIEW_SHORT_M = 0.8;
/** The trick's chart: points along the back wall. */
const CHART_POINTS = 81;

type Who = "adult" | "child";

/** The page's room as built: the room, whether it is distorted, and its two people. */
interface Build {
  room: AmesRoom;
  distorted: boolean;
  adult: Person;
  child: Person;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number) => Math.round(v / SNAP_M) * SNAP_M;

/** The room the people stand in: the build's, or the rectangular one when it is not distorted. */
const realRoom = (b: Build): AmesRoom => (b.distorted ? b.room : { ...b.room, ratio: 1 });

/** A place along the back wall, kept inside the room. */
const along = (room: AmesRoom, x: number) => clamp(snap(x), -room.width_m / 2, room.width_m / 2);

function buildFrom(data: AmesRoomRequest): Build {
  const { adult, child, ...room } = data;
  return { room: makeRoom(room), distorted: true, adult, child };
}

/**
 * The distorted room (`experiments.room`): a room seen through a peephole, the
 * rectangular one the eye takes it for and the real one with its back wall
 * slanting away, an adult and a child at the back wall; from the browser port
 * (`simulate/room.ts`, held to the engine by `simulate.test.ts`). No route:
 * the room comes with the defaults.
 */
export function RoomPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Build | null>(null);
  const data = defaults.data?.room;
  const b = built ?? (data ? buildFrom(data) : null);
  const held = useHeld();
  const change = (next: Build) => {
    setBuilt(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="room"
      atTheExhibit={
        <>
          <p>{t("experiments.room.at.look")}</p>
          <p>{t("experiments.room.at.people")}</p>
          <p>{t("experiments.room.at.outside")}</p>
        </>
      }
      whatHappens={<RoomModel />}
      computed={<RoomComputed />}
      sweetSpot={b ? <RoomTrick b={b} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !b ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RoomPlay b={b} onBuild={change} held={held} />
          <RoomBuild b={b} onBuild={change} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The adult walking along the back wall, growing and shrinking in the peephole's view. */
export function RoomPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.room;
  return data ? <RoomPlay b={buildFrom(data)} preview paused={paused} /> : <PreviewPending />;
}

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
function PeepholeView({ b, onMove }: { b: Build; onMove?: (who: Who, alongM: number) => void }) {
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
function PlanView({ b, onMove }: { b: Build; onMove?: (who: Who, alongM: number) => void }) {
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

/** What the eye makes of the two people, in words. */
function statusKey(b: Build, adult: number, child: number): string {
  if (!b.distorted || b.room.ratio === 1) return "true";
  if (Math.abs(child - adult) < 0.005) return "equal";
  return child > adult ? "child_taller" : "adult_taller";
}

function RoomPlay({
  b,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { b: Build; onBuild?: (next: Build) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  // Only a preview runs a clock: the adult walks to the near corner and back.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  // A check case's "Set it up": the room distorted to the case's slant, the
  // adult and the child where the case puts them.
  useCheckSetting("room", (setting) => {
    if (preview) return false;
    const ratio = clamp(settingNumber(setting, "ratio", b.room.ratio), RATIO.min, RATIO.max);
    const room = makeRoom({ ...b.room, ratio });
    onBuild?.({
      room,
      distorted: true,
      adult: { ...b.adult, along_m: along(room, settingNumber(setting, "adult_along_m", b.adult.along_m)) },
      child: { ...b.child, along_m: along(room, settingNumber(setting, "child_along_m", b.child.along_m)) },
    });
    return true;
  });
  const shown: Build = useMemo(() => {
    if (!preview) return b;
    const half = b.room.width_m / 2;
    const reach = (b.room.width_m - PREVIEW_SHORT_M) / 2;
    const x = -half + reach * (1 - Math.cos((2 * Math.PI * time) / PREVIEW_WALK_S));
    return { ...b, adult: { ...b.adult, along_m: x } };
  }, [preview, b, time]);
  const move = (who: Who, alongM: number) => onBuild?.({ ...b, [who]: { ...b[who], along_m: alongM } });
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <PeepholeView b={shown} onMove={onBuild ? move : undefined} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.room.play.caption_peep")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <PlanView b={shown} onMove={onBuild ? move : undefined} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.room.play.caption_plan")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const room = realRoom(b);
  const adult = seen(room, b.adult);
  const child = seen(room, b.child);
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    {
      key: "adult",
      label: t("experiments.room.figures.adult_seems"),
      value: adult.apparent_m,
      digits: 2,
      unit: "m",
      held: answer,
    },
    {
      key: "child",
      label: t("experiments.room.figures.child_seems"),
      value: child.apparent_m,
      digits: 2,
      unit: "m",
      held: answer,
    },
    {
      key: "ratio",
      label: t("experiments.room.figures.child_over_adult"),
      value: child.apparent_m / adult.apparent_m,
      digits: 2,
      unit: "×",
      held: answer,
    },
    {
      key: "adult_distance",
      label: t("experiments.room.figures.adult_distance"),
      value: adult.distance_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "child_distance",
      label: t("experiments.room.figures.child_distance"),
      value: child.distance_m,
      digits: 2,
      unit: "m",
    },
  ];
  const fromFar = (p: Person) => p.along_m + b.room.width_m / 2;
  return (
    <WidgetCard title={t("experiments.room.play.title")} hint={t("experiments.room.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.room.status.${statusKey(b, adult.apparent_m, child.apparent_m)}`, {
                  adult: formatNumber(adult.apparent_m, 2, locale),
                  child: formatNumber(child.apparent_m, 2, locale),
                })}
              </p>
            </HeldAnswer>
          )}
          <Switch
            label={t("experiments.room.play.distorted")}
            description={t("experiments.room.play.distorted_hint")}
            checked={b.distorted}
            onCheckedChange={(on) => onBuild?.({ ...b, distorted: on })}
          />
          {(["adult", "child"] as const).map((who) => (
            <SliderField
              key={who}
              label={t(`experiments.room.play.${who}`)}
              unit="m"
              value={fromFar(b[who])}
              min={0}
              max={b.room.width_m}
              step={0.05}
              digits={2}
              hint={t("experiments.room.play.place_hint")}
              onChange={(v) => move(who, along(room, v - b.room.width_m / 2))}
            />
          ))}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

function RoomBuild({ b, onBuild }: { b: Build; onBuild: (next: Build) => void }) {
  const { t } = useTranslation();
  const shown = figures(realRoom(b));
  const tiles: Tile[] = [
    { key: "far", label: t("experiments.room.figures.far"), value: shown.far_distance_m, digits: 2, unit: "m" },
    { key: "near", label: t("experiments.room.figures.near"), value: shown.near_distance_m, digits: 2, unit: "m" },
    { key: "wall", label: t("experiments.room.figures.wall"), value: shown.wall_deg, digits: 1, unit: "°" },
    { key: "floor", label: t("experiments.room.figures.floor"), value: shown.floor_deg, digits: 1, unit: "°" },
    {
      key: "far_height",
      label: t("experiments.room.figures.far_height"),
      value: shown.far_height_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "near_height",
      label: t("experiments.room.figures.near_height"),
      value: shown.near_height_m,
      digits: 2,
      unit: "m",
    },
  ];
  return (
    <WidgetCard title={t("experiments.room.change.title")} hint={t("experiments.room.change.hint")}>
      <SliderField
        label={t("experiments.room.change.ratio")}
        unit="×"
        value={b.room.ratio}
        min={RATIO.min}
        max={RATIO.max}
        step={RATIO.step}
        digits={2}
        hint={t("experiments.room.change.ratio_hint")}
        onChange={(v) => {
          const room = makeRoom({ ...b.room, ratio: clamp(v, RATIO.min, RATIO.max) });
          onBuild({ ...b, room, distorted: true });
        }}
      />
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

function RoomModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.room.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.room.model.intro")}</p>
      <Equation
        tex={String.raw`u = \frac{f\,x}{z}, \qquad v = \frac{f\,y}{z}`}
        reads={t("experiments.room.model.projection")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`P' = \lambda\,P, \qquad \lambda = \frac{1}{1 + a\,x}`}
        reads={t("experiments.room.model.slide")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "m" },
          { tex: "P'", meaning: s("P_real"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1" },
          { tex: "a", meaning: s("a"), unit: "1/m" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} a = \frac{2}{W}\,\frac{\rho - 1}{\rho + 1}, \\ \lambda_{\mathrm{far}} = \frac{\rho + 1}{2}, \quad \lambda_{\mathrm{near}} = \frac{\rho + 1}{2\rho} \end{gathered}`}
        reads={t("experiments.room.model.slant")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "1/m" },
          { tex: "W", meaning: s("W"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "1" },
          { tex: String.raw`\lambda_{\mathrm{far}}, \lambda_{\mathrm{near}}`, meaning: s("lambda_corners"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{f\,h}{z'}, \qquad z' = \lambda\,D`}
        reads={t("experiments.room.model.picture")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "z'", meaning: s("z_real"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`h_{\mathrm{s}} = \frac{p\,D}{f} = \frac{h}{\lambda}`}
        reads={t("experiments.room.model.seems")}
        symbols={[
          { tex: String.raw`h_{\mathrm{s}}`, meaning: s("h_s"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{h_{\mathrm{s,near}}}{h_{\mathrm{s,far}}} = \frac{h_{\mathrm{near}}}{h_{\mathrm{far}}}\,\rho`}
        reads={t("experiments.room.model.ratio")}
        symbols={[
          { tex: String.raw`h_{\mathrm{s,near}}, h_{\mathrm{s,far}}`, meaning: s("h_s_corners"), unit: "m" },
          { tex: String.raw`h_{\mathrm{near}}, h_{\mathrm{far}}`, meaning: s("h_corners"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "1" },
        ]}
      />
      <p>{t("experiments.room.model.numbers")}</p>
    </>
  );
}

/** How tall the adult and the child seem at each place along the back wall of
 *  the room as the reader distorted it, from the far corner to the near one,
 *  as the eye sees the places. */
function trickRows(b: Build): Record<string, number>[] {
  const room = b.room;
  const half = room.width_m / 2;
  return Array.from({ length: CHART_POINTS }, (_, i) => {
    const x = -half + (room.width_m * i) / (CHART_POINTS - 1);
    const adult = seen(room, { ...b.adult, along_m: x });
    const child = seen(room, { ...b.child, along_m: x });
    return { place: x + half, adult: adult.apparent_m, child: child.apparent_m };
  });
}

function RoomTrick({ b }: { b: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(b), [b]);
  return (
    <>
      <p>{t("experiments.room.sweet.rule")}</p>
      <p>{t("experiments.room.sweet.broken")}</p>
      <p>{t("experiments.room.sweet.knowing")}</p>
      <p className="text-sm text-secondary">{t("experiments.room.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "adult", label: t("experiments.room.sweet.adult"), color: hue(ADULT_HUE) },
          { key: "child", label: t("experiments.room.sweet.child"), color: hue(CHILD_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.room.sweet.seems")} (m)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "place",
          title: `${t("experiments.room.sweet.place")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
        references={[{ key: "cross", axis: "x", value: b.room.width_m / 2, label: t("experiments.room.sweet.cross") }]}
      />
    </>
  );
}

function RoomComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.room.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
