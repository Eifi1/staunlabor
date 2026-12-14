/**
 * The drawings of the billiards exhibit's page: `TableView`, `CueView`, `TrickView`.
 *
 * Apart from `billiards-page.tsx` from the first line, as every exhibit is
 * since the size limits (Marcel, 2026-12-11): the page holds the state and the
 * play, `billiards-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows.
 *
 * The engine's frame is the cue ball's: `y` along its line, `x` across it to
 * its side, the object ball's centre at the origin. The table is drawn with
 * the cue ball coming in from the left, so `y` runs to the right and `x` down:
 * the cue ball leaves below its line, the object ball above it.
 */

import { useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BALL_DIAMETER_M, position, spinRatio, type Hit, type Run, type Shot } from "./simulate/billiards";
import { STAGE, VIEW_FRAME } from "./stage";

/** The cloth around the hit, 1.6 m by 1 m at 250 px a metre, the object ball
 *  0.7 m from the left and 0.42 m from the top. */
export const TABLE = { width_m: 1.6, height_m: 1.0, px: 250, ox_m: 0.7, oy_m: 0.42 } as const;
/** Where the cue ball waits before the shot: this far back along its line from where it strikes, m. */
export const RUN_UP_M = 0.45;
/** The handle on the object ball's line, and the guides' length, m. */
const HANDLE_M = 0.3;
const GUIDE_M = 0.5;
/** The widest cut the handle and the slider set, degrees: past it the object ball hardly moves. */
export const CUT_MAX = 80;
/** Points along a sliding ball's parabola, from the hit to now or to where it rolls. */
const CURVE_POINTS = 32;

export const CUE_HUE = 0;
export const TARGET_HUE = 2;
const SPIN_HUE = 4;

type Xy = readonly [number, number];

/** The engine's `(x, y)` on the table drawing, px. */
const onTable = ([x, y]: Xy): [number, number] => [(TABLE.ox_m + y) * TABLE.px, (TABLE.oy_m + x) * TABLE.px];
const points = (list: Xy[]) =>
  list
    .map(onTable)
    .map((p) => p.join(","))
    .join(" ");
const along = (from: Xy, deg: number, m: number): Xy => {
  const a = (deg * Math.PI) / 180;
  return [from[0] + m * Math.sin(a), from[1] + m * Math.cos(a)];
};

/** Where the cue ball's centre is `t` after the hit, and before it on its run in along its line. */
export function cueAt(shot: Shot, hit: Hit, t: number): Xy {
  if (t >= 0) return position(hit.cue, t);
  return [hit.cue.x_m, hit.cue.y_m + shot.speed_m_s * t];
}

/** The path a ball has run by `t` after the hit: its parabola sampled, then the straight line. */
function trace(r: Run, t: number): Xy[] {
  if (t <= 0) return [];
  const sliding = Math.min(t, r.slide_s);
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, k) => position(r, (sliding * k) / CURVE_POINTS));
  return t > r.slide_s ? [...curve, position(r, t)] : curve;
}

/** The cut from a point the reader drags the handle to: the object ball's line's angle from the cue ball's. */
function cutFrom(svg: SVGSVGElement, clientX: number, clientY: number): number | null {
  const p = svgPoint(svg, clientX, clientY);
  if (!p) return null;
  const x = p[1] / TABLE.px - TABLE.oy_m;
  const y = p[0] / TABLE.px - TABLE.ox_m;
  const deg = (Math.atan2(-x, y) * 180) / Math.PI;
  return Math.round(Math.min(CUT_MAX, Math.max(0, deg)) * 2) / 2;
}

function Line({ from, to, dashed = true, opacity = 0.45 }: { from: Xy; to: Xy; dashed?: boolean; opacity?: number }) {
  const [x1, y1] = onTable(from);
  const [x2, y2] = onTable(to);
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="currentColor"
      strokeOpacity={opacity}
      strokeDasharray={dashed ? "5 4" : undefined}
    />
  );
}

function Label({ at, children }: { at: Xy; children: string }) {
  const [x, y] = onTable(at);
  return (
    <text
      x={x}
      y={y + 4}
      fontSize={12}
      textAnchor="middle"
      fill="currentColor"
      stroke="var(--bg-surface)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The cue ball's line, the tangent line (90° from the object ball's) and the 30° line, from where it strikes. */
function Guides({ shot, hit }: { shot: Shot; hit: Hit }) {
  const strike: Xy = [hit.cue.x_m, hit.cue.y_m];
  const tangent = 90 - shot.cut_deg;
  return (
    <g>
      <Line from={[strike[0], strike[1] - RUN_UP_M]} to={[strike[0], strike[1] + GUIDE_M + 0.2]} opacity={0.3} />
      <Line from={strike} to={along(strike, tangent, GUIDE_M)} />
      <Line from={strike} to={along(strike, 30, GUIDE_M + 0.1)} />
      <Label at={along(strike, tangent, GUIDE_M + 0.06)}>90°</Label>
      <Label at={along(strike, 30, GUIDE_M + 0.16)}>30°</Label>
    </g>
  );
}

/** The object ball's line, with the handle that sets the cut and the cut's angle on an arc. */
function CutHandle({ shot, onGrab }: { shot: Shot; onGrab?: (e: PointerEvent<SVGGElement>) => void }) {
  const locale = useLocale();
  const hue = useChartHue();
  const toward = -shot.cut_deg;
  const handle = onTable(along([0, 0], toward, HANDLE_M));
  const arcEnd = onTable(along([0, 0], toward, 0.12));
  const arcStart = onTable([0, 0.12]);
  return (
    <g>
      <Line from={[0, 0]} to={along([0, 0], toward, HANDLE_M)} opacity={0.6} />
      <path
        d={`M${arcStart[0]},${arcStart[1]} A${0.12 * TABLE.px},${0.12 * TABLE.px} 0 0 0 ${arcEnd[0]},${arcEnd[1]}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <Label at={along([0, 0], toward / 2, 0.19)}>{`${formatNumber(shot.cut_deg, 1, locale)}°`}</Label>
      {onGrab && (
        <g ref={holdTouch} className="cursor-grab" onPointerDown={onGrab}>
          <circle cx={handle[0]} cy={handle[1]} r={16} fill="transparent" />
          <circle
            cx={handle[0]}
            cy={handle[1]}
            r={6}
            fill="var(--bg-surface)"
            stroke={hue(TARGET_HUE)}
            strokeWidth={2}
          />
        </g>
      )}
    </g>
  );
}

function Ball({ at, fill, stroke }: { at: Xy; fill: string; stroke: string }) {
  const [x, y] = onTable(at);
  return <circle cx={x} cy={y} r={(BALL_DIAMETER_M / 2) * TABLE.px} fill={fill} stroke={stroke} strokeWidth={1.5} />;
}

/** A ball's path so far: thick while it slides, thin once it rolls, a dot where it begins to roll. */
function Path({ r, t, color }: { r: Run; t: number; color: string }) {
  const run = trace(r, t);
  if (run.length === 0) return null;
  const sliding = run.slice(0, CURVE_POINTS + 1);
  const rolled = t > r.slide_s ? onTable(position(r, r.slide_s)) : null;
  return (
    <g stroke={color} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {r.slide_s > 0 && <polyline points={points(sliding)} strokeWidth={4} strokeOpacity={0.75} />}
      {t > r.slide_s && <polyline points={points(run.slice(CURVE_POINTS))} strokeWidth={1.8} />}
      {rolled && r.slide_s > 0 && <circle cx={rolled[0]} cy={rolled[1]} r={3.5} fill={color} stroke="none" />}
    </g>
  );
}

/**
 * The table from above around the hit: the cue ball's line, the ghost ball
 * where it strikes, the guides, the object ball's line with its handle, both
 * balls and their paths `t` after the hit (before it, the cue ball on its
 * way in). The cloth's cushions are left out: a ball leaving the picture runs on.
 */
export function TableView({
  shot,
  hit,
  t,
  onCut,
}: {
  shot: Shot;
  hit: Hit;
  t: number;
  onCut?: (cutDeg: number) => void;
}) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const grabbing = useRef(false);
  const [held, setHeld] = useState(false);
  const follow = (svg: SVGSVGElement, x: number, y: number) => {
    if (!grabbing.current || !onCut) return;
    const cut = cutFrom(svg, x, y);
    if (cut !== null && cut !== shot.cut_deg) onCut(cut);
  };
  const release = () => {
    grabbing.current = false;
    setHeld(false);
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = true;
    setHeld(true);
    follow(svg, e.clientX, e.clientY);
  };
  const strike: Xy = [hit.cue.x_m, hit.cue.y_m];
  const ghost = onTable(strike);
  return (
    <svg
      viewBox={`0 0 ${TABLE.width_m * TABLE.px} ${TABLE.height_m * TABLE.px}`}
      role="img"
      aria-label={tr("experiments.billiards.table_view")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${held ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <rect
        x={0}
        y={0}
        width={TABLE.width_m * TABLE.px}
        height={TABLE.height_m * TABLE.px}
        fill={hue(SPIN_HUE)}
        fillOpacity={0.08}
      />
      <Guides shot={shot} hit={hit} />
      <CutHandle shot={shot} onGrab={onCut ? grab : undefined} />
      {t < 0 && (
        <circle
          cx={ghost[0]}
          cy={ghost[1]}
          r={(BALL_DIAMETER_M / 2) * TABLE.px}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="3 3"
        />
      )}
      <Path r={hit.target} t={t} color={hue(TARGET_HUE)} />
      <Path r={hit.cue} t={t} color={hue(CUE_HUE)} />
      <Ball at={t > 0 ? position(hit.target, t) : [0, 0]} fill={hue(TARGET_HUE)} stroke={hue(TARGET_HUE)} />
      <Ball at={cueAt(shot, hit, t)} fill="var(--bg-surface)" stroke={hue(CUE_HUE)} />
    </svg>
  );
}

/** The cue's height on the ball: from `−0.5` to `0.5` of the radius, in steps of 0.05. */
function tipFrom(svg: SVGSVGElement, clientX: number, clientY: number): number | null {
  const p = svgPoint(svg, clientX, clientY);
  if (!p) return null;
  const tip = (CUE_BALL.c - p[1]) / CUE_BALL.r;
  return Math.round(Math.min(0.5, Math.max(-0.5, tip)) * 20) / 20;
}

const CUE_BALL = { size: 96, c: 48, r: 40 } as const;

/**
 * The cue ball seen from behind, as the player sees it over the cue: the
 * centre's line (stun), a faint line at 2/5 of the radius above it (rolling at
 * once), and the dot where the cue strikes, which the reader drags up or down.
 */
export function CueView({ tip, onTip }: { tip: number; onTip?: (next: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const grabbing = useRef(false);
  const set = (svg: SVGSVGElement, x: number, y: number) => {
    if (!grabbing.current || !onTip) return;
    const next = tipFrom(svg, x, y);
    if (next !== null && next !== tip) onTip(next);
  };
  const release = () => {
    grabbing.current = false;
  };
  const { size, c, r } = CUE_BALL;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={t("experiments.billiards.cue_view")}
      className="size-24 shrink-0 select-none text-muted"
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => set(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <g
        ref={onTip ? holdTouch : undefined}
        className={onTip ? "cursor-pointer" : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!svg || !onTip) return;
          svg.setPointerCapture?.(e.pointerId);
          grabbing.current = true;
          set(svg, e.clientX, e.clientY);
        }}
      >
        <circle cx={c} cy={c} r={r} fill="var(--bg-surface)" stroke={hue(CUE_HUE)} strokeWidth={2} />
        <line x1={c - r} y1={c} x2={c + r} y2={c} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 3" />
        <line
          x1={c - r * 0.92}
          y1={c - 0.4 * r}
          x2={c + r * 0.92}
          y2={c - 0.4 * r}
          stroke={hue(SPIN_HUE)}
          strokeOpacity={0.5}
          strokeDasharray="2 3"
        />
        <circle cx={c} cy={c - tip * r} r={6} fill={hue(CUE_HUE)} />
      </g>
    </svg>
  );
}

/** The trick's arrows: px per the cue ball's speed at the hit, and where they start. */
const TRICK = { width: 340, height: 140, px: 120, ox: 170, oy: 30 } as const;

function Arrow({ to, color, dashed, label }: { to: Xy; color: string; dashed?: boolean; label: string }) {
  const [ex, ey] = [TRICK.ox + to[1] * TRICK.px, TRICK.oy + to[0] * TRICK.px];
  const len = Math.hypot(ex - TRICK.ox, ey - TRICK.oy);
  if (len < 1) return null;
  const [ux, uy] = [(ex - TRICK.ox) / len, (ey - TRICK.oy) / len];
  const head = `${ex},${ey} ${ex - 8 * ux + 4 * uy},${ey - 8 * uy - 4 * ux} ${ex - 8 * ux - 4 * uy},${ey - 8 * uy + 4 * ux}`;
  return (
    <g stroke={color} fill={color}>
      <line x1={TRICK.ox} y1={TRICK.oy} x2={ex} y2={ey} strokeWidth={2} strokeDasharray={dashed ? "4 3" : undefined} />
      <polygon points={head} stroke="none" />
      <text
        x={ex + 10 * ux}
        y={ey + 10 * uy + 4}
        fontSize={12}
        textAnchor="middle"
        stroke="var(--bg-surface)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
}

/**
 * The velocities just after the hit, in units of the cue ball's speed: the
 * cue ball's own along the tangent line, `v₀`, and the one its spin would carry
 * it at along its old line, `w₀`; five sevenths of the first and two sevenths
 * of the second, added, give `v_f`, the direction it rolls on in.
 */
export function TrickView({ shot, hit }: { shot: Shot; hit: Hit }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = shot.speed_m_s;
  const v0: Xy = [hit.cue.vx_m_s / v, hit.cue.vy_m_s / v];
  const w0: Xy = [0, spinRatio(shot.tip)];
  const vf: Xy = [hit.cue.fx_m_s / v, hit.cue.fy_m_s / v];
  const [ax, ay] = [TRICK.ox + (5 / 7) * v0[1] * TRICK.px, TRICK.oy + (5 / 7) * v0[0] * TRICK.px];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.billiards.trick_view")}
      className={`${VIEW_FRAME} ${STAGE.wide} mx-auto max-w-lg`}
    >
      <line
        x1={0}
        y1={TRICK.oy}
        x2={TRICK.width}
        y2={TRICK.oy}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="5 4"
      />
      <Arrow to={v0} color={hue(CUE_HUE)} dashed label="v₀" />
      <Arrow to={w0} color={hue(SPIN_HUE)} dashed label="w₀" />
      <line
        x1={ax}
        y1={ay}
        x2={TRICK.ox + vf[1] * TRICK.px}
        y2={TRICK.oy + vf[0] * TRICK.px}
        stroke={hue(SPIN_HUE)}
        strokeWidth={2}
      />
      <line x1={TRICK.ox} y1={TRICK.oy} x2={ax} y2={ay} stroke={hue(CUE_HUE)} strokeWidth={2} />
      <Arrow to={vf} color="currentColor" label="v_f" />
    </svg>
  );
}
