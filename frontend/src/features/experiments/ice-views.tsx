/**
 * The drawing of the lake's ice page: `IceView`, the lake cut open.
 *
 * Apart from `ice-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `ice-sections.tsx` the
 * text below it, and this file the drawing.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { DAY_S, WIND_MAX_W_M2_K, WIND_MIN_W_M2_K, figures, thicknessM, topC, type Lake } from "./simulate/ice";
import { VIEW_FRAME } from "./stage";

/** The cut: air above the line at `surface`, the lake below to `bottom`,
 *  the ruler at `ruler`, the lake from `left` to `right`. */
const VIEW = { width: 400, height: 250, surface: 96, bottom: 238, ruler: 44, left: 60, right: 392 } as const;
/** The depths the cut shows, cm: the smallest that holds the frost's last ice
 *  with a little water under it, so the ice fills the picture as it grows. */
const DEPTHS_CM = [20, 30, 40, 60, 80, 100, 150, 200] as const;
const ICE_TOP = "#e3f3fb";
const ICE_BOTTOM = "#a9d6ef";
const WATER = "#2f7fbf";
const SNOW = "#ffffff";

/** The depth the cut shows for a frost, cm. */
export function depthCm(lake: Lake): number {
  const last = 100 * figures(lake).thickness_m;
  return DEPTHS_CM.find((d) => d >= 1.15 * last + 3) ?? DEPTHS_CM[DEPTHS_CM.length - 1];
}

/** The ruler's step, cm: five to eight marks down the cut. */
const stepCm = (depth: number) => (depth <= 30 ? 5 : depth <= 60 ? 10 : depth <= 100 ? 20 : 50);

/** Streaks of wind over the ice: one at the air's lowest heat transfer, four
 *  at its highest (the review ties it to the wind, not to a speed). */
function Wind({ wind }: { wind: number }) {
  const count = 1 + Math.round((3 * (wind - WIND_MIN_W_M2_K)) / (WIND_MAX_W_M2_K - WIND_MIN_W_M2_K));
  return (
    <g stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.2} fill="none" strokeLinecap="round">
      {Array.from({ length: count }, (_, k) => {
        const y = 34 + k * 11;
        const x = 250 + (k % 2) * 22;
        return <path key={k} d={`M ${x} ${y} h 70 q 10 0 10 -6 q 0 -5 -6 -5`} />;
      })}
    </g>
  );
}

/** The ruler beside the cut: a mark every step, the depth below the ice's top in cm. */
function Ruler({ depth, top, px }: { depth: number; top: number; px: number }) {
  const locale = useLocale();
  const step = stepCm(depth);
  return (
    <g fill="currentColor" fontSize={10}>
      <line x1={VIEW.ruler} y1={top} x2={VIEW.ruler} y2={top + depth * px} stroke="currentColor" strokeOpacity={0.6} />
      {Array.from({ length: Math.floor(depth / step) + 1 }, (_, k) => k * step).map((cm) => (
        <g key={cm}>
          <line x1={VIEW.ruler - 4} y1={top + cm * px} x2={VIEW.ruler} y2={top + cm * px} stroke="currentColor" />
          <text x={VIEW.ruler - 7} y={top + cm * px + 3.5} textAnchor="end">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={VIEW.ruler - 7} y={top - 8} textAnchor="end">
        cm
      </text>
    </g>
  );
}

/**
 * The lake cut open on day `day` of the frost: the air with its temperature
 * and the wind's streaks, the snow on the ice if any, the ice drawn to scale
 * against the ruler (its top's temperature above, 0 °C at its bottom) and the
 * water under it. Nobody stands on it: the page states no load.
 */
export function IceView({ lake, day }: { lake: Lake; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const h = thicknessM(lake, day * DAY_S);
  const depth = depthCm(lake);
  const snowCm = 100 * lake.snow_m;
  const px = (VIEW.bottom - VIEW.surface) / (depth + snowCm);
  const iceTop = VIEW.surface + snowCm * px;
  const iceBottom = iceTop + 100 * h * px;
  const top = topC(lake, h);
  const c1 = (v: number) => formatNumber(v, 1, locale);
  const width = VIEW.right - VIEW.left;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.ice.play.view", {
        day: c1(day),
        thickness: c1(100 * h),
        top: c1(top),
        air: formatNumber(lake.air_c, 0, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <defs>
        <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="0" y2="1">
          <stop offset={0} stopColor={ICE_TOP} />
          <stop offset={1} stopColor={ICE_BOTTOM} />
        </linearGradient>
      </defs>
      <text x={VIEW.left} y={24} fontSize={13} fill="currentColor">
        {t("experiments.ice.play.air_at", { air: formatNumber(lake.air_c, 0, locale) })}
      </text>
      <text x={VIEW.right} y={24} fontSize={13} fill="currentColor" textAnchor="end">
        {t("experiments.ice.play.day_at", { day: c1(day) })}
      </text>
      <Wind wind={lake.wind_w_m2_k} />
      <rect x={VIEW.left} y={iceBottom} width={width} height={VIEW.bottom - iceBottom} fill={WATER} opacity={0.35} />
      {snowCm > 0 && (
        <rect
          x={VIEW.left}
          y={VIEW.surface}
          width={width}
          height={iceTop - VIEW.surface}
          fill={SNOW}
          stroke="#c3ced8"
        />
      )}
      {h > 0 && (
        <rect
          x={VIEW.left}
          y={iceTop}
          width={width}
          height={iceBottom - iceTop}
          fill={`url(#${id}-ice)`}
          stroke="#7fb8d9"
        />
      )}
      <Ruler depth={depth} top={iceTop} px={px} />
      <text x={VIEW.left + 6} y={VIEW.surface - 6} fontSize={11} fill="currentColor">
        {t(snowCm > 0 ? "experiments.ice.play.top_snow_at" : "experiments.ice.play.top_at", { top: c1(top) })}
      </text>
      <text x={VIEW.left + 6} y={iceBottom + 14} fontSize={11} fill="currentColor">
        {t("experiments.ice.play.water_at")}
      </text>
      <text x={VIEW.right - 6} y={iceBottom + 14} fontSize={12} fill="currentColor" textAnchor="end">
        {`${c1(100 * h)} cm`}
      </text>
    </svg>
  );
}
