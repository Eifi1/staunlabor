/**
 * The drawings of the ball launcher's page: `FlightView`, the throw from above
 * and from the side, each panel with the machine enlarged at its left end;
 * `TrickView`, the speeds across the ball where it rolls on the two rims.
 *
 * Apart from `launcher-page.tsx` from the first line, as every exhibit is
 * since the size limits (Marcel, 2026-12-11): the page holds the state and the
 * play, `launcher-sections.tsx` the text below it, and this file the drawings.
 *
 * The engine's frame: `x` to the right, `y` forward along the ground, `z` up.
 * Both panels draw `y` to the right. From above, the thrower's right is down
 * the screen, so the first wheel (left) stands above the ball and the second
 * below; from the side, up is up, so one above the other the first wheel
 * (below) stands below the ball. Across the flight the scale is stretched:
 * the bend is a few per cent of the way.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RIM_MAX_M_S, launchSpeedMS, type Flight, type Launcher } from "./simulate/launcher";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing: two panels one above the other, the machine's box at the left
 *  of each, the flight to the right of it. */
const VIEW = { width: 600, panel: 140, top: 28, gap: 50, box: 120, left: 188, right: 14 } as const;
const HEIGHT = VIEW.top + 2 * VIEW.panel + VIEW.gap + 30;
/** The labels' size: the drawing is 600 wide, so on a phone's 345 px they stay near 9 px. */
const FONT = 15;
/** The machine enlarged: the wheels' and the ball's radii, px, and the longest rim arrow. */
const WHEEL = 24;
const BALL = 8;
const ARROW = 46;

export const SPIN_HUE = 0;
export const PLAIN_HUE = 3;
const WHEEL_HUE = 4;

/** The ceilings the axes round up to, m. */
const FORWARD_STEPS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300];
const ACROSS_STEPS = [0.5, 1, 2, 3, 5, 10, 20];
const UP_STEPS = [1, 2, 3, 5, 10, 20, 30, 50, 100];

const ceilTo = (v: number, steps: readonly number[]) => steps.find((s) => s >= v) ?? steps[steps.length - 1];

/** The marks along the ground: 1, 2, 2.5 or 5 times a power of ten, some five to the axis. */
function tickStep(span: number): number {
  const raw = span / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((m) => m >= raw - 1e-9) ?? 10 * power;
}

export interface Scale {
  forward: number;
  across: number;
  up: number;
}

/** The axes for both flights: the farther landing or the distance, the widest
 *  swing to the side, the higher top or the machine. */
export function scaleOf(l: Launcher, spun: Flight, plain: Flight): Scale {
  const far = Math.max(spun.y_m[spun.y_m.length - 1], plain.y_m[plain.y_m.length - 1], l.distance_m);
  const wide = Math.max(...spun.x_m.map(Math.abs));
  const high = Math.max(...spun.z_m, ...plain.z_m, l.height_m);
  return { forward: ceilTo(far, FORWARD_STEPS), across: ceilTo(wide, ACROSS_STEPS), up: ceilTo(high, UP_STEPS) };
}

/** Where the ball is `t` after the throw: between the two samples around it, on a straight line. */
export function placeAt(f: Flight, t: number): [number, number, number] {
  const last = f.t.length - 1;
  if (t >= f.t[last]) return [f.x_m[last], f.y_m[last], f.z_m[last]];
  if (t <= 0) return [f.x_m[0], f.y_m[0], f.z_m[0]];
  let k = 0;
  while (f.t[k + 1] < t) k++;
  const share = (t - f.t[k]) / (f.t[k + 1] - f.t[k]);
  const mix = (a: number[]) => a[k] + share * (a[k + 1] - a[k]);
  return [mix(f.x_m), mix(f.y_m), mix(f.z_m)];
}

type Point = readonly [number, number, number];
type Panel = "above" | "side";

const panelTop = (panel: Panel) => (panel === "above" ? VIEW.top : VIEW.top + VIEW.panel + VIEW.gap);

/** A point of the flight in a panel's px. */
function onPanel(panel: Panel, s: Scale, [x, y, z]: Point): [number, number] {
  const px = VIEW.left + (y / s.forward) * (VIEW.width - VIEW.left - VIEW.right);
  const top = panelTop(panel);
  if (panel === "above") return [px, top + VIEW.panel / 2 + (x / s.across) * (VIEW.panel / 2 - 10)];
  return [px, top + VIEW.panel - 8 - (z / s.up) * (VIEW.panel - 20)];
}

/** The flight's samples up to `t`, and where it is at `t`. */
function trail(f: Flight, t: number): Point[] {
  const out: Point[] = [];
  for (let k = 0; k < f.t.length && f.t[k] <= t; k++) out.push([f.x_m[k], f.y_m[k], f.z_m[k]]);
  if (t > 0 && t < f.t[f.t.length - 1]) out.push(placeAt(f, t));
  return out;
}

const pointsOf = (panel: Panel, s: Scale, list: Point[]) =>
  list
    .map((p) =>
      onPanel(panel, s, p)
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");

function Arrow({ x, y, length, color }: { x: number; y: number; length: number; color: string }) {
  if (length < 1) return null;
  const end = x + length;
  return (
    <g stroke={color} fill={color}>
      <line x1={x} y1={y} x2={end - 5} y2={y} strokeWidth={2.5} />
      <polygon points={`${end},${y} ${end - 8},${y - 5} ${end - 8},${y + 5}`} stroke="none" />
    </g>
  );
}

/** A curved arrow round the ball: its spin, as seen in this panel. */
function SpinArc({ cx, cy, clockwise, color }: { cx: number; cy: number; clockwise: boolean; color: string }) {
  const r = BALL + 6;
  const [a0, a1] = clockwise ? [-150, 60] : [150, -60];
  const at = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const [x0, y0] = at(a0);
  const [x1, y1] = at(a1);
  const tip = clockwise ? a1 + 90 : a1 - 90;
  const [tx, ty] = [Math.cos((tip * Math.PI) / 180), Math.sin((tip * Math.PI) / 180)];
  const head = `${x1 + 5 * tx},${y1 + 5 * ty} ${x1 - 4 * ty},${y1 + 4 * tx} ${x1 + 4 * ty},${y1 - 4 * tx}`;
  return (
    <g stroke={color} fill="none" strokeWidth={1.6}>
      <path d={`M${x0},${y0} A${r},${r} 0 1 ${clockwise ? 1 : 0} ${x1},${y1}`} />
      <polygon points={head} fill={color} stroke="none" />
    </g>
  );
}

/** One wheel seen along its axis (a disc with spokes) or edge on (a slab). */
function Wheel({ cx, cy, face, label }: { cx: number; cy: number; face: boolean; label: string }) {
  const hue = useChartHue();
  if (!face)
    return <rect x={cx - WHEEL} y={cy - 6} width={2 * WHEEL} height={12} rx={3} fill={hue(WHEEL_HUE)} opacity={0.85} />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={WHEEL} fill="var(--bg-surface)" stroke={hue(WHEEL_HUE)} strokeWidth={3} />
      {[0, 60, 120].map((deg) => {
        const [dx, dy] = [WHEEL * Math.cos((deg * Math.PI) / 180), WHEEL * Math.sin((deg * Math.PI) / 180)];
        return (
          <line
            key={deg}
            x1={cx - dx}
            y1={cy - dy}
            x2={cx + dx}
            y2={cy + dy}
            stroke={hue(WHEEL_HUE)}
            strokeOpacity={0.4}
          />
        );
      })}
      <text x={cx} y={cy + 5} fontSize={14} textAnchor="middle" fill="currentColor">
        {label}
      </text>
    </g>
  );
}

/** Where the first wheel stands in a panel, from the ball: −1 above it, +1 below it. */
function firstSide(l: Launcher, panel: Panel): number {
  if (l.layout === "side") return panel === "above" ? -1 : 0;
  return panel === "side" ? 1 : 0;
}

/**
 * The machine enlarged, as this panel sees it: both wheels face on where the
 * panel looks along their axles (from above side by side, from the side one
 * above the other), each with an arrow as long as its rim is fast where it
 * grips the ball; the other way, the nearer wheel edge on over the ball. The
 * ball with its spin and the speed it leaves at.
 */
function MachineBox({ l, panel }: { l: Launcher; panel: Panel }) {
  const hue = useChartHue();
  const top = panelTop(panel);
  const [cx, cy] = [VIEW.box / 2 + 4, top + VIEW.panel / 2];
  const side = firstSide(l, panel);
  const face = side !== 0;
  const reach = WHEEL + BALL;
  const scale = (v: number) => (ARROW * v) / RIM_MAX_M_S;
  // Side by side the first wheel's side of the ball runs ahead when it is faster: seen from above, with the
  // first wheel above the ball, that turns it clockwise; one above the other, from the side, the other way.
  const clockwise = side < 0 ? l.wheel1_m_s > l.wheel2_m_s : l.wheel1_m_s < l.wheel2_m_s;
  return (
    <g>
      <rect
        x={4}
        y={top}
        width={VIEW.box}
        height={VIEW.panel}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
      />
      <circle cx={cx} cy={cy} r={BALL} fill={hue(SPIN_HUE)} />
      {face ? (
        <>
          <Wheel cx={cx} cy={cy + side * reach} face label="1" />
          <Wheel cx={cx} cy={cy - side * reach} face label="2" />
          <Arrow x={cx} y={cy + side * BALL} length={scale(l.wheel1_m_s)} color={hue(WHEEL_HUE)} />
          <Arrow x={cx} y={cy - side * BALL} length={scale(l.wheel2_m_s)} color={hue(WHEEL_HUE)} />
          {l.wheel1_m_s !== l.wheel2_m_s && <SpinArc cx={cx} cy={cy} clockwise={clockwise} color={hue(SPIN_HUE)} />}
        </>
      ) : (
        <Wheel cx={cx} cy={cy} face={false} label="" />
      )}
      <Arrow x={cx + BALL + 6} y={cy} length={scale(launchSpeedMS(l))} color="currentColor" />
    </g>
  );
}

/** A panel's frame, its ground or middle line and its marks in metres. */
function PanelAxes({ panel, s, title }: { panel: Panel; s: Scale; title: string }) {
  const locale = useLocale();
  const top = panelTop(panel);
  const n = (v: number) => formatNumber(v, Number.isInteger(v) ? 0 : 1, locale);
  const step = tickStep(s.forward);
  const forwardTicks = Array.from({ length: Math.floor(s.forward / step + 1e-9) + 1 }, (_, k) => k * step);
  const crossTicks = panel === "above" ? [-s.across, 0, s.across] : [0, s.up / 2, s.up];
  const baseline = onPanel(panel, s, [0, 0, 0])[1];
  return (
    <g fontSize={FONT} fill="currentColor">
      <text x={VIEW.left} y={top - 9} fontSize={FONT + 1}>
        {title}
      </text>
      <line
        x1={VIEW.left}
        y1={baseline}
        x2={VIEW.width - VIEW.right}
        y2={baseline}
        stroke="currentColor"
        strokeOpacity={0.45}
      />
      {forwardTicks.map((y) => {
        const [px] = onPanel(panel, s, [0, y, 0]);
        return (
          <g key={y}>
            <line x1={px} y1={top} x2={px} y2={top + VIEW.panel} stroke="currentColor" strokeOpacity={0.1} />
            {panel === "side" && <text x={px} y={top + VIEW.panel + 20} textAnchor="middle">{`${n(y)} m`}</text>}
          </g>
        );
      })}
      {crossTicks.map((v) => {
        const [, py] = onPanel(panel, s, panel === "above" ? [v, 0, 0] : [0, 0, v]);
        return <text key={v} x={VIEW.left - 6} y={py + 5} textAnchor="end">{`${n(v)} m`}</text>;
      })}
    </g>
  );
}

/** The distance where the bend is read, across both panels. */
function DistanceMark({ s, distance }: { s: Scale; distance: number }) {
  const locale = useLocale();
  const [px] = onPanel("above", s, [0, distance, 0]);
  const bottom = panelTop("side") + VIEW.panel;
  // Past the middle, the label stands left of the line, so it never runs off the drawing.
  const late = px > (VIEW.left + VIEW.width) / 2;
  return (
    <g>
      <line
        x1={px}
        y1={VIEW.top}
        x2={px}
        y2={bottom}
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeDasharray="4 4"
      />
      <text
        x={late ? px - 5 : px + 5}
        y={VIEW.top + 17}
        fontSize={FONT}
        textAnchor={late ? "end" : "start"}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
      >
        {`${formatNumber(distance, 1, locale)} m`}
      </text>
    </g>
  );
}

/** One flight in one panel: its trail so far, dashed without spin, and the ball. */
function Track({
  panel,
  s,
  list,
  color,
  dashed,
}: {
  panel: Panel;
  s: Scale;
  list: Point[];
  color: string;
  dashed?: boolean;
}) {
  if (list.length === 0) return null;
  const [bx, by] = onPanel(panel, s, list[list.length - 1]);
  return (
    <g>
      <polyline
        points={pointsOf(panel, s, list)}
        fill="none"
        stroke={color}
        strokeWidth={dashed ? 1.6 : 2.4}
        strokeDasharray={dashed ? "6 4" : undefined}
        strokeLinejoin="round"
      />
      <circle
        cx={bx}
        cy={by}
        r={dashed ? 3.5 : 5}
        fill={dashed ? "var(--bg-surface)" : color}
        stroke={color}
        strokeWidth={1.5}
      />
    </g>
  );
}

/**
 * The throw `t` after it left the machine: from above and from the side, the
 * spinning ball's trail (solid) and the same throw's without spin (dashed),
 * the distance where the bend is read, and the machine enlarged in front of
 * each. Before the throw only the machine and the axes.
 */
export function FlightView({
  l,
  spun,
  plain,
  scale,
  t,
}: {
  l: Launcher;
  spun: Flight;
  plain: Flight;
  scale: Scale;
  t: number;
}) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const spunTrail = useMemo(() => trail(spun, t), [spun, t]);
  const plainTrail = useMemo(() => trail(plain, t), [plain, t]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${HEIGHT}`}
      role="img"
      aria-label={tr("experiments.launcher.flight_view")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {(["above", "side"] as const).map((panel) => (
        <g key={panel}>
          <PanelAxes panel={panel} s={scale} title={tr(`experiments.launcher.play.${panel}`)} />
          <MachineBox l={l} panel={panel} />
          <Track panel={panel} s={scale} list={plainTrail} color={hue(PLAIN_HUE)} dashed />
          <Track panel={panel} s={scale} list={spunTrail} color={hue(SPIN_HUE)} />
        </g>
      ))}
      <DistanceMark s={scale} distance={l.distance_m} />
    </svg>
  );
}

/** The trick's drawing: px per m/s, the ball's radius and where it stands. */
const TRICK = { width: 360, height: 200, ball: 64, cx: 120, cy: 100, px: 2.4 } as const;

/** An arrow along the throw at `y`, as long as `v`; its label `dy` below its line, off the rims' bars. */
function SpeedArrow({
  y,
  v,
  color,
  label,
  dy = 5,
}: {
  y: number;
  v: number;
  color: string;
  label?: string;
  dy?: number;
}) {
  const length = v * TRICK.px;
  return (
    <g>
      <Arrow x={TRICK.cx} y={y} length={length} color={color} />
      {label && (
        <text
          x={TRICK.cx + length + 6}
          y={y + dy}
          fontSize={13}
          fill={color}
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * Across the ball, from one rim to the other: the ball's surface at each rim
 * moves as fast as the rim, and in between its points move at speeds that
 * change evenly across it, from `v₁` to `v₂`; its middle at their mean, `v`.
 * The slope of that line is the spin.
 */
export function TrickView({ l }: { l: Launcher }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [v1, v2] = [l.wheel1_m_s, l.wheel2_m_s];
  const r = TRICK.ball;
  const n = (v: number) => `${formatNumber(v, 1, locale)} m/s`;
  const rows = [-0.5, 0.5];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.launcher.trick_view")}
      className={`${VIEW_FRAME} ${STAGE.wide} mx-auto max-w-md`}
    >
      <rect x={20} y={TRICK.cy + r + 3} width={TRICK.width - 40} height={10} fill={hue(WHEEL_HUE)} opacity={0.6} />
      <rect x={20} y={TRICK.cy - r - 13} width={TRICK.width - 40} height={10} fill={hue(WHEEL_HUE)} opacity={0.6} />
      <circle cx={TRICK.cx} cy={TRICK.cy} r={r} fill="var(--bg-surface)" stroke={hue(SPIN_HUE)} strokeWidth={2} />
      <line
        x1={TRICK.cx + v1 * TRICK.px}
        y1={TRICK.cy + r}
        x2={TRICK.cx + v2 * TRICK.px}
        y2={TRICK.cy - r}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {rows.map((k) => (
        <SpeedArrow key={k} y={TRICK.cy - k * r} v={(v1 + v2) / 2 + (k * (v2 - v1)) / 2} color={hue(WHEEL_HUE)} />
      ))}
      <SpeedArrow y={TRICK.cy + r} v={v1} color={hue(WHEEL_HUE)} label={`v₁ = ${n(v1)}`} dy={-8} />
      <SpeedArrow y={TRICK.cy - r} v={v2} color={hue(WHEEL_HUE)} label={`v₂ = ${n(v2)}`} dy={18} />
      <SpeedArrow y={TRICK.cy} v={(v1 + v2) / 2} color={hue(SPIN_HUE)} label={`v = ${n((v1 + v2) / 2)}`} />
    </svg>
  );
}
