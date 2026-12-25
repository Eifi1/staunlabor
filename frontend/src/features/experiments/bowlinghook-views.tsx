/**
 * The drawings of the page of the ball that turns late: `LaneView`, `TurnChart`, `TrickView`.
 *
 * Apart from `bowlinghook-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `bowlinghook-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bowlinghook.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HALF_M,
  LANE_M,
  POCKET_M,
  RADIUS_M,
  course as courseOf,
  legAt,
  place,
  turnedDeg,
  type Leg,
  type Throw,
} from "./simulate/bowlinghook";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 2;
const PUSH_HUE = 4;
const OIL_HUE = 1;

/** The lane in its own units, seen from above: `long` a metre along it, `wide` a metre across it, five times as much. */
const LANE = { width: 560, height: 212, left: 24, mid: 104, long: 26, wide: 130 };
/** How long the arrow of the lane's push is drawn, on dry boards and, a fifth of it, on oil. */
const PUSH = { oil: 11, dry: 55, rolling: 0 } as const;
const MARKS = [0, 5, 10, 15];
/** Under this width a surface's name does not fit over it. */
const NAMED = 80;

const alongLane = (x: number) => LANE.left + x * LANE.long;
const across = (y: number) => LANE.mid - y * LANE.wide;

/** The ten pins in their triangle, a foot apart, the head pin first: m behind it, m to the left. */
const PINS = [0, 1, 2, 3].flatMap((row) =>
  Array.from({ length: row + 1 }, (_, i) => ({ x: row * 0.264, y: (i - row / 2) * 0.3048 })),
);

const endS = (legs: readonly Leg[]) => {
  const last = legs[legs.length - 1];
  return last.start_s + last.lasts_s;
};

/** `count` moments from the throw to `until`, each stretch's start among them, so no corner is cut. */
function moments(legs: readonly Leg[], until: number, count: number): number[] {
  const even = Array.from({ length: count + 1 }, (_, i) => (until * i) / count);
  return [...even, ...legs.map((k) => k.start_s).filter((s) => s < until)].sort((a, b) => a - b);
}

/** The boards, the oil on them, the gutters, the pins, the pocket's mark and the metres. */
function Boards({ oil }: { oil: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = across(HALF_M);
  const tall = 2 * HALF_M * LANE.wide;
  const [end, dry] = [alongLane(LANE_M), alongLane(oil)];
  const w = (key: string) => t(`experiments.bowlinghook.play.${key}`);
  return (
    <g>
      <rect
        x={LANE.left}
        y={top}
        width={end - LANE.left}
        height={tall}
        style={{ fill: "var(--bg-surface)" }}
        stroke="currentColor"
      />
      <rect x={LANE.left} y={top} width={dry - LANE.left} height={tall} fill={hue(OIL_HUE)} fillOpacity={0.22} />
      {[top - 7, top + tall].map((y) => (
        <rect key={y} x={LANE.left} y={y} width={end - LANE.left} height={7} className="fill-current" opacity={0.35} />
      ))}
      {dry - LANE.left >= NAMED && (
        <text x={(LANE.left + dry) / 2} y={18} fontSize={16} textAnchor="middle" className="fill-current">
          {w("oil_name")}
        </text>
      )}
      {end - dry >= NAMED && (
        <text x={(dry + end) / 2} y={18} fontSize={16} textAnchor="middle" className="fill-current">
          {w("dry_name")}
        </text>
      )}
      <rect
        x={end - 5}
        y={across(-POCKET_M[0])}
        width={5}
        height={(POCKET_M[1] - POCKET_M[0]) * LANE.wide}
        fill={hue(PUSH_HUE)}
      />
      {PINS.map((pin) => (
        <circle
          key={`${pin.x} ${pin.y}`}
          cx={end + 6 + pin.x * LANE.long}
          cy={across(pin.y)}
          r={4}
          style={{ fill: "var(--bg-surface)" }}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      {[...MARKS, LANE_M].map((x) => (
        <g key={x}>
          <line x1={alongLane(x)} y1={top + tall + 7} x2={alongLane(x)} y2={top + tall + 13} stroke="currentColor" />
          <text x={alongLane(x)} y={top + tall + 28} fontSize={15} textAnchor="middle" className="fill-current">
            {`${formatNumber(x, x === LANE_M ? 1 : 0, locale)}${x === LANE_M ? " m" : ""}`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The lane from above, the pins at the right: the ball's way so far, the straight line it was sent along, and the push
 * of the lane on the ball as an arrow, five times as long on dry boards as on oil and always the same way.
 */
export function LaneView({ thrown, legs, t }: { thrown: Throw; legs: readonly Leg[]; t: number }) {
  const { t: words } = useTranslation();
  const hue = useChartHue();
  const until = Math.min(t, endS(legs));
  const now = place(legs, until);
  const leg = legAt(legs, until);
  const way = moments(legs, until, 60)
    .map((s) => place(legs, s))
    .map((p) => `${alongLane(p.x_m).toFixed(1)},${across(p.y_m).toFixed(1)}`)
    .join(" ");
  // Straight on as it was sent, to the pins or the right edge.
  const slope = Math.tan((thrown.aim_deg * Math.PI) / 180);
  const straight = slope * LANE_M > HALF_M ? HALF_M / slope : LANE_M;
  const pushes = Math.hypot(leg.ax_m_s2, leg.ay_m_s2);
  const long = PUSH[leg.surface];
  const [cx, cy] = [alongLane(now.x_m), across(now.y_m)];
  return (
    <svg
      viewBox={`0 0 ${LANE.width} ${LANE.height}`}
      role="img"
      aria-label={words("experiments.bowlinghook.view_lane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="bowlinghook-push"
          viewBox="0 0 8 8"
          refX={5}
          refY={4}
          markerWidth={8}
          markerHeight={8}
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PUSH_HUE)} />
        </marker>
      </defs>
      <Boards oil={thrown.oil_m} />
      <line
        x1={alongLane(0)}
        y1={across(0)}
        x2={alongLane(straight)}
        y2={across(-slope * straight)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <polyline points={way} fill="none" stroke={hue(BALL_HUE)} strokeWidth={3} />
      <circle
        cx={cx}
        cy={cy}
        r={RADIUS_M * LANE.wide}
        style={{ fill: "var(--bg-surface)" }}
        stroke={hue(BALL_HUE)}
        strokeWidth={3}
      />
      {pushes > 0 && (
        <line
          x1={cx}
          y1={cy}
          x2={cx + (long * leg.ax_m_s2) / pushes}
          y2={cy - (long * leg.ay_m_s2) / pushes}
          stroke={hue(PUSH_HUE)}
          strokeWidth={3}
          markerEnd="url(#bowlinghook-push)"
        />
      )}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 150, top: 28 };

/**
 * How far the ball has turned from the way it was sent, over the way down the lane: on this lane, on one dry from the
 * start and on one all oil. A line ends where its ball does, at the pins or over the edge.
 */
export function TurnChart({ thrown, legs, t }: { thrown: Throw; legs: readonly Leg[]; t: number }) {
  const { t: words } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => words(`experiments.bowlinghook.chart.${key}`);
  const lines = [
    { key: "this", hue: BALL_HUE, dash: undefined, width: 3, of: legs },
    { key: "dry", hue: PUSH_HUE, dash: "5 3", width: 1.6, of: courseOf({ ...thrown, oil_m: 0 }) },
    { key: "oiled", hue: OIL_HUE, dash: "2 3", width: 1.6, of: courseOf({ ...thrown, oil_m: LANE_M }) },
  ];
  const turnsTo = (of: readonly Leg[]) => turnedDeg(place(of, endS(of)), thrown);
  // At least a degree, or a ball that does not turn at all would fill the chart with its last bit.
  const high = Math.max(1, ...lines.map((line) => turnsTo(line.of)));
  const x = (m: number) => CHART.left + (m / LANE_M) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - (deg / high) * (CHART.base - CHART.top);
  const spot = (of: readonly Leg[], s: number) => {
    const p = place(of, s);
    return [x(p.x_m), y(turnedDeg(p, thrown))] as const;
  };
  const [nowX, nowY] = spot(legs, Math.min(t, endS(legs)));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={words("experiments.bowlinghook.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={x(thrown.oil_m) - CHART.left}
        height={CHART.base - CHART.top}
        fill={hue(OIL_HUE)}
        fillOpacity={0.14}
      />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[...lines].reverse().map((line) => (
        <polyline
          key={line.key}
          points={moments(line.of, endS(line.of), 60)
            .map((s) => spot(line.of, s).map((v) => v.toFixed(1)))
            .join(" ")}
          fill="none"
          stroke={hue(line.hue)}
          strokeWidth={line.width}
          strokeDasharray={line.dash}
        />
      ))}
      <circle cx={nowX} cy={nowY} r={4} fill={hue(BALL_HUE)} />
      {lines.map((line, i) => (
        <g key={line.key}>
          <line
            x1={CHART.left + 92 * i}
            y1={11}
            x2={CHART.left + 92 * i + 14}
            y2={11}
            stroke={hue(line.hue)}
            strokeWidth={line.width}
            strokeDasharray={line.dash}
          />
          <text x={CHART.left + 92 * i + 18} y={14} fontSize={9} className="fill-current">
            {c(line.key)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 6} y={CHART.top + 5} fontSize={9} textAnchor="end" className="fill-current">
        {`${formatNumber(high, 1, locale)}°`}
      </text>
      <text x={CHART.left - 6} y={CHART.base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0°
      </text>
      {MARKS.map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {`${m}${m === 0 ? " m" : ""}`}
        </text>
      ))}
    </svg>
  );
}

/** The trick's drawing in its own units: three pictures side by side; the push's way for a ball turned half sideways. */
const TRICK = { width: 330, height: 116, panel: 110, y: 58, r: 16 };
const STAGES = [
  { key: "oil", turned: 6, push: 10 },
  { key: "dry", turned: 18, push: 40 },
  { key: "rolling", turned: 30, push: 0 },
] as const;

/**
 * The trick in three moments, from above, the ball running to the right: on oil a weak push back and to the left, on
 * dry boards the same way and strong, rolling none; the turning is drawn far larger than it is.
 */
export function TrickView() {
  const { t: words } = useTranslation();
  const hue = useChartHue();
  const { panel, y, r } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={words("experiments.bowlinghook.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {(
          [
            ["way", BALL_HUE],
            ["shove", PUSH_HUE],
          ] as const
        ).map(([name, colour]) => (
          <marker
            key={name}
            id={`bowlinghook-${name}`}
            viewBox="0 0 8 8"
            refX={5}
            refY={4}
            markerWidth={8}
            markerHeight={8}
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={hue(colour)} />
          </marker>
        ))}
      </defs>
      {STAGES.map((stage, i) => {
        const cx = panel * i + panel / 2;
        const way = (stage.turned * Math.PI) / 180;
        // Back and to the left, as the page's throw is pushed: 28 degrees off straight back.
        const back = (28 * Math.PI) / 180;
        return (
          <g key={stage.key}>
            <circle
              cx={cx}
              cy={y}
              r={r}
              style={{ fill: "var(--bg-surface)" }}
              stroke="currentColor"
              strokeWidth={1.5}
            />
            <line
              x1={cx + r * Math.cos(way)}
              y1={y - r * Math.sin(way)}
              x2={cx + 46 * Math.cos(way)}
              y2={y - 46 * Math.sin(way)}
              stroke={hue(BALL_HUE)}
              strokeWidth={3}
              markerEnd="url(#bowlinghook-way)"
            />
            {stage.push > 0 && (
              <line
                x1={cx}
                y1={y}
                x2={cx - stage.push * Math.cos(back)}
                y2={y - stage.push * Math.sin(back)}
                stroke={hue(PUSH_HUE)}
                strokeWidth={3}
                markerEnd="url(#bowlinghook-shove)"
              />
            )}
            <text x={cx} y={TRICK.height - 12} fontSize={10} textAnchor="middle" className="fill-current">
              {words(`experiments.bowlinghook.trick.${stage.key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
