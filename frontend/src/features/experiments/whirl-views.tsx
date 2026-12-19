/**
 * The drawings of the whirling string's page: `SideView`, `ResponseChart`, `ModesView`.
 *
 * Apart from `whirl-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `whirl-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/whirl.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BALL_M, lengthM, OUT_SHARE, type Balls, type Whirl } from "./simulate/whirl";
import { STAGE, VIEW_FRAME } from "./stage";

/** The motor's top speed on the page, turns a minute. */
export const TOP_RPM = 150;
/** A ball's hue by its place on the string, and a whirl's by the mode it is most like: apart, so a
 *  colour on the chart never reads as a ball. */
const BALL_HUES = [1, 3, 4] as const;
const PART_HUES = [0, 2, 5] as const;

/** The side view in its own units: the axis, the motor's foot, the string's length on screen, the tilt. */
// Wide enough for 0.63 of the string's length either side: one ball's whirl reaches 0.56 of it.
const SIDE_VIEW = { width: 360, height: 340, axis: 180, top: 46, drop: 270, tilt: 0.2 } as const;
/** The crank is drawn at least this far out, px: to scale it would be a dot. */
const CRANK_PX = 7;

/**
 * The string from the side and a little from above, turning with the motor:
 * the motor and its crank on top, the axis dashed, each ball's circle as a
 * flat dashed ellipse, the string from the crank through the balls, the balls
 * behind the axis paler and drawn first. `phase` is the crank's angle now;
 * the whirl stands still in the frame turning with it.
 */
export function SideView({ balls, whirl, phase, rpm }: { balls: Balls; whirl: Whirl; phase: number; rpm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, axis, top, drop, tilt } = SIDE_VIEW;
  const scale = drop / lengthM(balls);
  const level = Math.sqrt(1 - tilt * tilt);
  const c = Math.cos(phase);
  const s = Math.sin(phase);
  // x on screen, and the depth into the picture (behind the axis positive).
  const turned = whirl.xs.map((x, i) => [x * c - whirl.ys[i] * s, x * s + whirl.ys[i] * c] as const);
  const crank = Math.max(CRANK_PX, balls.crank_m * scale);
  const points = turned.map(([x, back], i) =>
    i === 0
      ? ([axis + crank * c, top - crank * s * tilt] as const)
      : ([axis + x * scale, top + (whirl.depths[i] * level - back * tilt) * scale] as const),
  );
  const ball = Math.max(5, (BALL_M / 2) * scale);
  const order = points
    .map((_, i) => i)
    .slice(1)
    .sort((a, b) => turned[b][1] - turned[a][1]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.whirl.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={axis - 60} y1={10} x2={axis + 60} y2={10} stroke="currentColor" strokeWidth={2} />
      <rect x={axis - 20} y={12} width={40} height={22} rx={4} className="fill-current" fillOpacity={0.3} />
      <line x1={axis} y1={34} x2={axis} y2={top} stroke="currentColor" strokeWidth={2} />
      <ellipse cx={axis} cy={top} rx={crank} ry={crank * tilt} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line x1={axis} y1={top} x2={points[0][0]} y2={points[0][1]} stroke="currentColor" strokeWidth={2} />
      <line
        x1={axis}
        y1={top}
        x2={axis}
        y2={top + drop * level + 12}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="4 4"
      />
      {whirl.depths.slice(1).map((depth, i) => {
        const r = Math.hypot(whirl.xs[i + 1], whirl.ys[i + 1]) * scale;
        return (
          <ellipse
            key={i}
            cx={axis}
            cy={top + depth * level * scale}
            rx={r}
            ry={r * tilt}
            fill="none"
            stroke={hue(BALL_HUES[i % 3])}
            strokeOpacity={0.45}
            strokeDasharray="3 3"
          />
        );
      })}
      <polyline
        points={points.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {order.map((i) => (
        <circle
          key={i}
          cx={points[i][0]}
          cy={points[i][1]}
          r={ball}
          fill={hue(BALL_HUES[(i - 1) % 3])}
          fillOpacity={turned[i][1] > 0 ? 0.55 : 1}
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
      <text x={10} y={height - 12} fontSize={15} className="fill-current">
        {t("experiments.whirl.play.rpm_now", { rpm: formatNumber(rpm, 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 204, left: 42, right: 308, top: 26, bottom: 168 } as const;

/**
 * Every steady whirl over the motor's speed (turns a minute): how far the
 * farthest ball circles, a dot for each whirl in the colour of the mode it is
 * most like; the critical speeds (turns a minute) dashed, the line from which the string flies out
 * dotted, and the whirl the string is in now ringed.
 */
export function ResponseChart({
  balls,
  points,
  critical,
  rpm,
  largest,
}: {
  balls: Balls;
  points: readonly (readonly [number, number, number])[];
  critical: readonly number[];
  rpm: number;
  largest: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, bottom } = CHART;
  const most = Math.max(0.1 * lengthM(balls), ...points.map(([, r]) => r));
  const x = (turns: number) => left + (turns / TOP_RPM) * (right - left);
  const y = (r: number) => bottom - (r / most) * (bottom - top);
  const out = OUT_SHARE * lengthM(balls);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.whirl.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      {[0, 25, 50, 75, 100, 125, 150].map((turns) => (
        <text key={turns} x={x(turns)} y={bottom + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {turns}
        </text>
      ))}
      {[0, most / 2, most].map((r) => (
        <text key={r} x={left - 4} y={y(r) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(r * 100, 0, locale)}
        </text>
      ))}
      <line
        x1={left}
        y1={y(out)}
        x2={right}
        y2={y(out)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="1 3"
      />
      {critical.map((turns, k) => (
        <g key={k}>
          <line
            x1={x(turns)}
            y1={top}
            x2={x(turns)}
            y2={bottom}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="4 3"
          />
          <text x={x(turns)} y={top - 4} fontSize={9} textAnchor="middle" className="fill-current">
            {k + 1}
          </text>
        </g>
      ))}
      {points.map(([turns, r, parts], i) => (
        <circle key={i} cx={x(turns)} cy={y(r)} r={1.4} fill={hue(PART_HUES[parts - 1])} />
      ))}
      <circle cx={x(rpm)} cy={y(largest)} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={right} y={height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.whirl.chart.axis_x")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.whirl.chart.axis_y")}
      </text>
    </svg>
  );
}

/** The modes' panels in their own units: a panel's width, the string's length on screen, the swing drawn. */
const MODES_VIEW = { panel: 110, height: 200, top: 26, drop: 130, swing: 36 } as const;

/**
 * The hanging string's own swings, one panel each: the shape the string takes
 * at each critical speed, the balls' sideways places as the port's `modes`
 * give them, the largest drawn equally far out; each string in its mode's
 * colour, the chart's, the balls in theirs; under each its speed.
 */
export function ModesView({ shapes, speeds }: { shapes: readonly (readonly number[])[]; speeds: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { panel, height, top, drop, swing } = MODES_VIEW;
  const width = panel * shapes.length;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.whirl.view_modes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shapes.map((q, k) => {
        const cx = panel * k + panel / 2;
        const most = Math.max(...q.map(Math.abs));
        const at = q.map((qj, j) => [cx + (qj / most) * swing, top + ((j + 1) / q.length) * drop] as const);
        return (
          <g key={k}>
            <text x={cx} y={14} fontSize={11} fontWeight={600} textAnchor="middle" fill={hue(PART_HUES[k])}>
              {t(`experiments.whirl.parts_${k + 1}`)}
            </text>
            <line
              x1={cx}
              y1={top}
              x2={cx}
              y2={top + drop + 10}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeDasharray="3 3"
            />
            <polyline
              points={[[cx, top] as const, ...at].map(([px, py]) => `${px},${py}`).join(" ")}
              fill="none"
              stroke={hue(PART_HUES[k])}
              strokeWidth={2}
            />
            {at.map(([px, py], j) => (
              <circle key={j} cx={px} cy={py} r={5} fill={hue(BALL_HUES[j % 3])} stroke="currentColor" />
            ))}
            <text x={cx} y={height - 12} fontSize={11} textAnchor="middle" className="fill-current">
              {t("experiments.whirl.trick.speed", { rpm: formatNumber(speeds[k], 1, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
