/**
 * The drawings of the page of the ball that turns back: `TableView`, `BounceChart`, `TouchView`.
 *
 * Apart from `superball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `superball-sections.tsx` the text below it. Every number drawn is the port's (`simulate/superball.ts`); only the ball
 * is drawn larger than it is, or its turning could not be seen, as the caption says.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bounce,
  flight,
  GAP_M,
  HAND_M,
  place,
  RADIUS_M,
  TABLE_M,
  type Leg,
  type Surface,
  type Throw,
} from "./simulate/superball";
import { STAGE, VIEW_FRAME } from "./stage";

/** The ball's speed along the floor, and the speed of its edge from the spin. */
const SPEED_HUE = 2;
const EDGE_HUE = 4;

/** The scene: where the table begins, a metre's length along the floor, the floor's and the tabletop's height, the ball. */
const SCENE = { width: 640, height: 350, left: 76, metre: 320, floor: 306, ceiling: 74, ball: 14 };
/** The arrow of the speed along the floor: its length for a metre a second, and at most. */
const ARROW = { per: 3, most: 46 };
/** How many points a second of flight is drawn through, and how far apart the bounces' numbers stand at least. */
const POINTS_S = 240;
const APART = 24;
/** The bounces that carry a number: the three the page is about. */
const NUMBERED = 3;

function Arrowhead({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={3.5} markerHeight={3.5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

const sceneX = (m: number) => SCENE.left + m * SCENE.metre;
/** Heights are drawn between the floor and the tabletop as the larger ball touches them. */
const sceneY = (m: number) => {
  const share = (m - RADIUS_M) / (GAP_M - 2 * RADIUS_M);
  return SCENE.floor - SCENE.ball - share * (SCENE.floor - SCENE.ceiling - 2 * SCENE.ball);
};

/** A speed that would read as naught with one digit is naught, without a minus. */
const calm = (speed: number) => (Math.abs(speed) < 0.05 ? 0 : speed);

/** Where the first three bounces' numbers stand: under the floor or over the tabletop, moved aside where two would meet. */
function numbersOf(legs: Leg[]): { x: number; surface: Surface }[] {
  const out: { x: number; surface: Surface }[] = [];
  for (const { start, x_m } of legs.slice(1, 1 + NUMBERED)) {
    if (start === "hand") continue;
    let x = sceneX(x_m);
    while (out.some((other) => other.surface === start && Math.abs(other.x - x) < APART)) x += APART;
    out.push({ x, surface: start });
  }
  return out;
}

/** The table from the side with the hand at its edge, the way of the ball so far, its turning and its speed along the floor. */
export function TableView({ ball, seconds }: { ball: Throw; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { legs, end_s } = useMemo(() => flight(ball), [ball]);
  const way = useMemo(() => {
    const count = Math.ceil(end_s * POINTS_S);
    const times = [...Array.from({ length: count + 1 }, (_, i) => (i * end_s) / count), ...legs.map((leg) => leg.t_s)];
    return times
      .sort((a, b) => a - b)
      .map((time) => {
        const at = place(ball, time);
        return { time, point: `${sceneX(at.x_m).toFixed(1)},${sceneY(at.y_m).toFixed(1)}` };
      });
  }, [ball, legs, end_s]);
  const now = place(ball, seconds);
  const speed = legs[now.bounces].v_m_s;
  const [x, y] = [sceneX(now.x_m), sceneY(now.y_m)];
  const long = Math.sign(speed) * Math.min(ARROW.most, SCENE.ball + ARROW.per * Math.abs(speed));
  const trail = way.filter(({ time }) => time <= seconds).map(({ point }) => point);
  const [start, end] = [sceneX(0), sceneX(TABLE_M)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.superball.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="superball-speed" fill={hue(SPEED_HUE)} />
      </defs>
      <text x={SCENE.width / 2} y={24} fontSize={20} textAnchor="middle" className="fill-current">
        {`${t("experiments.superball.play.now")} ${formatNumber(calm(speed), 1, locale)} m/s`}
      </text>
      {[start + 14, end - 14].map((leg) => (
        <line
          key={leg}
          x1={leg}
          y1={SCENE.ceiling}
          x2={leg}
          y2={SCENE.floor}
          stroke="currentColor"
          strokeOpacity={0.25}
          strokeWidth={8}
        />
      ))}
      <rect x={start} y={SCENE.ceiling - 12} width={end - start} height={12} className="fill-current" />
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" strokeWidth={3} />
      <circle
        cx={start}
        cy={sceneY(HAND_M)}
        r={SCENE.ball + 4}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="4 4"
      />
      <text x={start - 24} y={sceneY(HAND_M) + 6} fontSize={18} textAnchor="end" className="fill-current">
        {t("experiments.superball.play.hand")}
      </text>
      <polyline
        points={[...trail, `${x.toFixed(1)},${y.toFixed(1)}`].join(" ")}
        fill="none"
        stroke={hue(SPEED_HUE)}
        strokeOpacity={0.6}
        strokeWidth={3}
      />
      {numbersOf(legs)
        .slice(0, now.bounces)
        .map((number, i) => (
          <text
            key={i}
            x={number.x}
            y={number.surface === "floor" ? SCENE.floor + 26 : SCENE.ceiling - 20}
            fontSize={20}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {i + 1}
          </text>
        ))}
      <line
        x1={x}
        y1={y}
        x2={x + long}
        y2={y}
        stroke={hue(SPEED_HUE)}
        strokeWidth={5}
        markerEnd="url(#superball-speed)"
      />
      <g
        transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${((now.turn_rad * 180) / Math.PI).toFixed(1)})`}
      >
        <circle r={SCENE.ball} fill={hue(EDGE_HUE)} stroke="currentColor" />
        <path d={`M0,${-SCENE.ball} A${SCENE.ball},${SCENE.ball} 0 0 1 0,${SCENE.ball} Z`} fill="var(--bg-surface-2)" />
        <circle r={SCENE.ball} fill="none" stroke="currentColor" strokeWidth={1.5} />
      </g>
    </svg>
  );
}

/** The bars: the frame, the line of naught and the longest bar either way, a bar's width. */
const CHART = { width: 340, height: 206, middle: 118, most: 56, bar: 26 };

/** Along the floor and the ball's edge from its spin, at the throw and after the first three bounces, as far as it has come. */
export function BounceChart({ ball, bounces }: { ball: Throw; bounces: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { legs } = flight(ball);
  const shown = legs.slice(0, 1 + NUMBERED);
  const top = Math.max(...shown.flatMap((leg) => [Math.abs(leg.v_m_s), Math.abs(leg.edge_m_s)]));
  const group = CHART.width / (1 + NUMBERED);
  const word = (key: string) => t(`experiments.superball.bars.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.superball.view_bars")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["along", "edge"] as const).map((key, i) => (
        <g key={key}>
          <rect x={10} y={8 + 15 * i} width={10} height={10} fill={hue(i === 0 ? SPEED_HUE : EDGE_HUE)} />
          <text x={25} y={17 + 15 * i} fontSize={10} className="fill-current">
            {word(key)}
          </text>
        </g>
      ))}
      <line x1={6} y1={CHART.middle} x2={CHART.width - 6} y2={CHART.middle} stroke="currentColor" />
      {shown.map((leg, i) => (
        <g key={i}>
          {i <= bounces &&
            [leg.v_m_s, leg.edge_m_s].map((value, k) => {
              const long = (Math.abs(value) / top) * CHART.most;
              const x = group * (i + 0.5) + (k === 0 ? -CHART.bar - 3 : 3);
              return (
                <g key={k}>
                  <rect
                    x={x}
                    y={value > 0 ? CHART.middle - long : CHART.middle}
                    width={CHART.bar}
                    height={long}
                    fill={hue(k === 0 ? SPEED_HUE : EDGE_HUE)}
                  />
                  <text
                    x={x + CHART.bar / 2}
                    y={value < 0 ? CHART.middle + long + 11 : CHART.middle - long - 4}
                    fontSize={10}
                    textAnchor="middle"
                    className="fill-current"
                  >
                    {formatNumber(calm(value), 1, locale)}
                  </text>
                </g>
              );
            })}
          <text x={group * (i + 0.5)} y={CHART.height - 6} fontSize={10} textAnchor="middle" className="fill-current">
            {i === 0 ? word("hand") : `${i}. ${word(leg.start)}`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The three touches: a panel's width, the ball's middle and radius, an arrow's length for the speed of the throw. */
const TOUCH = { width: 342, height: 176, panel: 114, cy: 92, r: 24, unit: 25 };
const TOUCHES: readonly Surface[] = ["floor", "table", "floor"];

/** The perfectly rough ball at its three bounces: the touching point's speed before and after, and the ball's own after. */
export function TouchView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const states = TOUCHES.reduce<{ v: number; edge: number }[]>(
    (before, surface) => {
      const last = before[before.length - 1];
      const [v, edge] = bounce(last.v, last.edge, 1, surface);
      return [...before, { v, edge }];
    },
    [{ v: 1, edge: 0 }],
  );
  const word = (key: string) => t(`experiments.superball.bars.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TOUCH.width} ${TOUCH.height}`}
      role="img"
      aria-label={t("experiments.superball.view_touch")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="superball-touch" fill={hue(EDGE_HUE)} />
        <Arrowhead id="superball-own" fill={hue(SPEED_HUE)} />
      </defs>
      {TOUCHES.map((surface, i) => {
        const cx = TOUCH.panel * (i + 0.5);
        const out = surface === "floor" ? 1 : -1;
        const slip = ({ v, edge }: { v: number; edge: number }) => v - out * edge;
        const line = TOUCH.cy + out * TOUCH.r;
        const after = states[i + 1];
        return (
          <g key={i}>
            <text x={cx} y={16} fontSize={11} textAnchor="middle" className="fill-current">
              {`${i + 1}. ${word(surface)}`}
            </text>
            <line x1={cx - 50} y1={line} x2={cx + 50} y2={line} stroke="currentColor" strokeWidth={3} />
            <circle
              cx={cx}
              cy={TOUCH.cy}
              r={TOUCH.r}
              className="fill-current"
              fillOpacity={0.12}
              stroke="currentColor"
            />
            {[slip(states[i]), slip(after)].map((speed, k) => {
              const y = line + out * (14 + 17 * k);
              const side = Math.sign(speed);
              return (
                <g key={k} opacity={k === 0 ? 0.55 : 1}>
                  <line
                    x1={cx}
                    y1={y}
                    x2={cx + speed * TOUCH.unit}
                    y2={y}
                    stroke={hue(EDGE_HUE)}
                    strokeWidth={3}
                    strokeDasharray={k === 0 ? "4 2" : undefined}
                    markerEnd="url(#superball-touch)"
                  />
                  <text
                    x={cx - side * 5}
                    y={y + 4}
                    fontSize={10}
                    textAnchor={side > 0 ? "end" : "start"}
                    className="fill-current"
                  >
                    {formatNumber(speed, 2, locale)}
                  </text>
                </g>
              );
            })}
            <line
              x1={cx}
              y1={TOUCH.cy}
              x2={cx + after.v * TOUCH.unit}
              y2={TOUCH.cy}
              stroke={hue(SPEED_HUE)}
              strokeWidth={3}
              markerEnd="url(#superball-own)"
            />
            <text
              x={cx}
              y={TOUCH.cy - out * (TOUCH.r + 8) + (out > 0 ? 0 : 7)}
              fontSize={10}
              fontWeight={600}
              textAnchor="middle"
              className="fill-current"
            >
              {formatNumber(after.v, 2, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
