/**
 * The drawings of the page of the picture that changes with distance: `SceneView`, `EyeChart`, `RecipeView`.
 *
 * Apart from `hybrid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hybrid-sections.tsx` the text below it, and this file the drawings.
 * Every point and every curve is the port's (`simulate/hybrid.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DISTANCES_M,
  gain,
  pictures,
  RINGS,
  SCREEN_M,
  sensitivity,
  SHOWS,
  type HybridFigures,
  type Setup,
} from "./simulate/hybrid";
import { STAGE, VIEW_FRAME } from "./stage";

const FAR_HUE = 1;
const NEAR_HUE = 0;
/** The pictures' own paper, the same grey in both themes: a contrast of naught. */
const PAPER = "#808080";

/** The scene: two squares side by side under their words, and the way to the picture below. */
const VIEW = { width: 560, height: 344 };
const BOX = { top: 30, size: 264, left: [8, 288] } as const;
const RAIL = { y: 316, left: 24, right: 536, marks: [0.5, 1, 2, 5, 10, 20] } as const;
/** How strongly a contrast is drawn on the small picture; on the eye's, two and a half times its own
 *  contrast is black or white, whatever the distance has left of it. */
const INK = 0.7;
const STRETCH = 2.5;

/** Contrasts about the paper's grey as a square picture; none without a canvas. */
function paint(points: Float64Array, scale: number): string | undefined {
  const side = Math.sqrt(points.length);
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return undefined;
  const image = ctx.createImageData(side, side);
  points.forEach((value, at) => {
    // 128 is the paper's grey; the array clips what goes beyond black and white.
    image.data.fill(Math.round(128 + 127 * scale * value), 4 * at, 4 * at + 3);
    image.data[4 * at + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** Both views of a setup, worked out anew only when it changes. */
function useViews({ pair, distance_m, width_cm, low_cut, high_cut, show }: Setup) {
  return useMemo(() => {
    const [screen, eye] = pictures({ pair, distance_m, width_cm, low_cut, high_cut, show });
    const contrast = Math.sqrt(eye.reduce((sum, value) => sum + value * value, 0) / eye.length);
    return [paint(screen, INK), paint(eye, 1 / (STRETCH * contrast))] as const;
  }, [pair, distance_m, width_cm, low_cut, high_cut, show]);
}

/** Where a distance lies on the rail, held at its ends. */
function railX(metres: number): number {
  const [near, far] = DISTANCES_M;
  const share = Math.log(metres / near) / Math.log(far / near);
  return RAIL.left + Math.min(1, Math.max(0, share)) * (RAIL.right - RAIL.left);
}

/** The way to the picture: up to where it changes in the lines' colour, beyond in the patches'; the reader's own mark. */
function Rail({ distance, swap, mine }: { distance: number; swap: number; mine: number | null }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { y, left, right } = RAIL;
  const at = railX(swap);
  return (
    <g>
      <line x1={left} y1={y} x2={at} y2={y} stroke={hue(NEAR_HUE)} strokeWidth={5} />
      <line x1={at} y1={y} x2={right} y2={y} stroke={hue(FAR_HUE)} strokeWidth={5} />
      {RAIL.marks.map((metres) => (
        <text key={metres} x={railX(metres)} y={y + 21} fontSize={13} textAnchor="middle" className="fill-current">
          {`${formatNumber(metres, metres < 1 ? 1 : 0, locale)} m`}
        </text>
      ))}
      {mine !== null && (
        <path d={`M${railX(mine)},${y - 3} l-6,-11 h12 Z`} className="fill-current" stroke="var(--bg-surface-2)" />
      )}
      <circle cx={railX(distance)} cy={y} r={7} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** The picture as small as it looks from there, what the eye's curve leaves of it, enlarged, and the way. */
export function SceneView({ setup, shown, mine }: { setup: Setup; shown: HybridFigures; mine: number | null }) {
  const { t } = useTranslation();
  const [screen, eye] = useViews(setup);
  const small = (BOX.size * SCREEN_M) / setup.distance_m;
  const middle = BOX.size / 2;
  const views = [
    { key: "small", href: screen, size: small },
    { key: "eye", href: eye, size: BOX.size },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.hybrid.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {views.map(({ key, href, size }, i) => (
        <g key={key}>
          <text x={BOX.left[i] + middle} y={20} fontSize={15} textAnchor="middle" className="fill-current">
            {t(`experiments.hybrid.scene.${key}`)}
          </text>
          <rect x={BOX.left[i]} y={BOX.top} width={BOX.size} height={BOX.size} fill={PAPER} />
          {href && (
            <image
              href={href}
              x={BOX.left[i] + middle - size / 2}
              y={BOX.top + middle - size / 2}
              width={size}
              height={size}
            />
          )}
        </g>
      ))}
      <Rail distance={setup.distance_m} swap={shown.swap_m} mine={mine} />
    </svg>
  );
}

const CHART = { width: 360, height: 216, left: 14, right: 346, top: 58, base: 176 } as const;
/** The chart's stripes, waves to a degree, on a logarithmic axis, and its marks. */
const STRIPES = { least: 0.1, most: 100, steps: 180, marks: [0.1, 1, 10, 100] } as const;

const chartX = (cpd: number) =>
  CHART.left + (Math.log(cpd / STRIPES.least) / Math.log(STRIPES.most / STRIPES.least)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - share * (CHART.base - CHART.top);

/** The eye's curve over how fine the stripes are, and under it what of each layer gets through at this distance. */
export function EyeChart({ setup, shown }: { setup: Setup; shown: HybridFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { least, most, steps, marks } = STRIPES;
  const stripes = Array.from({ length: steps + 1 }, (_, i) => least * (most / least) ** (i / steps));
  const line = (height: (cpd: number) => number, among: number[]) =>
    among.map((cpd) => `${chartX(cpd).toFixed(1)},${chartY(height(cpd)).toFixed(1)}`).join(" ");
  // The picture has waves from one across it to its finest ring.
  const own = stripes.filter((cpd) => cpd * shown.angle_deg >= 1 && cpd * shown.angle_deg <= RINGS - 1);
  const layers = [
    { key: "far", hue: hue(FAR_HUE), passes: (waves: number) => gain(waves, setup.low_cut) },
    { key: "near", hue: hue(NEAR_HUE), passes: (waves: number) => 1 - gain(waves, setup.high_cut) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hybrid.view_eye")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {layers.map((layer, row) => {
        const passes = (cpd: number) => layer.passes(cpd * shown.angle_deg);
        const through = own.length
          ? `${chartX(own[0])},${CHART.base} ${line((cpd) => passes(cpd) * sensitivity(cpd), own)} ${chartX(own[own.length - 1])},${CHART.base}`
          : "";
        return (
          <g key={layer.key}>
            <polygon points={through} fill={layer.hue} fillOpacity={0.4} />
            <polyline
              points={line(passes, own)}
              fill="none"
              stroke={layer.hue}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <rect x={CHART.left} y={24 + 14 * row} width={12} height={9} fill={layer.hue} fillOpacity={0.7} />
            <text x={CHART.left + 18} y={32 + 14 * row} fontSize={11} className="fill-current">
              {t(`experiments.hybrid.chart.${layer.key}`)}
            </text>
          </g>
        );
      })}
      <polyline points={line(sensitivity, stripes)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <line x1={CHART.left} y1={14} x2={CHART.left + 12} y2={14} stroke="currentColor" strokeWidth={2.5} />
      <text x={CHART.left + 18} y={18} fontSize={11} className="fill-current">
        {t("experiments.hybrid.chart.eye")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {marks.map((cpd, i) => (
        <text
          key={cpd}
          x={chartX(cpd)}
          y={CHART.base + 14}
          fontSize={11}
          textAnchor={i === 0 ? "start" : i === marks.length - 1 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(cpd, cpd < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 9} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.hybrid.chart.axis")}
      </text>
    </svg>
  );
}

/** The recipe's three squares, in the order they are read: patches, lines, both. */
const STEPS = [SHOWS[1], SHOWS[2], SHOWS[0]] as const;
const RECIPE = { width: 560, height: 208, size: 176, gap: 16 } as const;

/** The broad patches of one drawing, the fine lines of the other, and the two added up. */
export function RecipeView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const views = useMemo(
    () => STEPS.map((show) => ({ show, href: paint(pictures({ ...start, distance_m: SCREEN_M, show })[0], INK) })),
    [start],
  );
  return (
    <svg
      viewBox={`0 0 ${RECIPE.width} ${RECIPE.height}`}
      role="img"
      aria-label={t("experiments.hybrid.view_recipe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {views.map(({ show, href }, i) => {
        const x = i * (RECIPE.size + RECIPE.gap);
        return (
          <g key={show}>
            <text x={x + RECIPE.size / 2} y={20} fontSize={14} textAnchor="middle" className="fill-current">
              {t(`experiments.hybrid.recipe.${show}`)}
            </text>
            <rect x={x} y={30} width={RECIPE.size} height={RECIPE.size} fill={PAPER} />
            {href && <image href={href} x={x} y={30} width={RECIPE.size} height={RECIPE.size} />}
          </g>
        );
      })}
    </svg>
  );
}
