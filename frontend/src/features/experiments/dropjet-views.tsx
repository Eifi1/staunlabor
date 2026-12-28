/**
 * The drawings of the page of the drop that jumps back: `SceneView`, `SpeedChart`.
 *
 * Apart from `dropjet-page.tsx` (the size limits): the page holds the state and the play, `dropjet-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/dropjet.ts`); the thread's outline and where the drop comes off it are drawn after photos.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DROP_MM,
  figures,
  HEIGHT_CM,
  VIEW_MM,
  type DropjetFigures,
  type Liquid,
  type Moment,
  type Regime,
  type Setup,
} from "./simulate/dropjet";
import { STAGE, VIEW_FRAME } from "./stage";

const POOL_HUE = 0;
const DROP_HUE = 1;
const NBSP = "\u00a0";

/** The scene in its own units, ten to the millimetre: the level, the middle the drop falls on, the ruler's line. */
const SCENE = { width: 400, height: 344, level: 250, middle: 200, ruler: 372, scale: 10 } as const;
const RULER_MM = [0, 5, 10, 15, 20] as const;
/** The first drop's radius where the page has none measured, mm: for the eye alone. */
const DRAWN_MM: Record<Regime, number> = { none: 0, slow: 0.7, needle: 0.15, cavity: 0.8 };
/** A drop is drawn no smaller than this, in the drawing's units. */
const LEAST = 2;
/** The drop comes off once the tip has climbed this share of its way in the picture. */
const OFF_AT = 0.5;

/** The jet between the crater's floor and its tip, and the drop on it or already off it. */
function Jet({ shown, now, ink }: { shown: DropjetFigures; now: Moment; ink: string }) {
  if (now.tip_mm === null) return null;
  const { scale, level, middle } = SCENE;
  const drop = Math.max(LEAST, ((shown.drop_mm ?? 2 * DRAWN_MM[shown.regime]) / 2) * scale);
  const floor = level + now.crater_mm * scale;
  const tip = Math.min(floor, level - now.tip_mm * scale);
  const highest = Math.min(VIEW_MM, shown.rise_cm === null ? VIEW_MM : 10 * shown.rise_cm) * scale;
  // Past that share the thread falls behind, and the drop is off once it is a drop's width behind. Short jets keep theirs.
  const past = highest > 5 * drop ? Math.max(0, level - OFF_AT * highest - tip) : 0;
  const top = tip + drop + 0.8 * past;
  const foot = Math.min(4 + 2.4 * drop, Math.max(4, (floor - top) * 0.6));
  const neck = Math.max(0.8, drop * 0.55);
  return (
    <g fill={ink} stroke="currentColor" strokeWidth={0.8}>
      {floor - top > 1 && (
        <path
          data-testid="thread"
          d={`M${middle - foot},${floor} Q${middle - neck},${floor - (floor - top) * 0.25} ${middle - neck},${top} H${middle + neck} Q${middle + neck},${floor - (floor - top) * 0.25} ${middle + foot},${floor} Z`}
        />
      )}
      <circle data-testid="thrown" cx={middle} cy={tip + drop} r={drop} />
    </g>
  );
}

/** Pool, crater, jet and drop in a cut through the middle, ten times enlarged, with a ruler above the level. */
export function SceneView({
  shown,
  now,
  tMs,
  slow,
}: {
  shown: DropjetFigures;
  now: Moment;
  /** The time since the impact, ms; before it with a minus. */
  tMs: number;
  /** How many times slower than in truth it is shown. */
  slow: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.dropjet.scene.${key}`, values);
  const { width, height, level, middle, ruler, scale } = SCENE;
  const r = now.crater_mm * scale;
  const hole = r > 0 ? `H${middle - r} A${r},${r} 0 0 0 ${middle + r},${level}` : "";
  // Beyond the picture on both sides: on a wide screen the frame is wider than the scene.
  const pool = `M${-width},${level} ${hole} H${2 * width}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.dropjet.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`${pool} V${2 * height} H${-width} Z`} fill={hue(POOL_HUE)} fillOpacity={0.45} />
      <path data-testid="pool" d={pool} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <Jet shown={shown} now={now} ink={hue(POOL_HUE)} />
      {now.falling_mm !== null && (
        <circle
          data-testid="falling"
          cx={middle}
          cy={level - (now.falling_mm + DROP_MM / 2) * scale}
          r={(DROP_MM / 2) * scale}
          fill={hue(DROP_HUE)}
          stroke="currentColor"
        />
      )}
      <path d={`M${ruler},${level} V${level - 20 * scale}`} stroke="currentColor" />
      {RULER_MM.map((mm) => (
        <g key={mm}>
          <line x1={ruler - 5} y1={level - mm * scale} x2={ruler} y2={level - mm * scale} stroke="currentColor" />
          {mm > 0 && (
            <text x={ruler - 9} y={level - mm * scale + 4} fontSize={12} textAnchor="end" className="fill-current">
              {mm === 20 ? `${formatNumber(mm, 0, locale)}${NBSP}mm` : formatNumber(mm, 0, locale)}
            </text>
          )}
        </g>
      ))}
      <text x={12} y={20} fontSize={13} className="fill-current">
        {s("time")} <tspan fontWeight={600}>{`${formatNumber(Math.round(tMs) || 0, 0, locale)}${NBSP}ms`}</tspan>
      </text>
      <text x={width - 12} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {s("slow", { slow: formatNumber(slow, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart in its own units, m/s over cm. */
const CHART = { width: 400, height: 270, left: 34, right: 386, top: 36, base: 222, most: 7 } as const;
const SPEED_TICKS = [0, 2, 4, 6] as const;
const HEIGHT_TICKS = [0, 20, 40, 60, 80, 100] as const;
/** The curves' points stand this far apart, cm. */
const EVERY_CM = 0.5;

const across = (cm: number) => CHART.left + (cm / HEIGHT_CM[1]) * (CHART.right - CHART.left);
const up = (speed: number) => CHART.base - (speed / CHART.most) * (CHART.base - CHART.top);

/** The drop's speed, the jet's and what the measured ones span, over the fall. */
function curves(liquid: Liquid) {
  const count = Math.round((HEIGHT_CM[1] - HEIGHT_CM[0]) / EVERY_CM);
  const at = Array.from({ length: count + 1 }, (_, i) => {
    const height_cm = HEIGHT_CM[0] + i * EVERY_CM;
    return { x: across(height_cm).toFixed(1), f: figures({ height_cm, liquid }) };
  });
  const line = (of: (f: DropjetFigures) => number) => at.map(({ x, f }) => `${x},${up(of(f)).toFixed(1)}`);
  const low = line((f) => f.jet_low_ms).reverse();
  return {
    drop: `M${line((f) => f.impact_ms).join(" L")}`,
    jet: `M${line((f) => f.jet_ms).join(" L")}`,
    span: `M${line((f) => f.jet_high_ms).join(" L")} L${low.join(" L")} Z`,
  };
}

/** How fast the drop arrives and how fast the jet leaves, over the fall. */
export function SpeedChart({ setup, shown }: { setup: Setup; shown: DropjetFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dropjet.chart.${key}`);
  const { liquid, height_cm } = setup;
  const { drop, jet, span } = useMemo(() => curves(liquid), [liquid]);
  const end = useMemo(() => figures({ height_cm: HEIGHT_CM[1], liquid }), [liquid]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dropjet.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={20} fontSize={12} className="fill-current">
        {c("speed")}
      </text>
      {SPEED_TICKS.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={up(v)}
            x2={CHART.right}
            y2={up(v)}
            stroke="currentColor"
            strokeOpacity={v ? 0.35 : 1}
            strokeDasharray={v ? "2 4" : undefined}
          />
          <text x={CHART.left - 7} y={up(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {v}
          </text>
        </g>
      ))}
      {HEIGHT_TICKS.map((v) => (
        <g key={v}>
          <line x1={across(v)} y1={CHART.base} x2={across(v)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={across(v)} y={CHART.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {v}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 36} fontSize={12} textAnchor="end" className="fill-current">
        {c("height")}
      </text>
      <path d={span} fill={hue(POOL_HUE)} fillOpacity={0.3} />
      <g fill="none" strokeWidth={2} strokeLinejoin="round">
        <path d={drop} stroke={hue(DROP_HUE)} strokeDasharray="6 4" />
        <path d={jet} stroke={hue(POOL_HUE)} />
      </g>
      <g fontSize={12} textAnchor="end" className="fill-current">
        <text x={CHART.right - 4} y={up(end.impact_ms) - 12}>
          {c("drop")}
        </text>
        <text x={CHART.right - 4} y={up(end.jet_high_ms) - 14}>
          {c("jet")}
        </text>
      </g>
      <g strokeWidth={2.5} fill="none">
        <circle data-testid="own-drop" cx={across(height_cm)} cy={up(shown.impact_ms)} r={6} stroke={hue(DROP_HUE)} />
        <circle data-testid="own-jet" cx={across(height_cm)} cy={up(shown.jet_ms)} r={6} stroke={hue(POOL_HUE)} />
      </g>
    </svg>
  );
}
