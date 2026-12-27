/**
 * The drawings of the bulging ball's page: `BallView`, `TurnsChart`, `CoreChart`.
 *
 * Apart from `earthbulge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `earthbulge-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/earthbulge.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { coreFor, dayH, figures, PLANETS, type Ball, type BulgeFigures } from "./simulate/earthbulge";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the middle and the radius of the sphere of the same volume. */
const SCENE = { width: 480, height: 300, cx: 240, cy: 152, r: 88 };
/** The degrees between two lines from pole to pole, and the latitudes drawn. */
const MERIDIANS = [0, 45, 90, 135, 180, 225, 270, 315];
const LATITUDES = [-60, -30, 30, 60];
const BALL_HUE = 0;
const EQUATOR_HUE = 1;
const CORE_HUE = 3;

/** The lines from pole to pole on the near side, one of them coloured so that the turning shows. */
function Meridians({ a, c, turned }: { a: number; c: number; turned: number }) {
  const hue = useChartHue();
  const { cx, cy } = SCENE;
  return MERIDIANS.map((deg) => {
    const angle = ((deg + turned) * Math.PI) / 180;
    if (Math.cos(angle) <= 0) return null;
    const across = a * Math.sin(angle);
    const sweep = across > 0 ? 1 : 0;
    return (
      <path
        key={deg}
        d={`M${cx},${cy - c} A${Math.abs(across).toFixed(2)},${c.toFixed(2)} 0 0 ${sweep} ${cx},${cy + c}`}
        fill="none"
        stroke={deg === 0 ? hue(EQUATOR_HUE) : "currentColor"}
        strokeOpacity={deg === 0 ? 1 : 0.5}
        strokeWidth={deg === 0 ? 3 : 1}
      />
    );
  });
}

/**
 * The ball from the side, its axis upright, over the sphere of the same volume (dashed). `magnified`
 * draws its flattening that many times larger; the radii written beside it are the true ones.
 */
export function BallView({
  ball,
  shown,
  turned,
  magnified,
}: {
  ball: Ball;
  shown: BulgeFigures;
  turned: number;
  magnified: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.earthbulge.drawing.${key}`, o);
  const km = (value: number) => `${formatNumber(value, 0, locale)} km`;
  const { cx, cy, r, width, height } = SCENE;
  const flat = shown.flattening * magnified;
  const a = r * (1 - flat) ** (-1 / 3);
  const c = a * (1 - flat);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.earthbulge.view_ball")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={cx} y1={cy - r - 26} x2={cx} y2={cy + c + 16} stroke="currentColor" strokeWidth={2} />
      <ellipse
        cx={cx}
        cy={cy}
        rx={a}
        ry={c}
        fill={hue(BALL_HUE)}
        fillOpacity={shown.holds ? 0.3 : 0.12}
        stroke={hue(BALL_HUE)}
        strokeWidth={2.5}
        strokeDasharray={shown.holds ? undefined : "7 5"}
      />
      {LATITUDES.map((deg) => {
        const half = a * Math.cos((deg * Math.PI) / 180);
        const y = cy - c * Math.sin((deg * Math.PI) / 180);
        return <line key={deg} x1={cx - half} y1={y} x2={cx + half} y2={y} stroke="currentColor" strokeOpacity={0.3} />;
      })}
      <Meridians a={a} c={c} turned={turned} />
      <line x1={cx - a} y1={cy} x2={cx + a} y2={cy} stroke={hue(EQUATOR_HUE)} strokeWidth={2} />
      {ball.core > 0 && <circle cx={cx} cy={cy} r={3 + 13 * Math.sqrt(ball.core)} fill={hue(CORE_HUE)} />}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <text x={10} y={20} fontSize={13} className="fill-current">
        {magnified === 1 ? v("true") : v("magnified", { n: String(magnified) })}
      </text>
      <text x={cx + 8} y={cy - r - 13} fontSize={13} className="fill-current">
        {`${v("pole")} ${km(shown.pole_km)}`}
      </text>
      <text x={cx + a + 8} y={cy - 5} fontSize={13} className="fill-current">
        {v("equator")}
      </text>
      <text x={cx + a + 8} y={cy + 12} fontSize={13} className="fill-current">
        {km(shown.equator_km)}
      </text>
      {!shown.holds && (
        <text x={10} y={height - 10} fontSize={13} className="fill-current">
          {v("last")}
        </text>
      )}
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 178, left: 38, right: 308, base: 142, top: 28 };
const CURVE_POINTS = 80;

/** The spacing of the chart's marks for a span of turns: at most seven of them. */
const stepOf = (span: number) => [1, 2, 5].find((step) => span / step <= 6) ?? 10;

/** The flattening over the turns in 24 hours, up to the last shape there is (ring); the ball now a dot, or, turning
 *  too fast for any shape, a dashed line. */
export function TurnsChart({ ball, shown }: { ball: Ball; shown: BulgeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const limit = shown.limit_flattening;
  const [now, most] = [24 / ball.day_h, 24 / shown.limit_day_h];
  const span = Math.max(now, most) * 1.06;
  const x = (turns: number) => left + (turns / span) * (right - left);
  const y = (flat: number) => base - (flat / limit) * (base - top);
  const curve = Array.from({ length: CURVE_POINTS }, (_, i) => (limit * (i + 1)) / CURVE_POINTS)
    .map((flat) => `${x(24 / dayH(ball, flat)).toFixed(1)},${y(flat).toFixed(1)}`)
    .join(" ");
  const step = stepOf(span);
  const marks = Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.earthbulge.view_turns")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {marks.map((turns) => (
        <g key={turns}>
          <line x1={x(turns)} y1={base} x2={x(turns)} y2={base + 4} stroke="currentColor" />
          <text x={x(turns)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {turns}
          </text>
        </g>
      ))}
      <polyline points={`${left},${base} ${curve}`} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2} />
      <circle cx={x(most)} cy={y(limit)} r={4} fill="var(--bg-surface-2)" stroke={hue(EQUATOR_HUE)} strokeWidth={2} />
      {shown.holds ? (
        <circle cx={x(now)} cy={y(shown.flattening)} r={4.5} fill={hue(BALL_HUE)} />
      ) : (
        <line x1={x(now)} y1={top} x2={x(now)} y2={base} stroke={hue(BALL_HUE)} strokeWidth={2} strokeDasharray="4 3" />
      )}
      <text x={left - 5} y={base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={left - 5} y={top + 3} fontSize={9} textAnchor="end" className="fill-current">
        {`${formatNumber(100 * limit, 0, locale)} %`}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.earthbulge.chart.flattening")}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.earthbulge.chart.turns")}
      </text>
    </svg>
  );
}

/** The most the trick's chart shows, km. */
const MOST_KM = 30;

/** The Earth's bulge over the share of its mass in the middle, at its own day, with the measured one and where the two
 *  meet. */
export function CoreChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const earth = useMemo(() => {
    const { flattening, ...rest } = PLANETS.earth;
    const at = (core: number) => figures({ ...rest, core }).bulge_km;
    const meets = coreFor({ ...rest, core: 0 }, flattening);
    return { bulges: Array.from({ length: 41 }, (_, i) => at(i / 40)), meets, measured: at(meets) };
  }, []);
  const x = (core: number) => left + core * (right - left);
  const y = (km: number) => base - (km / MOST_KM) * (base - top);
  const word = (key: string, km: number) =>
    `${t(`experiments.earthbulge.chart.${key}`)} ${formatNumber(km, 1, locale)} km`;
  const [even, middle] = [earth.bulges[0], earth.bulges[earth.bulges.length - 1]];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.earthbulge.view_core")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line
        x1={left}
        y1={y(earth.measured)}
        x2={right}
        y2={y(earth.measured)}
        stroke={hue(EQUATOR_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <line
        x1={x(earth.meets)}
        y1={y(earth.measured)}
        x2={x(earth.meets)}
        y2={base}
        stroke={hue(CORE_HUE)}
        strokeDasharray="3 3"
      />
      <polyline
        points={earth.bulges.map((km, i) => `${x(i / 40).toFixed(1)},${y(km).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BALL_HUE)}
        strokeWidth={2}
      />
      <circle cx={left} cy={y(even)} r={3.5} fill={hue(BALL_HUE)} />
      <circle cx={right} cy={y(middle)} r={3.5} fill={hue(BALL_HUE)} />
      <circle cx={x(earth.meets)} cy={y(earth.measured)} r={4.5} fill={hue(CORE_HUE)} />
      <text x={left + 8} y={y(even) - 4} fontSize={9} className="fill-current">
        {word("even", even)}
      </text>
      <text x={right} y={y(earth.measured) - 5} fontSize={9} textAnchor="end" className="fill-current">
        {word("measured", earth.measured)}
      </text>
      <text x={right} y={y(middle) + 14} fontSize={9} textAnchor="end" className="fill-current">
        {word("middle", middle)}
      </text>
      <text x={x(earth.meets) + 4} y={base - 5} fontSize={9} className="fill-current">
        {`${formatNumber(100 * earth.meets, 0, locale)} %`}
      </text>
      <text x={left - 5} y={base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={left - 5} y={top + 3} fontSize={9} textAnchor="end" className="fill-current">
        {MOST_KM}
      </text>
      <text x={left} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
        0 %
      </text>
      <text x={right} y={base + 14} fontSize={9} textAnchor="end" className="fill-current">
        100 %
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.earthbulge.chart.bulge")}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.earthbulge.chart.share")}
      </text>
    </svg>
  );
}
