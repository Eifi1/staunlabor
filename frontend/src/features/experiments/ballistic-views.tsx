/**
 * The drawings of the ballistic pendulum's page: `SceneView`, `SwingChart`, `TrickView`.
 *
 * Apart from `ballistic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ballistic-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/ballistic.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { angleDeg, type BallisticFigures, type Pendulum, type Shot } from "./simulate/ballistic";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the middle, the rods, the box's half height and half width, the
 *  point struck below the axis, the ball's start, the pivots either side of the middle. */
const SCENE = { width: 420, height: 300, cx: 230, rod: 112, half: 20, wide: 28, struck: 132, start: 22, pivot: 18 };
/** The axis's height: the box's low enough that it can go over the top, Robins' higher, as his
 *  pendulum hangs long and its ribbon below it. */
const axisY = (kind: Kind) => (kind === "box" ? 132 : 62);
/** The scale's radius round the axis (the box's right pivot). */
const SCALE_R = 40;
/** Robins' pendulum drawn to his inches, the wood's centre at the point struck. */
const PX_PER_IN = SCENE.struck / 66;
const RIBBON_IN = 71.125;
/** How long the ball's flight to the pendulum is drawn, s: slowed, not to time. */
export const APPROACH_S = 0.3;
/** A falling ball's pull in the drawing, px/s². */
const DROP_PX_S2 = 1800;
const SAND_HUE = 3;
const POINTER_HUE = 4;
const BALL_HUE = 2;
const CURVE_HUE = 0;

export type Kind = "box" | "robins";
export type Face = "soft" | "hard";

/** Where the ball is: waiting, on its way (`progress` 0 to 1), in the pendulum, flying back
 *  (`progress` seconds since the hit, `back` its speed over the speed it came with) or dropping. */
export interface Moment {
  angle: number;
  pointer: number | null;
  ball: "ready" | "flying" | "in" | "back" | "drop";
  progress: number;
  back: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** The ball's radius, px: a tennis ball 7, growing with the cube root of its mass. */
const ballR = (kg: number) => Math.min(14, Math.max(3, 7 * Math.cbrt(kg / 0.0577)));

/** The box of sand on its four rods (two seen from the side): the pivots, the rods, the box,
 *  sand on its soft side or a board on its hard one, kept level as it swings. */
function SandBox({ angle, face }: { angle: number; face: Face }) {
  const hue = useChartHue();
  const { cx, rod, half, wide, pivot } = SCENE;
  const cy = axisY("box");
  const [dx, dy] = [rod * Math.sin(rad(angle)), rod * Math.cos(rad(angle))];
  const x = cx + dx;
  const y = cy + dy + half;
  return (
    <g aria-hidden>
      {[-pivot, pivot].map((o) => (
        <g key={o}>
          <line x1={cx + o} y1={cy} x2={cx + o + dx} y2={cy + dy} stroke="currentColor" strokeWidth={1.8} />
          <circle cx={cx + o} cy={cy} r={3} className="fill-current" />
        </g>
      ))}
      <rect x={x - wide} y={y - half} width={2 * wide} height={2 * half} rx={2} fill="none" stroke="currentColor" />
      <rect
        x={x - wide + 2}
        y={y - half + 7}
        width={2 * wide - 4}
        height={2 * half - 9}
        fill={hue(SAND_HUE)}
        fillOpacity={0.55}
      />
      {face === "hard" && (
        <line x1={x - wide} y1={y - half} x2={x - wide} y2={y + half} stroke="currentColor" strokeWidth={6} />
      )}
    </g>
  );
}

/** Robins' pendulum: an iron bar and plate turning on its axis, the wood on its face (or bare
 *  iron), the ribbon's point at 71⅛ inches. */
function RobinsPendulum({ angle, face }: { angle: number; face: Face }) {
  const { cx } = SCENE;
  const cy = axisY("robins");
  const at = (inches: number) => cy + inches * PX_PER_IN;
  return (
    <g transform={`rotate(${(-angle).toFixed(2)} ${cx} ${cy})`} aria-hidden>
      <rect x={cx - 4} y={cy} width={8} height={at(50) - cy} className="fill-current" fillOpacity={0.7} />
      <rect
        x={cx - 22}
        y={at(50)}
        width={44}
        height={at(74) - at(50)}
        rx={2}
        className="fill-current"
        fillOpacity={0.55}
      />
      {face === "soft" && (
        <rect
          x={cx - 32}
          y={at(57)}
          width={10}
          height={at(75) - at(57)}
          rx={1}
          className="fill-current"
          fillOpacity={0.3}
        />
      )}
      <circle cx={cx} cy={at(RIBBON_IN)} r={2.5} className="fill-current" />
      <circle cx={cx} cy={cy} r={4} className="fill-current" />
    </g>
  );
}

/** The scale round the axis (the box's right pivot), 0° to 90° to the swing's side, the needle
 *  at the pendulum's angle and the drag pointer at the highest angle reached, which stays. */
function Scale({ kind, angle, pointer }: { kind: Kind; angle: number; pointer: number | null }) {
  const locale = useLocale();
  const hue = useChartHue();
  const centre = [SCENE.cx + (kind === "box" ? SCENE.pivot : 0), axisY(kind)] as const;
  const point = (deg: number, r: number) =>
    [centre[0] + r * Math.sin(rad(deg)), centre[1] + r * Math.cos(rad(deg))] as const;
  const ticks = Array.from({ length: 10 }, (_, k) => k * 10);
  const [nx, ny] = point(angle, SCALE_R + 4);
  const [px, py] = point(Math.min(pointer ?? 0, 180), SCALE_R + 9);
  return (
    <g aria-hidden>
      {ticks.map((d) => {
        const [x1, y1] = point(d, SCALE_R);
        const [x2, y2] = point(d, SCALE_R + (d % 30 === 0 ? 7 : 4));
        return <line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1} />;
      })}
      {[30, 60, 90].map((d) => {
        const [x, y] = point(d, SCALE_R + 15);
        return (
          <text key={d} x={x} y={y + 3} fontSize={8} textAnchor="middle" className="fill-current">
            {`${d}°`}
          </text>
        );
      })}
      <line x1={centre[0]} y1={centre[1]} x2={nx} y2={ny} stroke="currentColor" strokeWidth={1.2} strokeOpacity={0.6} />
      {pointer !== null && (
        <g>
          <line x1={centre[0]} y1={centre[1]} x2={px} y2={py} stroke={hue(POINTER_HUE)} strokeWidth={2} />
          <text x={px + 5} y={py + 12} fontSize={11} fontWeight={600} fill={hue(POINTER_HUE)}>
            {`${formatNumber(pointer, 1, locale)}°`}
          </text>
        </g>
      )}
    </g>
  );
}

/** Where the ball is drawn: its centre, px, or null once it has gone into the wood. */
function ballAt(kind: Kind, face: Face, moment: Moment, r: number): [number, number] | null {
  const { cx, rod, half, wide, struck, start } = SCENE;
  const cy = axisY(kind);
  const front = cx - (kind === "box" ? wide : face === "soft" ? 32 : 22) - r;
  const y = cy + struck;
  const path = front - start;
  if (moment.ball === "ready") return [start, y];
  if (moment.ball === "flying") return [start + path * moment.progress, y];
  // Flying back as much slower than it came as its speed is, on the drawing's slowed clock.
  if (moment.ball === "back") return [front - (path * moment.back * moment.progress) / APPROACH_S, y];
  if (moment.ball === "drop") return [front, y + 0.5 * DROP_PX_S2 * moment.progress ** 2];
  if (kind === "robins") return null;
  const a = rad(moment.angle);
  return [cx + rod * Math.sin(a) - wide + r * 0.4, cy + rod * Math.cos(a) + half];
}

/** Robins' ribbon: the clamp under his pendulum, and the ribbon drawn out through it, as long
 *  as the chord of the highest swing, with its length. */
function Ribbon({ chordM, ribbonM, shown }: { chordM: number | null; ribbonM: number; shown: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx } = SCENE;
  const clamp = axisY("robins") + RIBBON_IN * PX_PER_IN + 14;
  const drawn = shown && chordM !== null ? (chordM / ribbonM) * RIBBON_IN * PX_PER_IN : 0;
  return (
    <g>
      <path d={`M${cx - 8},${clamp + 6} L${cx + 8},${clamp + 6} L${cx},${clamp} Z`} className="fill-current" />
      <line
        x1={cx}
        y1={clamp + 6}
        x2={cx}
        y2={clamp + 6 + Math.min(drawn, SCENE.height - clamp - 10)}
        stroke={hue(POINTER_HUE)}
        strokeWidth={3}
      />
      {drawn > 0 && chordM !== null && (
        <text x={cx + 10} y={clamp + 20} fontSize={11} fill={hue(POINTER_HUE)}>
          {`${t("experiments.ballistic.play.ribbon_short")} ${formatNumber(chordM * 100, 1, locale)} cm`}
        </text>
      )}
    </g>
  );
}

/**
 * The exhibit from the side: the box of sand on its rods, or Robins' pendulum; the ball (its
 * flight there drawn slowed) sticking in the sand or the wood, or bouncing back off the hard
 * face; the scale round the axis with the drag pointer; on Robins' pendulum the ribbon drawn
 * out through its clamp, as long as the chord of the highest swing.
 */
export function SceneView({
  kind,
  face,
  ballKg,
  moment,
  chordM,
  ribbonM,
}: {
  kind: Kind;
  face: Face;
  ballKg: number;
  moment: Moment;
  chordM: number | null;
  ribbonM: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = ballR(ballKg);
  const ball = ballAt(kind, face, moment, r);
  const { cx } = SCENE;
  const cy = axisY(kind);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ballistic.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={cx - 50}
        y1={cy}
        x2={cx + (kind === "box" ? SCENE.pivot + 4 : 4)}
        y2={cy}
        stroke="currentColor"
        strokeWidth={3}
      />
      <Scale kind={kind} angle={moment.angle} pointer={moment.pointer} />
      {kind === "box" ? (
        <SandBox angle={moment.angle} face={face} />
      ) : (
        <>
          <RobinsPendulum angle={moment.angle} face={face} />
          <Ribbon chordM={chordM} ribbonM={ribbonM} shown={moment.pointer !== null} />
        </>
      )}
      {ball && <circle cx={ball[0]} cy={ball[1]} r={r} fill={hue(BALL_HUE)} stroke="currentColor" strokeWidth={0.8} />}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 160, left: 34, right: 308, base: 132, top: 16 };

/**
 * The pendulum's angle over time from the hit: two whole swings (or two turns over the top),
 * exact by Jacobi's functions; the highest angle dashed, and where the swing is now.
 */
export function SwingChart({
  p,
  s,
  shown,
  since,
}: {
  p: Pendulum;
  s: Shot;
  shown: BallisticFigures;
  since: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = 2 * (shown.period_s ?? 1.5 * shown.small_period_s);
  const angles = Array.from({ length: 161 }, (_, k) => angleDeg(p, s, (k * span) / 160));
  const low = Math.min(0, ...angles);
  const high = Math.max(1, ...angles) * 1.12;
  const x = (time: number) => CHART.left + (Math.min(time, span) / span) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - ((deg - low) / (high - low)) * (CHART.base - CHART.top);
  const points = angles.map((a, k) => `${x((k * span) / 160).toFixed(1)},${y(a).toFixed(1)}`).join(" ");
  const top = shown.top_deg;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ballistic.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {top !== null && (
        <line
          x1={CHART.left}
          y1={y(top)}
          x2={CHART.right}
          y2={y(top)}
          stroke={hue(POINTER_HUE)}
          strokeDasharray="4 3"
        />
      )}
      <polyline points={points} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2} />
      {since !== null && since <= span && (
        <circle cx={x(since)} cy={y(angleDeg(p, s, since))} r={4} fill={hue(CURVE_HUE)} />
      )}
      <text x={CHART.left - 4} y={y(high / 1.12) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(high / 1.12, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={y(0) + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.ballistic.chart.axis_time")} ${formatNumber(span, 1, locale)}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.ballistic.chart.axis_angle")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the rows' lines, where the arrows start, the longest arrow. */
const TRICK = { width: 320, height: 208, x0: 112, rows: [42, 104, 166], arrow: 150 };

/**
 * Why the box swings higher when the ball bounces back: the momentum before the hit; a ball
 * that stays, box and ball moving off with just as much; a ball that bounces back, the box
 * moving off with the ball's momentum and as much again as the ball takes back. Arrows as
 * long as the momenta, the port's for the page's box and ball.
 */
export function TrickView({ stays, bounces, mv }: { stays: BallisticFigures; bounces: BallisticFigures; mv: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const box = bounces.point_m_s * bounces.struck_kg;
  const scale = TRICK.arrow / Math.max(box, mv);
  const n = (v: number) => `${formatNumber(v, 2, locale)} kg·m/s`;
  const heat = (f: BallisticFigures) =>
    `${t("experiments.ballistic.trick.heat")} ${formatNumber(100 * f.lost, 1, locale)} %`;
  const arrow = (row: number, length: number, color: string) => (
    <line
      x1={TRICK.x0}
      y1={row}
      x2={TRICK.x0 + length}
      y2={row}
      stroke={color}
      strokeWidth={4}
      markerEnd="url(#ballistic-trick)"
    />
  );
  const note = (row: number, text: string, x = TRICK.x0) => (
    <text x={x} y={row + 17} fontSize={9} className="fill-current">
      {text}
    </text>
  );
  const [r0, r1, r2] = TRICK.rows;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ballistic.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="ballistic-trick" viewBox="0 0 8 8" refX={5} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      {[
        [r0, "before"],
        [r1, "stays"],
        [r2, "bounces"],
      ].map(([row, key]) => (
        <text key={key} x={4} y={(row as number) - 12} fontSize={10} fontWeight={600} className="fill-current">
          {t(`experiments.ballistic.trick.${key}`)}
        </text>
      ))}
      {arrow(r0, mv * scale, hue(BALL_HUE))}
      {note(r0, `${t("experiments.ballistic.trick.ball")} ${n(mv)}`)}
      {arrow(r1, mv * scale, hue(SAND_HUE))}
      {note(r1, `${t("experiments.ballistic.trick.box_ball")} ${n(mv)}, ${heat(stays)}`)}
      {arrow(r2, box * scale, hue(SAND_HUE))}
      <line
        x1={TRICK.x0 - 4}
        y1={r2}
        x2={TRICK.x0 - 4 - (box - mv) * scale}
        y2={r2}
        stroke={hue(BALL_HUE)}
        strokeWidth={4}
        markerEnd="url(#ballistic-trick)"
      />
      {note(r2, `${t("experiments.ballistic.trick.box")} ${n(box)}, ${heat(bounces)}`)}
      {note(r2 + 12, `${t("experiments.ballistic.trick.ball")} ${n(mv - box)}`, 4)}
    </svg>
  );
}
