/**
 * The drawings of the page of the free kick round the wall: `KickView`, `DragChart`, `TrickView`.
 *
 * Apart from `freekick-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `freekick-sections.tsx` the text below it, and this file the drawings. Ways, forces and
 * coefficients are the port's (`simulate/freekick.ts`), both views of the kick to scale; the air round the ball in
 * `TrickView` is a sketch, and its caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CRISIS_M_S,
  dragCoefficient,
  FRAME_M,
  GOAL_HALF_M,
  GOAL_HIGH_M,
  liftCoefficient,
  PLAYER_HIGH_M,
  PLAYER_WIDE_M,
  RADIUS_M,
  WALL_M,
  wallHalfM,
  type Kick,
  type KickFigures,
  type Moment,
} from "./simulate/freekick";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 2;
const PLAIN_HUE = 4;
const FORCE_HUE = 1;
/** Words that a way may cross stand on a rim of the drawing's own ground. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

const f1 = (v: number) => v.toFixed(1);
type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/** The scene: from above on the left, over the kicker's shoulder on the right. */
const SCENE = { width: 560, height: 366, half: 276 };
/** From above: the middle, the goal line and the ball's spot. */
const PLAN = { x: 138, goal: 52, ball: 334 };
/** From behind the ball: the middle, the horizon, the eye's height and distance behind the ball (m), the lens. */
const EYE = { x: 420, horizon: 142, up: 2.2, back: 8, lens: 615 };

/** What the views draw of one kick: the way as far as it is seen, the one without spin, and the numbers. */
interface Drawn {
  kick: Kick;
  way: readonly Moment[];
  plain: readonly Moment[];
  shown: KickFigures;
}

const planOf =
  (kick: Kick) =>
  (x: number, y: number): Point => {
    const k = (PLAN.ball - PLAN.goal) / kick.distance_m;
    return [PLAN.x + k * x, PLAN.ball - k * y];
  };

/** A place on the pitch as the eye behind the ball sees it, and how large a metre is there. */
function seen(x: number, y: number, z: number): { at: Point; metre: number } {
  const metre = EYE.lens / (y + EYE.back);
  return { at: [EYE.x + metre * x, EYE.horizon + metre * (EYE.up - z)], metre };
}

/** An arrow's head at `to`, coming along (`dx`, `dy`). */
function Head({ to, dx, dy, fill }: { to: Point; dx: number; dy: number; fill: string }) {
  const long = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / long, dy / long];
  const back = (side: number): Point => [to[0] - 9 * ux - side * 4.5 * uy, to[1] - 9 * uy + side * 4.5 * ux];
  return <polygon points={line([to, back(1), back(-1)])} fill={fill} />;
}

/** Three quarters of a turn round `c`, anticlockwise for a positive spin, with its head. */
function Turn({ c, r, spin, stroke }: { c: Point; r: number; spin: number; stroke: string }) {
  const way = spin > 0 ? -1 : 1;
  const at = (deg: number): Point => {
    const a = (deg * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  };
  const from = at(90 - way * 45);
  const to = at(90 - way * 45 + way * 270);
  const end = ((90 - way * 45 + way * 270) * Math.PI) / 180;
  return (
    <g>
      <path
        d={`M${line([from])} A${r},${r} 0 1 ${way > 0 ? 1 : 0} ${line([to])}`}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
      />
      <Head to={to} dx={-way * Math.sin(end)} dy={way * Math.cos(end)} fill={stroke} />
    </g>
  );
}

/** The pitch from above: the goal, the wall and its shadow, both ways, the ball, its spin and the air's push. */
function PlanView({ kick, way, plain, shown, at }: Drawn & { at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.freekick.scene.${key}`);
  const p = planOf(kick);
  const half = wallHalfM(kick);
  const d = kick.distance_m;
  const [left, top] = p(-GOAL_HALF_M, d);
  const [right] = p(GOAL_HALF_M, d);
  const wall = p(-half, WALL_M);
  const ball = p(at.x_m, at.y_m);
  // The force stands square to the way, so to the last step drawn.
  const i = Math.max(1, way.indexOf(at));
  const [fx, fy] = [way[i].x_m - way[i - 1].x_m, way[i].y_m - way[i - 1].y_m];
  const now =
    (Math.sign(kick.spin_rev_s) * liftCoefficient(at.speed_m_s, kick.spin_rev_s) * at.speed_m_s ** 2) /
    kick.speed_m_s ** 2;
  const share = kick.spin_rev_s === 0 ? 0 : now / liftCoefficient(kick.speed_m_s, kick.spin_rev_s);
  const push = (44 * share * shown.lift_weights) / Math.hypot(fx, fy);
  const tip: Point = [ball[0] - push * fy, ball[1] - push * fx];
  return (
    <g>
      <clipPath id="freekick-plan">
        <rect x={0} y={30} width={SCENE.half} height={SCENE.height - 30} />
      </clipPath>
      <g clipPath="url(#freekick-plan)">
        {kick.players > 0 && (
          <polygon
            points={line([
              p(-half - RADIUS_M, WALL_M),
              p(-shown.shade_m, d),
              p(shown.shade_m, d),
              p(half + RADIUS_M, WALL_M),
            ])}
            className="fill-current"
            fillOpacity={0.12}
          />
        )}
        <line x1={0} y1={top} x2={SCENE.half} y2={top} stroke="currentColor" strokeOpacity={0.5} />
        <rect
          x={left}
          y={top - 13}
          width={right - left}
          height={13}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
        />
        <line x1={left} y1={top} x2={right} y2={top} stroke="currentColor" strokeWidth={4} />
        <polyline
          points={line(plain.map((m) => p(m.x_m, m.y_m)))}
          fill="none"
          stroke={hue(PLAIN_HUE)}
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
        <polyline
          points={line(way.map((m) => p(m.x_m, m.y_m)))}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeOpacity={0.4}
        />
        <polyline
          points={line(way.slice(0, way.indexOf(at) + 1).map((m) => p(m.x_m, m.y_m)))}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeWidth={2.5}
        />
        {kick.players > 0 && (
          <rect x={wall[0]} y={wall[1] - 3} width={2 * (PLAN.x - wall[0])} height={6} rx={2} className="fill-current" />
        )}
        {kick.spin_rev_s !== 0 && <Turn c={p(0, 0)} r={15} spin={kick.spin_rev_s} stroke="currentColor" />}
        {push !== 0 && (
          <g>
            <line x1={ball[0]} y1={ball[1]} x2={tip[0]} y2={tip[1]} stroke={hue(FORCE_HUE)} strokeWidth={2.5} />
            <Head to={tip} dx={tip[0] - ball[0]} dy={tip[1] - ball[1]} fill={hue(FORCE_HUE)} />
          </g>
        )}
        <circle cx={ball[0]} cy={ball[1]} r={5} fill={hue(BALL_HUE)} />
      </g>
      <text x={12} y={21} fontSize={14} fontWeight={600} className="fill-current">
        {s("above")}
      </text>
      {kick.players > 0 && (
        <text x={12} y={wall[1] - 3} fontSize={13} className="fill-current" {...RIM}>
          {s("wall")}
          <tspan x={12} dy={16}>
            {`${formatNumber(WALL_M, 2, locale)} m`}
          </tspan>
        </text>
      )}
    </g>
  );
}

/** The wall from behind: a body and a head for each. */
function Wall({ kick }: { kick: Kick }) {
  const { at, metre } = seen(-wallHalfM(kick), WALL_M, PLAYER_HIGH_M);
  const wide = metre * PLAYER_WIDE_M;
  const head = 0.12 * metre;
  return (
    <g fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.4}>
      {Array.from({ length: kick.players }, (_, k) => (
        <g key={k}>
          <rect
            x={at[0] + k * wide + 0.6}
            y={at[1] + 2 * head}
            width={wide - 1.2}
            height={metre * PLAYER_HIGH_M - 2 * head}
            rx={5}
          />
          <circle cx={at[0] + (k + 0.5) * wide} cy={at[1] + head} r={head} />
        </g>
      ))}
    </g>
  );
}

/** Over the kicker's shoulder: the goal behind the wall, both ways, and the ball, hidden where the wall hides it. */
function KickerView({ kick, way, plain, at }: Drawn & { at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.freekick.scene.${key}`, o);
  const place = (m: Moment) => seen(m.x_m, m.y_m, m.z_m).at;
  const flown = way.slice(0, way.indexOf(at) + 1);
  const post = GOAL_HALF_M + FRAME_M / 2;
  const goal = seen(post, kick.distance_m, 0);
  const bar = seen(post, kick.distance_m, GOAL_HIGH_M + FRAME_M / 2).at;
  const mirror = 2 * EYE.x - bar[0];
  const near = at.y_m <= WALL_M;
  /** A way's part on this side of the wall or beyond it, one step over so that the two join. */
  const part = (moments: readonly Moment[], before: boolean) => {
    const over = moments.findIndex((m) => m.y_m > WALL_M);
    if (over < 0) return before ? moments : [];
    return before ? moments.slice(0, over + 1) : moments.slice(Math.max(0, over - 1));
  };
  const ways = (before: boolean) => (
    <g fill="none">
      <polyline
        points={line(part(plain, before).map(place))}
        stroke={hue(PLAIN_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <polyline points={line(part(way, before).map(place))} stroke={hue(BALL_HUE)} strokeOpacity={0.4} />
      <polyline points={line(part(flown, before).map(place))} stroke={hue(BALL_HUE)} strokeWidth={2.5} />
    </g>
  );
  const ball = seen(at.x_m, at.y_m, at.z_m);
  const dot = (
    <circle
      cx={ball.at[0]}
      cy={ball.at[1]}
      r={Math.max(3.5, RADIUS_M * ball.metre)}
      fill="var(--bg-surface)"
      stroke={hue(BALL_HUE)}
      strokeWidth={2.5}
    />
  );
  return (
    <g>
      <clipPath id="freekick-eye">
        <rect x={SCENE.half + 4} y={30} width={SCENE.width - SCENE.half - 4} height={SCENE.height - 30} />
      </clipPath>
      <g clipPath="url(#freekick-eye)">
        <line
          x1={SCENE.half + 4}
          y1={goal.at[1]}
          x2={SCENE.width}
          y2={goal.at[1]}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
        <polyline
          points={line([[mirror, goal.at[1]], [mirror, bar[1]], bar, goal.at])}
          fill="none"
          stroke="currentColor"
          strokeWidth={Math.max(2.5, FRAME_M * goal.metre)}
        />
        {ways(false)}
        {!near && dot}
        {kick.players > 0 && <Wall kick={kick} />}
        {ways(true)}
        {near && dot}
      </g>
      <line
        x1={SCENE.half + 2}
        y1={12}
        x2={SCENE.half + 2}
        y2={SCENE.height - 12}
        stroke="currentColor"
        strokeOpacity={0.25}
      />
      <text x={SCENE.half + 14} y={21} fontSize={14} fontWeight={600} className="fill-current">
        {s("behind")}
      </text>
      <text x={SCENE.width - 12} y={SCENE.height - 14} fontSize={14} textAnchor="end" className="fill-current" {...RIM}>
        {s("time", { t: formatNumber(at.t_s, 1, locale) })}
      </text>
    </g>
  );
}

/** The kick from above and over the kicker's shoulder, `now` seconds after it, beside the same kick without spin. */
export function KickView({ drawn, now }: { drawn: Drawn; now: number }) {
  const { t } = useTranslation();
  const { way } = drawn;
  const after = way.findIndex((m) => m.t_s > now);
  const at = after < 0 ? way[way.length - 1] : way[Math.max(0, after - 1)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.freekick.view_kick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PlanView {...drawn} at={at} />
      <KickerView {...drawn} at={at} />
    </svg>
  );
}

/** The chart of the drag coefficient over the speed, km/h. */
const CHART = { width: 560, height: 262, left: 46, right: 546, top: 14, bottom: 212, fastest: 130, most: 0.8 };
const KMH = 3.6;

/** The ball's drag coefficient over the speed, without spin (dashed) and with this kick's; the band is what this kick
 *  flies through. */
export function DragChart({ kick, shown }: { kick: Kick; shown: KickFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.freekick.chart.${key}`, o);
  const x = (kmh: number) => CHART.left + (kmh / CHART.fastest) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.bottom - (v / CHART.most) * (CHART.bottom - CHART.top);
  const curve = (spin: number) =>
    line(Array.from({ length: 116 }, (_, i) => [x(15 + i), y(dragCoefficient((15 + i) / KMH, spin))] as const));
  const [slowest, fastest] = [x(KMH * shown.slowest_m_s), x(KMH * kick.speed_m_s)];
  const crisis = x(KMH * CRISIS_M_S);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.freekick.view_drag")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={slowest}
        y={CHART.top}
        width={fastest - slowest}
        height={CHART.bottom - CHART.top}
        className="fill-current"
        fillOpacity={0.12}
      />
      {[0, 0.2, 0.4, 0.6, 0.8].map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 7} y={y(v) + 5} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(v, 1, locale)}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60, 80, 100, 120].map((v) => (
        <text key={v} x={x(v)} y={CHART.bottom + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {c("axis")}
      </text>
      <line
        x1={crisis}
        y1={CHART.top}
        x2={crisis}
        y2={CHART.bottom}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <polyline points={curve(0)} fill="none" stroke={hue(PLAIN_HUE)} strokeWidth={1.8} strokeDasharray="5 4" />
      <polyline points={curve(kick.spin_rev_s)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <circle cx={fastest} cy={y(shown.drag_coefficient)} r={6} fill={hue(BALL_HUE)} />
      <text x={crisis + 8} y={CHART.top + 16} fontSize={13} className="fill-current" {...RIM}>
        {c("crisis", { v: formatNumber(KMH * CRISIS_M_S, 0, locale) })}
      </text>
    </svg>
  );
}

/** The sketch: the ball from above, flying up the drawing and turning anticlockwise. */
const TRICK = { width: 420, height: 214, x: 210, y: 84, r: 34 };

/** Why the ball is pushed aside: the air it drags along on its left leaves it later and swings to the right. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.freekick.scene.${key}`);
  const { x, y, r } = TRICK;
  const streams = [
    `M${x - 46},8 V${y} C${x - 46},${y + 46} ${x - 8},${y + 62} ${x + 26},206`,
    `M${x - 66},8 V${y} C${x - 66},${y + 60} ${x - 26},${y + 78} ${x + 4},206`,
    `M${x + 46},8 V${y} C${x + 46},${y + 30} ${x + 66},${y + 70} ${x + 90},206`,
    `M${x + 66},8 V${y} C${x + 66},${y + 34} ${x + 90},${y + 74} ${x + 114},206`,
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.freekick.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${x - 8},${y + 33} Q${x + 14},${y + 66} ${x + 38},206 L${x + 78},206 Q${x + 56},${y + 60} ${x + 33},${y + 6} Z`}
        className="fill-current"
        fillOpacity={0.18}
      />
      {streams.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.6} />
      ))}
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <Turn c={[x, y]} r={19} spin={1} stroke="currentColor" />
      <line x1={x} y1={y - r - 3} x2={x} y2={18} stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <Head to={[x, 14]} dx={0} dy={-1} fill={hue(BALL_HUE)} />
      <line x1={x - 76} y1={y} x2={x - 136} y2={y} stroke={hue(FORCE_HUE)} strokeWidth={4} />
      <Head to={[x - 142, y]} dx={-1} dy={0} fill={hue(FORCE_HUE)} />
      <text x={x - 142} y={y - 12} fontSize={14} fontWeight={600} fill={hue(FORCE_HUE)}>
        {s("force")}
      </text>
      <text x={x + 122} y={196} fontSize={14} className="fill-current">
        {s("air")}
      </text>
    </svg>
  );
}
