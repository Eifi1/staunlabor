/**
 * The drawings of the warm rock's page: `MountainView`, `TunnelChart`, `DepthChart`.
 *
 * Apart from `warmrock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `warmrock-sections.tsx` the text below it, and this file the drawings. Every temperature drawn is the port's
 * (`simulate/warmrock.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RULE_K_KM, SUMMIT_M, figures, groundM, rockC, type Setup, type WarmrockFigures } from "./simulate/warmrock";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const FLAT_HUE = 2;
const WARM_HUE = 4;

/** The scene in its own units: valley to valley across, from 3400 m down to 1000 m under the sea. */
const SCENE = { width: 360, height: 236, top_m: 3400, foot_m: -1000 } as const;
const PER_M = SCENE.height / (SCENE.top_m - SCENE.foot_m);
const yOf = (altitude: number) => (SCENE.top_m - altitude) * PER_M;
/** The places drawn, valley to valley. */
const COLUMNS = Array.from({ length: 73 }, (_, i) => i / 72);
/** Between two lines of equal warmth, K, and the least room they get beneath the valley, units. */
const STEPS = [5, 10, 20, 50] as const;
const LEAST_ROOM = 18;

const path = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");

/** How many times steeper than it is the mountain is drawn. */
export const steeper = (setup: Setup) => (PER_M * setup.width_km * 1000) / SCENE.width;

/** Where a column of rock is as warm as `level`: at the ground where even that is warmer, and never under the drawing. */
function heightOf(setup: Setup, place: number, ground: number, level: number): number {
  if (rockC(setup, place, ground) >= level) return ground;
  let [low, high]: [number, number] = [SCENE.foot_m, ground];
  if (rockC(setup, place, low) <= level) return low;
  for (let n = 0; n < 18; n++) {
    const middle = (low + high) / 2;
    if (rockC(setup, place, middle) > level) low = middle;
    else high = middle;
  }
  return high;
}

/** The mountain's outline and its lines of equal warmth, each with its height at the right edge. */
function contours(setup: Setup) {
  const grounds = COLUMNS.map((place) => groundM(setup, place));
  const valley = grounds[COLUMNS.length - 1];
  const across = (place: number) => place * SCENE.width;
  const warmest = rockC(setup, 1, SCENE.foot_m);
  const mean = (warmest - rockC(setup, 1, valley)) / (valley - SCENE.foot_m);
  const step = STEPS.find((k) => (k / mean) * PER_M >= LEAST_ROOM) ?? STEPS[STEPS.length - 1];
  const levels = Array.from({ length: Math.floor(warmest / step - 1e-9) + 1 }, (_, i) => i * step);
  return {
    step,
    outline: path(COLUMNS.map((place, i) => [across(place), yOf(grounds[i])] as const)),
    lines: levels.map((level) => {
      const heights = COLUMNS.map((place, i) => heightOf(setup, place, grounds[i], level));
      const edge = heights[heights.length - 1];
      return {
        level,
        line: path(COLUMNS.map((place, i) => [across(place), yOf(heights[i])] as const)),
        // No number where the line runs along the ground.
        edge: edge < valley - 1 ? yOf(edge) : null,
      };
    }),
  };
}

/** Room for a text at 12 units: Chinese signs are twice as wide. */
const plateWidth = (text: string) =>
  10 + [...text].reduce((sum, sign) => sum + (/[\u4e00-\u9fff]/.test(sign) ? 12.5 : 7), 0);

/** Words on a ground of their own over the rock's colours. */
function Plate({ x, y, text, bold = false }: { x: number; y: number; text: string; bold?: boolean }) {
  const wide = plateWidth(text);
  return (
    <g>
      <rect
        x={x - wide / 2}
        y={y - 8}
        width={wide}
        height={16}
        rx={4}
        fill="var(--bg-surface-2)"
        stroke={bold ? "currentColor" : "none"}
      />
      <text x={x} y={y + 4.3} fontSize={12} fontWeight={bold ? 600 : 400} textAnchor="middle" className="fill-current">
        {text}
      </text>
    </g>
  );
}

/** The mountain cut open between two valleys: the rock the redder the warmer, the level tunnel, and the thermometer in it. */
export function MountainView({ setup, shown }: { setup: Setup; shown: WarmrockFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { depth_m, relief_m, width_km, flow_mw_m2, conducts_w_mk } = setup;
  // The mountain stays as the thermometer moves.
  const drawn = useMemo(
    () => contours({ depth_m, relief_m, width_km, flow_mw_m2, conducts_w_mk, place: 0 }),
    [depth_m, relief_m, width_km, flow_mw_m2, conducts_w_mk],
  );
  const body = `M${drawn.outline} L${SCENE.width},${SCENE.height} L0,${SCENE.height} Z`;
  const x = setup.place * SCENE.width;
  const y = yOf(shown.tunnel_m);
  const reads =
    shown.rock_c === null ? t("experiments.warmrock.scene.open") : `${formatNumber(shown.rock_c, 1, locale)}${NBSP}°C`;
  const half = plateWidth(reads) / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.warmrock.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={`${id}-rock`}>
        <path d={body} />
      </clipPath>
      <path d={body} fill="currentColor" fillOpacity={0.16} />
      {drawn.lines.map(({ level, line }) => (
        <g key={level}>
          <path
            d={`M${line} L${SCENE.width},${SCENE.height} L0,${SCENE.height} Z`}
            fill={hue(WARM_HUE)}
            fillOpacity={drawn.step / 130}
          />
          <path d={`M${line}`} fill="none" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.7} />
        </g>
      ))}
      <path d={`M${drawn.outline}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={SCENE.width / 2} y={14} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(SUMMIT_M, 0, locale)}${NBSP}m`}
      </text>
      <line x1={0} y1={y} x2={SCENE.width} y2={y} stroke="currentColor" strokeWidth={1.5} />
      <g clipPath={`url(#${id}-rock)`}>
        <line x1={0} y1={y} x2={SCENE.width} y2={y} stroke="currentColor" strokeWidth={6} />
        <line x1={0} y1={y} x2={SCENE.width} y2={y} stroke="var(--bg-surface-2)" strokeWidth={3} />
      </g>
      {drawn.lines.map(
        ({ level, edge }) =>
          edge !== null &&
          Math.abs(edge - y) > 12 &&
          edge < SCENE.height - 9 && <Plate key={level} x={SCENE.width - 22} y={edge} text={`${level}°`} />,
      )}
      {shown.rock_c !== null && (
        <line x1={x} y1={yOf(shown.ground_m)} x2={x} y2={y} stroke="currentColor" strokeDasharray="2 4" />
      )}
      <circle
        cx={x}
        cy={y}
        r={6}
        fill={hue(WARM_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
        data-testid="thermometer"
      />
      <Plate
        x={Math.min(SCENE.width - 46 - half, Math.max(half + 4, x))}
        y={y > SCENE.height - 40 ? y - 19 : y + 19}
        text={reads}
        bold
      />
    </svg>
  );
}

/** Both charts in their own units, the legend's three lines above them. */
const CHART = { width: 360, height: 232, left: 38, right: 344, top: 74, base: 190 } as const;

/** Round numbers from under the least to over the most, in at most `gaps` steps. */
function ticksOf(least: number, most: number, gaps: number): number[] {
  const step = [2, 5, 10, 20, 50].find((k) => Math.ceil(most / k) - Math.floor(least / k) <= gaps) ?? 100;
  const first = Math.floor(least / step);
  return Array.from({ length: Math.ceil(most / step) - first + 1 }, (_, i) => (first + i) * step);
}

/** The three ways to reckon, as both charts draw them. */
const WAYS = ["rule", "flat", "rock"] as const;
type Way = (typeof WAYS)[number];

function useWays(): Record<Way, { stroke: string; strokeWidth: number; strokeDasharray?: string }> {
  const hue = useChartHue();
  return {
    rule: { stroke: "currentColor", strokeWidth: 1.6, strokeDasharray: "5 4" },
    flat: { stroke: hue(FLAT_HUE), strokeWidth: 2 },
    rock: { stroke: hue(WARM_HUE), strokeWidth: 2.8 },
  };
}

function Legend() {
  const { t } = useTranslation();
  const ways = useWays();
  return (
    <>
      {WAYS.map((way, i) => (
        <g key={way}>
          <line x1={8} y1={12 + 15 * i} x2={30} y2={12 + 15 * i} {...ways[way]} />
          <text x={36} y={16 + 15 * i} fontSize={12} className="fill-current">
            {t(`experiments.warmrock.chart.${way}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** How warm it is all along the tunnel, beside flat land and the rule of thumb; nothing where the tunnel is out in the open. */
export function TunnelChart({ setup, shown }: { setup: Setup; shown: WarmrockFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ways = useWays();
  const { left, right, top, base } = CHART;
  const along = COLUMNS.map((place) => figures({ ...setup, place }));
  const read: Record<Way, (number | null)[]> = {
    rule: along.map((f) => f.rule_c),
    flat: along.map((f) => f.flat_c),
    rock: along.map((f) => f.rock_c),
  };
  const all = WAYS.flatMap((way) => read[way]).filter((c) => c !== null);
  const ticks = ticksOf(Math.min(0, ...all), Math.max(...all), 6);
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const y = (c: number) => base - ((c - low) / (high - low)) * (base - top);
  const x = (place: number) => left + place * (right - left);
  const line = (way: Way) =>
    path(
      COLUMNS.flatMap((place, i) => {
        const c = read[way][i];
        return c === null ? [] : [[x(place), y(c)] as const];
      }),
    );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.warmrock.view_tunnel")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend />
      <text x={8} y={62} fontSize={12} className="fill-current">
        °C
      </text>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {ticks.map((c) => (
        <text key={c} x={left - 5} y={y(c) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((place) => (
        <text key={place} x={x(place)} y={base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(place * setup.width_km, setup.width_km % 4 === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={right} y={base + 34} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.warmrock.chart.along")}
      </text>
      {WAYS.map((way) => (
        <path key={way} d={`M${line(way)}`} fill="none" {...ways[way]} />
      ))}
      {shown.rock_c !== null && (
        <circle
          cx={x(setup.place)}
          cy={y(shown.rock_c)}
          r={5}
          fill={ways.rock.stroke}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

const DEEPEST_KM = 3.5;

/** Straight down beneath the summit: the rule of thumb, flat land as high, and this mountain. */
export function DepthChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ways = useWays();
  const { left, right, top, base } = CHART;
  const { gradient_k_km: gradient, top_c } = figures({ ...setup, place: 0.5 });
  const depths = Array.from({ length: 36 }, (_, i) => i / 10);
  const read: Record<Way, (km: number) => number> = {
    rule: (km) => top_c + RULE_K_KM * km,
    flat: (km) => top_c + gradient * km,
    rock: (km) => rockC(setup, 0.5, SUMMIT_M - 1000 * km),
  };
  const ticks = ticksOf(top_c, Math.max(read.rule(DEEPEST_KM), read.flat(DEEPEST_KM)), 8);
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const x = (c: number) => left + ((c - low) / (high - low)) * (right - left);
  const y = (km: number) => top + (km / DEEPEST_KM) * (base - top);
  const tunnel = y(setup.depth_m / 1000);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.warmrock.view_depth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend />
      <text x={8} y={62} fontSize={12} className="fill-current">
        {t("experiments.warmrock.chart.depth")}
      </text>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {[0, 1, 2, 3].map((km) => (
        <text key={km} x={left - 6} y={y(km) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {km}
        </text>
      ))}
      {ticks.map((c) => (
        <text key={c} x={x(c)} y={base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={right} y={base + 34} fontSize={12} textAnchor="end" className="fill-current">
        °C
      </text>
      <line x1={left} y1={tunnel} x2={right} y2={tunnel} stroke="currentColor" strokeDasharray="2 4" />
      {WAYS.map((way) => (
        <path
          key={way}
          d={`M${path(depths.map((km) => [x(read[way](km)), y(km)] as const))}`}
          fill="none"
          {...ways[way]}
        />
      ))}
    </svg>
  );
}
