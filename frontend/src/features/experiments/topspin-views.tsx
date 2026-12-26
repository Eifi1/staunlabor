/**
 * The drawings of the page of the ball that drops into the court: `CourtView`, `WindowChart`, `TrickView`.
 *
 * Apart from `topspin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `topspin-sections.tsx` the text below it, and this file the drawings. Ways, angles and forces are the port's
 * (`simulate/topspin.ts`). The court is to scale along the ground; the heights are stretched to fill the drawing, and the
 * caption says so. The air round the ball in `TrickView` is a sketch, and its caption says that too.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLE_DEG,
  COURT_M,
  edgeMs,
  liftCoefficient,
  NET_HIGH_M,
  NET_M,
  SPIN_REV_S,
  windowOf,
  type Moment,
  type Stroke,
  type TopspinFigures,
} from "./simulate/topspin";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 2;
const PLAIN_HUE = 4;
const FORCE_HUE = 1;
/** Words that a way may cross stand on a rim of the drawing's own ground. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

const f1 = (v: number) => v.toFixed(1);
type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/** The court from the side: where the baseline stands, pixels a metre along, the ground, the top of the scale, its least height. */
const SCENE = { width: 480, height: 262, left: 36, metre: 12.6, ground: 222, top: 62, least: 3 };
/** The Magnus force's arrow, pixels for the ball's weight. */
const WEIGHT_PX = 46;

/** What the view draws of one shot: the way as far as it is seen, the one without spin, and the numbers. */
export interface Drawn {
  stroke: Stroke;
  way: readonly Moment[];
  plain: readonly Moment[];
  shown: TopspinFigures;
}

/** An arrow's head at `to`, coming along (`dx`, `dy`). */
function Head({ to, dx, dy, fill }: { to: Point; dx: number; dy: number; fill: string }) {
  const long = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / long, dy / long];
  const back = (side: number): Point => [to[0] - 9 * ux - side * 4.5 * uy, to[1] - 9 * uy + side * 4.5 * ux];
  return <polygon points={line([to, back(1), back(-1)])} fill={fill} />;
}

/** The air's push from the spin on the ball at `ball`: square to the flight, as large as at this moment's speed. */
function Push({ ball, at, drawn }: { ball: Point; at: Moment; drawn: Drawn }) {
  const hue = useChartHue();
  const { stroke, shown } = drawn;
  if (stroke.spin_rev_s === 0) return null;
  const speed = Math.hypot(at.vx_m_s, at.vy_m_s);
  const share = (speed / stroke.speed_m_s) ** 2 / shown.lift_coefficient;
  const weights = shown.lift_weights * share * liftCoefficient(speed, edgeMs(stroke.spin_rev_s));
  const [dx, dy] = [(WEIGHT_PX * weights * at.vy_m_s) / speed, (WEIGHT_PX * weights * at.vx_m_s) / speed];
  const tip: Point = [ball[0] + dx, ball[1] + dy];
  return (
    <g>
      <line x1={ball[0]} y1={ball[1]} x2={tip[0]} y2={tip[1]} stroke={hue(FORCE_HUE)} strokeWidth={2.5} />
      <Head to={tip} dx={dx} dy={dy} fill={hue(FORCE_HUE)} />
    </g>
  );
}

/** The ground, the net, the two baselines and the scale of heights. */
function Court({ y, most }: { y: (m: number) => number; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.topspin.scene.${key}`);
  const x = (m: number) => SCENE.left + SCENE.metre * m;
  const step = most <= 4 ? 1 : 2;
  return (
    <g>
      {Array.from({ length: Math.floor(most / step) }, (_, i) => step * (i + 1)).map((m) => (
        <g key={m}>
          <line x1={SCENE.left} y1={y(m)} x2={SCENE.width} y2={y(m)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={SCENE.left - 5} y={y(m) + 5} fontSize={13} textAnchor="end" className="fill-current">
            {`${formatNumber(m, 0, locale)} m`}
          </text>
        </g>
      ))}
      <line
        x1={0}
        y1={SCENE.ground}
        x2={SCENE.width}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeWidth={1.5}
      />
      <line x1={x(0)} y1={SCENE.ground} x2={x(COURT_M)} y2={SCENE.ground} stroke="currentColor" strokeWidth={5} />
      <line x1={x(NET_M)} y1={SCENE.ground} x2={x(NET_M)} y2={y(NET_HIGH_M)} stroke="currentColor" strokeWidth={3} />
      <line
        x1={x(COURT_M)}
        y1={SCENE.ground}
        x2={x(COURT_M)}
        y2={SCENE.top}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 4"
      />
      {(
        [
          ["net", NET_M],
          ["line", COURT_M],
        ] as const
      ).map(([key, m]) => (
        <text key={key} x={x(m)} y={SCENE.ground + 22} fontSize={14} textAnchor="middle" className="fill-current">
          {s(key)}
        </text>
      ))}
    </g>
  );
}

/** The two lines' words, above the drawing. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.topspin.scene.${key}`);
  return (
    <g>
      <line x1={12} y1={17} x2={38} y2={17} stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <text x={44} y={22} fontSize={14} className="fill-current">
        {s("spun")}
      </text>
      <line x1={220} y1={17} x2={246} y2={17} stroke={hue(PLAIN_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <text x={252} y={22} fontSize={14} className="fill-current">
        {s("plain")}
      </text>
    </g>
  );
}

/** The shot from the side, `now` seconds after it, beside the same shot without spin. */
export function CourtView({ drawn, now }: { drawn: Drawn; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { way, plain } = drawn;
  const most = useMemo(() => Math.max(SCENE.least, ...way.map((m) => m.y_m), ...plain.map((m) => m.y_m)), [way, plain]);
  const y = (m: number) => SCENE.ground - (m / most) * (SCENE.ground - SCENE.top);
  const place = (m: Moment): Point => [SCENE.left + SCENE.metre * m.x_m, y(m.y_m)];
  const after = way.findIndex((m) => m.t_s > now);
  const reached = after < 0 ? way.length - 1 : Math.max(0, after - 1);
  const at = way[reached];
  const ball = place(at);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.topspin.view_court")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Court y={y} most={most} />
      <g fill="none">
        <polyline points={line(plain.map(place))} stroke={hue(PLAIN_HUE)} strokeWidth={2} strokeDasharray="6 4" />
        <polyline points={line(way.map(place))} stroke={hue(BALL_HUE)} strokeOpacity={0.4} strokeWidth={1.5} />
        <polyline points={line(way.slice(0, reached + 1).map(place))} stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      </g>
      {at.t_s <= drawn.shown.flight_s && <Push ball={ball} at={at} drawn={drawn} />}
      <circle cx={ball[0]} cy={ball[1]} r={6} fill="var(--bg-surface)" stroke={hue(BALL_HUE)} strokeWidth={3} />
      <Legend />
      <text x={SCENE.width - 10} y={22} fontSize={14} textAnchor="end" className="fill-current" {...RIM}>
        {t("experiments.topspin.scene.time", { t: formatNumber(at.t_s, 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart of the angles that land in, over the spin. */
const CHART = { width: 480, height: 270, left: 46, right: 466, top: 14, bottom: 218, highest: 27 };
/** The spins the band is worked out for, turns a second, and how finely: ten halvings are 0.04°, a fraction of a pixel. */
const ROUGHLY = 10;
const SPINS = Array.from({ length: 15 }, (_, i) => SPIN_REV_S[0] + 5 * i);

/** For every spin the angles that clear the net and land in, at this speed and height, and the shot set now. */
export function WindowChart({ stroke, shown }: { stroke: Stroke; shown: TopspinFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.topspin.chart.${key}`);
  const { speed_m_s: speed, height_m: height } = stroke;
  const band = useMemo(
    () =>
      SPINS.flatMap((spin) => {
        const found = windowOf(speed, spin, height, ROUGHLY);
        return found ? [{ spin, low: found[0], high: found[1] }] : [];
      }),
    [speed, height],
  );
  // The shot's own spin as well, so that its dot and the band agree also between two spins.
  const own = shown.window ? [{ spin: stroke.spin_rev_s, low: shown.window[0], high: shown.window[1] }] : [];
  const ends = [...band.filter((b) => b.spin !== stroke.spin_rev_s), ...own].sort((a, b) => a.spin - b.spin);
  const x = (spin: number) =>
    CHART.left + ((spin - SPIN_REV_S[0]) / (SPIN_REV_S[1] - SPIN_REV_S[0])) * (CHART.right - CHART.left);
  const y = (deg: number) =>
    CHART.bottom - ((deg - ANGLE_DEG[0]) / (CHART.highest - ANGLE_DEG[0])) * (CHART.bottom - CHART.top);
  const low = ends.map((b): Point => [x(b.spin), y(b.low)]);
  const high = ends.map((b): Point => [x(b.spin), y(b.high)]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.topspin.view_window")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 10, 20].map((deg) => (
        <g key={deg}>
          <line x1={CHART.left} y1={y(deg)} x2={CHART.right} y2={y(deg)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 7} y={y(deg) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      <line
        x1={x(0)}
        y1={CHART.top}
        x2={x(0)}
        y2={CHART.bottom}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      {[-20, 0, 20, 40].map((spin) => (
        <text key={spin} x={x(spin)} y={CHART.bottom + 19} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(spin, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {c("spin")}
      </text>
      <polygon points={line([...low, ...[...high].reverse()])} className="fill-current" fillOpacity={0.16} />
      <polyline points={line(low)} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <polyline points={line(high)} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <text x={CHART.left + 8} y={CHART.top + 15} fontSize={14} className="fill-current" {...RIM}>
        {c("steep")}
      </text>
      <text x={CHART.right - 6} y={CHART.bottom - 7} fontSize={14} textAnchor="end" className="fill-current" {...RIM}>
        {c("flat")}
      </text>
      <circle
        cx={x(stroke.spin_rev_s)}
        cy={y(stroke.angle_deg)}
        r={6}
        fill={hue(BALL_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The sketch: the ball from the side, flying to the right, its top running forwards. */
const TRICK = { width: 420, height: 210, x: 236, y: 92, r: 34 };

/** Why the ball is pushed down: the air clings to its underside for longer and leaves it upwards. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.topspin.scene.${key}`);
  const { x, y, r } = TRICK;
  const streams = [
    `M412,${y + 46} H${x} C${x - 46},${y + 46} ${x - 62},${y + 8} ${x - 206},${y - 26}`,
    `M412,${y + 66} H${x} C${x - 60},${y + 66} ${x - 78},${y + 26} ${x - 206},${y - 4}`,
    `M412,${y - 46} H${x} C${x - 30},${y - 46} ${x - 70},${y - 62} ${x - 170},${y - 84}`,
    `M412,${y - 66} H${x} C${x - 34},${y - 66} ${x - 60},${y - 76} ${x - 100},${y - 86}`,
  ];
  // Three quarters of a turn, clockwise: over the top towards the flight.
  const [from, to]: [Point, Point] = [
    [x - 13.4, y + 13.4],
    [x + 13.4, y + 13.4],
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.topspin.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${x - 33},${y + 8} Q${x - 66},${y - 14} ${x - 206},${y - 38} L${x - 206},${y - 78} Q${x - 60},${y - 56} ${x - 6},${y - 33} Z`}
        className="fill-current"
        fillOpacity={0.18}
      />
      {streams.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.6} />
      ))}
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <path d={`M${line([from])} A19,19 0 1 1 ${line([to])}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <Head to={to} dx={-1} dy={1} fill="currentColor" />
      <line x1={x + r + 3} y1={y} x2={x + r + 44} y2={y} stroke={hue(BALL_HUE)} strokeWidth={2.5} />
      <Head to={[x + r + 50, y]} dx={1} dy={0} fill={hue(BALL_HUE)} />
      <line x1={x} y1={y + r + 3} x2={x} y2={y + r + 58} stroke={hue(FORCE_HUE)} strokeWidth={4} />
      <Head to={[x, y + r + 64]} dx={0} dy={1} fill={hue(FORCE_HUE)} />
      <text x={x + 12} y={y + r + 62} fontSize={14} fontWeight={600} fill={hue(FORCE_HUE)}>
        {s("force")}
      </text>
      <text x={18} y={y + 34} fontSize={14} className="fill-current">
        {s("air")}
      </text>
    </svg>
  );
}
