/**
 * The drawings of the lasso spun flat: `LassoView`, `SpeedMap`, `PullChart`.
 *
 * The page (`trickroping-page.tsx`) holds the state and the play, `trickroping-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/trickroping.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { balance, balanceHz, loop, type Lasso } from "./simulate/trickroping";
import { STAGE, VIEW_FRAME } from "./stage";

const ROPE_HUE = 0;
const EYE_HUE = 1;
const MARK_HUE = 3;

/** The scene in its own units: 150 to the metre; the hand at the top, the loop seen from above at a slant. */
const SCENE = { width: 440, height: 430, x: 220, hand: 60, metre: 150, slant: 0.28, circle: 14 };
/** A loop that hangs further below the hand than this is drawn here, its spoke with a gap. */
const LOWEST = 290;
/** Where the eye is before the first turn, radians. */
const FIRST_ANGLE = 0.5;
/** The scale's length, m. */
const BAR_M = 0.5;

/** The gap in a spoke too long for the picture: the ground's colour, and a short stroke at each end. */
function Gap({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 12} y={y - 6} width={24} height={12} style={{ fill: "var(--bg-surface-2)" }} />
      <path
        d={`M${x - 10},${y - 3} L${x + 10},${y - 9} M${x - 10},${y + 9} L${x + 10},${y + 3}`}
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * The lasso with `share` of its rope in the loop, `turns` turns on: the hand on its small circle, a quarter turn ahead of the eye, the
 * spoke down to the eye, and the loop, which turns anticlockwise seen from above; a mark on the rope opposite the eye shows it turning.
 */
export function LassoView({ lasso, share, turns }: { lasso: Lasso; share: number; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = loop(lasso, share);
  const radius = now.radius_m * SCENE.metre;
  const deep = now.drop_m * SCENE.metre;
  const level = SCENE.hand + Math.min(deep, LOWEST);
  // Whole turns are left out, so that the angle stays short.
  const angle = FIRST_ANGLE - 2 * Math.PI * (turns - Math.floor(turns));
  const on = (r: number, y: number, a: number) => ({
    x: SCENE.x + r * Math.cos(a),
    y: y + SCENE.slant * r * Math.sin(a),
  });
  const eye = on(radius, level, angle);
  const mark = on(radius, level, angle + Math.PI);
  const hand = on(SCENE.circle, SCENE.hand, angle - Math.PI / 2);
  const words = "fill-current tabular-nums";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.trickroping.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.x}
        y1={SCENE.hand}
        x2={SCENE.x}
        y2={level}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="4 5"
      />
      <ellipse
        cx={SCENE.x}
        cy={SCENE.hand}
        rx={SCENE.circle}
        ry={SCENE.slant * SCENE.circle}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <ellipse
        cx={SCENE.x}
        cy={level}
        rx={radius}
        ry={SCENE.slant * radius}
        fill="none"
        stroke={hue(ROPE_HUE)}
        strokeWidth={4}
      />
      <line
        x1={hand.x}
        y1={hand.y}
        x2={eye.x}
        y2={eye.y}
        stroke={hue(ROPE_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {deep > LOWEST && <Gap x={(hand.x + eye.x) / 2} y={(hand.y + eye.y) / 2} />}
      <circle cx={mark.x} cy={mark.y} r={5} fill={hue(MARK_HUE)} />
      <circle cx={eye.x} cy={eye.y} r={7} fill={hue(EYE_HUE)} />
      <circle cx={hand.x} cy={hand.y} r={8} className="fill-current" />
      <text x={SCENE.x} y={32} fontSize={15} textAnchor="middle" className={words}>
        {t("experiments.trickroping.scene.hand")}
      </text>
      <text x={SCENE.x} y={level + SCENE.slant * radius + 24} fontSize={15} textAnchor="middle" className={words}>
        {`⌀\u00a0${formatNumber(2 * now.radius_m, 2, locale)}\u00a0m`}
      </text>
      <path
        d={`M16,408 v8 M16,412 h${BAR_M * SCENE.metre} m0,-4 v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={16 + (BAR_M * SCENE.metre) / 2} y={400} fontSize={13} textAnchor="middle" className={words}>
        {`${formatNumber(BAR_M, 1, locale)}\u00a0m`}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 40, right: 310, top: 24, base: 172 };

/** The frame of a chart: its two axes, the title above the upright one, the marks at its left, the words under the level one. */
function Axes({
  title,
  below,
  marks,
  y,
  digits = 0,
}: {
  title: string;
  below: string;
  marks: readonly number[];
  y: (v: number) => number;
  digits?: number;
}) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14} fontSize={10} className="fill-current">
        {title}
      </text>
      <text x={CHART.right} y={CHART.base + 28} fontSize={10} textAnchor="end" className="fill-current">
        {below}
      </text>
      {marks.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 3} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 5} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, digits, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The map's ends: the hand's speed, turns a second, and the share of the rope. */
const MAP = { from: 1, to: 3.5, most: 0.9 } as const;
const CURVE_POINTS = 60;

/** The map's two curves for a rope: the loop that stays and the edge below which it falls shut, both from the slowest hand on. */
function curvesOf(lasso: Lasso) {
  const slow = balance(lasso);
  const fast = balance({ ...lasso, hand_hz: MAP.to });
  // The square crowds the points at the far end, where the curve is steepest.
  const between = (end: number, i: number) =>
    slow.least_share + (end - slow.least_share) * (1 - (1 - i / CURVE_POINTS) ** 2);
  const curve = (end: number) =>
    Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
      const share = between(end, i);
      return { hz: balanceHz(lasso.rope_m, share), share };
    });
  return { open: curve(fast.open_share), edge: curve(fast.tipping_share) };
}

/**
 * The loop's share of the rope over the hand's speed: the drawn-out line is where the loop stays, the dashed one the edge, the dot the
 * loop now. Between the two lines, shaded, the loop grows; outside it gets smaller.
 */
export function SpeedMap({ lasso, share }: { lasso: Lasso; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { open, edge } = curvesOf(lasso);
  const x = (hz: number) => CHART.left + ((hz - MAP.from) / (MAP.to - MAP.from)) * (CHART.right - CHART.left);
  const y = (q: number) => CHART.base - (q / MAP.most) * (CHART.base - CHART.top);
  const points = (curve: readonly { hz: number; share: number }[]) =>
    curve.map((p) => `${x(p.hz).toFixed(1)},${y(p.share).toFixed(1)}`).join(" ");
  const c = (key: string) => t(`experiments.trickroping.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.trickroping.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${points(open)} ${points([...edge].reverse())}`} fill={hue(ROPE_HUE)} fillOpacity={0.15} />
      <Axes title={c("share")} below={c("speed")} marks={[0, 20, 40, 60, 80]} y={(v) => y(v / 100)} />
      {[1, 2, 3].map((hz) => (
        <text key={hz} x={x(hz)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <polyline points={points(open)} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2.5} />
      <polyline points={points(edge)} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <text x={x(3)} y={y(0.6)} fontSize={10} textAnchor="middle" className="fill-current">
        {c("grows")}
      </text>
      <text x={CHART.left + 6} y={y(0.05)} fontSize={10} className="fill-current">
        {c("shuts")}
      </text>
      <circle cx={x(lasso.hand_hz)} cy={y(share)} r={5} fill={hue(MARK_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The trick's chart: the shares it runs over, and by how much its top stands above the pull of the open loop. */
const PULLS = { from: 0.3, to: 0.85, points: 80, room: 1.6 } as const;

/**
 * The two pulls over the loop's share of the rope, at one speed of the hand: what the spinning loop pulls with, and what the spoke needs to
 * carry it. They are equal twice; between the two the spinning wins.
 */
export function PullChart({ lasso }: { lasso: Lasso }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { tipping_share: edge, open_share: open } = balance(lasso);
  const top = PULLS.room * loop(lasso, open).spin_n;
  const x = (q: number) => CHART.left + ((q - PULLS.from) / (PULLS.to - PULLS.from)) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - (n / top) * (CHART.base - CHART.top);
  const shares = Array.from(
    { length: PULLS.points + 1 },
    (_, i) => PULLS.from + ((PULLS.to - PULLS.from) * i) / PULLS.points,
  );
  const curves = [
    { key: "spin", colour: hue(ROPE_HUE), pull: (q: number) => loop(lasso, q).spin_n },
    { key: "carry", colour: hue(EYE_HUE), pull: (q: number) => loop(lasso, q).carry_n },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.trickroping.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        title={t("experiments.trickroping.chart.pull")}
        below={t("experiments.trickroping.chart.share")}
        marks={[0, 1, 2, 3, 4, 5].filter((n) => n < top)}
        y={y}
      />
      {curves.map(({ key, colour, pull }, i) => (
        <g key={key}>
          <polyline
            // What is over the chart's top is left out.
            points={shares
              .filter((q) => pull(q) <= top)
              .map((q) => `${x(q).toFixed(1)},${y(pull(q)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
          />
          <line x1={48} x2={62} y1={34 + 15 * i} y2={34 + 15 * i} stroke={colour} strokeWidth={2.5} />
          <text x={67} y={37.5 + 15 * i} fontSize={10} className="fill-current">
            {t(`experiments.trickroping.chart.${key}`)}
          </text>
        </g>
      ))}
      {[edge, open].map((q) => (
        <g key={q}>
          <line
            x1={x(q)}
            y1={y(loop(lasso, q).spin_n)}
            x2={x(q)}
            y2={CHART.base}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <circle cx={x(q)} cy={y(loop(lasso, q).spin_n)} r={3.5} className="fill-current" />
          <text x={x(q)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(100 * q, 0, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
