/**
 * The drawings of the page of the three moons in step: `MoonsView`, `AngleChart`, `PlacesChart`.
 *
 * Apart from `moonresonance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `moonresonance-sections.tsx` the text below it. Every angle drawn is the port's (`simulate/moonresonance.ts`);
 * Jupiter and the orbits are to scale, the moons are not.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { angles, run, RUN_DAYS, SAMPLE_DAYS, sky, type Sky, type Track } from "./simulate/moonresonance";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the picture shows: every lap, or the moons only as they stand at every second meeting of Io and Europa. */
export type Pace = "laps" | "years";

/** The places of the palette: Io and Europa's meeting place, Europa and Ganymede's. */
const INNER_HUE = 1;
const OUTER_HUE = 0;

/** The frame, Jupiter's place, and in its units: Jupiter and the orbits at 1 to 6488 km, the lines and the arc. */
const SCENE = { width: 460, height: 424, x: 230, y: 204, jupiter: 11, line: 172, arc: 34 };
const MOONS = [
  { key: "io", orbit: 65, r: 6, fill: "#e8c84a" },
  { key: "europa", orbit: 103.4, r: 6, fill: "#d9d2c3" },
  { key: "ganymede", orbit: 165, r: 8, fill: "#9a8f84" },
] as const;

/** From Jupiter `reach` out in the direction `deg`, counted against the clock from the right. */
function ray(deg: number, reach: number): readonly [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [SCENE.x + reach * Math.cos(angle), SCENE.y - reach * Math.sin(angle)];
}

const whole = (deg: number) => deg - 360 * Math.floor(deg / 360);

/** The arc from the first meeting place to the second, against the clock. */
function arcPath(from: number, turn: number): string {
  const [x1, y1] = ray(from, SCENE.arc);
  const [x2, y2] = ray(from + turn, SCENE.arc);
  const sizes = `${SCENE.arc},${SCENE.arc} 0 ${turn > 180 ? 1 : 0} 0`;
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${sizes} ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

/** How far over or under its moon a name stands, on the side away from Jupiter: side by side, two names of moons in line met. */
const nameY = (y: number, r: number) => (y > SCENE.y ? y + r + 15 : y - r - 5);

/** Jupiter from above, the three moons with their names, the lines to the two meeting places and the angle between them. */
export function MoonsView({ now, day, pace }: { now: Sky; day: number; pace: Pace }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string, value?: number) =>
    t(`experiments.moonresonance.scene.${key}`, value === undefined ? {} : { value: formatNumber(value, 0, locale) });
  const angle = whole(now.angle);
  const at = pace === "laps" ? now : { io: now.inner, europa: now.inner, ganymede: now.onlooker };
  const lines = [
    { key: "inner", deg: now.inner, colour: hue(INNER_HUE), x: 12 },
    { key: "outer", deg: now.outer, colour: hue(OUTER_HUE), x: 236 },
  ];
  const halo = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.moonresonance.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MOONS.map(({ key, orbit }) => (
        <circle
          key={key}
          cx={SCENE.x}
          cy={SCENE.y}
          r={orbit}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeWidth={1.2}
        />
      ))}
      {lines.map(({ key, deg, colour, x }) => {
        const [x2, y2] = ray(deg, SCENE.line);
        return (
          <g key={key}>
            <line x1={SCENE.x} y1={SCENE.y} x2={x2} y2={y2} stroke={colour} strokeWidth={4} strokeLinecap="round" />
            <line x1={x} y1={409} x2={x + 20} y2={409} stroke={colour} strokeWidth={4} strokeLinecap="round" />
            <text x={x + 28} y={414} fontSize={14.5} className="fill-current">
              {word(key)}
            </text>
          </g>
        );
      })}
      <path d={arcPath(now.inner, angle)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <circle cx={SCENE.x} cy={SCENE.y} r={SCENE.jupiter} fill="#d8a066" stroke="currentColor" />
      {MOONS.map(({ key, orbit, r, fill }) => {
        const [x, y] = ray(at[key], orbit);
        return (
          <g key={key}>
            <circle cx={x} cy={y} r={r} fill={fill} stroke="currentColor" strokeWidth={1.5} />
            <text x={x} y={nameY(y, r)} fontSize={14} textAnchor="middle" className="fill-current" {...halo}>
              {t(`experiments.moonresonance.moons.${key}`)}
            </text>
          </g>
        );
      })}
      <text x={12} y={24} fontSize={15} className="fill-current">
        {word("day", Math.floor(day + 1e-9))}
      </text>
      <text x={SCENE.width - 12} y={24} fontSize={15} textAnchor="end" className="fill-current">
        {word("angle", angle)}
      </text>
    </svg>
  );
}

/** The two charts' frame and the box of their curves. */
const CHART = { width: 360, height: 196, left: 46, right: 344, top: 28, low: 158 };

/** A chart's frame: the ticks of both axes, the upright axis's word above it, the other's below. */
function ChartFrame({
  label,
  axis,
  below,
  xs,
  ys,
  children,
}: {
  label: string;
  axis: string;
  below: string;
  xs: readonly { at: number; text: string }[];
  ys: readonly { at: number; text: string }[];
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {axis}
      </text>
      {ys.map(({ at, text }) => (
        <g key={text}>
          <line x1={CHART.left} y1={at} x2={CHART.right} y2={at} stroke="currentColor" strokeOpacity={0.3} />
          <text x={CHART.left - 6} y={at + 4} fontSize={11.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {xs.map(({ at, text }) => (
        <text key={text} x={at} y={CHART.low + 16} fontSize={11.5} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 6}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {below}
      </text>
      {children}
    </svg>
  );
}

/** The angle's chart: a day and an angle of 0 to 360° on it. */
const angleX = (day: number) => CHART.left + (day / RUN_DAYS) * (CHART.right - CHART.left);
const angleY = (deg: number) => CHART.low - (deg / 360) * (CHART.low - CHART.top);

/** The curve of the angle within one turn: it leaves at the top and comes back at the bottom, a new stroke each time. */
function anglePath(all: readonly number[]): string {
  let turn = Number.NaN;
  return all
    .map((deg, k) => {
      const here = Math.floor(deg / 360);
      const pen = here === turn ? "L" : "M";
      turn = here;
      return `${pen}${angleX(k * SAMPLE_DAYS).toFixed(1)},${angleY(whole(deg)).toFixed(1)}`;
    })
    .join(" ");
}

/** The angle between the two meeting places over the twelve years, with the present day. */
export function AngleChart({ track, day }: { track: Track; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const path = useMemo(() => anglePath(angles(track)), [track]);
  const now = whole(sky(track, day).angle);
  return (
    <ChartFrame
      label={t("experiments.moonresonance.view_angle")}
      axis={t("experiments.moonresonance.angle.axis")}
      below={t("experiments.moonresonance.angle.years")}
      xs={[0, 3, 6, 9, 12].map((years) => ({ at: angleX(years * 365), text: formatNumber(years, 0, locale) }))}
      ys={[0, 90, 180, 270, 360].map((deg) => ({ at: angleY(deg), text: `${formatNumber(deg, 0, locale)}°` }))}
    >
      <line x1={angleX(day)} y1={CHART.top} x2={angleX(day)} y2={CHART.low} stroke="currentColor" strokeWidth={1.5} />
      <path d={path} fill="none" stroke={hue(2)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={angleX(day)} cy={angleY(now)} r={4.5} fill={hue(2)} stroke="currentColor" />
    </ChartFrame>
  );
}

/** The days "The trick" shows, a little more than one turn of the meeting places. */
const PLACES_DAYS = 500;

/** In which direction the two meeting places lie, day by day, with the moons in step. */
export function PlacesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const days = useMemo(() => {
    const track = run({ ahead_deg: 0, longer_percent: 0, pull: true });
    return Array.from({ length: PLACES_DAYS / SAMPLE_DAYS + 1 }, (_, k) => sky(track, k * SAMPLE_DAYS));
  }, []);
  const x = (day: number) => CHART.left + (day / PLACES_DAYS) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.top + ((180 - deg) / 560) * (CHART.low - CHART.top);
  const line = (key: "inner" | "outer") =>
    days.map((now, k) => `${x(k * SAMPLE_DAYS).toFixed(1)},${y(now[key]).toFixed(1)}`).join(" ");
  return (
    <ChartFrame
      label={t("experiments.moonresonance.view_places")}
      axis={t("experiments.moonresonance.places.axis")}
      below={t("experiments.moonresonance.places.days")}
      xs={[0, 100, 200, 300, 400, 500].map((day) => ({ at: x(day), text: formatNumber(day, 0, locale) }))}
      ys={[180, 0, -180, -360].map((deg) => ({ at: y(deg), text: `${formatNumber(deg, 0, locale)}°` }))}
    >
      <polyline points={line("outer")} fill="none" stroke={hue(OUTER_HUE)} strokeWidth={3} />
      <polyline points={line("inner")} fill="none" stroke={hue(INNER_HUE)} strokeWidth={3} />
      <text x={CHART.right - 2} y={y(180) + 18} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.moonresonance.scene.outer")}
      </text>
      <text x={CHART.left + 6} y={y(-360) - 8} fontSize={12} className="fill-current">
        {t("experiments.moonresonance.scene.inner")}
      </text>
    </ChartFrame>
  );
}
