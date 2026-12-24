/**
 * The drawings of the asteroid's page: `SceneView`, `ShiftChart`, `LeadChart`.
 *
 * Apart from `asteroid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `asteroid-sections.tsx` the text below it, and this file the
 * drawings. Every length drawn is the port's (`simulate/asteroid.ts`), the bent way past the earth
 * too; only the asteroid's own dot is far too large.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aheadKm,
  BETA,
  DART_KG,
  EARTH_KM,
  figures,
  flyby,
  type AsteroidFigures,
  type Nudge,
} from "./simulate/asteroid";
import { STAGE, VIEW_FRAME } from "./stage";

const EARTH_HUE = 0;
const ROCK_HUE = 1;

/** The film's length, s: from here on the asteroid has hit or is past. */
export const FILM_S = 3;

type Point = readonly [number, number];
const points = (at: readonly Point[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A delay as a reader would say it, in seconds, minutes, hours or days. */
export function lateText(s: number, locale: string, t: (key: string, o: Record<string, string>) => string): string {
  const [value, unit] =
    s < 120 ? [s, "s"] : s < 7200 ? [s / 60, "min"] : s < 172_800 ? [s / 3600, "h"] : [s / 86_400, "d"];
  return t(`experiments.asteroid.late.${unit}`, { n: formatSig(value, locale, 2) });
}

/** The scene in its own units, the earth right of the middle; an earth radius is drawn at most `radius` long, and
 *  a wide miss shrinks it until the asteroid's way stands `room` over the earth's middle. */
const SCENE = { width: 560, height: 250, cx: 330, cy: 138, radius: 34, room: 104, edge: 12 };
/** The bar that says how long an earth radius is: at least so long. */
const BAR = { least: 20, y: 230 };

/** The scale's bar: 1, 2 or 5 earth radii, or those ten, a hundred, a thousand times. */
function barRadii(perRadius: number): number {
  for (let ten = 1; ; ten *= 10)
    for (const step of [1, 2, 5]) if (step * ten * perRadius >= BAR.least) return step * ten;
}

/** The asteroid's way in the picture, and where on it the film stands, `share` of its length along. */
function wayThere(shown: AsteroidFigures, perRadius: number, share: number): { way: Point[]; now: Point } {
  const perKm = perRadius / EARTH_KM;
  const way = flyby(shown.aside_km, 420 / perKm)
    .map(([x, y]): Point => [SCENE.cx + x * perKm, SCENE.cy - y * perKm])
    .filter(
      ([x, y]) => x >= SCENE.edge && x <= SCENE.width - SCENE.edge && y >= SCENE.edge && y <= SCENE.height - SCENE.edge,
    );
  const steps = way.slice(1).map(([x, y], k) => Math.hypot(x - way[k][0], y - way[k][1]));
  let left = share * steps.reduce((sum, step) => sum + step, 0);
  for (const [k, step] of steps.entries()) {
    if (left <= step) {
      const part = step > 0 ? left / step : 0;
      const [from, to] = [way[k], way[k + 1]];
      return { way, now: [from[0] + part * (to[0] - from[0]), from[1] + part * (to[1] - from[1])] };
    }
    left -= step;
  }
  return { way, now: way[way.length - 1] };
}

/**
 * The meeting as seen from the earth: dashed the way the asteroid would have come, dotted how far
 * beside it has to aim, and its way after the nudge, bent by the earth's pull, to the ground or past.
 */
export function SceneView({ shown, at }: { shown: AsteroidFigures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.asteroid.view.${key}`);
  const perRadius = Math.min(SCENE.radius, (SCENE.room * EARTH_KM) / shown.aside_km);
  const { way, now } = wayThere(shown, perRadius, Math.min(1, at / FILM_S));
  const aim = SCENE.cy - (shown.needed_km / EARTH_KM) * perRadius;
  const bar = barRadii(perRadius);
  const ink = hue(ROCK_HUE);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.asteroid.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={SCENE.cx} cy={SCENE.cy} r={Math.max(1.5, perRadius)} fill={hue(EARTH_HUE)} fillOpacity={0.6} />
      <line
        x1={SCENE.edge}
        y1={SCENE.cy}
        x2={SCENE.cx - perRadius}
        y2={SCENE.cy}
        stroke="currentColor"
        strokeDasharray="6 4"
      />
      <line x1={SCENE.edge} y1={aim} x2={SCENE.cx} y2={aim} stroke="currentColor" strokeDasharray="1.5 4" />
      <polyline points={points(way)} fill="none" stroke={ink} strokeWidth={2} />
      {at >= FILM_S && !shown.misses && (
        <circle cx={now[0]} cy={now[1]} r={9} fill="none" stroke={ink} strokeWidth={2} />
      )}
      <circle cx={now[0]} cy={now[1]} r={4.5} fill={ink} />
      <path d={`M${SCENE.edge + 2},${BAR.y - 4}v8m0,-4h${bar * perRadius}m0,-4v8`} fill="none" stroke="currentColor" />
      <g fontSize={15} className="fill-current">
        <text x={SCENE.edge + 2} y={20} fontWeight={600}>
          {t("experiments.asteroid.view.late", { late: lateText(shown.late_s, locale, t) })}
        </text>
        <text x={SCENE.edge + 2} y={SCENE.cy + 18}>
          {v("before")}
        </text>
        <text x={SCENE.cx} y={SCENE.cy + perRadius + 18} textAnchor="middle">
          {v("earth")}
        </text>
        <text x={SCENE.edge + 10 + bar * perRadius} y={BAR.y + 5}>
          {bar === 1 ? v("radius") : t("experiments.asteroid.view.radii", { n: formatNumber(bar, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 44, right: 308, base: 158, top: 24 };

/** A chart's two lines and their names, in the text's ink. */
function ChartFrame({ up, along }: { up: string; along: string }) {
  return (
    <g fontSize={9} className="fill-current">
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const YEARS = 50;
const yearX = (years: number) => CHART.left + (years / YEARS) * (CHART.right - CHART.left);

/** Three or four round marks up to `top`. */
function marksTo(top: number): number[] {
  const ten = 10 ** Math.floor(Math.log10(top / 3));
  const step = [1, 2, 5, 10].map((k) => k * ten).find((k) => top / k <= 4.5) ?? 10 * ten;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
}

/** How far the asteroid has fallen behind over how many years ahead it was hit, in earth radii; dashed what is
 *  enough, the reader's years a dot. */
export function ShiftChart({ nudge, shown }: { nudge: Nudge; shown: AsteroidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.asteroid.chart.${key}`);
  const yearly = shown.yearly_km / EARTH_KM;
  const enough = yearly * shown.enough_years;
  const top = Math.max(2, 1.15 * yearly * nudge.years);
  const y = (radii: number) => CHART.base - (radii / top) * (CHART.base - CHART.top);
  const last = Math.min(YEARS, top / yearly);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.asteroid.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line
        x1={CHART.left}
        y1={y(enough)}
        x2={CHART.right}
        y2={y(enough)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <line x1={yearX(0)} y1={y(0)} x2={yearX(last)} y2={y(yearly * last)} stroke={hue(ROCK_HUE)} strokeWidth={2} />
      <circle cx={yearX(nudge.years)} cy={y(yearly * nudge.years)} r={4.5} fill={hue(ROCK_HUE)} />
      <ChartFrame up={c("up")} along={c("along")} />
      <g fontSize={9} className="fill-current">
        {[0, 10, 20, 30, 40, 50].map((years) => (
          <text key={years} x={yearX(years)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(years, 0, locale)}
          </text>
        ))}
        {marksTo(top).map((radii) => (
          <text key={radii} x={CHART.left - 4} y={y(radii) + 3} textAnchor="end">
            {formatSig(radii, locale, 2)}
          </text>
        ))}
      </g>
    </svg>
  );
}

const LEAD = { days: 120, most: 10, least: -40 } as const;
const dayX = (day: number) => CHART.left + (day / LEAD.days) * (CHART.right - CHART.left);
const leadY = (km: number) => CHART.top + ((LEAD.most - km) / (LEAD.most - LEAD.least)) * (CHART.base - CHART.top);
/** The page's first push, DART's on 150 m of rock. */
const FIRST_PUSH = figures({ years: 1, probe_kg: DART_KG, size_m: 150, beta: BETA }).push_mm_s;
const LEAD_WAY = Array.from({ length: 61 }, (_, k): Point => {
  const day = (k * LEAD.days) / 60;
  return [dayX(day), leadY(aheadKm(FIRST_PUSH, day / 365.25))];
});

/** Pushed forwards, it leads at first and then falls behind: the first 120 days. */
export function LeadChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.asteroid.lead.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.asteroid.view_lead")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={leadY(0)} x2={CHART.right} y2={leadY(0)} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={points(LEAD_WAY)} fill="none" stroke={hue(ROCK_HUE)} strokeWidth={2} />
      <ChartFrame up={c("up")} along={c("along")} />
      <g fontSize={9} className="fill-current">
        {[0, 30, 60, 90, 120].map((day) => (
          <text key={day} x={dayX(day)} y={CHART.base + 11} textAnchor="middle">
            {formatNumber(day, 0, locale)}
          </text>
        ))}
        {[10, 0, -10, -20, -30, -40].map((km) => (
          <text key={km} x={CHART.left - 4} y={leadY(km) + 3} textAnchor="end">
            {formatNumber(km, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={leadY(0) - 8} textAnchor="end">
          {c("ahead")}
        </text>
        <text x={CHART.left + 8} y={CHART.base - 10}>
          {c("behind")}
        </text>
      </g>
    </svg>
  );
}
