/**
 * The drawings of the elephants' bass: `SavannaView`, `AreaView`, `LevelChart`. The page (`elephantcall-page.tsx`) holds the state
 * and the play, `elephantcall-sections.tsx` the text below it. Every ray, reach and level is the port's
 * (`simulate/elephantcall.ts`); heights are drawn far larger than distances, and the caption says by how much.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GROUND_K,
  LAYER_M,
  NOON_K,
  figures,
  levelDb,
  rayHeightM,
  type Call,
  type ElephantcallFigures,
} from "./simulate/elephantcall";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const HEARD_HUE = 0;
const LEFT_HUE = 2;
const EVEN_HUE = 4;
/** The night the page's text and its button mean: the layer's top so much warmer than the ground, K. */
export const NIGHT_K = 3;

/** A distance: metres below one kilometre, else kilometres with one digit. */
export function distanceText(metres: number, locale: string): string {
  return metres < 995
    ? `${formatNumber(Math.round(metres / 10) * 10, 0, locale)}${NBSP}m`
    : `${formatNumber(metres / 1000, 1, locale)}${NBSP}km`;
}

/** An area's digits: about three figures. */
export const areaDigits = (km2: number) => (km2 < 10 ? 1 : 0);

/** The savanna from the side in its own units: the caller at `x`, the ground, how many units a kilometre and a metre of height are. */
const SCENE = { width: 520, height: 236, x: 40, ground: 196, km: 22.4, metre: 1.12, top: 56, end: 512 } as const;
/** Where the listening herds stand, km. */
export const HERDS_KM = [2, 5, 10, 20] as const;
/** The rays drawn, degrees from the ground, and how far apart their points lie, m. */
const RAYS_DEG = [0, 2, 3.5, 5, 6.5, 8] as const;
const STEP_M = 50;
/** How many times taller than wide the savanna is drawn. */
export const STRETCH = SCENE.metre / (SCENE.km / 1000);

const xOf = (metres: number) => SCENE.x + (metres / 1000) * SCENE.km;
const yOf = (height: number) => SCENE.ground - height * SCENE.metre;

/** An elephant seen from the side, looking to the right, its feet at the origin, about 26 units long. */
function Elephant({ x, scale, color, flip }: { x: number; scale: number; color?: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${SCENE.ground}) scale(${flip ? -scale : scale} ${scale})`}>
      <path
        d="M-13,0 V-10 Q-13,-19 -3,-19 H3 Q6,-22 10,-20 Q14,-18 14,-12 V-3 H11.5 V-10 Q10,-9 7,-10 V0 H2.5 V-7 H-7 V0 Z"
        fill={color ?? "currentColor"}
      />
      <path d="M4,-19 Q0,-13 5,-10 Q8,-13 7,-18 Z" fill="var(--bg-surface-2)" fillOpacity={0.5} />
    </g>
  );
}

/** A ray's line from one distance to another, as far as it stays inside the picture. */
function lineOf(warmer: number, angle: number, from: number, to: number): string {
  const points: string[] = [];
  for (let metres = from; metres < to + STEP_M; metres += STEP_M) {
    const at = Math.min(metres, to);
    const y = yOf(rayHeightM(warmer, angle, at));
    points.push(`${xOf(at).toFixed(1)},${Math.max(SCENE.top, y).toFixed(1)}`);
    if (y <= SCENE.top) break;
  }
  return points.join(" ");
}

/** The savanna from the side: the caller, its sound as rays, strong as far as it is heard, the lid, and four herds. */
export function SavannaView({ call, shown }: { call: Call; shown: ElephantcallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heard = shown.range_m;
  const warmer = call.warmer_k;
  const rays = useMemo(() => {
    const end = ((SCENE.end - SCENE.x) / SCENE.km) * 1000;
    return RAYS_DEG.map((angle) => ({ near: lineOf(warmer, angle, 0, heard), whole: lineOf(warmer, angle, 0, end) }));
  }, [warmer, heard]);
  const celsius = (kelvin: number) => `${formatNumber(kelvin - 273.15, 1, locale)}${NBSP}°C`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.elephantcall.view_savanna")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={22} fontSize={16} className="fill-current font-medium">
        {t("experiments.elephantcall.scene.heard", { way: distanceText(heard, locale) })}
      </text>
      <text x={12} y={43} fontSize={14} className="fill-current">
        {t("experiments.elephantcall.scene.air", {
          top: celsius(GROUND_K + warmer),
          ground: celsius(GROUND_K),
        })}
      </text>
      <line
        x1={0}
        x2={SCENE.width}
        y1={yOf(LAYER_M)}
        y2={yOf(LAYER_M)}
        stroke="currentColor"
        strokeDasharray="5 5"
        strokeWidth={1.5}
      />
      {rays.map(({ near, whole }, k) => (
        <g key={RAYS_DEG[k]} fill="none">
          <polyline points={whole} stroke="currentColor" strokeOpacity={0.35} />
          <polyline
            points={near}
            stroke={hue(shown.limit_deg !== null && RAYS_DEG[k] <= shown.limit_deg ? HEARD_HUE : LEFT_HUE)}
            strokeWidth={2}
          />
        </g>
      ))}
      <rect x={0} y={SCENE.ground} width={SCENE.width} height={6} fill="currentColor" fillOpacity={0.3} />
      <rect
        data-testid="reach"
        x={SCENE.x}
        y={SCENE.ground}
        width={(heard / 1000) * SCENE.km}
        height={6}
        fill={hue(HEARD_HUE)}
      />
      <Elephant x={SCENE.x - 18} scale={1.3} />
      {HERDS_KM.map((km) => (
        <g key={km}>
          <Elephant x={xOf(1000 * km)} scale={0.8} flip color={heard >= 1000 * km ? hue(HEARD_HUE) : undefined} />
          <text x={xOf(1000 * km)} y={223} fontSize={14} textAnchor="middle" className="fill-current">
            {`${formatNumber(km, 0, locale)}${NBSP}km`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The savanna from above: the caller's middle and how many units a kilometre is. */
const MAP = { width: 520, height: 300, x: 260, y: 162, km: 6.4, bar: 5 } as const;

/** The area over which the call is heard, from above, and dashed the one at noon. */
export function AreaView({ call, shown }: { call: Call; shown: ElephantcallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const noon = shown.range_m / shown.times_noon;
  const long = MAP.bar * MAP.km;
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.elephantcall.view_area")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={22} fontSize={16} className="fill-current font-medium">
        {t("experiments.elephantcall.scene.area", {
          area: `${formatNumber(shown.area_km2, areaDigits(shown.area_km2), locale)}${NBSP}km²`,
        })}
      </text>
      <circle
        data-testid="area"
        cx={MAP.x}
        cy={MAP.y}
        r={(shown.range_m / 1000) * MAP.km}
        fill={hue(HEARD_HUE)}
        fillOpacity={0.3}
        stroke={hue(HEARD_HUE)}
        strokeWidth={2}
      />
      {call.warmer_k !== NOON_K && (
        <circle
          cx={MAP.x}
          cy={MAP.y}
          r={(noon / 1000) * MAP.km}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
      <circle cx={MAP.x} cy={MAP.y} r={2.5} fill="currentColor" />
      <path
        d={`M14,${MAP.height - 24} v10 m0,-5 h${long} m0,-5 v10`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={22 + long} y={MAP.height - 14} fontSize={14} className="fill-current">
        {`${formatNumber(MAP.bar, 0, locale)}${NBSP}km`}
      </text>
    </svg>
  );
}

/** The chart in its own units: the distance along, from 100 m to 30 km by its tenfolds, the level up; three rows of words below. */
const CHART = { width: 340, height: 296, left: 38, right: 328, top: 30, base: 190, rows: [246, 266, 286] } as const;
const LEVELS_DB = [20, 80] as const;
const WAY_M = [100, 30_000] as const;
const POINTS = 120;
const TICKS_M = [100, 1000, 10_000] as const;

/** How loud the call is over the distance, at the reader's pitch: at noon, in even air and at night; dashed what is needed. */
export function LevelChart({ call }: { call: Call }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (m: number) =>
    CHART.left + (Math.log(m / WAY_M[0]) / Math.log(WAY_M[1] / WAY_M[0])) * (CHART.right - CHART.left);
  const y = (db: number) =>
    CHART.base - ((db - LEVELS_DB[0]) / (LEVELS_DB[1] - LEVELS_DB[0])) * (CHART.base - CHART.top);
  const airs = [
    { key: "noon", color: hue(LEFT_HUE), at: { ...call, warmer_k: NOON_K } },
    { key: "even", color: hue(EVEN_HUE), at: { ...call, warmer_k: 0 } },
    { key: "night", color: hue(HEARD_HUE), at: { ...call, warmer_k: NIGHT_K } },
  ];
  const ways = Array.from({ length: POINTS + 1 }, (_, k) => WAY_M[0] * (WAY_M[1] / WAY_M[0]) ** (k / POINTS));
  const line = (at: Call) =>
    ways
      .map((m): [number, number] => [m, levelDb(at, m)])
      .filter(([, db]) => db >= LEVELS_DB[0])
      .map(([m, db]) => `${x(m).toFixed(1)},${y(db).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.elephantcall.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={17} fontSize={12} className="fill-current">
        {t("experiments.elephantcall.chart.level")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[20, 40, 60, 80].map((db) => (
        <text key={db} x={CHART.left - 6} y={y(db) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      {TICKS_M.map((m) => (
        <g key={m}>
          <line x1={x(m)} x2={x(m)} y1={CHART.base} y2={CHART.base + 5} stroke="currentColor" />
          <text x={x(m)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(m / 1000, m < 1000 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 34} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.elephantcall.chart.way")}
      </text>
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(call.needs_db)}
        y2={y(call.needs_db)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      {airs.map(({ key, color, at }, k) => {
        const reach = figures(at).range_m;
        return (
          <g key={key}>
            <polyline points={line(at)} fill="none" stroke={color} strokeWidth={2.5} />
            <circle cx={x(reach)} cy={y(call.needs_db)} r={4} fill={color} stroke="currentColor" />
            <line x1={14} x2={34} y1={CHART.rows[k] - 4} y2={CHART.rows[k] - 4} stroke={color} strokeWidth={3} />
            <text x={42} y={CHART.rows[k]} fontSize={12} className="fill-current">
              {t(`experiments.elephantcall.chart.${key}`, { way: distanceText(reach, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
