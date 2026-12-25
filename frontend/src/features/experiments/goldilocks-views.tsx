/**
 * The drawings of the page on where water could be liquid: `SceneView`, `WarmthView`, `WaterChart`.
 *
 * Apart from `goldilocks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `goldilocks-sections.tsx` the text below it. Every place drawn is the port's (`simulate/goldilocks.ts`), the
 * star's colour the glowing body's (`simulate/glow.ts`); how large star and planet are drawn is the picture's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import { screen } from "./simulate/glow";
import {
  BOILS_K,
  DISTANCE_AU,
  FREEZES_K,
  GREENHOUSE,
  needed,
  type World,
  type WorldFigures,
} from "./simulate/goldilocks";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene is a night sky in the light appearance too: the star's colour is seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
const GREEN = "rgb(74 190 120)";
/** The planet by what its ground's mean temperature makes of water: white ice, blue water, orange heat. */
const PLANET = { ice: "rgb(232 240 250)", liquid: "rgb(64 140 235)", steam: "rgb(240 130 50)" } as const;

const LIQUID_HUE = 2;
const ZONE_HUE = 3;
const PLANET_HUE = 1;

/** Where `v` lies between `from` and `to` on a logarithmic scale, 0 to 1. */
const share = (v: number, from: number, to: number) => Math.log(v / from) / Math.log(to / from);
/** A distance's digits: small stars' zones lie at hundredths. */
export const auDigits = (au: number) => (au < 0.1 ? 3 : 2);

/** The scene in its own units: the star, the distances' scale, the zone's band and the planet's line. */
const SCENE = { width: 640, height: 296, star: 42, left: 96, right: 616, top: 74, base: 194, row: 134, axis: 226 };
const sceneX = (au: number) => SCENE.left + share(au, ...DISTANCE_AU) * (SCENE.right - SCENE.left);

/** The distances' scale under the zone, in powers of ten. */
function SceneAxis() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={17} fill={PALE}>
      <line x1={SCENE.left} y1={SCENE.axis} x2={SCENE.right} y2={SCENE.axis} stroke={PALE} strokeOpacity={0.6} />
      {[0.01, 0.1, 1, 10].map((au) => (
        <g key={au}>
          <line x1={sceneX(au)} y1={SCENE.axis - 4} x2={sceneX(au)} y2={SCENE.axis + 4} stroke={PALE} />
          <text x={sceneX(au)} y={SCENE.axis + 22} textAnchor="middle">
            {formatSig(au, locale)}
          </text>
        </g>
      ))}
      <text x={(SCENE.left + SCENE.right) / 2} y={SCENE.height - 12} textAnchor="middle">
        {t("experiments.goldilocks.scene.along")}
      </text>
    </g>
  );
}

/** The star on the left, the distances from it to the right, its zone as a band and the planet where the reader put it. */
export function SceneView({ world, shown }: { world: World; shown: WorldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useMemo(() => css(screen({ temperature_k: world.star_k, law: "planck" })), [world.star_k]);
  const band = (from: number, to: number, opacity: number) => (
    <rect
      x={sceneX(from)}
      y={SCENE.top}
      width={sceneX(to) - sceneX(from)}
      height={SCENE.base - SCENE.top}
      fill={GREEN}
      fillOpacity={opacity}
    />
  );
  const au = (value: number) => formatNumber(value, auDigits(value), locale);
  const middle = (sceneX(shown.inner_au) + sceneX(shown.outer_au)) / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.goldilocks.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={DARK} />
      {band(shown.venus_au, shown.mars_au, 0.25)}
      {band(shown.inner_au, shown.outer_au, 0.4)}
      <line
        x1={SCENE.star}
        y1={SCENE.row}
        x2={SCENE.right}
        y2={SCENE.row}
        stroke={PALE}
        strokeOpacity={0.35}
        strokeDasharray="2 6"
      />
      <circle cx={SCENE.star} cy={SCENE.row} r={28} fill={colour} />
      <circle
        cx={sceneX(world.distance_au)}
        cy={SCENE.row}
        r={13}
        fill={PLANET[shown.water]}
        stroke={DARK}
        strokeWidth={2}
      />
      <SceneAxis />
      <g fontSize={17} fill={PALE}>
        <text x={middle} y={SCENE.top - 10} textAnchor="middle">
          {t("experiments.goldilocks.scene.zone")}
        </text>
        <text x={middle - 5} y={SCENE.base + 18} textAnchor="end">
          {au(shown.inner_au)}
        </text>
        <text x={middle + 5} y={SCENE.base + 18}>
          {au(shown.outer_au)}
        </text>
        <text x={SCENE.width - 14} y={26} textAnchor="end" fontWeight={600}>
          {t("experiments.goldilocks.scene.ground", {
            celsius: formatNumber(shown.ground_k - FREEZES_K, 0, locale),
          })}
        </text>
      </g>
    </svg>
  );
}

/** The thermometer: its scale in °C; a temperature past an end stops there. */
const BAR = { width: 340, height: 92, left: 14, right: 326, top: 34, base: 52, low: -200, high: 500 };
const barX = (kelvin: number) => {
  const c = Math.min(BAR.high, Math.max(BAR.low, kelvin - FREEZES_K));
  return BAR.left + ((c - BAR.low) / (BAR.high - BAR.low)) * (BAR.right - BAR.left);
};

/** The ground without air and with it, on a thermometer with water's range marked. */
export function WarmthView({ shown }: { shown: WorldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = barX(shown.balance_k);
  const to = barX(shown.ground_k);
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.goldilocks.view_warmth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={BAR.left}
        y={BAR.top}
        width={BAR.right - BAR.left}
        height={BAR.base - BAR.top}
        fill="none"
        stroke="currentColor"
      />
      <rect
        x={barX(FREEZES_K)}
        y={BAR.top}
        width={barX(BOILS_K) - barX(FREEZES_K)}
        height={BAR.base - BAR.top}
        fill={hue(LIQUID_HUE)}
        fillOpacity={0.35}
      />
      <line x1={from} y1={43} x2={to} y2={43} stroke={hue(PLANET_HUE)} strokeWidth={3} />
      <circle cx={from} cy={43} r={4.5} fill="var(--bg-surface-2)" stroke={hue(PLANET_HUE)} strokeWidth={2} />
      <circle cx={to} cy={43} r={5} fill={hue(PLANET_HUE)} />
      <g fontSize={10} className="fill-current">
        <text x={BAR.left} y={16}>
          {t("experiments.goldilocks.warmth.title")}
        </text>
        <text x={(barX(FREEZES_K) + barX(BOILS_K)) / 2} y={BAR.top - 4} textAnchor="middle">
          {t("experiments.goldilocks.warmth.liquid")}
        </text>
        {[-200, 0, 100, 300, 500].map((c, i) => (
          <text
            key={c}
            x={barX(c + FREEZES_K)}
            y={BAR.base + 13}
            textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}
          >
            {formatNumber(c, 0, locale)}
          </text>
        ))}
        <text x={BAR.right} y={BAR.height - 8} textAnchor="end">
          °C
        </text>
      </g>
    </svg>
  );
}

/** The chart: its frame, and how far it reaches to either side of where the star shines as the Sun does here. */
const CHART = { width: 340, height: 236, left: 40, right: 328, top: 38, base: 196, near: 0.4, far: 2.6 };
const chartY = (greenhouse: number) => CHART.base - share(greenhouse, ...GREENHOUSE) * (CHART.base - CHART.top);
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;
const POINTS = 40;
const hold = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** What greenhouse makes the ground freeze or boil at each distance: water is liquid between the two lines. */
export function WaterChart({ world, shown }: { world: World; shown: WorldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const word = (key: string) => t(`experiments.goldilocks.chart.${key}`);
  const one = Math.sqrt(world.light_suns);
  const ends = [CHART.near * one, CHART.far * one] as const;
  const x = (au: number) => left + share(au, ...ends) * (right - left);
  const line = (kelvin: number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => {
      const au = ends[0] * (ends[1] / ends[0]) ** (i / POINTS);
      return `${x(au).toFixed(1)},${chartY(hold(needed(world, au, kelvin), GREENHOUSE)).toFixed(1)}`;
    });
  const freezes = line(FREEZES_K);
  const boils = line(BOILS_K);
  const middle = Math.sqrt(shown.inner_au * shown.outer_au);
  const between = hold(Math.sqrt(needed(world, middle, FREEZES_K) * needed(world, middle, BOILS_K)), GREENHOUSE);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.goldilocks.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={[...freezes, ...[...boils].reverse()].join(" ")} fill={hue(LIQUID_HUE)} fillOpacity={0.3} />
      <polyline points={freezes.join(" ")} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={2} />
      <polyline points={boils.join(" ")} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      {[shown.inner_au, shown.outer_au].map((au) => (
        <line key={au} x1={x(au)} y1={top} x2={x(au)} y2={base} stroke={hue(ZONE_HUE)} strokeWidth={2} />
      ))}
      <g fontSize={9} className="fill-current">
        <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
        {[1, 3, 10, 30, 100].map((g) => (
          <text key={g} x={left - 5} y={chartY(g) + 3} textAnchor="end">
            {`${g}×`}
          </text>
        ))}
        {[0.5, 1, 2].map((times) => (
          <text key={times} x={x(times * one)} y={base + 13} textAnchor="middle">
            {formatSig(times * one, locale, 2)}
          </text>
        ))}
        <text x={6} y={13}>
          {word("up")}
        </text>
        <text x={right} y={CHART.height - 9} textAnchor="end">
          {word("along")}
        </text>
        <text x={x(middle)} y={top - 6} textAnchor="middle">
          {word("zone")}
        </text>
        <g style={HALO}>
          <text x={x(0.47 * one)} y={chartY(60)} textAnchor="middle">
            {word("steam")}
          </text>
          <text x={x(middle)} y={chartY(between) + 3} textAnchor="middle">
            {word("liquid")}
          </text>
          <text x={CHART.right - 10} y={chartY(1.35)} textAnchor="end">
            {word("ice")}
          </text>
        </g>
      </g>
      <circle
        cx={x(hold(world.distance_au, ends))}
        cy={chartY(world.greenhouse)}
        r={6}
        fill="none"
        stroke={hue(PLANET_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
