/**
 * The drawings of the page of paper, sheet metal or lead: `SceneView`, `ShareChart`, `ReachChart`.
 *
 * Apart from `shielding-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `shielding-sections.tsx` the
 * text below it, and this file the drawings. Every depth, share and count drawn is the
 * port's (`simulate/shielding.ts`); only a ray's height in its lane is the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  depthMm,
  figures,
  LEAST_MM,
  MATERIALS,
  MOST_MM,
  RAYS,
  share,
  type MaterialName,
  type Plate,
  type Ray,
} from "./simulate/shielding";
import { STAGE, VIEW_FRAME } from "./stage";

const HUES: Record<Ray, number> = { alpha: 4, beta: 0, gamma: 2 };
const SYMBOLS: Record<Ray, string> = { alpha: "α", beta: "β", gamma: "γ" };
/** How dark a plate is drawn, by what it is of. */
const SHADES: Record<MaterialName, number> = {
  air: 0.05,
  paper: 0.12,
  water: 0.16,
  aluminium: 0.22,
  concrete: 0.28,
  lead: 0.4,
};

/** Rays of each kind a second, and the seconds one takes across the scene. */
export const PER_S = 12;
const FLIGHT_S = 1.4;
const IN_FLIGHT = Math.floor(PER_S * FLIGHT_S);
/** The most dots of stopped rays drawn in a lane: the last ones. */
const MOST_DOTS = 150;

/** The scene in its own units: the sources left, the plate, the counters right. */
const SCENE = { width: 560, height: 340, from: 78, left: 180, right: 380, to: 452, top: 40, lane: 86 };

const laneY = (i: number) => SCENE.top + SCENE.lane * (i + 0.5);
/** A ray's height in its lane: spread evenly, without a pattern. */
const spread = (k: number) => (((k * 0.618034) % 1) - 0.5) * 56;

/** A length as a reader would write it: its number, its digits and its unit. */
export function lengthOf(mm: number): { value: number; digits: number; unit: string } {
  if (mm < 9.95) return { value: mm, digits: mm < 0.0995 ? 3 : mm < 0.995 ? 2 : 1, unit: "mm" };
  if (mm < 995) return { value: mm / 10, digits: mm < 99.5 ? 1 : 0, unit: "cm" };
  return { value: mm / 1000, digits: mm < 9950 ? 1 : 0, unit: "m" };
}

/** That length in the reader's language. */
export function lengthText(mm: number, locale: string): string {
  const { value, digits, unit } = lengthOf(mm);
  return `${formatNumber(value, digits, locale)} ${unit}`;
}

/** Where in the scene a ray ends that would get `depth` deep: in the plate, or at the counter. */
const endX = (depth: number, thickness: number) =>
  depth > thickness ? SCENE.to : SCENE.left + (depth / thickness) * (SCENE.right - SCENE.left);

/** One kind's lane: the source, the rays on their way, those stopped, the counter. */
function Lane({
  ray,
  plate,
  seed,
  flow,
  count,
}: {
  ray: Ray;
  plate: Plate;
  seed: number;
  flow: number;
  count: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = laneY(RAYS.indexOf(ray));
  const colour = hue(HUES[ray]);
  const sent = Math.floor(flow);
  const end = (k: number) => endX(depthMm(ray, plate.material, seed, k), plate.thickness_mm);
  const first = Math.max(0, sent - MOST_DOTS);
  const stopped = Array.from({ length: sent - first }, (_, i) => first + i)
    .map((k) => ({ k, x: end(k) }))
    .filter(({ x }) => x < SCENE.to);
  const flying = Array.from({ length: IN_FLIGHT }, (_, i) => sent + i).map((k) => {
    const age = FLIGHT_S - (k + 1 - flow) / PER_S;
    return { k, x: Math.min(SCENE.from + (age / FLIGHT_S) * (SCENE.to - SCENE.from), end(k)) };
  });
  return (
    <g>
      <rect x={8} y={y - 32} width={62} height={64} rx={8} fill={colour} fillOpacity={0.18} stroke={colour} />
      <text x={39} y={y + 2} textAnchor="middle" fontSize={26} className="fill-current">
        {SYMBOLS[ray]}
      </text>
      <text x={39} y={y + 22} textAnchor="middle" fontSize={15} className="fill-current">
        {t(`experiments.shielding.rays.${ray}`)}
      </text>
      {stopped.map(({ k, x }) => (
        <circle key={k} cx={x} cy={y + spread(k)} r={2.6} fill={colour} fillOpacity={0.75} data-stopped={ray} />
      ))}
      {flying.map(({ k, x }) => (
        <circle key={k} cx={x} cy={y + spread(k)} r={3.6} fill={colour} />
      ))}
      <rect
        x={SCENE.to}
        y={y - 32}
        width={SCENE.width - SCENE.to - 8}
        height={64}
        rx={8}
        fill="none"
        stroke="currentColor"
      />
      <text x={(SCENE.to + SCENE.width - 8) / 2} y={y + 8} textAnchor="middle" fontSize={24} className="fill-current">
        {formatNumber(count, 0, locale)}
      </text>
    </g>
  );
}

/**
 * The three kinds side by side at one plate, always drawn equally wide, its thickness written
 * under it: a dot stays where a ray was stopped, in scale with the plate; the counters on the
 * right count what gets through.
 */
export function SceneView({
  plate,
  seed,
  flow,
  counts,
}: {
  plate: Plate;
  seed: number;
  /** How many rays of each kind have arrived or stopped; the fraction moves those in flight. */
  flow: number;
  counts: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const middle = (SCENE.left + SCENE.right) / 2;
  const foot = SCENE.top + 3 * SCENE.lane;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shielding.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={foot - SCENE.top}
        fill="currentColor"
        fillOpacity={SHADES[plate.material]}
        stroke="currentColor"
      />
      {RAYS.map((ray, i) => (
        <Lane key={ray} ray={ray} plate={plate} seed={seed} flow={flow} count={counts[i]} />
      ))}
      <text x={10} y={26} fontSize={17} className="fill-current">
        {`${t("experiments.shielding.scene.sent")} ${formatNumber(Math.floor(flow), 0, locale)}`}
      </text>
      <text x={SCENE.width - 10} y={26} textAnchor="end" fontSize={17} className="fill-current">
        {t("experiments.shielding.scene.through")}
      </text>
      <text x={middle} y={foot + 28} textAnchor="middle" fontSize={20} className="fill-current">
        {t("experiments.shielding.play.status.plate", {
          material: t(`experiments.shielding.materials.${plate.material}`),
          thickness: lengthText(plate.thickness_mm, locale),
        })}
      </text>
    </svg>
  );
}

/** The shares' chart: the thickness to the right by powers of ten, the share up. */
const CHART = { width: 320, height: 196, left: 40, right: 308, base: 160, top: 14 };
const DECADES = Math.log10(MOST_MM / LEAST_MM);
const chartX = (mm: number) => CHART.left + (Math.log10(mm / LEAST_MM) / DECADES) * (CHART.right - CHART.left);
const chartY = (part: number) => CHART.base - part * (CHART.base - CHART.top);
const POINTS = Array.from({ length: 201 }, (_, i) => LEAST_MM * 10 ** ((i / 200) * DECADES));

/** Where a curve's name stands: left of its half, right of it where the axis is in the way, or
 *  at the right edge if the half lies beyond. */
function namePlace(ray: Ray, material: MaterialName): { x: number; y: number; anchor: "start" | "end" } {
  const f = figures({ material, thickness_mm: 1 });
  const half = { alpha: f.alpha_end_mm, beta: f.beta_half_mm, gamma: f.gamma_half_mm }[ray];
  const at = Math.min(half, MOST_MM);
  const part = half > MOST_MM ? share(ray, { material, thickness_mm: MOST_MM }) : 0.5;
  const x = chartX(at);
  const y = chartY(part) + (half > MOST_MM ? 14 : 4);
  return x < CHART.left + 24 ? { x: x + 6, y, anchor: "start" } : { x: x - 8, y, anchor: "end" };
}

/** What gets through a plate of the chosen material, by its thickness; the upright line is the
 *  reader's plate, the dots on it are what the counters have so far. */
export function ShareChart({
  plate,
  counts,
  sent,
}: {
  plate: Plate;
  counts: readonly number[];
  /** How many of each kind the counts are out of. */
  sent: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { material, thickness_mm } = plate;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shielding.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((part) => (
        <g key={part}>
          <line
            x1={CHART.left}
            y1={chartY(part)}
            x2={CHART.right}
            y2={chartY(part)}
            stroke="currentColor"
            strokeOpacity={part === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 4} y={chartY(part) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {t("experiments.shielding.play.status.percent", { value: formatNumber(100 * part, 0, locale) })}
          </text>
        </g>
      ))}
      {[0.01, 0.1, 1, 10, 100, 1000].map((mm) => (
        <text
          key={mm}
          x={chartX(mm)}
          y={CHART.base + 13}
          fontSize={10}
          textAnchor={mm === MOST_MM ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(mm, mm < 0.1 ? 2 : mm < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 7} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.shielding.chart.axis")}
      </text>
      <line
        x1={chartX(thickness_mm)}
        y1={CHART.top}
        x2={chartX(thickness_mm)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {RAYS.map((ray, i) => {
        const name = namePlace(ray, material);
        return (
          <g key={ray}>
            <polyline
              points={POINTS.map(
                (mm) => `${chartX(mm).toFixed(1)},${chartY(share(ray, { material, thickness_mm: mm })).toFixed(1)}`,
              ).join(" ")}
              fill="none"
              stroke={hue(HUES[ray])}
              strokeWidth={2}
            />
            <text x={name.x} y={name.y} fontSize={13} textAnchor={name.anchor} className="fill-current">
              {SYMBOLS[ray]}
            </text>
            {sent > 0 && (
              <circle
                cx={chartX(thickness_mm)}
                cy={chartY(counts[i] / sent)}
                r={4}
                fill={hue(HUES[ray])}
                stroke="currentColor"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The reaches' chart: a line for each material, the thickness to the right from 0.01 mm to 100 m. */
const REACH = { width: 320, height: 210, left: 88, right: 306, top: 40, row: 24 };
const REACH_DECADES = 7;
const reachX = (mm: number) => REACH.left + (Math.log10(mm / LEAST_MM) / REACH_DECADES) * (REACH.right - REACH.left);

/** In every material: what ends the alphas and the betas, and what halves the gammas. */
export function ReachChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const names = Object.keys(MATERIALS) as MaterialName[];
  const foot = REACH.top + names.length * REACH.row;
  return (
    <svg
      viewBox={`0 0 ${REACH.width} ${REACH.height}`}
      role="img"
      aria-label={t("experiments.shielding.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RAYS.map((ray, i) => (
        <g key={ray}>
          <circle
            cx={16 + 102 * i}
            cy={15}
            r={4.5}
            fill={ray === "gamma" ? "none" : hue(HUES[ray])}
            stroke={hue(HUES[ray])}
            strokeWidth={2}
          />
          <text x={25 + 102 * i} y={19} fontSize={10} className="fill-current">
            {t(`experiments.shielding.reach.${ray}`)}
          </text>
        </g>
      ))}
      {[0.01, 1, 100, 10_000].map((mm) => (
        <g key={mm}>
          <line
            x1={reachX(mm)}
            y1={REACH.top - 8}
            x2={reachX(mm)}
            y2={foot}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={reachX(mm)} y={foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {mm === 0.01 ? `${formatNumber(mm, 2, locale)} mm` : { 1: "1 mm", 100: "10 cm", 10_000: "10 m" }[mm]}
          </text>
        </g>
      ))}
      {names.map((material, i) => {
        const y = REACH.top + REACH.row * (i + 0.4);
        const f = figures({ material, thickness_mm: 1 });
        return (
          <g key={material}>
            <text x={REACH.left - 10} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.shielding.materials.${material}`)}
            </text>
            <line x1={REACH.left} y1={y} x2={REACH.right} y2={y} stroke="currentColor" strokeOpacity={0.25} />
            <circle cx={reachX(f.alpha_end_mm)} cy={y} r={4.5} fill={hue(HUES.alpha)} />
            <circle cx={reachX(f.beta_end_mm)} cy={y} r={4.5} fill={hue(HUES.beta)} />
            <circle
              cx={reachX(f.gamma_half_mm)}
              cy={y}
              r={4.5}
              fill="var(--bg-surface-2)"
              stroke={hue(HUES.gamma)}
              strokeWidth={2}
            />
          </g>
        );
      })}
    </svg>
  );
}
