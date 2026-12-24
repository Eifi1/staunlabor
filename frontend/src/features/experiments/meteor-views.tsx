/**
 * The drawings of the shooting star's page: `SkyView`, `WearChart`, `EnergyChart`.
 *
 * The page holds the state and the play, `meteor-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/meteor.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STEPS, tnt, type MeteorFigures, type Path } from "./simulate/meteor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The sky in its own units: the ground's line, units a kilometre, where the light ends, the axis' edge. */
const SKY = { width: 560, height: 300, ground: 284, perKm: 1.85, end: 300, axis: 58 } as const;
/** The trail's half width where it is brightest, and the faintest share of that light still drawn. */
const TRAIL = { half: 5, least: 0.003 } as const;
/** What is left of the body, drawn large in the corner. */
const BODY = { x: 520, y: 32, r: 20 } as const;
/** The night, the ground, the trail, the body and the words, the same in both appearances. */
const PAINT = { night: "#0b1020", ground: "#26304a", trail: "#ffe3a3", body: "#c9a27a", words: "#e8ebf5" } as const;
const TICKS_KM = [0, 50, 100] as const;

const LIGHT_HUE = 1;
const MASS_HUE = 0;
const SPEEDS_KM_S = [11, 20, 40, 59, 72] as const;

/** Where a body is `t` seconds after the path's start: the step it has done and the share of the next, as one number. */
function stepAt(way: Path, t: number): number {
  if (t >= way.time_s[STEPS]) return STEPS;
  const next = Math.max(
    1,
    way.time_s.findIndex((time) => time > t),
  );
  const [from, to] = [way.time_s[next - 1], way.time_s[next]];
  return next - 1 + Math.max(0, (t - from) / (to - from));
}

/** One of the path's quantities between two steps. */
function between(values: number[], step: number): number {
  const k = Math.min(STEPS - 1, Math.floor(step));
  return values[k] + (step - k) * (values[k + 1] - values[k]);
}

/**
 * The night sky from the side, as high as wide: the straight path down to where the light ends, its trail as wide
 * as it is bright up to the moment shown, the greatest light and the end with their heights, and in the corner the
 * body itself, drawn large, with the share of its mass that is left.
 */
export function SkyView({
  way,
  shown,
  angleDeg,
  time,
}: {
  way: Path;
  shown: MeteorFigures;
  angleDeg: number;
  /** Seconds since the path's start, 180 km up. */
  time: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.meteor.sky.${key}`, o);
  const steep = (angleDeg * Math.PI) / 180;
  const y = (h: number) => SKY.ground - (h / 1000) * SKY.perKm;
  const x = (h: number) => SKY.end - (((h - shown.end_m) / 1000) * SKY.perKm) / Math.tan(steep);
  const km = (h: number) => formatNumber(h / 1000, 0, locale);

  const now = stepAt(way, time);
  const first = way.light_w.findIndex((light) => light >= TRAIL.least * shown.peak_w);
  const steps = Array.from({ length: Math.max(0, Math.floor(now) - first + 1) }, (_, i) => first + i);
  if (now > first) steps.push(now);
  /** The trail's edge on one side of the path. */
  const edge = (side: 1 | -1) =>
    steps.map((step) => {
      const h = between(way.height_m, step);
      const half = side * TRAIL.half * Math.sqrt(between(way.light_w, step) / shown.peak_w);
      return `${(x(h) + half * Math.sin(steep)).toFixed(1)},${(y(h) - half * Math.cos(steep)).toFixed(1)}`;
    });
  const here = between(way.height_m, now);
  const mass = between(way.mass_left, now);
  const share = formatNumber(100 * mass, mass < 0.01 ? 1 : 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.meteor.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={SKY.axis} y={0} width={SKY.width - SKY.axis} height={SKY.height} />
      </clipPath>
      <rect width={SKY.width} height={SKY.height} fill={PAINT.night} />
      <rect y={SKY.ground} width={SKY.width} height={SKY.height - SKY.ground} fill={PAINT.ground} />
      {TICKS_KM.map((tick) => (
        <g key={tick}>
          <line x1={50} y1={y(tick * 1000)} x2={56} y2={y(tick * 1000)} stroke={PAINT.words} />
          <text x={46} y={y(tick * 1000) + (tick === 0 ? -1 : 4)} fontSize={12} textAnchor="end" fill={PAINT.words}>
            {tick === 0 ? "0" : `${formatNumber(tick, 0, locale)} km`}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clip})`}>
        <line
          x1={x(way.height_m[0])}
          y1={y(way.height_m[0])}
          x2={x(shown.end_m)}
          y2={y(shown.end_m)}
          stroke={PAINT.words}
          strokeOpacity={0.35}
          strokeDasharray="3 4"
        />
        <polygon points={[...edge(1), ...edge(-1).reverse()].join(" ")} fill={PAINT.trail} />
        {now < STEPS && <circle cx={x(here)} cy={y(here)} r={3.5} fill={PAINT.words} />}
      </g>
      <text x={x(shown.peak_m) + 10} y={y(shown.peak_m) - 8} fontSize={12} fill={PAINT.words}>
        {s("brightest", { km: km(shown.peak_m) })}
      </text>
      <text x={SKY.end + 10} y={y(shown.end_m) + 6} fontSize={12} fill={PAINT.words}>
        {s(shown.burnt ? "gone" : "dark", { km: km(shown.end_m) })}
      </text>
      <circle cx={BODY.x} cy={BODY.y} r={BODY.r} fill="none" stroke={PAINT.words} strokeDasharray="2 3" />
      <circle cx={BODY.x} cy={BODY.y} r={BODY.r * Math.cbrt(mass)} fill={PAINT.body} />
      <text x={BODY.x} y={BODY.y + BODY.r + 15} fontSize={12} textAnchor="middle" fill={PAINT.words}>
        {`${share} %`}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 38, right: 308, base: 146, top: 30 } as const;
/** How far above the bright stretch the chart begins, m. */
const BEFORE_M = 8000;

/** The light, as a share of its greatest, and the mass left, over the way down through the bright stretch, with a
 *  line where the body is now. */
export function WearChart({ way, shown, time }: { way: Path; shown: MeteorFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.meteor.chart.${key}`);
  const from = shown.stretch.from_m + BEFORE_M;
  const x = (h: number) => CHART.left + ((from - h) / (from - shown.end_m)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curve = (values: number[], whole: number) =>
    way.height_m
      .map((h, i) => ({ h, share: values[i] / whole }))
      .filter(({ h }) => h <= from)
      .map(({ h, share }) => `${x(h).toFixed(1)},${y(Math.min(1, share)).toFixed(1)}`)
      .join(" ");
  const here = between(way.height_m, stepAt(way, time));
  const km = (h: number) => `${formatNumber(h / 1000, 0, locale)} km`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.meteor.view_wear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {here <= from && (
        <line x1={x(here)} y1={CHART.top} x2={x(here)} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      )}
      <polyline points={curve(way.mass_left, 1)} fill="none" stroke={hue(MASS_HUE)} strokeWidth={2} />
      <polyline points={curve(way.light_w, shown.peak_w)} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={2} />
      {(["light", "mass"] as const).map((key, i) => (
        <g key={key}>
          <line
            x1={CHART.left + i * 130}
            y1={12}
            x2={CHART.left + i * 130 + 14}
            y2={12}
            stroke={hue(key === "light" ? LIGHT_HUE : MASS_HUE)}
            strokeWidth={3}
          />
          <text x={CHART.left + i * 130 + 19} y={15.5} fontSize={10} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={10} textAnchor="end" className="fill-current">
        100 %
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left} y={CHART.base + 14} fontSize={10} className="fill-current">
        {km(from)}
      </text>
      <text x={CHART.right} y={CHART.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {km(shown.end_m)}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 14}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("height")}
      </text>
    </svg>
  );
}

/** What a body carries at five speeds, as a multiple of its own mass in TNT: twice as fast is four times as much. */
export function EnergyChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = tnt(SPEEDS_KM_S[SPEEDS_KM_S.length - 1]);
  const wide = (CHART.right - CHART.left) / SPEEDS_KM_S.length;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.meteor.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {SPEEDS_KM_S.map((speed, i) => {
        const times = tnt(speed);
        const tall = (times / most) * (CHART.base - CHART.top);
        const middle = CHART.left + (i + 0.5) * wide;
        return (
          <g key={speed}>
            <rect x={middle - 14} y={CHART.base - tall} width={28} height={tall} fill={hue(LIGHT_HUE)} />
            <text x={middle} y={CHART.base - tall - 4} fontSize={10} textAnchor="middle" className="fill-current">
              {`${formatNumber(times, 0, locale)}×`}
            </text>
            <text x={middle} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
              {formatNumber(speed, 0, locale)}
            </text>
          </g>
        );
      })}
      <text x={CHART.right} y={CHART.base + 26} fontSize={10} textAnchor="end" className="fill-current">
        km/s
      </text>
    </svg>
  );
}
