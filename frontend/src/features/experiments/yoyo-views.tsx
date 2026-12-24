/**
 * The drawings of the pulled reel's page: `ReelView`, `WayChart`, `LineView`.
 *
 * Apart from `yoyo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `yoyo-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/yoyo.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, RIM_M, type Setup, type YoyoFigures } from "./simulate/yoyo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the floor's height, where the reel starts, units a metre. */
const SCENE = { width: 560, height: 260, floor: 206, start: 230, perM: 400 };
/** The thread as far as the hand, the arrow of the pull beyond it (and more of it a newton), the marks' spacing. */
const THREAD = { hand: 120, arrow: 12, perN: 2, mark: 24 };
/** The arrow under the floor: how long it is, whatever the reel's pace. */
const WAY_LONG = 44;
const THREAD_HUE = 4;
const LINE_HUE = 1;
const SPOKES = [0, 45, 90, 135];

/** The reel's hub, its two rims seen as one, and its spokes, one of them coloured, turned by `turned` degrees clockwise. */
function Reel({ cx, cy, rim, hub, turned }: { cx: number; cy: number; rim: number; hub: number; turned: number }) {
  const hue = useChartHue();
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={rim}
        className="fill-current"
        fillOpacity={0.1}
        stroke="currentColor"
        strokeWidth={3}
      />
      <g transform={`rotate(${turned.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})`}>
        {SPOKES.map((deg) => (
          <line
            key={deg}
            x1={cx - rim}
            y1={cy}
            x2={cx + rim}
            y2={cy}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeWidth={1.5}
            transform={`rotate(${deg} ${cx.toFixed(2)} ${cy.toFixed(2)})`}
          />
        ))}
        <line x1={cx} y1={cy} x2={cx + rim} y2={cy} stroke={hue(LINE_HUE)} strokeWidth={4} />
      </g>
      <circle
        cx={cx}
        cy={cy}
        r={hub}
        fill={hue(THREAD_HUE)}
        fillOpacity={0.55}
        stroke={hue(THREAD_HUE)}
        strokeWidth={2}
      />
    </g>
  );
}

/** An arrow from one point to another, its head drawn at the second. */
function Arrow({ from, to, color }: { from: [number, number]; to: [number, number]; color: string }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const [bx, by] = [to[0] - 9 * ux, to[1] - 9 * uy];
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} stroke={color} strokeWidth={3} />
      <path d={`M${to[0]},${to[1]} L${bx - 5 * uy},${by + 5 * ux} L${bx + 5 * uy},${by - 5 * ux} Z`} fill={color} />
    </g>
  );
}

/** The thread's line drawn on, dashed, from where it leaves the hub back to the floor, and a ring where it meets it. */
function LineOn({ x, y, angle, floor }: { x: number; y: number; angle: number; floor: number }) {
  const hue = useChartHue();
  const down = angle > 0 ? (floor - y) / Math.sin(angle) : Infinity;
  // A flat thread's line runs out of the drawing before it meets the floor.
  const edge = Math.cos(angle) > 1e-9 ? (x - 4) / Math.cos(angle) : Infinity;
  const long = Math.min(down, edge);
  const [ex, ey] = [x - long * Math.cos(angle), y + long * Math.sin(angle)];
  return (
    <g>
      <line x1={x} y1={y} x2={ex} y2={ey} stroke={hue(LINE_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      {down <= edge && <circle cx={ex} cy={floor} r={5} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.5} />}
    </g>
  );
}

/**
 * The reel on the floor `seconds` after the pull began: the thread from its hub to the hand on the
 * right, with marks that run with it, the pull as an arrow, the thread's line drawn on to the floor,
 * a triangle where the reel stands, and, once it moves, an arrow for the way it goes.
 */
export function ReelView({ setup, shown, seconds }: { setup: Setup; shown: YoyoFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { floor, perM } = SCENE;
  const angle = (setup.angle_deg * Math.PI) / 180;
  const half = (seconds * seconds) / 2;
  const rim = RIM_M * perM;
  const hub = setup.hub_m * perM;
  const [cx, cy] = [SCENE.start + shown.accel_m_s2 * half * perM, floor - rim];
  const [tx, ty] = [cx + hub * Math.sin(angle), cy + hub * Math.cos(angle)];
  const along = (long: number): [number, number] => [tx + long * Math.cos(angle), ty - long * Math.sin(angle)];
  const letOut = shown.spin_rad_s2 * half * hub;
  const first = ((letOut % THREAD.mark) + THREAD.mark) % THREAD.mark;
  const marks = Array.from({ length: THREAD.hand / THREAD.mark }, (_, k) => along(first + k * THREAD.mark));
  const [hx, hy] = along(THREAD.hand);
  const way = shown.way === "away" ? -WAY_LONG : WAY_LONG;
  const word = (key: string) => t(`experiments.yoyo.view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.yoyo.view_reel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={floor} x2={SCENE.width} y2={floor} stroke="currentColor" strokeWidth={2} />
      <line x1={SCENE.start} y1={floor} x2={SCENE.start} y2={floor + 8} stroke="currentColor" strokeOpacity={0.6} />
      <Reel cx={cx} cy={cy} rim={rim} hub={hub} turned={(-shown.spin_rad_s2 * half * 180) / Math.PI} />
      <LineOn x={tx} y={ty} angle={angle} floor={floor} />
      <line x1={tx} y1={ty} x2={hx} y2={hy} stroke={hue(THREAD_HUE)} strokeWidth={2.5} />
      {marks.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={3} fill={hue(THREAD_HUE)} />
      ))}
      <Arrow
        from={[hx, hy]}
        to={along(THREAD.hand + THREAD.arrow + THREAD.perN * setup.pull_n)}
        color={hue(THREAD_HUE)}
      />
      <circle cx={hx} cy={hy} r={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <path d={`M${cx},${floor + 3} l-6,11 h12 Z`} className="fill-current" />
      {seconds > 0 && shown.way !== "still" && (
        <Arrow from={[cx, floor + 24]} to={[cx + way, floor + 24]} color={hue(LINE_HUE)} />
      )}
      <text x={SCENE.width - 10} y={22} fontSize={13} textAnchor="end" className="fill-current">
        {`${word("angle")} ${formatNumber(setup.angle_deg, 1, locale)}°`}
      </text>
      <text x={8} y={SCENE.height - 8} fontSize={13} className="fill-current">
        {`← ${word("away")}`}
      </text>
      <text x={SCENE.width - 8} y={SCENE.height - 8} fontSize={13} textAnchor="end" className="fill-current">
        {`${word("toward")} →`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 184, left: 38, right: 306, top: 24, base: 156 };

/** The reel's acceleration over the thread's angle, for this hub, pull and floor: above the line it comes, below it
 *  goes; a short dashed line at the turning angle, a dot for the angle chosen, once the reel is `pulled`:
 *  before that it would tell the reader who is to guess. */
export function WayChart({ setup, shown, pulled }: { setup: Setup; shown: YoyoFigures; pulled: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { hub_m, pull_n, grip } = setup;
  const curve = useMemo(
    () => Array.from({ length: 91 }, (_, deg) => figures({ angle_deg: deg, hub_m, pull_n, grip }).accel_m_s2),
    [hub_m, pull_n, grip],
  );
  const most = 1.1 * Math.max(...curve.map(Math.abs));
  const middle = (CHART.top + CHART.base) / 2;
  const x = (deg: number) => CHART.left + (deg / 90) * (CHART.right - CHART.left);
  const y = (a: number) => middle - (a / most) * (middle - CHART.top);
  const word = (key: string) => t(`experiments.yoyo.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.yoyo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" />
      <line
        x1={x(shown.turning_deg)}
        y1={middle - 16}
        x2={x(shown.turning_deg)}
        y2={middle + 16}
        stroke={hue(LINE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <polyline
        points={curve.map((a, deg) => `${x(deg).toFixed(1)},${y(a).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(THREAD_HUE)}
        strokeWidth={2}
      />
      {pulled && <circle cx={x(setup.angle_deg)} cy={y(shown.accel_m_s2)} r={4.5} fill={hue(THREAD_HUE)} />}
      <g fontSize={9} className="fill-current">
        <text x={4} y={12}>
          {word("up")}
        </text>
        <text x={CHART.left - 4} y={CHART.top + 7} textAnchor="end">
          {formatNumber(most, 2, locale)}
        </text>
        <text x={CHART.left - 4} y={middle + 3} textAnchor="end">
          0
        </text>
        <text x={CHART.right} y={CHART.top + 7} textAnchor="end">
          {word("toward")}
        </text>
        <text x={CHART.left + 5} y={CHART.base - 2}>
          {word("away")}
        </text>
        {[0, 30, 60, 90].map((deg) => (
          <text key={deg} x={x(deg)} y={CHART.base + 11} textAnchor="middle">
            {`${deg}°`}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {word("along")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units, and its three pulls on a hub half the rim: flat, turning, steep. */
const TRICK = { width: 330, height: 158, floor: 116, perM: 360, thread: 46, hub_m: 0.05 };
const PULLS = [
  { key: "toward", angle_deg: 30, cx: 56 },
  { key: "still", angle_deg: 60, cx: 165 },
  { key: "away", angle_deg: 80, cx: 270 },
] as const;

/** Why the angle decides: three pulls, each thread's line drawn on to the floor, where it meets it behind the
 *  reel's foot, right on it, or before it. */
export function LineView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { floor, perM } = TRICK;
  const rim = RIM_M * perM;
  const hub = TRICK.hub_m * perM;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.yoyo.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={floor} x2={TRICK.width} y2={floor} stroke="currentColor" strokeWidth={1.5} />
      {PULLS.map(({ key, angle_deg, cx }) => {
        const angle = (angle_deg * Math.PI) / 180;
        const [x, y] = [cx + hub * Math.sin(angle), floor - rim + hub * Math.cos(angle)];
        const to: [number, number] = [x + TRICK.thread * Math.cos(angle), y - TRICK.thread * Math.sin(angle)];
        return (
          <g key={key}>
            <Reel cx={cx} cy={floor - rim} rim={rim} hub={hub} turned={-30} />
            <LineOn x={x} y={y} angle={angle} floor={floor} />
            <Arrow from={[x, y]} to={to} color={hue(THREAD_HUE)} />
            <path d={`M${cx},${floor + 3} l-4,7 h8 Z`} className="fill-current" />
            <text x={cx} y={floor + 24} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.yoyo.line.${key}`)}
            </text>
            <text x={cx} y={floor + 37} fontSize={10} textAnchor="middle" className="fill-current">
              {`${angle_deg}°`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
