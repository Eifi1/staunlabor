/**
 * The drawings of the knots' page: `KnotView` (the two ropes laid open, slipping), `ShareChart` (what arrives at a free
 * end over the friction), `TwistsView` (the trick's two knots with their twists) and `ClosedView` (the closed rope in
 * three colours).
 *
 * Apart from `knots-page.tsx` from the first line (the size limits). Which rope lies over is the port's
 * (`simulate/knots.ts`); the ropes' course is this drawing's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CODES,
  crossings,
  fluctuation,
  FRICTION,
  kept,
  share,
  wrapRad,
  type Diagram,
  type Knot,
  type KnotFigures,
  type Setup,
} from "./simulate/knots";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];

/** One column between two crossings, how far the halves lie from the middle and the ropes swing round it, and the ropes'
 *  thickness; where a rope turns back (in columns), and how long the ends are. */
const COLUMN = 62;
const HALF = 36;
const SWING = 14;
const ROPE = 11;
const TURN = 1.2;
const FREE_END = 168;
const PULLED_END = 196;
const LEFT_HUE = 0;
const RIGHT_HUE = 1;
/** How much of a rope is drawn on top where it passes over, to each side of the crossing. */
const PATCH = 15;

const at = (u: number): Point => [u * COLUMN, -(HALF + SWING * Math.sin(Math.PI * u))];

/** The left rope from its free end, above, through its loop to its pulled end, below, a point every pixel or two. The
 *  right rope is its mirror image. */
function course(): Point[] {
  const upper: Point[] = Array.from({ length: 82 }, (_, k) => at(-1.5 + (k / 81) * (TURN + 1.5)));
  const [x, y] = at(TURN);
  const lean = -SWING * Math.PI * Math.cos(Math.PI * TURN);
  const [cx, cy] = [x + 20, y + (20 * lean) / COLUMN];
  const loop: Point[] = Array.from({ length: 24 }, (_, k) => {
    const s = (k + 1) / 25;
    const [a, b, c, d] = [(1 - s) ** 3, 3 * (1 - s) ** 2 * s, 3 * (1 - s) * s ** 2, s ** 3];
    return [(a + d) * x + (b + c) * cx, (a - d) * y + (b - c) * cy];
  });
  const back = upper.map(([px, py]): Point => [px, -py]).reverse();
  return [[-FREE_END, -(HALF + SWING)], ...upper, ...loop, ...back, [-PULLED_END, HALF + SWING]];
}

const COURSE = course();
/** How far along the rope each point lies. */
const ALONG = COURSE.reduce<number[]>((sums, [x, y], k) => {
  const before = COURSE[k - 1];
  return [...sums, before ? sums[k - 1] + Math.hypot(x - before[0], y - before[1]) : 0];
}, []);
const LENGTH = ALONG[ALONG.length - 1];
/** Slipped all the way: the free end has come out of the knot and lies beside the pulled end. */
const WAY = LENGTH - (PULLED_END - 1.5 * COLUMN) - 10;

/** The point `s` along the rope. */
function pointAt(s: number): Point {
  const next = Math.max(
    1,
    ALONG.findIndex((length) => length >= s),
  );
  const part = (s - ALONG[next - 1]) / (ALONG[next] - ALONG[next - 1] || 1);
  const [a, b] = [COURSE[next - 1], COURSE[next]];
  return [a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1])];
}

/** Where along the rope each of its six crossings lies, by column and half. */
function crossingAt(column: number, upper: boolean): number {
  const k = COURSE.findIndex(([x, y]) => y < 0 && x >= column * COLUMN);
  const s = ALONG[k];
  return upper ? s : LENGTH - s - (PULLED_END - FREE_END);
}

/** The rope from `from` to `to` as a polyline's points, mirrored for the right one. */
function stretch(from: number, to: number, mirror: 1 | -1): string {
  const inside = COURSE.filter((_, k) => ALONG[k] > from && ALONG[k] < to);
  return [pointAt(from), ...inside, pointAt(to)]
    .map(([x, y]) => `${(mirror * x).toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
}

/** A stretch of rope with a rim in the ground's colour, and the marks of its lay, which move with it. */
function Rope({
  from,
  to,
  slipped,
  right,
  hue,
}: {
  from: number;
  to: number;
  slipped: number;
  right: boolean;
  hue: string;
}) {
  if (to <= slipped) return null;
  const start = Math.max(from, slipped);
  const points = stretch(start, to, right ? -1 : 1);
  return (
    <g fill="none" strokeLinejoin="round">
      <polyline points={points} stroke="var(--bg-surface-2)" strokeWidth={ROPE + 5} />
      <polyline points={points} stroke={hue} strokeWidth={ROPE} />
      <polyline
        points={points}
        stroke="var(--bg-surface-2)"
        strokeOpacity={0.55}
        strokeWidth={2.5}
        strokeDasharray="4 6"
        strokeDashoffset={(start - slipped).toFixed(1)}
      />
    </g>
  );
}

/** Both ropes, crossing over and under as the knot has them; `slipped` is how far their free ends have run in. */
function Ropes({ knot, slipped }: { knot: Knot; slipped: number }) {
  const hue = useChartHue();
  const hues = [hue(LEFT_HUE), hue(RIGHT_HUE)];
  return (
    <g>
      {[false, true].map((right) => (
        <Rope key={String(right)} from={0} to={LENGTH} slipped={slipped} right={right} hue={hues[Number(right)]} />
      ))}
      {crossings(knot).map(({ column, upper, left_over }) => {
        const s = crossingAt(left_over ? column : -column, upper);
        return (
          <Rope
            key={`${column}${upper}`}
            from={s - PATCH}
            to={s + PATCH}
            slipped={slipped}
            right={!left_over}
            hue={hues[Number(!left_over)]}
          />
        );
      })}
    </g>
  );
}

/** An arrow along the x axis from `x`, `length` long, to the left where it is negative. */
function Arrow({ x, y, length, strong }: { x: number; y: number; length: number; strong: boolean }) {
  const tip = x + length;
  const back = Math.sign(length) * 7;
  return (
    <path
      d={`M${x},${y} H${tip} M${tip - back},${y - 4.5} L${tip},${y} L${tip - back},${y + 4.5}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strong ? 2.4 : 1.6}
      strokeLinecap="round"
    />
  );
}

const SCENE = { width: 460, height: 210, x: 230, y: 104 };

/**
 * The knot laid open: the free ends above, the pulled ones below, the pull as an arrow at each, the hands' as smaller
 * ones. `slipped` runs from 0 to 1, where both ropes have come apart; `tug` lengthens the arrows of a knot that holds.
 */
export function KnotView({ setup, slipped, tug }: { setup: Setup; slipped: number; tug: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y } = SCENE;
  const newtons = (v: number) => `${formatNumber(v, 0, locale)} N`;
  const text = { fontSize: 13, className: "fill-current" };
  const label = HALF + SWING + 34;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.knots.view_knot.${setup.knot}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${x} ${y})`}>
        <Ropes knot={setup.knot} slipped={slipped * WAY} />
        {([-1, 1] as const).map((side) => (
          <g key={side}>
            <Arrow x={side * 176} y={HALF + SWING + 16} length={side * (32 + 14 * tug)} strong />
            <text x={side * 218} y={label + 4} textAnchor={side < 0 ? "start" : "end"} {...text} fontWeight={600}>
              {newtons(setup.pull_n)}
            </text>
            {setup.held_n > 0 && slipped === 0 && (
              <Arrow x={side * (FREE_END + 6)} y={-(HALF + SWING)} length={side * 22} strong={false} />
            )}
            {slipped === 0 && (
              <text x={side * 218} y={-label + 8} textAnchor={side < 0 ? "start" : "end"} {...text}>
                {setup.held_n > 0 ? newtons(setup.held_n) : t("experiments.knots.scene.free")}
              </text>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The trick's two knots, side by side, in their own units. */
const PAIR = { width: 420, height: 158, scale: 0.5, left: 106, right: 314, y: 66 };

/** Both knots with the way each crossing's ropes roll one another, + or −. */
export function TwistsView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={t("experiments.knots.view_twists")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["reef", "granny"] as const).map((knot) => (
        <g key={knot} transform={`translate(${PAIR[knot === "reef" ? "left" : "right"]} ${PAIR.y})`}>
          <g transform={`scale(${PAIR.scale})`}>
            <Ropes knot={knot} slipped={0} />
          </g>
          {crossings(knot).map(({ column, upper, twist }) => (
            <text
              key={`${column}${upper}`}
              x={column * COLUMN * PAIR.scale}
              y={upper ? -34 : 45}
              fontSize={17}
              fontWeight={700}
              textAnchor="middle"
              className="fill-current"
            >
              {twist > 0 ? "+" : "−"}
            </text>
          ))}
          <text y={80} fontSize={12.5} textAnchor="middle" className="fill-current">
            {`${t(`experiments.knots.play.knots.${knot}`)}: τ = ${fluctuation(knot)}`}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 206, left: 44, right: 328, top: 26, base: 164 };
const STEPS = Array.from({ length: 101 }, (_, k) => (k / 100) * FRICTION[1]);

/** What arrives at a free end, in per cent of the pull, over the friction coefficient: both knots at this tightness, and
 *  where the reader's stands. */
export function ShareChart({ setup, shown }: { setup: Setup; shown: KnotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (mu: number) => left + (mu / FRICTION[1]) * (right - left);
  const y = (part: number) => base - part * (base - top);
  const text = { fontSize: 10.5, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.knots.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" strokeOpacity={0.7} />
      {(["reef", "granny"] as const).map((knot, row) => {
        const wrap = wrapRad(knot, setup.tight);
        const dash = knot === "reef" ? undefined : "6 3";
        return (
          <g key={knot}>
            <polyline
              points={STEPS.map((mu) => `${x(mu).toFixed(1)},${y(share(mu, wrap)).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(2 + row)}
              strokeWidth={2.2}
              strokeDasharray={dash}
            />
            <line
              x1={150}
              y1={top + 8 + row * 18}
              x2={172}
              y2={top + 8 + row * 18}
              stroke={hue(2 + row)}
              strokeWidth={2.2}
              strokeDasharray={dash}
            />
            <text x={178} y={top + 12 + row * 18} {...text}>
              {t(`experiments.knots.play.knots.${knot}`)}
            </text>
          </g>
        );
      })}
      <circle cx={x(setup.friction)} cy={y(shown.share)} r={5} fill="currentColor" />
      <text x={6} y={14} {...text}>
        {t("experiments.knots.chart.up")}
      </text>
      {[0, 0.5, 1].map((part) => (
        <text key={part} x={left - 5} y={y(part) + 3.5} textAnchor="end" {...text}>
          {`${100 * part} %`}
        </text>
      ))}
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((mu) => (
        <g key={mu}>
          <line x1={x(mu)} y1={base} x2={x(mu)} y2={base + 4} stroke="currentColor" />
          <text x={x(mu)} y={base + 16} textAnchor="middle" {...text}>
            {formatNumber(mu, 1, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={CHART.height - 7} textAnchor="end" {...text}>
        {t("experiments.knots.chart.along")}
      </text>
    </svg>
  );
}

/** The three colours, alike by day and by night: the page names them. */
const PAINT = ["#3b82f6", "#f59e0b", "#0f9d76"] as const;
const CLOSED = { width: 300, height: 262, x: 150, y: 118, scale: 36 };
/** Where the closed rope x = sin t + 2 sin 2t, y = cos t − 2 cos 2t passes its crossings, as shares of its way round. */
const PASSES = [0.043118, 0.290215, 0.376451, 0.623549, 0.709785, 0.956882];
/** How much is left out to each side where a piece runs underneath. */
const GAP = 0.021;

function trefoil(share: number): Point {
  const a = 2 * Math.PI * share;
  return [CLOSED.scale * (Math.sin(a) + 2 * Math.sin(2 * a)), -CLOSED.scale * (Math.cos(a) - 2 * Math.cos(2 * a))];
}

/** The three pieces of the closed rope, each with its points and the place of its number, beside its farthest point or,
 *  for a short piece in the middle, inside it. */
function closedPieces(diagram: Diagram): { points: string; label: Point }[] {
  const under = CODES[diagram].flatMap(([, over], k) => (over ? [] : [PASSES[k]]));
  return under.map((from, k) => {
    const end = under[k + 1] ?? under[0] + 1;
    const points = Array.from({ length: 90 }, (_, n) => trefoil(from + GAP + (n / 89) * (end - from - 2 * GAP)));
    const [fx, fy] = points.reduce((best, p) => (Math.hypot(...p) > Math.hypot(...best) ? p : best));
    const middle = points[45];
    const far = Math.hypot(fx, fy);
    const label: Point =
      far > 2 * CLOSED.scale ? [fx * (1 + 20 / far), fy * (1 + 20 / far)] : [middle[0] * 0.35, middle[1] * 0.35];
    return { points: points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" "), label };
  });
}

/** The closed rope in three pieces, each in its colour and numbered; a ring round every crossing that breaks the rule. */
export function ClosedView({ diagram, colours }: { diagram: Diagram; colours: readonly number[] }) {
  const { t } = useTranslation();
  const drawn = useMemo(() => closedPieces(diagram), [diagram]);
  const rule = kept(diagram, colours);
  return (
    <svg
      viewBox={`0 0 ${CLOSED.width} ${CLOSED.height}`}
      role="img"
      aria-label={t(`experiments.knots.view_closed.${diagram}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${CLOSED.x} ${CLOSED.y})`}>
        {drawn.map(({ points, label }, k) => (
          <g key={k}>
            <polyline
              points={points}
              fill="none"
              stroke={PAINT[colours[k]]}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={label[0]}
              y={label[1] + 5}
              fontSize={15}
              fontWeight={700}
              textAnchor="middle"
              className="fill-current"
            >
              {k + 1}
            </text>
          </g>
        ))}
        {rule.map((fine, k) => {
          const [cx, cy] = trefoil(PASSES[CODES[diagram].findIndex(([crossing]) => crossing === k)]);
          return fine ? null : (
            <circle
              key={k}
              cx={cx}
              cy={cy}
              r={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeDasharray="5 3"
            />
          );
        })}
      </g>
    </svg>
  );
}
