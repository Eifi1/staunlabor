/**
 * The drawings of the page of the voices across the lake: `LakeView`, `LoudChart`, `TrickView`. The page
 * (`nightsound-page.tsx`) holds the state and the play, `nightsound-sections.tsx` the text below it. Every ray is the
 * port's (`simulate/nightsound.ts`); heights are drawn far larger than distances, and the caption says by how much.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  arcs,
  DISTANCE_M,
  edgeHeight,
  flatRay,
  gainDb,
  gradient,
  grazeM,
  heightAt,
  LAYER_M,
  MOUTH_M,
  speed,
  WARMER_K,
  WATER_C,
  type Arc,
  type NightsoundFigures,
  type Setup,
} from "./simulate/nightsound";
import { STAGE, VIEW_FRAME } from "./stage";

const WARM_HUE = 4;
const COLD_HUE = 2;
const EAR_HUE = 0;

/** The scene in its own units: 16 to a metre of height, the lake between the two shores, the air's strip at the left. */
const SCENE = { width: 560, height: 292, top: 24, water: 250, metre: 16, caller: 100, listener: 516, strip: 74 };
/** The rays drawn faintly set out every so many degrees, up to this steep. */
const FAN = { most: 4, step: 0.4 };
const FAN_DEG = Array.from({ length: Math.round((2 * FAN.most) / FAN.step) + 1 }, (_, k) => -FAN.most + k * FAN.step);
/** No more of the rays that meet the ear are drawn, the flattest first: forty would fill the picture. */
export const MOST_DRAWN = 12;
/** Points on an arc, and heights beyond which nothing is drawn. */
const ARC_POINTS = 16;
const CEILING_M = (SCENE.water - SCENE.top) / SCENE.metre;

/** How many times taller than wide the scene is drawn. */
export const stretch = (distance: number) => (SCENE.metre * distance) / (SCENE.listener - SCENE.caller);

const yOf = (z: number) => SCENE.water - z * SCENE.metre;
const xOf = (x: number, distance: number) => SCENE.caller + (x / distance) * (SCENE.listener - SCENE.caller);
const radians = (deg: number) => (deg * Math.PI) / 180;

/** A ray's line: its arcs' ends, and points between them where it bends. */
function lineOf(chain: Arc[], distance: number): string {
  const xs = chain.flatMap((arc, k) => {
    const end = Math.min(distance, k + 1 < chain.length ? chain[k + 1].x : distance);
    if (arc.x >= distance) return [];
    const parts = arc.fall === 0 ? 1 : ARC_POINTS;
    return Array.from({ length: parts }, (_, i) => arc.x + ((end - arc.x) * i) / parts);
  });
  return [...xs, distance].map((x) => `${xOf(x, distance).toFixed(1)},${yOf(heightAt(chain, x)).toFixed(1)}`).join(" ");
}

/** Someone on the shore, the head at `head` metres; higher than they are tall, they stand on a post. */
function Person({ x, head, color }: { x: number; head: number; color?: string }) {
  const y = yOf(head);
  const feet = Math.min(SCENE.water, y + MOUTH_M * SCENE.metre);
  return (
    <g stroke={color ?? "currentColor"} strokeWidth={3.5} strokeLinecap="round">
      {feet < SCENE.water && (
        <g strokeWidth={2}>
          <line x1={x} y1={feet} x2={x} y2={SCENE.water} />
          <line x1={x - 8} y1={feet} x2={x + 8} y2={feet} />
        </g>
      )}
      <line x1={x} y1={y} x2={x} y2={Math.max(y, feet - 2)} />
      <circle cx={x} cy={y} r={4.5} fill={color ?? "currentColor"} stroke="none" />
    </g>
  );
}

/** The strip at the left: how warm the air is at the water and at the layer's top, and the wind up there. */
function AirStrip({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const top = yOf(LAYER_M);
  const long = (setup.wind_m_s / 5) * 28;
  const middle = SCENE.strip / 2;
  const celsius = (c: number) => `${formatNumber(c, 1, locale)} °C`;
  return (
    <g fontSize={13} className="fill-current">
      <text x={6} y={top + 16}>
        {celsius(WATER_C + setup.warmer_k)}
      </text>
      <text x={6} y={SCENE.water - 8}>
        {celsius(WATER_C)}
      </text>
      {setup.wind_m_s !== 0 && (
        <g>
          <text x={6} y={top - 34}>
            {t("experiments.nightsound.scene.wind")}
          </text>
          <line
            x1={middle - long}
            x2={middle + long}
            y1={top - 18}
            y2={top - 18}
            stroke="currentColor"
            strokeWidth={2}
          />
          <path
            d={`M${middle + long},${top - 18} l${-7 * Math.sign(long)},-4 v8 Z`}
            fill="currentColor"
            stroke="currentColor"
          />
        </g>
      )}
    </g>
  );
}

/** The room the shadow's word takes at the listener's side, in every language. */
const WORD = 150;

/** Where no ray comes: below the one that grazes the water. */
function Shadow({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const g = gradient(setup);
  const { distance_m: distance } = setup;
  if (g >= 0) return null;
  const touch = grazeM(speed(WATER_C) / -g, MOUTH_M);
  if (touch >= distance) return null;
  const xs = Array.from({ length: 41 }, (_, k) => touch + ((distance - touch) * k) / 40);
  const edge = xs.map((x) => `${xOf(x, distance).toFixed(1)},${yOf(edgeHeight(g, x)).toFixed(1)}`);
  const end = SCENE.listener;
  // The word stands low beside the listener, only where the shadow is wide and high enough round it.
  const wordFrom = distance * (1 - WORD / (end - SCENE.caller));
  const roomy = wordFrom > touch && edgeHeight(g, wordFrom) * SCENE.metre > 26;
  return (
    <g>
      <polygon points={[...edge, `${end},${SCENE.water}`].join(" ")} fill="currentColor" fillOpacity={0.16} />
      {roomy && (
        <text x={end - 24} y={SCENE.water - 9} fontSize={13} textAnchor="end" className="fill-current">
          {t("experiments.nightsound.scene.shadow")}
        </text>
      )}
    </g>
  );
}

/**
 * The lake from the side: the caller at the left, the listener at the right, the air tinted by its warmth, a fan of rays
 * faintly and those that meet the ear strongly, the shadow where there is one. `front` is how far the call has run, m:
 * a dot on every ray.
 */
export function LakeView({ setup, ways, front }: { setup: Setup; ways: number[]; front: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { distance_m: distance, warmer_k: warmer } = setup;
  const g = gradient(setup);
  const fan = useMemo(() => {
    const chain = (angle: number) => {
      const ray = arcs(g, MOUTH_M, angle, distance);
      return { ray, line: lineOf(ray, distance) };
    };
    const flattest = [...ways].sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, MOST_DRAWN);
    return { faint: FAN_DEG.map((deg) => chain(radians(deg))), heard: flattest.map(chain) };
  }, [g, distance, ways]);
  const arrived = ways.length > 0 && front >= distance;
  const strength = Math.abs(warmer) / WARMER_K[1];
  const tint = 0.05 + 0.25 * strength;
  const [above, below] = warmer >= 0 ? [WARM_HUE, COLD_HUE] : [COLD_HUE, WARM_HUE];
  const ear = yOf(setup.ear_m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.nightsound.view_lake")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={`${id}air`} x1={0} y1={0} x2={0} y2={1}>
          <stop
            offset={(CEILING_M - LAYER_M) / CEILING_M}
            stopColor={hue(above)}
            stopOpacity={warmer === 0 ? 0 : tint}
          />
          <stop offset={1} stopColor={hue(below)} stopOpacity={warmer === 0 ? 0 : tint} />
        </linearGradient>
        <clipPath id={`${id}lake`}>
          <rect x={SCENE.strip} y={SCENE.top} width={SCENE.width - SCENE.strip} height={SCENE.water - SCENE.top} />
        </clipPath>
      </defs>
      <rect x={0} y={SCENE.top} width={SCENE.width} height={SCENE.water - SCENE.top} fill={`url(#${id}air)`} />
      <line
        x1={0}
        x2={SCENE.width}
        y1={yOf(LAYER_M)}
        y2={yOf(LAYER_M)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      <text x={SCENE.strip + 8} y={16} fontSize={13} className="fill-current">
        {t("experiments.nightsound.scene.layer", { h: formatNumber(LAYER_M, 0, locale) })}
      </text>
      <g clipPath={`url(#${id}lake)`}>
        <Shadow setup={setup} />
        {fan.faint.map(({ line }, k) => (
          <polyline key={k} points={line} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1} />
        ))}
        {fan.heard.map(({ line }, k) => (
          <polyline key={k} points={line} fill="none" stroke={hue(EAR_HUE)} strokeWidth={2} />
        ))}
        {front > 0 &&
          front < distance &&
          [...fan.faint, ...fan.heard].map(({ ray }, k) => (
            <circle
              key={k}
              cx={xOf(front, distance)}
              cy={yOf(heightAt(ray, front))}
              r={k < fan.faint.length ? 2.2 : 3.2}
              fill={k < fan.faint.length ? "currentColor" : hue(EAR_HUE)}
            />
          ))}
      </g>
      <AirStrip setup={setup} />
      <rect x={0} y={SCENE.water} width={SCENE.width} height={5} fill={hue(COLD_HUE)} fillOpacity={0.5} />
      <Person x={SCENE.caller} head={MOUTH_M} />
      <Person x={SCENE.listener} head={setup.ear_m} color={ways.length > 0 ? hue(EAR_HUE) : undefined} />
      {arrived && <circle cx={SCENE.listener} cy={ear} r={11} fill="none" stroke={hue(EAR_HUE)} strokeWidth={2} />}
      <text x={SCENE.caller} y={SCENE.water + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.nightsound.scene.caller")}
      </text>
      <text x={SCENE.width - 8} y={SCENE.water + 24} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.nightsound.scene.listener", { m: formatNumber(distance, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 188, left: 34, right: 308, top: 30, base: 148, most: 15, least: -5 };
const PLACES = Array.from({ length: 71 }, (_, k) => DISTANCE_M[0] + ((DISTANCE_M[1] - DISTANCE_M[0]) * k) / 70);

/** How much louder than in even air over the distance: this air's line, ending where its shadow begins. */
export function LoudChart({ setup, shown }: { setup: Setup; shown: NightsoundFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (m: number) =>
    CHART.left + ((m - DISTANCE_M[0]) / (DISTANCE_M[1] - DISTANCE_M[0])) * (CHART.right - CHART.left);
  const y = (db: number) => CHART.base - ((db - CHART.least) / (CHART.most - CHART.least)) * (CHART.base - CHART.top);
  const g = shown.gradient;
  const edge = shown.shadow_m;
  const end = edge === null ? DISTANCE_M[1] : Math.min(DISTANCE_M[1], Math.max(DISTANCE_M[0], edge));
  const line = [...PLACES.filter((m) => m < end), end]
    .map((m) => `${x(m).toFixed(1)},${y(gainDb(g, m) ?? 0).toFixed(1)}`)
    .join(" ");
  const lost = edge !== null && setup.distance_m >= edge;
  const c = (key: string) => t(`experiments.nightsound.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.nightsound.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={9.5} className="fill-current">
        {c("louder")}
      </text>
      {edge !== null && edge < DISTANCE_M[1] && (
        <>
          <rect
            x={x(end)}
            y={CHART.top}
            width={CHART.right - x(end)}
            height={CHART.base - CHART.top}
            fill="currentColor"
            fillOpacity={0.16}
          />
          {CHART.right - x(end) > 80 && (
            <text x={CHART.right - 6} y={CHART.top + 14} fontSize={9.5} textAnchor="end" className="fill-current">
              {c("none")}
            </text>
          )}
        </>
      )}
      <line x1={CHART.left} x2={CHART.left} y1={CHART.top} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} x2={CHART.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={CHART.left} x2={CHART.right} y1={CHART.base} y2={CHART.base} stroke="currentColor" />
      {(edge === null || edge > DISTANCE_M[0]) && (
        <polyline points={line} fill="none" stroke={hue(EAR_HUE)} strokeWidth={2.2} />
      )}
      {lost ? (
        <line
          x1={x(setup.distance_m)}
          x2={x(setup.distance_m)}
          y1={y(0)}
          y2={CHART.base}
          stroke={hue(EAR_HUE)}
          strokeWidth={2}
          strokeDasharray="4 3"
        />
      ) : (
        <circle cx={x(setup.distance_m)} cy={y(shown.gain_db ?? 0)} r={4.5} fill={hue(EAR_HUE)} />
      )}
      {[0, 5, 10, 15].map((db) => (
        <text key={db} x={CHART.left - 5} y={y(db) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      {[100, 500, 1000, 1500].map((m) => (
        <text
          key={m}
          x={x(m)}
          y={CHART.base + 13}
          fontSize={9}
          textAnchor={m === DISTANCE_M[1] ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 29} fontSize={9.5} textAnchor="end" className="fill-current">
        {c("distance")}
      </text>
    </svg>
  );
}

/** The trick's lake, 300 m wide, under the three airs, and its drawing. */
const TRICK_M = 300;
const TRICK = { width: 320, height: 200, left: 24, right: 270, base: 174, metre: 11, points: 60 };
const TRICK_AIRS = [
  { key: "colder", warmer: -1, hue: COLD_HUE },
  { key: "even", warmer: 0, hue: 3 },
  { key: "warmer", warmer: 1, hue: WARM_HUE },
] as const;

/** One and the same ray, set out level at the mouth, in the three airs. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (m: number) => TRICK.left + (m / TRICK_M) * (TRICK.right - TRICK.left);
  const y = (z: number) => TRICK.base - z * TRICK.metre;
  const airs = TRICK_AIRS.map((air) => ({ ...air, setup: { ...start, warmer_k: air.warmer, wind_m_s: 0 } }));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.nightsound.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {airs.map(({ key, hue: k, setup }, row) => {
        const points = Array.from({ length: TRICK.points + 1 }, (_, i) => (i * TRICK_M) / TRICK.points);
        return (
          <g key={key}>
            <line x1={10} x2={28} y1={13 + 14 * row} y2={13 + 14 * row} stroke={hue(k)} strokeWidth={2.4} />
            <text x={33} y={16.5 + 14 * row} fontSize={10} className="fill-current">
              {t(`experiments.nightsound.trick.${key}`)}
            </text>
            <polyline
              points={points.map((m) => `${x(m).toFixed(1)},${y(flatRay(setup, m)).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(k)}
              strokeWidth={2.4}
            />
          </g>
        );
      })}
      <line x1={0} x2={TRICK.width} y1={TRICK.base} y2={TRICK.base} stroke="currentColor" strokeWidth={2} />
      {[x(0), x(TRICK_M)].map((at) => (
        <g key={at} stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
          <line x1={at} x2={at} y1={y(MOUTH_M)} y2={TRICK.base - 2} />
          <circle cx={at} cy={y(MOUTH_M)} r={3.4} fill="currentColor" stroke="none" />
        </g>
      ))}
      <text x={x(TRICK_M) + 6} y={y(flatRay(airs[0].setup, TRICK_M)) + 4} fontSize={10} className="fill-current">
        {`${formatNumber(flatRay(airs[0].setup, TRICK_M), 1, locale)} m`}
      </text>
      <text x={x(TRICK_M)} y={TRICK.base + 16} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(TRICK_M, 0, locale)} m`}
      </text>
    </svg>
  );
}
