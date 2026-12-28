/**
 * The drawings of the page of the high throw into the basket: `SceneView`, `RingView`, `WindowChart`, `ChanceChart`.
 *
 * Apart from `freethrow-page.tsx` (the size limits): the page holds the state and the play, `freethrow-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/freethrow.ts`). Drawn only: the thrower, the net, the board, and where the ball stops.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BALL_M,
  basket,
  bestAim,
  bestAt,
  curve,
  CURVE_DEG,
  G,
  RIM_M,
  RING_M,
  stripsDeg,
  type Aim,
  type Basket,
  type Hand,
  type Place,
  type Throw,
  type ThrowFigures,
} from "./simulate/freethrow";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const HIT_HUE = 2;
const MISS_HUE = 4;
const NBSP = "\u00a0";
const RAD = Math.PI / 180;

/** The board as FIBA has it: its face behind the ring's middle, its lower edge and its height, m; and the net's length, drawn. */
const BOARD = { behind: 0.375, foot: 2.9, tall: 1.05 } as const;
const NET_M = 0.45;
/** A drawn flight is looked at in steps this long, and no longer than this, s. */
const STEP_S = 0.002;
const LONGEST_S = 6;

/** Where the ball's middle is `t` seconds after it left the hand; once in, the net keeps it within the ring. */
function ballAt(place: Place, aim: Aim, t: number, goesIn: boolean): { x: number; y: number } {
  const angle = aim.angle_deg * RAD;
  const x = aim.speed_m_s * Math.cos(angle) * t;
  const y = place.height_m + aim.speed_m_s * Math.sin(angle) * t - (G / 2) * t * t;
  const falls = aim.speed_m_s * Math.sin(angle) < G * t;
  return { x: goesIn && falls && y < RIM_M ? Math.min(x, place.distance_m + RING_M - BALL_M) : x, y };
}

const goesIn = (shown: ThrowFigures) => shown.outcome === "clean" || shown.outcome === "back";

/** When the drawn flight ends, s: through the net, or where the ball first touches the ring from outside, the board or the floor. */
export function flightS(place: Place, aim: Aim, shown: ThrowFigures): number {
  const scores = goesIn(shown);
  const { distance_m: d } = place;
  for (let t = 0; t < LONGEST_S; t += STEP_S) {
    const { x, y } = ballAt(place, aim, t, scores);
    if (y <= BALL_M) return t;
    if (scores) {
      if (x > d - RING_M && y < RIM_M - NET_M - BALL_M && t * G > aim.speed_m_s * Math.sin(aim.angle_deg * RAD))
        return t;
      continue;
    }
    const edge = Math.min(Math.hypot(x - d + RING_M, y - RIM_M), Math.hypot(x - d - RING_M, y - RIM_M));
    const atBoard = Math.abs(x - d - BOARD.behind) < BALL_M && y > BOARD.foot && y < BOARD.foot + BOARD.tall;
    if (edge < BALL_M || atBoard) return t;
  }
  return LONGEST_S;
}

/** The scene in its own units: the floor's line, what is kept free above for the words, and metres kept behind the hand and the ring. */
const SCENE = { width: 400, height: 290, floor: 262, top: 34, behind: 0.8, beyond: 0.95 } as const;
const PATH_POINTS = 40;

/** The thrower: feet, body, head and the arm up to the ball. */
function Thrower({ x, scale, height }: { x: number; scale: number; height: number }) {
  const y = (share: number) => SCENE.floor - share * height * scale;
  const body = x - 0.3 * scale;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path
        d={`M${body - 7},${SCENE.floor} L${body},${y(0.4)} L${body + 7},${SCENE.floor} M${body},${y(0.4)} V${y(0.68)}`}
      />
      <path d={`M${body},${y(0.66)} L${x - 0.12 * scale},${y(0.72)} L${x - 0.05 * scale},${y(1) + BALL_M * scale}`} />
      <circle cx={body} cy={y(0.68) - 0.13 * scale} r={0.11 * scale} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The post, the board, the ring from the side and its net. */
function Hoop({ x, scale }: { x: number; scale: number }) {
  const { floor } = SCENE;
  const up = (m: number) => floor - m * scale;
  const board = x + BOARD.behind * scale;
  const half = RING_M * scale;
  const foot = up(RIM_M - NET_M);
  const net = [-1, -0.35, 0.35, 1].map((k) => `M${x + k * half},${up(RIM_M)} L${x + 0.6 * k * half},${foot}`).join(" ");
  return (
    <g stroke="currentColor" fill="none" data-testid="hoop">
      <path d={`M${board + 0.35 * scale},${floor} V${up(3.3)} H${board}`} strokeWidth={3} strokeOpacity={0.5} />
      <path d={`M${board},${up(BOARD.foot)} V${up(BOARD.foot + BOARD.tall)}`} strokeWidth={4} />
      <path d={`${net} M${x - 0.6 * half},${foot} H${x + 0.6 * half}`} strokeWidth={1} strokeOpacity={0.6} />
      <path d={`M${x - half},${up(RIM_M)} H${board}`} strokeWidth={3} />
    </g>
  );
}

/** One of the hundred throws as a line, from the hand until it comes down to the ring's height, or to the floor if it stays lower. */
function wayOf(place: Place, thrown: Throw, at: (x: number, y: number) => string): string {
  const angle = thrown.angle_deg * RAD;
  const up = thrown.speed_m_s * Math.sin(angle);
  const over = up * up - 2 * G * (RIM_M - place.height_m);
  const end = (up + Math.sqrt(over >= 0 ? over : up * up + 2 * G * place.height_m)) / G;
  return Array.from({ length: PATH_POINTS + 1 }, (_, i) => {
    const { x, y } = ballAt(place, thrown, (i / PATH_POINTS) * end, false);
    return `${i ? "L" : "M"}${at(x, y)}`;
  }).join(" ");
}

/** The thrower, the ring and the ball's way as meant; the ball on it, and the ways of a hundred throws of a hand that errs. */
export function SceneView({
  place,
  aim,
  shown,
  seconds,
  series,
}: {
  place: Place;
  aim: Aim;
  shown: ThrowFigures;
  /** The time since the ball left the hand, s; it lies in the hand at naught. */
  seconds: number;
  series: readonly Throw[] | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, floor, top, behind, beyond } = SCENE;
  const wide = place.distance_m + behind + beyond;
  const scale = Math.min((width - 8) / wide, (floor - top) / Math.max(4.15, shown.top_m + 0.25));
  const hand = (width - wide * scale) / 2 + behind * scale;
  const at = (x: number, y: number) => `${(hand + x * scale).toFixed(1)},${(floor - y * scale).toFixed(1)}`;
  const scores = goesIn(shown);
  const end = flightS(place, aim, shown);
  const way = Array.from({ length: PATH_POINTS + 1 }, (_, i) => {
    const { x, y } = ballAt(place, aim, (i / PATH_POINTS) * end, scores);
    return `${i ? "L" : "M"}${at(x, y)}`;
  }).join(" ");
  const ball = ballAt(place, aim, Math.min(seconds, end), scores);
  const ring = hand + place.distance_m * scale;
  const metres = (m: number) => `${formatNumber(m, 2, locale)}${NBSP}m`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.freethrow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" />
      <g fill="none" strokeWidth={1} data-testid="series">
        {series?.map((thrown, i) => (
          <path
            key={i}
            d={wayOf(place, thrown, at)}
            stroke={hue(thrown.scores ? HIT_HUE : MISS_HUE)}
            strokeOpacity={thrown.scores ? 0.45 : 0.25}
          />
        ))}
      </g>
      <Thrower x={hand} scale={scale} height={place.height_m} />
      <Hoop x={ring} scale={scale} />
      <path d={way} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <circle
        data-testid="ball"
        cx={hand + ball.x * scale}
        cy={floor - ball.y * scale}
        r={BALL_M * scale}
        fill={hue(BALL_HUE)}
        stroke="currentColor"
      />
      <text x={12} y={20} fontSize={12} className="fill-current">
        {t("experiments.freethrow.scene.top", { top: metres(shown.top_m) })}
      </text>
      <text x={width - 12} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.freethrow.scene.slow")}
      </text>
      <path
        d={`M${hand},${floor + 4} v6 M${ring},${floor + 4} v6 M${hand},${floor + 7} H${ring}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <text x={(hand + ring) / 2} y={floor + 22} fontSize={12} textAnchor="middle" className="fill-current">
        {metres(place.distance_m)}
      </text>
    </svg>
  );
}

/** The ring as the ball sees it, in its own units: how many of them a metre is, and the ring's middle. */
const LOOK = { width: 340, height: 156, perM: 320, x: 104, y: 78 } as const;

/** The ring seen along the ball's way down, a slit or nearly a circle, and the ball before it, to one scale. */
export function RingView({ shown }: { shown: ThrowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { slit_m, descent_deg } = shown;
  const l = (key: string) => t(`experiments.freethrow.look.${key}`);
  const cm = (m: number) => `${formatNumber(100 * m, 1, locale)}${NBSP}cm`;
  const lines = [
    { key: "descent", value: descent_deg === null ? "–" : `${formatNumber(descent_deg, 1, locale)}°` },
    { key: "ring", value: slit_m === null ? "–" : cm(slit_m) },
    { key: "ball", value: cm(2 * BALL_M) },
  ];
  return (
    <svg
      viewBox={`0 0 ${LOOK.width} ${LOOK.height}`}
      role="img"
      aria-label={t("experiments.freethrow.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={LOOK.x} cy={LOOK.y} r={BALL_M * LOOK.perM} fill={hue(BALL_HUE)} fillOpacity={0.6} />
      <ellipse
        data-testid="ring"
        cx={LOOK.x}
        cy={LOOK.y}
        rx={RING_M * LOOK.perM}
        ry={((slit_m ?? 0) / 2) * LOOK.perM}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      {lines.map(({ key, value }, i) => (
        <text key={key} x={214} y={24 + 40 * i} fontSize={12} className="fill-current">
          {l(key)}
          <tspan x={214} dy={16} fontWeight={600}>
            {value}
          </tspan>
        </text>
      ))}
      {descent_deg === null && (
        <text x={LOOK.width / 2} y={LOOK.height - 10} fontSize={12} textAnchor="middle" className="fill-current">
          {l("below")}
        </text>
      )}
    </svg>
  );
}

/** The charts' frame in their own units; both have the angle along the foot. */
const CHART = { width: 400, height: 260, left: 44, right: 382, top: 34, base: 218 } as const;
const [FROM_DEG, TO_DEG] = CURVE_DEG;
const ANGLE_TICKS = [30, 40, 50, 60, 70, 80] as const;
const across = (deg: number) => CHART.left + ((deg - FROM_DEG) / (TO_DEG - FROM_DEG)) * (CHART.right - CHART.left);

/** Both axes, their ticks and names. */
function Axes({ heading, ticks }: { heading: string; ticks: readonly { label: string; y: number }[] }) {
  const { t } = useTranslation();
  const { left, right, top, base, height } = CHART;
  return (
    <g>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {ANGLE_TICKS.map((deg) => (
        <g key={deg}>
          <line x1={across(deg)} y1={base} x2={across(deg)} y2={base + 4} stroke="currentColor" />
          <text x={across(deg)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {deg}°
          </text>
        </g>
      ))}
      {ticks.map(({ label, y }) => (
        <g key={label}>
          <line x1={left - 4} y1={y} x2={left} y2={y} stroke="currentColor" />
          <text x={left - 7} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {heading}
      </text>
      <text x={right} y={height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.freethrow.chart.angle")}
      </text>
    </g>
  );
}

/** Every angle and speed that goes in as an area, the throw as meant as a cross in it, and where a hundred throws came to lie. */
export function WindowChart({ b, aim, series }: { b: Basket; aim: Aim; series: readonly Throw[] | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const least = Math.min(...b.slow);
  const [low, high] = [0.95 * least, 1.25 * least];
  const up = (v: number) => CHART.base - ((v - low) / (high - low)) * (CHART.base - CHART.top);
  const held = (v: number) => up(Math.min(high, Math.max(low, v))).toFixed(1);
  const strips = stripsDeg(b)
    .map((deg, i) => ({ deg, slow: b.slow[i], fast: b.fast[i] }))
    .filter(({ deg, slow }) => deg <= TO_DEG && slow < high);
  const area = [
    ...strips.map(({ deg, fast }) => `${across(deg).toFixed(1)},${held(fast)}`),
    ...[...strips].reverse().map(({ deg, slow }) => `${across(deg).toFixed(1)},${held(slow)}`),
  ].join(" ");
  const step = [0.2, 0.5, 1].find((s) => (high - low) / s <= 6) ?? 1;
  const first = Math.ceil(low / step);
  const ticks = Array.from({ length: Math.floor(high / step) - first + 1 }, (_, i) => (first + i) * step);
  const inside = (p: Aim) =>
    p.angle_deg >= FROM_DEG && p.angle_deg <= TO_DEG && p.speed_m_s >= low && p.speed_m_s <= high;
  const [x, y] = [across(aim.angle_deg), up(aim.speed_m_s)];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.freethrow.view_window")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={area} fill={hue(HIT_HUE)} fillOpacity={0.35} stroke={hue(HIT_HUE)} />
      <Axes
        heading={t("experiments.freethrow.chart.speed")}
        ticks={ticks.map((v) => ({ label: formatNumber(v, 1, locale), y: up(v) }))}
      />
      {series?.map(
        (thrown, i) =>
          inside(thrown) && (
            <circle
              key={i}
              cx={across(thrown.angle_deg)}
              cy={up(thrown.speed_m_s)}
              r={2.6}
              fill={thrown.scores ? hue(HIT_HUE) : "none"}
              stroke={hue(thrown.scores ? HIT_HUE : MISS_HUE)}
            />
          ),
      )}
      {inside(aim) && (
        <path
          data-testid="aim"
          d={`M${x - 8},${y} H${x + 8} M${x},${y - 8} V${y + 8}`}
          stroke={hue(BALL_HUE)}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** How often a hand scores at each angle, thrown at the best speed for it: the angle of the slowest throw, the top, and 45°. */
export function ChanceChart({ place, hand, slowest }: { place: Place; hand: Hand; slowest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { points, best, even } = useMemo(() => {
    const b = basket(place);
    return { points: curve(b, hand), best: bestAim(b, hand), even: bestAt(b, 45, hand) };
  }, [place, hand]);
  const most = 1.25 * best.chance;
  const up = (p: number) => CHART.base - (p / most) * (CHART.base - CHART.top);
  const step = [0.1, 0.2, 0.25].find((s) => most / s <= 7) ?? 0.25;
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  const line = points
    .map((p, i) => `${i ? "L" : "M"}${across(p.angle_deg).toFixed(1)},${up(p.chance).toFixed(1)}`)
    .join(" ");
  const label = (deg: number, p: number) =>
    `${formatNumber(deg, 0, locale)}°: ${formatNumber(100 * p, 0, locale)}${NBSP}%`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.freethrow.view_chance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        heading={t("experiments.freethrow.chart.chance")}
        ticks={ticks.map((p) => ({ label: formatNumber(100 * p, 0, locale), y: up(p) }))}
      />
      <line
        x1={across(slowest)}
        y1={CHART.top + 24}
        x2={across(slowest)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={across(slowest) + 6} y={CHART.base - 10} fontSize={12} className="fill-current">
        {t("experiments.freethrow.chart.slowest", { deg: formatNumber(slowest, 0, locale) })}
      </text>
      <path d={line} fill="none" stroke={hue(HIT_HUE)} strokeWidth={2.5} />
      <circle cx={across(best.angle_deg)} cy={up(best.chance)} r={4.5} fill={hue(HIT_HUE)} />
      <text
        x={across(best.angle_deg) + 6}
        y={up(best.chance) - 10}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {label(best.angle_deg, best.chance)}
      </text>
      <circle cx={across(45)} cy={up(even.chance)} r={4.5} fill={hue(MISS_HUE)} />
      <text x={across(45) - 8} y={up(even.chance) - 5} fontSize={12} textAnchor="end" className="fill-current">
        {label(45, even.chance)}
      </text>
    </svg>
  );
}
